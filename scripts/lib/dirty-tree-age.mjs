// dirty-tree-age.mjs — S432 [audit #6] (Envolt 01K8FBJH7F).
//
// Write-back currency read git history only. A session that edits for days and never
// commits leaves history clean, so the check stayed green: Envolt S72 held 187 modified
// and 802 untracked files from 2026-11-24T01:40Z to 2026-11-27 with no commit, and only
// the stale lock revealed it. This measures the working tree's AGE: the count of dirty
// paths and the oldest mtime among them. Path names are never reported, only counts and
// ages, so the signal is safe to print from any repo.
//
// Receipt-class ledgers (the closeout receipt allowlist) are excluded: automation appends
// to them between sessions, and their age says nothing about abandoned work.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from './safe-spawn.mjs';
import { receiptAllowlist, classifyPostBoundaryPaths } from './closeout-finalize.mjs';
import { DIRTY_STATUS_Z_ARGS } from './shared-policies.mjs';

export const DIRTY_WARN_HOURS = 12;
export const DIRTY_CUTOFF_HOURS = 24;
/** Same staleness rule as write-session-lock: a lock older than this is a leftover. */
export const LOCK_LIVE_HOURS = 12;   // within this, a lock is a live session (no lock note in the warning)
/** A lock older than this is abandoned: it no longer blocks the cut-off (Envolt S72 left a 75h lock). */
export const LOCK_ABANDONED_HOURS = 48;

const HOUR = 3_600_000;

/**
 * Pure verdict over dirty entries.
 *
 * @param {{ entries: Array<{ path: string, mtimeMs: number|null }>|null, nowMs: number,
 *   lock?: { state: string, sessionStartMs?: number|null }, isReceiptLedger?: (p: string) => boolean }} o
 * @returns {{ state: 'clean'|'fresh'|'aged'|'cut-off'|'unmeasured', count: number, receiptsExcluded: number,
 *   unreadable: number, oldestAgeHours: number|null, liveLock: boolean, reason: string }}
 */
