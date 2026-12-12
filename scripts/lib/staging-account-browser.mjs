import { randomUUID } from 'node:crypto';
import { evaluateInPage, withChromiumPage } from './chromium-cdp.mjs';

const workspaceRead = '/rest/v1/promogrind_data';
const workspaceSave = '/rest/v1/rpc/save_promogrind_workspace';
const report = (message) => new Error(`Staging account proof: ${message}`);

async function accountBrowser({ site, backend, production, email, password, release }, visit) {
  return withChromiumPage({}, async ({ pageCdp, wait }) => {
    const responses = new Map();
    const requestedMethods = new Map();
    let lastWorkspaceRead;
    let lastWorkspaceSave;
    let touchedProduction = false;
    const read = (expression) => evaluateInPage(pageCdp, expression);
    const navigate = (pathname) => pageCdp.send('Page.navigate', { url: `${site}${pathname}` });
    const until = async (condition, description) => {
      for (let attempt = 0; attempt < 60; attempt++) {
        if (await condition()) return;
        await wait(250);
      }
      throw report(description);
    };
    const expect = (expression, description) => until(() => read(expression).catch(() => false), description);
    const count = (method, endpoint) => responses.get(`${method} ${endpoint}`) ?? 0;
    const button = (text) => `[...document.querySelectorAll('button')].find((element) => element.textContent.trim() === ${JSON.stringify(text)})`;
    const click = (text) => read(`${button(text)}?.click()`);
    async function responseBody(requestId) {
      if (!requestId) return null;
      try {
        const result = await pageCdp.send('Network.getResponseBody', { requestId });
        return JSON.parse(result.base64Encoded ? Buffer.from(result.body, 'base64').toString('utf8') : result.body);
      } catch {
        return null;
      }
    }
    async function readLedger() {
      const parsed = await responseBody(lastWorkspaceRead);
      const snapshot = Array.isArray(parsed) ? parsed[0] : parsed;
      return Array.isArray(snapshot?.ledger) ? snapshot.ledger : null;
    }
    const savedAfter = (before) => until(async () => {
      if (count('POST', workspaceSave) <= before) return false;
      const revision = await responseBody(lastWorkspaceSave);
      return typeof revision === 'string' && Number.isFinite(Date.parse(revision));
    }, 'workspace save did not return an acknowledged revision');

    pageCdp.socket.addEventListener('message', ({ data }) => {
      const { method, params } = JSON.parse(data);
      if (method === 'Fetch.requestPaused') {
        const { requestId, request } = params;
        const origin = new URL(request.url).origin;
        if (origin === production) touchedProduction = true;
        const allowed = origin === site || origin === backend;
        const action = allowed ? 'Fetch.continueRequest' : 'Fetch.failRequest';
        void pageCdp.send(action, allowed ? { requestId } : { requestId, errorReason: 'BlockedByClient' }).catch(() => {});
      }
      if (method === 'Network.requestWillBeSent') requestedMethods.set(params.requestId, params.request.method);
      if (method === 'Network.responseReceived') {
        const { origin, pathname } = new URL(params.response.url);
        const requestMethod = requestedMethods.get(params.requestId);
        if (origin !== backend || !requestMethod || params.response.status < 200 || params.response.status >= 300) return;
        const key = `${requestMethod} ${pathname}`;
        responses.set(key, (responses.get(key) ?? 0) + 1);
        if (pathname === workspaceRead && requestMethod === 'GET') lastWorkspaceRead = params.requestId;
        if (pathname === workspaceSave && requestMethod === 'POST') lastWorkspaceSave = params.requestId;
      }
    });
    await pageCdp.send('Page.enable');
    await pageCdp.send('Network.enable');
    await pageCdp.send('Network.setBypassServiceWorker', { bypass: true });
    await pageCdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await pageCdp.send('Fetch.enable', { patterns: [{ urlPattern: 'http*' }] });
    await pageCdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 960, deviceScaleFactor: 1, mobile: false });
    await pageCdp.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `if (location.origin === ${JSON.stringify(site)}) {
        localStorage.setItem('pg_age_verified', String(Date.now()));
        localStorage.setItem('pg_onboarded_v1', '1');
      }`,
    });

    async function openWorkspace() {
      await navigate('/account?auth=signin');
      await expect('Boolean(document.querySelector("[role=dialog] input[type=password]"))', 'sign-in dialog unavailable');
      await checkRelease();
      if (touchedProduction) throw report('application attempted to contact the production backend');
      const scope = await pageCdp.send('Runtime.evaluate', { expression: 'window' });
      const filled = await pageCdp.send('Runtime.callFunctionOn', {
        objectId: scope.result.objectId,
        functionDeclaration: `function(email, password) {
          const dialog = document.querySelector('[role=dialog]');
          const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
          for (const [type, value] of [['email', email], ['password', password]]) {
            const input = dialog.querySelector('input[type=' + type + ']');
            setValue.call(input, value);
            input.dispatchEvent(new Event('input', { bubbles: true }));
          }
          dialog.querySelector('button[type=submit]').click();
        }`,
        arguments: [{ value: email }, { value: password }],
      });
      if (filled.exceptionDetails) throw report('sign-in form could not submit');
      await expect('document.body.innerText.includes("Account workspace is open.")', 'account workspace did not open');
      await until(() => count('POST', '/auth/v1/token') > 0 && count('GET', workspaceRead) > 0, 'no isolated sign-in and workspace read');
    }

    async function signOut() {
      await click('Sign out');
      await expect(`location.origin === ${JSON.stringify(site)} && location.pathname === '/'`, 'sign-out did not return to staging home');
      await navigate('/account');
      await expect('document.body.innerText.includes("Sign in when you want to save your own cloud workspace.")', 'account remained signed in');
      await until(() => count('POST', '/auth/v1/logout') > 0, 'no isolated sign-out');
    }

    async function checkRelease() {
      const observed = await read(`fetch('/_release.json', { cache: 'no-store', redirect: 'error' }).then((response) => response.ok ? response.json() : null)`);
      if (!observed || !['commit', 'contentDigest', 'indexSha256'].every((key) => observed[key] === release[key])) {
        throw report('browser did not serve the expected release manifest');
      }
    }

    await openWorkspace();
    if (touchedProduction) throw report('application attempted to contact the production backend');
    await visit({ click, count, expect, navigate, read, readLedger, savedAfter, until });
    await checkRelease();
    await navigate('/account');
    await expect(`Boolean(${button('Sign out')})`, 'signed-in account controls unavailable');
    await signOut();
    if (touchedProduction) throw report('application attempted to contact the production backend');
  });
}

