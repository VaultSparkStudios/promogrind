import { createServer } from "node:http";
import { once } from "node:events";
import { existsSync, statSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import net from "node:net";
import path from "node:path";
import { PUBLIC_TOOLS, appRoutePath } from '../src/app/appRoutes.js';
import { evaluateInPage, withChromiumPage } from './lib/chromium-cdp.mjs';
import calculatorContract from '../supabase/functions/calc-api/calculator-contract.json' with { type: 'json' };

const PREVIEW_HOST = "127.0.0.1";
const DIST_DIR = path.resolve(process.cwd(), "dist");
const widgetResults = {
  'bonus-bet': { 'Hedge stake': 'hedgeStake', 'Lower modeled outcome': 'modeledMinimum' },
  'arb-2way': { 'First stake': 'stake1', 'Second stake': 'stake2', 'Modeled net': 'profit' },
  ev: { 'Expected value': 'ev', 'Modeled return': 'roi' },
  'profit-boost': { 'Lower modeled outcome': 'modeledMinimum' },
  'no-vig': { 'Market margin': 'vigPct', 'First fair price': 'fairOdds1', 'Second fair price': 'fairOdds2' },
  kelly: { 'Full Kelly fraction': 'fullKellyPct', 'Modeled stake': 'recommendedBet' },
};
const centExamples = {
  'bonus-bet': { query: { bonusBetSize: 'sz', bonusOdds: 'bo', hedgeOdds: 'ho' }, result: 'modeledMinimum', labels: { 'Hedge Bet Amount (real cash)': 'hedgeStake' } },
  'arb-2way': { query: { odds1: 'o1', odds2: 'o2', totalStake: 't' }, result: 'profit', labels: { 'Stake side 1': 'stake1', 'Stake side 2': 'stake2', 'Payout if side 1 wins': 'outcome1Payout', 'Payout if side 2 wins': 'outcome2Payout' } },
  'profit-boost': { query: { stake: 's', odds: 'o', boostPct: 'bp', maxExtra: 'mx', hedgeOdds: 'ho' }, result: 'modeledMinimum' },
};
const modelExamples = {
  ev: { query: { yourOdds: 'yo', fairOdds: 'fo', stake: 's' }, labels: { 'ROI per bet': 'roi', 'Assumed win probability': 'fairProb', 'Relative price difference': 'relativeOddsEdge' } },
  'no-vig': { query: { odds1: 'o1', odds2: 'o2' }, labels: { 'Sportsbook Vig (Juice)': 'vigPct' } },
  kelly: { query: { winProb: 'wp', odds: 'odds', bankroll: 'br', fraction: 'frac' }, labels: { 'Full Kelly %': 'fullKellyPct', 'Expected value (% of stake)': 'ev' } },
};
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

async function getAvailablePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, PREVIEW_HOST, () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : null;
      server.close(() => {
        if (!port) reject(new Error("Could not allocate static smoke port"));
        else resolve(port);
      });
    });
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForServer(url, retries = 40) {
  for (let i = 0; i < retries; i += 1) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await sleep(500);
  }
  throw new Error(`Preview server did not start at ${url}`);
}

function contentType(filePath) {
  if (filePath.endsWith(".html")) return "text/html; charset=utf-8";
  if (filePath.endsWith(".js")) return "text/javascript; charset=utf-8";
  if (filePath.endsWith(".css")) return "text/css; charset=utf-8";
  if (filePath.endsWith(".json")) return "application/json; charset=utf-8";
  if (filePath.endsWith(".svg")) return "image/svg+xml";
  if (filePath.endsWith(".png")) return "image/png";
  if (filePath.endsWith(".webp")) return "image/webp";
  if (filePath.endsWith(".avif")) return "image/avif";
  return "application/octet-stream";
}

async function startStaticServer() {
  const port = await getAvailablePort();
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url || "/", `http://${PREVIEW_HOST}:${port}`);
      const cleanPath = decodeURIComponent(url.pathname).replace(/^\/+/, "");
      const candidates = [];
      if (!cleanPath) candidates.push(path.join(DIST_DIR, "index.html"));
      else {
        candidates.push(path.join(DIST_DIR, cleanPath));
        candidates.push(path.join(DIST_DIR, cleanPath, "index.html"));
        candidates.push(path.join(DIST_DIR, "index.html"));
      }
      const filePath = candidates.find((candidate) => {
        const relative = path.relative(DIST_DIR, candidate);
        return relative
          && !relative.startsWith("..")
          && !path.isAbsolute(relative)
          && existsSync(candidate)
          && statSync(candidate).isFile();
      });
      if (!filePath) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const body = await readFile(filePath);
      res.writeHead(200, { "Content-Type": contentType(filePath) });
      res.end(body);
    } catch (error) {
      if (!res.headersSent) res.writeHead(500);
      res.end(error instanceof Error ? error.message : String(error));
    }
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, PREVIEW_HOST, resolve);
  });
  return { server, previewUrl: `http://${PREVIEW_HOST}:${port}` };
}

