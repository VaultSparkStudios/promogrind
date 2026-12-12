import crypto from 'node:crypto';
import { summarizeProofRows, validProofRows, validProofSchedule } from './release-proof-schedule.mjs';

export function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

export function signReleaseProof(receipt, key) {
  if (!key) throw new Error('Studio Ark signing key is unavailable');
  const { sig: _sig, ...unsigned } = receipt;
  return crypto.createHmac('sha256', key).update(canonical(unsigned)).digest('hex');
}

export function runtimePolicyFindings(runtime) {
  if (!runtime || typeof runtime !== 'object' || Array.isArray(runtime)) return ['runtime policy missing'];
  const findings = [];
  if (runtime.nodePath !== '/opt/vaultspark-maintenance/runtime/node' || runtime.bindTarget !== '/usr/bin/node') findings.push('runtime paths are not the reviewed dedicated binding');
  if (!/^v\d+\.\d+\.\d+$/.test(runtime.nodeVersion || '')) findings.push('runtime version is malformed');
  if (!/^[a-f0-9]{64}$/.test(runtime.nodeSha256 || '')) findings.push('runtime SHA-256 is malformed');
  return findings;
}

export function verifyProofRuntime(observed, runtime) {
  const findings = runtimePolicyFindings(runtime);
  if (!observed || typeof observed !== 'object' || Array.isArray(observed)) findings.push('runtime execution evidence missing');
  else {
    if (observed.nodeVersion !== runtime?.nodeVersion) findings.push('executing Node version differs from runtime policy');
    if (observed.nodeSha256 !== runtime?.nodeSha256) findings.push('executing Node hash differs from runtime policy');
    if (observed.bindTarget !== runtime?.bindTarget || observed.boundTargetSha256 !== runtime?.nodeSha256) findings.push('namespace Node binding differs from runtime policy');
  }
  return { ok: findings.length === 0, findings };
}

export function verifyReleaseProof(receipt, { key, expectedSha, policy, now = Date.now() } = {}) {
  const findings = [];
  if (!receipt || typeof receipt !== 'object') return { ok: false, findings: ['receipt missing'] };
  if (!/^[a-f0-9]{40}$/.test(receipt.source?.sha || '')) findings.push('source SHA is malformed');
  if (expectedSha && receipt.source?.sha !== expectedSha) findings.push(`source SHA ${receipt.source?.sha || 'missing'} != ${expectedSha}`);
  if (!/^[a-f0-9]{64}$/.test(receipt.source?.archiveSha256 || '')) findings.push('archive SHA-256 is malformed');
  if (receipt.outcome !== 'verified') findings.push(`outcome is ${receipt.outcome || 'missing'}`);
  if (receipt.execution?.lane !== policy?.lane) findings.push('lane does not match policy');
  if (receipt.execution?.network !== policy?.isolation?.network) findings.push('network isolation is not proved');
  if (receipt.execution?.tempDirectory !== 'sha-bound-run-directory') findings.push('temporary writes are not confined to the SHA-bound run directory');
  if (receipt.execution?.noNewPrivileges !== true) findings.push('NoNewPrivileges is not proved');
  if (receipt.execution?.protectSystem !== 'strict') findings.push('ProtectSystem=strict is not proved');
  if (policy?.runtime !== undefined) findings.push(...verifyProofRuntime(receipt.execution?.runtime, policy.runtime).findings);
  const assertions = Number(receipt.tests?.assertionsPassed || 0);
  if (assertions < Number(policy?.minimumAssertions || 0)) findings.push(`only ${assertions}/${policy?.minimumAssertions || 0} required assertions passed`);
  if (Number(receipt.tests?.filesPassed || 0) !== Number(policy?.tests?.length || 0)) findings.push('not every required proof file passed');
  if (policy?.schedule !== undefined) {
    const rows = receipt.tests?.results;
    if (!Array.isArray(policy.tests) || !validProofRows(rows, policy.tests)) {
      findings.push('signed proof rows do not match the declared proof files and counts');
    } else {
      const { ok, ...totals } = summarizeProofRows(policy.tests, rows, policy.minimumAssertions);
      if (!ok || !Object.entries(totals).every(([key, value]) => receipt.tests[key] === value)) findings.push('signed proof totals disagree with per-file results');
      try {
        if (!validProofSchedule(receipt.execution?.schedule, rows, policy)) findings.push('signed proof scheduling evidence is missing or invalid');
      } catch (error) {
        findings.push(error.message);
      }
    }
    if (receipt.execution?.unitExitCode !== 0) findings.push('successful unit exit is not proved');
  }
  const completed = Date.parse(receipt.completedAt || '');
  const maxAgeMs = Number(policy?.maximumAgeHours || 24) * 3_600_000;
  if (!Number.isFinite(completed)) findings.push('completion timestamp is malformed');
  else if (completed > now) findings.push('completion timestamp is in the future');
  else if (now - completed > maxAgeMs) findings.push('release proof is stale');
  if (!receipt.sig) findings.push('signature missing');
  else if (!key || signReleaseProof(receipt, key) !== receipt.sig) findings.push('signature mismatch');
  return { ok: findings.length === 0, findings };
}