export async function verifyStagedAccount({ site, backend, production, email, password, release }) {
  if (!site || !backend || !production || production === site || production === backend || !email || !password || !release) {
    throw report('a candidate release, site, isolated backend, production boundary and dedicated test account are required');
  }
  const marker = `Release smoke ${randomUUID()}`;
  const id = marker.toLowerCase().replaceAll(' ', '-');
  const date = new Date().toISOString().slice(0, 10);
  const fixture = { ledger: [{ id, date, book: marker, type: 'Other', profit: '0', notes: 'Synthetic staging workspace check' }] };
  const account = { site, backend, production, email, password, release };
  const row = `[...document.querySelectorAll('button')].find((element) => element.getAttribute('aria-label') === ${JSON.stringify(`Delete ${marker} ledger entry`)})`;
  let submitted = false;
  let initialFailure;
  try {
    await accountBrowser(account, async ({ click, count, expect, navigate, read, savedAfter }) => {
      await read(`localStorage.setItem('promo_engine_v3', ${JSON.stringify(JSON.stringify(fixture))})`);
      await navigate('/account');
      await expect('document.body.innerText.includes("Review import")', 'synthetic device entry was not offered');
      await click('Review import');
      await expect('document.body.innerText.includes("1 ledger entries")', 'import preview did not report a single fixture entry');
      const before = count('POST', workspaceSave);
      submitted = true;
      await click('Confirm import to this account');
      await expect('document.body.innerText.includes("Device records merged into this account workspace.")', 'workspace import was not acknowledged');
      await savedAfter(before);
    });
  } catch (error) {
    if (!submitted) throw error;
    initialFailure = error;
  }

  let restored = false;
  const removeFixture = () => accountBrowser(account, async ({ count, expect, navigate, read, savedAfter }) => {
    await navigate('/ledger');
    await expect('Boolean(document.querySelector("#pg-in-net-profit"))', 'ledger form unavailable in the second browser');
    await expect(`Boolean(${row})`, 'fixture did not restore in a separate browser');
    restored = true;
    const before = count('POST', workspaceSave);
    await read(`${row}.click()`);
    await expect(`!${row}`, 'ledger did not remove the synthetic entry');
    await savedAfter(before);
  });
  async function fixtureRemains() {
    let present;
    await accountBrowser(account, async ({ expect, navigate, count, readLedger, until }) => {
      const before = count('GET', workspaceRead);
      await navigate('/ledger');
      await until(() => count('GET', workspaceRead) > before, 'fresh ledger did not retrieve the workspace');
      await until(async () => {
        const ledger = await readLedger();
        if (!ledger) return false;
        present = ledger.some((entry) => entry.id === id);
        return true;
      }, 'fresh server ledger could not be verified');
      if (!present) await expect(`Boolean(document.querySelector('#pg-in-net-profit')) && !${row}`, 'synthetic entry still present after server cleanup');
    });
    return present;
  }

  let cleanupFailure;
  const rememberFailure = (error) => { cleanupFailure ??= error; };
  const attemptRemoval = () => removeFixture().catch(rememberFailure);
  const checkRemoval = () => fixtureRemains().catch(rememberFailure);
  await attemptRemoval();
  if (await checkRemoval() === true) {
    await attemptRemoval();
    if (await checkRemoval() === true) rememberFailure(report('backend returned the fixture after bounded cleanup retry'));
  }
  if (cleanupFailure) throw report(`${initialFailure ? `${initialFailure.message} ` : ''}${cleanupFailure.message} Fixture label: ${marker}.`);
  if (!restored) throw report('no independent browser restored the fixture');
  if (initialFailure) throw initialFailure;
}