async function assertPath(previewUrl, pathname, checks) {
  const res = await fetch(`${previewUrl}${pathname}`);
  if (!res.ok) throw new Error(`${pathname} returned ${res.status}`);
  const text = await res.text();
  for (const [needle, label] of checks) {
    if (!text.includes(needle)) {
      throw new Error(`${pathname} missing ${label}`);
    }
  }
}

async function fetchPreviewHtml(previewUrl, pathname = "/") {
  const res = await fetch(`${previewUrl}${pathname}`);
  if (!res.ok) throw new Error(`${pathname} returned ${res.status}`);
  return res.text();
}

async function assertBuiltBundleMarkers(markers) {
  const assetsDir = path.resolve(process.cwd(), "dist", "assets");
  const assetFiles = (await readdir(assetsDir)).filter((file) => file.endsWith(".js"));
  if (!assetFiles.length) throw new Error("No built JS assets found");
  const bundleTexts = await Promise.all(assetFiles.map((file) => readFile(path.join(assetsDir, file), "utf8")));
  const bundle = bundleTexts.join("\n");

  for (const [needle, label] of markers) {
    if (!bundle.includes(needle)) throw new Error(`bundle missing ${label}`);
  }
}

async function assertGuestCalculatorJourneys(previewUrl) {
  await withChromiumPage({}, async ({ pageCdp, wait }) => {
    let practice = false;
    let practiceFunctionCalls = 0;
    await pageCdp.send('Page.enable');
    await pageCdp.send('Network.enable');
    await pageCdp.send('Network.setBypassServiceWorker', { bypass: true });
    pageCdp.socket.addEventListener('message', ({ data }) => {
      const { method, params } = JSON.parse(data);
      if (method !== 'Fetch.requestPaused') return;
      const { requestId, request } = params;
      if (practice && request.method === 'POST' && new URL(request.url).pathname.startsWith('/functions/v1/')) practiceFunctionCalls += 1;
      const local = new URL(request.url).origin === previewUrl;
      const command = local ? 'Fetch.continueRequest' : 'Fetch.failRequest';
      void pageCdp.send(command, local ? { requestId } : { requestId, errorReason: 'BlockedByClient' }).catch(() => {});
    });
    await pageCdp.send('Fetch.enable', { patterns: [{ urlPattern: 'http*' }] });
    await pageCdp.send('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.origin === ${JSON.stringify(previewUrl)}) localStorage.setItem('pg_age_verified', String(Date.now()));` });

    const read = (expression) => evaluateInPage(pageCdp, expression).catch(() => null);
    async function until(expression, description) {
      for (let attempt = 0; attempt < 50; attempt += 1) {
        const value = await read(expression);
        if (value) return value;
        await wait(100);
      }
      throw new Error(`${description} did not render in Chromium`);
    }

    for (const width of [1440, 390]) {
      const height = width === 1440 ? 960 : 844;
      await pageCdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 430 });
      await pageCdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: width === 1440 ? 'dark' : 'light' }] });
      for (const { slug } of PUBLIC_TOOLS) {
        const pathname = appRoutePath(slug);
        if (width === 1440) {
          await pageCdp.send('Page.navigate', { url: previewUrl + pathname });
        } else {
          await pageCdp.send('Page.navigate', { url: previewUrl + '/tools' });
          const selector = `.tool-directory__results a[href="${pathname}"]`;
          await until(`location.pathname === '/tools' && Boolean(document.querySelector(${JSON.stringify(selector)}))`, `Directory entry for ${slug}`);
          await read(`document.querySelector(${JSON.stringify(selector)}).focus()`);
          await pageCdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
          await pageCdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
        }

        const state = await until(`(() => {
          if (location.pathname !== ${JSON.stringify(pathname)}) return null;
          const main = document.querySelector('.calculator-main');
          const input = [...(main?.querySelectorAll('input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled)') || [])].find((control) => control.getClientRects().length);
          if (!input) return null;
          const bounds = input.getBoundingClientRect();
          return { visible: bounds.bottom > 0 && bounds.top < document.documentElement.clientHeight,
            overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
            gate: Boolean(document.querySelector('[role="dialog"] input[type="email"]')),
            access: [...document.querySelectorAll('nav a')].some((link) => link.textContent === 'Sign in'),
            label: input.getAttribute('aria-label') || input.getAttribute('aria-labelledby') || input.labels?.[0]?.textContent || null };
        })()`, `${slug} at ${width}px`);
        if (!state.visible || state.overflow || state.gate || !state.access || !state.label) {
          throw new Error(`${slug} at ${width}px failed guest input access: ${JSON.stringify(state)}`);
        }
      }
    }

    for (const { slug, params, examples, aliasFor } of calculatorContract.endpoints) {
      if (aliasFor) continue; // Both API spellings use the same browser calculator.
      if (!examples?.length || !widgetResults[slug]) throw new Error(`Missing browser checks for ${slug}`);
      for (const { input, expected } of examples) {
        await pageCdp.send('Page.navigate', { url: `${previewUrl}/widgets/?tool=${slug}` });
        await until(`location.search === '?tool=${slug}' && document.querySelectorAll('form input').length >= ${Object.keys(input).length}`, `${slug} widget`);
        const values = Object.keys(params).map((field) => field === 'fraction' && input[field] != null ? input[field] * 100 : input[field] ?? '');
        const output = await evaluateInPage(pageCdp, `(() => {
          const fields = document.querySelectorAll('form input');
          ${JSON.stringify(values)}.forEach((value, index) => { fields[index].value = value; });
          fields[0].dispatchEvent(new Event('input', { bubbles: true }));
          return Object.fromEntries([...document.querySelectorAll('[role="status"] dt')].map((label) => [label.textContent, label.nextElementSibling.textContent]));
        })()`);
        for (const [label, field] of Object.entries(widgetResults[slug])) {
          const value = typeof expected[field] === 'number' ? Number(output[label]?.replace(/[$%,]/g, '')) : output[label];
          if (value !== expected[field]) throw new Error(`${slug} widget expected ${label}=${expected[field]} but received ${output[label]}`);
        }
        const main = centExamples[slug] ?? modelExamples[slug];
        const query = new URLSearchParams(Object.entries(input).map(([key, value]) => [main.query[key], key === 'fraction' ? value * 100 : value]));
        const pathname = appRoutePath(slug);
        await pageCdp.send('Page.navigate', { url: `${previewUrl}${pathname}?${query}` });
        const selector = '.calculator-main [role="status"]';
        await until(`location.pathname === ${JSON.stringify(pathname)} && Boolean(document.querySelector(${JSON.stringify(selector + ' span')}))`, `${slug} full calculator fixture`);
        if (main.result) {
          const display = usd.format(expected[main.result]);
          await until(`document.querySelector(${JSON.stringify(selector + ' span')})?.textContent.trim() === ${JSON.stringify(display)}`, `${slug} full calculator result ${display}`);
        }
        const full = await read(`[...document.querySelectorAll(${JSON.stringify(selector + ' span')})].map((span) => span.textContent.trim())`);
        const asNumber = (value) => Number(value?.replace(/[$%,]/g, ''));
        for (const [label, field] of Object.entries(main.labels ?? {})) {
          if (field in expected && (!full.includes(label) || asNumber(full[full.indexOf(label) + 1]) !== expected[field])) {
            throw new Error(`${slug} full calculator failed ${label} fixture`);
          }
        }
        if (slug === 'ev' && asNumber(full[0]) !== expected.ev) throw new Error('EV full calculator returned a different modeled cash result.');
        if (slug === 'kelly') {
          const fractionLabel = full.findIndex((label) => label.endsWith('% Fractional Kelly'));
          if (fractionLabel < 0 || asNumber(full[fractionLabel + 1]) !== expected.fractionalKellyPct || asNumber(full[0]) !== expected.recommendedBet) {
            throw new Error('Kelly full calculator returned a different fraction or modeled stake.');
          }
        }
        if (slug === 'no-vig') {
          const normalized = full.flatMap((label, index) => label === 'Normalized probability (no vig)' ? [asNumber(full[index + 1])] : []);
          const prices = full.flatMap((label, index) => label === 'Fair Odds' ? [full[index + 1]] : []);
          if (normalized.length !== 2 || normalized[0] !== expected.impliedProb1 || normalized[1] !== expected.impliedProb2
            || prices.length !== 2 || prices[0] !== expected.fairOdds1 || prices[1] !== expected.fairOdds2) {
            throw new Error('No-Vig full calculator returned different normalized probabilities or prices.');
          }
        }
      }
    }
    await pageCdp.send('Page.navigate', { url: `${previewUrl}/widgets/?tool=arb-2way` });
    await until(`location.search === '?tool=arb-2way' && document.querySelectorAll('form input').length === 3`, 'Invalid cash widget target');
    for (const cash of ['1e2', '0x10', '1.0000000000000001']) {
      const invalid = await evaluateInPage(pageCdp, `(() => {
        const fields = document.querySelectorAll('form input');
        const cash = fields[fields.length - 1];
        cash.value = ${JSON.stringify(cash)};
        cash.dispatchEvent(new Event('input', { bubbles: true }));
        return document.querySelector('[role="status"]').textContent.includes('Check the stake');
      })()`);
      if (!invalid) throw new Error(`The arbitrage widget accepted the invalid cash amount ${cash}`);
    }
    await pageCdp.send('Page.navigate', { url: `${previewUrl}/tools/arb-2way?t=1.0000000000000001` });
    await until(`location.pathname === '/tools/arb-2way' && document.querySelector('.calculator-main [role="status"]')?.innerText.includes('Enter valid American')`, 'Invalid cash full calculator feedback');

    practice = true;
    await evaluateInPage(pageCdp, `localStorage.setItem('pg_calc_bonus-bet', '${JSON.stringify({ sz: '37', bo: '+350', ho: '-400' })}')`);
    await pageCdp.send('Page.navigate', { url: `${previewUrl}/tools/bonus-bet?demo=1` });
    await until(`location.pathname === '/tools/bonus-bet' && document.body.innerText.includes('Bonus bet demo')`, 'Public bonus practice');
    const offers = await evaluateInPage(pageCdp, `(() => {
      const input = document.querySelector('#pg-in-bonus-bet-size');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, '41');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return document.querySelectorAll('.calculator-main a[rel~="sponsored"]').length;
    })()`);
    await until(`document.querySelector('.calculator-main [role="status"] span')?.textContent.trim() === '$28.70'`, 'Edited bonus practice result');
    await evaluateInPage(pageCdp, `Array.from(document.querySelectorAll('button')).find((button) => button.textContent === 'Exit demo').click()`);
    await until(`document.querySelector('#pg-in-bonus-bet-size')?.value === '37' && !document.body.innerText.includes('Bonus bet demo')`, 'Restored bonus calculator draft');
    await wait(650);
    if (offers || practiceFunctionCalls || await evaluateInPage(pageCdp, `Boolean(sessionStorage.getItem('pg_session_valid_calculations'))`)) {
      throw new Error('Practice crossed a referral, provider, or real calculation boundary.');
    }
    await pageCdp.send('Page.navigate', { url: `${previewUrl}/tools/profit-boost?s=19.13&o=%2B200&bp=50&mx=25&ho=-220` });
    await until(`location.pathname === '/tools/profit-boost' && document.body.innerText.includes('lower modeled outcome')`, 'Profit Boost support starting result');
    await evaluateInPage(pageCdp, `[...document.links].find((link) => link.textContent === 'Help with a result').focus()`);
    await pageCdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await pageCdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await until(`document.activeElement.id === 'report-result-heading'`, 'Calculator report keyboard focus');
    const readDraft = () => evaluateInPage(pageCdp, `new URL(document.querySelector('#report-result a[href^="mailto:"]').href).searchParams.get('body')`);
    const draft = await readDraft();
    if (!draft.includes('/tools/profit-boost') || !draft.includes('profit-boost/2') || draft.includes('19.13') || draft.includes('Public API example')) {
      throw new Error('The default calculator support draft failed its provenance or privacy check.');
    }
    await evaluateInPage(pageCdp, `document.querySelector('#report-result input[type="checkbox"]').click()`);
    const withExample = await readDraft();
    if (!withExample.includes('Public API example: /profit-boost') || !withExample.includes('"modeledMinimum":4.69') || withExample.includes('19.13')) {
      throw new Error('The opt-in support example did not reproduce the public fixture without private inputs.');
    }

    const activationKey = 'pg_session_valid_calculations';
    const activations = () => evaluateInPage(pageCdp, `JSON.parse(sessionStorage.getItem(${JSON.stringify(activationKey)}) ?? '[]')`);
    if ((await activations()).length) throw new Error('Default results were recorded as visitor calculations.');
    const validEdits = {
      'profit-boost': ['your-stake-cash', '53', '67'],
      'bonus-bet': ['bonus-bet-size', '53', '67'],
      'arb-2way': ['total-stake', '125', '175'],
      ev: ['bet-size', '155', '175'],
      'no-vig': ['side-1-odds', '-120', '-125'],
      kelly: ['win-probability', '60', '67'],
    };
    let measured = 0;
    for (const [slug, [field, value, repeat]] of Object.entries(validEdits)) {
      const activationInput = `.calculator-main #pg-in-${field}`;
      const pathname = appRoutePath(slug);
      await pageCdp.send('Page.navigate', { url: previewUrl + pathname });
      await until(`location.pathname === ${JSON.stringify(pathname)} && Boolean(document.querySelector(${JSON.stringify(activationInput)})?.getClientRects().length)`, `${slug} activation input`);
      const edit = async (text) => {
        await evaluateInPage(pageCdp, `(() => { const field = document.querySelector(${JSON.stringify(activationInput)}); field.focus(); field.select(); })()`);
        await pageCdp.send('Input.insertText', { text });
        if (await read(`document.querySelector(${JSON.stringify(activationInput)})?.value`) !== text) throw new Error(`${slug} did not accept the keyboard input fixture.`);
      };
      await edit('invalid');
      await wait(550);
      if ((await activations()).length !== measured) throw new Error(`${slug} recorded an invalid result.`);
      await edit(value);
      measured += 1;
      await until(`JSON.parse(sessionStorage.getItem(${JSON.stringify(activationKey)}) ?? '[]').at(-1) === ${JSON.stringify(slug)}`, `${slug} valid activation`);
      await edit(repeat);
      await wait(550);
      if ((await activations()).length !== measured) throw new Error(`${slug} recorded repeated edits as additional sessions.`);
    }
  });
  console.log(`Chromium verified first guest input for ${PUBLIC_TOOLS.length} direct desktop routes and mobile directory links.`);
  console.log(`Chromium widgets reproduced the public calculator contract ${calculatorContract.version} examples.`);
  console.log('Chromium verified a keyboard-accessible calculator support draft with no private stake in the email payload.');
  console.log('Chromium verified all six full calculator fixtures and one local activation per tool after valid manual edits.');
}