export function parseAssertionSummary(output) {
  const text = String(output || '');
  // Node's TAP footer is a distinct contract. Never fall back to a fraction in
  // test diagnostics when a TAP report is incomplete or internally inconsistent.
  if (/^TAP version \d+\s*$/m.test(text) || /^# (?:tests|pass|fail|cancelled|skipped|todo)(?:\s|$)/m.test(text)) {
    const names = ['tests', 'pass', 'fail', 'cancelled', 'skipped', 'todo'];
    const counts = {};
    for (const name of names) {
      const rows = [...text.matchAll(new RegExp('^# ' + name + ' (\\d+)\\s*$', 'gm'))];
      const declared = [...text.matchAll(new RegExp('^# ' + name + '(?:[ \\t].*|)$', 'gm'))];
      if (rows.length !== 1 || declared.length !== 1) return null;
      counts[name] = Number(rows[0][1]);
      if (!Number.isSafeInteger(counts[name])) return null;
    }
    if (counts.tests < 1 || counts.tests !== counts.pass + counts.fail + counts.cancelled + counts.skipped + counts.todo) return null;
    // Nonexecuted cases remain in the total, so a skipped/todo/cancelled report
    // cannot satisfy the producer's all-assertions-passed release requirement.
    return { passed: counts.pass, total: counts.tests };
  }
  const matches = [...String(output || '').matchAll(/(?:^|\s)(\d+)\/(\d+)(?:\s|$)/g)];
  if (!matches.length) return null;
  const last = matches.at(-1);
  return { passed: Number(last[1]), total: Number(last[2]) };
}


/** Hash a declared check contract; the trusted policy comes from the owner, never the PR. */
// S436: the source archive upload had a fixed 120 s limit. At 205 MB that needs a steady
// 1.7 MB/s uplink, and a slower line was refused before any test ran. The limit now grows with
// the archive: it assumes no better than 256 KiB/s, never drops under two minutes, and stops at
// thirty. A size that cannot be read gets the ceiling, not the floor.
export const UPLOAD_FLOOR_MS = 120_000;
export const UPLOAD_CEILING_MS = 1_800_000;
export const UPLOAD_MIN_BYTES_PER_SECOND = 256 * 1024;
export function uploadTimeoutMs(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return UPLOAD_CEILING_MS;
  const needed = Math.ceil(bytes / UPLOAD_MIN_BYTES_PER_SECOND) * 1000;
  return Math.min(UPLOAD_CEILING_MS, Math.max(UPLOAD_FLOOR_MS, needed));
}

export function proofHash(value) {
  return crypto.createHash('sha256').update(typeof value === 'string' ? value : canonical(value)).digest('hex');
}