export function evaluateDirtyTree({ entries, nowMs, lock = { state: 'unknown' }, isReceiptLedger = () => false }) {
  if (!Array.isArray(entries)) {
    return { state: 'unmeasured', count: 0, receiptsExcluded: 0, unreadable: 0, oldestAgeHours: null, liveLock: false,
      reason: 'dirty-tree age UNMEASURED — git status could not be read' };
  }
  const work = entries.filter((e) => !isReceiptLedger(e.path));
  const receiptsExcluded = entries.length - work.length;
  const ageOf = (e) => (Number.isFinite(e.mtimeMs) ? (nowMs - e.mtimeMs) / HOUR : null);
  const ages = work.map(ageOf).filter((a) => a !== null);
  const unreadable = work.length - ages.length;
  // Only a TRACKED modification proves work was done here: an untracked file's mtime can
  // predate its arrival (cp -p, an archive extract), so it can warn but never cut off
  // (S432 review r1 #5). `tracked` absent (older callers) is read as tracked.
  const trackedAges = work.filter((e) => e.tracked !== false).map(ageOf).filter((a) => a !== null);
  const lockPresent = lock?.state === 'present';
  const lockAgeHours = lockPresent && Number.isFinite(lock.sessionStartMs) ? (nowMs - lock.sessionStartMs) / HOUR : null;
  const liveLock = lockPresent && lockAgeHours !== null && lockAgeHours <= LOCK_LIVE_HOURS;
  const base = { count: work.length, untracked: work.filter((e) => e.tracked === false).length, receiptsExcluded, unreadable, liveLock,
    lockPresent, lockAgeHours: lockAgeHours === null ? null : Number(lockAgeHours.toFixed(1)) };
  if (!work.length) return { ...base, state: 'clean', oldestAgeHours: null, reason: 'working tree has no uncommitted work' };
  const oldest = ages.length ? Math.max(...ages) : null;
  const oldestTracked = trackedAges.length ? Math.max(...trackedAges) : null;
  const oldestAgeHours = oldest === null ? null : Number(oldest.toFixed(1));
  const desc = `${work.length} uncommitted path(s) (${base.untracked} untracked), oldest ${oldestAgeHours ?? 'unknown'}h${receiptsExcluded ? ` (${receiptsExcluded} receipt ledger(s) excluded)` : ''}`;
  if (oldest === null) return { ...base, state: 'unmeasured', oldestAgeHours, reason: `dirty-tree age UNMEASURED — ${desc}: no readable mtime` };
  // The sender's rule (Envolt 01K8FBJH7F): tracked changes past 24h with NO session lock are a
  // cut-off. A lock younger than LOCK_ABANDONED_HOURS (even a long-running session's) is
  // evidence someone owns the tree, so it warns and names the lock's age instead of aborting
  // a closeout that is in progress.
  // S432 review r2 #2 — Envolt's real incident HAD a lock: a 75h-old one left by the dead
  // session. A lock older than LOCK_ABANDONED_HOURS is abandoned, not ownership, so the cut-off
  // still fires there; a merely long (>12h) session keeps its tree.
  const lockAbandoned = lockPresent && lockAgeHours !== null && lockAgeHours > LOCK_ABANDONED_HOURS;
  if (oldestTracked !== null && oldestTracked > DIRTY_CUTOFF_HOURS && (!lockPresent || lockAbandoned)) {
    return { ...base, state: 'cut-off', oldestAgeHours,
      reason: `UNCOMMITTED WORK — cut off: ${desc}, tracked changes past ${DIRTY_CUTOFF_HOURS}h with ${lockAbandoned ? `an abandoned session lock (${base.lockAgeHours}h old)` : 'no session lock'}. Inspect with git status, then commit or stash it; never discard it unread.` };
  }
  const lockNote = lockPresent && !liveLock ? ` · session lock is ${base.lockAgeHours ?? 'of unknown age'}h old — confirm the owning session is alive` : '';
  if (oldest > DIRTY_WARN_HOURS) return { ...base, state: 'aged', oldestAgeHours, reason: `uncommitted work is aging: ${desc} (warn past ${DIRTY_WARN_HOURS}h)${lockNote}` };
  return { ...base, state: 'fresh', oldestAgeHours, reason: `${desc} — in flight` };
}

/** NUL-separated porcelain → [{ path, code }] (renames: the new path). Pure. */
export function parsePorcelainZEntries(text) {
  const parts = String(text || '').split('\0');
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    const rec = parts[i];
    if (rec.length < 4) continue;
    const code = rec.slice(0, 2);
    out.push({ path: rec.slice(3), code });
    if (code[0] === 'R' || code[0] === 'C') i += 1; // the source path follows a rename/copy
  }
  return out;
}

/** NUL-separated porcelain → paths. Pure. */
export function parsePorcelainZ(text) {
  return parsePorcelainZEntries(text).map((e) => e.path);
}

/** Dirty entries with mtimes, or null when git cannot answer. A deleted path has no mtime. */
export function readDirtyEntries(root, { spawn = spawnSync, stat = fs.statSync } = {}) {
  const r = spawn('git', [...DIRTY_STATUS_Z_ARGS], { cwd: root, encoding: 'utf8', windowsHide: true, maxBuffer: 256 * 1024 * 1024 });
  if (!r || r.status !== 0) return null;
  return parsePorcelainZEntries(r.stdout).map(({ path: p, code }) => {
    let mtimeMs = null;
    try { mtimeMs = stat(path.join(root, p)).mtimeMs; } catch { /* deleted: no mtime */ }
    return { path: p, mtimeMs, tracked: code !== '??' };
  });
}

/** The closeout receipt allowlist as a predicate (derived ledgers included when readable). */
export function receiptPredicate(root) {
  const readFile = (rel) => { try { return fs.readFileSync(path.join(root, rel), 'utf8'); } catch { return null; } };
  const allow = receiptAllowlist(readFile);
  return (p) => classifyPostBoundaryPaths([p], allow).allowed.length > 0;
}