let server;

try {
  const started = await startStaticServer();
  server = started.server;
  const previewUrl = started.previewUrl;
  await waitForServer(`${previewUrl}/`);
  await assertPath(previewUrl, "/", [["id=\"root\"", "app root"]]);
  await assertPath(previewUrl, "/landing/", [["PromoGrind account", "landing access copy"], ["Features marked coming soon are unavailable", "landing planned-feature availability"]]);
  await assertPath(previewUrl, "/bonus-bet/", [["Free PromoGrind account", "trust strip"], ["1-800-GAMBLER", "responsible gambling notice"]]);
  await assertPath(previewUrl, "/arb-calculator/", [["Free PromoGrind account", "trust strip"]]);
  await assertPath(previewUrl, "/promogrind-vs-profitduel/", [["Paid checkout is not available", "comparison checkout availability"], ["Open free calculators", "available calculator CTA"]]);
  await assertBuiltBundleMarkers([
    ["PromoGrind is a free sportsbook promo calculator for adults.", "age gate copy"],
    ["Create your PromoGrind account", "project-local auth dialog"],
    ["Resend confirmation email", "auth confirmation resend action"],
    ["Forgot your password?", "auth password reset entrypoint"],
    ["Choose a new password", "auth recovery update-password mode"],
    ["data-pricing-surface", "pricing surface"],
    ["Don't have these books yet? Open accounts to use this promo:", "sportsbook CTA"],
    ["Manage billing", "auth menu billing action"],
    [".pg-mobile-nav", "mobile nav layout hook"],
    ["@media (max-width: 768px)", "mobile breakpoint handling"],
  ]);
  await assertGuestCalculatorJourneys(previewUrl);
  console.log("Browser launch smoke passed.");
} catch (error) {
  console.error("Browser launch smoke failed.");
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  if (server) {
    server.close();
    try { await once(server, "close"); } catch {}
  }
}