/** Shared dependency/routine delivery court. Missing or unrun checks cannot prove delivery. */
export function verifyDeliveryProof(receipt, { key, expected, policy, now = Date.now() } = {}) {
  const findings = [];
  if (!receipt || typeof receipt !== 'object') return { ok: false, findings: ['delivery proof missing'] };
  if (!policy || !Array.isArray(policy.requiredChecks) || !policy.requiredChecks.length || !policy.owner || !policy.repo) {
    return { ok: false, findings: ['owner required-check contract missing'] };
  }
  if (new Set(policy.requiredChecks.map(c=>c.id)).size !== policy.requiredChecks.length || policy.requiredChecks.some(c=>!c.id || !Array.isArray(c.argv) || !c.argv.length || c.argv.some(a=>typeof a!=='string'))) findings.push('required-check contract is malformed');
  if (receipt.schemaVersion !== 'delivery-proof/v1') findings.push('unsupported delivery proof schema');
  if (receipt.kind !== expected?.kind || receipt.repo !== expected?.repo || receipt.repo !== policy.repo) findings.push('proof action/repository scope mismatch');
  if (!/^[a-f0-9]{40}$/.test(expected?.sha || '') || receipt.source?.sha !== expected.sha) findings.push('proof does not bind the exact current commit');
  if (!/^[a-f0-9]{40}$/.test(receipt.source?.tree || '')) findings.push('source tree identity missing');
  if (expected?.tree && receipt.source?.tree !== expected.tree) findings.push('source tree does not match current commit');
  if (receipt.policySha256 !== proofHash(policy)) findings.push('required-check contract changed');
  const completed = Date.parse(receipt.completedAt || '');
  const maxAgeMs = (policy.maximumAgeHours || 24) * 3600000;
  if (!Number.isFinite(completed) || completed > now || now - completed > maxAgeMs) findings.push('proof is stale or has invalid chronology');
  if (receipt.outcome !== 'verified') findings.push('delivery was not verified');
  const checks = Array.isArray(receipt.checks) ? receipt.checks : [];
  for (const required of policy.requiredChecks) {
    const matches = checks.filter(c => c.id === required.id);
    if (matches.length !== 1) { findings.push('required check missing or duplicated: ' + required.id); continue; }
    const check = matches[0], start = Date.parse(check.startedAt || ''), end = Date.parse(check.completedAt || '');
    if (canonical(check.argv) !== canonical(required.argv) || check.sourceSha !== expected?.sha || check.tree !== receipt.source?.tree) findings.push('check command/source mismatch: ' + required.id);
    if (check.outcome !== 'passed' || check.exitCode !== 0 || check.executed !== true) findings.push('required check did not pass: ' + required.id);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || end > completed || now - end > maxAgeMs) findings.push('check chronology invalid: ' + required.id);
    if (!/^[a-f0-9]{64}$/.test(check.outputSha256 || '')) findings.push('check output evidence missing: ' + required.id);
  }
  if (receipt.owner?.slug !== policy.owner || receipt.owner?.sourceSha !== expected?.sha || receipt.owner?.acknowledged !== true || !receipt.owner?.reference) findings.push('owner acknowledgement missing or out of scope');
  if (expected?.kind === 'dependency-remediation') {
    if (expected.pr !== undefined && receipt.request?.pr !== expected.pr) findings.push('dependency request mismatch');
    if (!/^[a-f0-9]{64}$/.test(expected.diffSha256 || '') || receipt.dependency?.diffSha256 !== expected.diffSha256) findings.push('dependency diff mismatch');
    const locks = expected.lockfiles;
    if (!locks || !Object.keys(locks).length || Object.values(locks).some(hash => !/^[a-f0-9]{64}$/.test(hash)) || canonical(receipt.dependency?.lockfiles) !== canonical(locks)) findings.push('lockfile evidence mismatch');
    const trust = receipt.dependency?.trust;
    if (trust?.verdict !== 'allow' || !/^[a-f0-9]{64}$/.test(trust?.evidenceSha256 || '') || trust?.sourceSha !== expected.sha || !Array.isArray(trust?.packages) || !trust.packages.length) findings.push('package trust evidence missing');
  }
  if (!key || !receipt.sig || signReleaseProof(receipt, key) !== receipt.sig) findings.push('delivery proof signature mismatch');
  return { ok: findings.length === 0, findings };
}
