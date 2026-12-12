import { failureCause } from './spawn-failure-cause.mjs';
import { rotationLedgerSpecs, ARCHIVE_INDEX_NAME } from './rotate-ledger.mjs';
// closeout-finalize.mjs — S239 audit #2 · atomic closeout finalization
//
// THE DEFECT (verified from S238's own git history)
//   closeout-autopilot commits at Step 6 and pushes at Step 7, but Steps 7b–8
//   keep performing durable TRACKED writes afterwards: cross-repo sync, Ark
//   broadcast, session event, Obelisk receipts, skill-outcome cargo, and the
//   secret-scan access ledger. So the run reports "clean / pushed" while its own
//   side effects are still dirtying the tree. S238 needed two manual cleanup
//   commits to converge:
//     1d06ee90  PENDING_PROPAGATION.json · ark/log · events.ndjson · obelisk-receipts
//     4c9a7963  ACCESS_LEDGER.ndjson
//
// THE CONTRACT
//   A finalization transaction runs AFTER every closeout side effect and BEFORE
//   the lock clears, so "clean", "pushed", and "session-closed" describe one
//   remote state. It commits AT MOST ONCE, and it does not sweep blindly:
//   post-boundary paths must be a KNOWN receipt class. An unexpected path is a
//   real signal -- a side effect nobody declared -- so it is REJECTED and
//   surfaced rather than silently swept into a chore commit. Sweeping unknown
//   paths is how a closeout would launder an accidental write into "clean".
//
// Pure + git-free by design: every decision function takes plain data so the
// integration fixture can prove the boundary without a live repo.

/**
 * Post-boundary write classes we consciously expect, each traced to the step
 * that produces it. Anything not listed is rejected, not swept.
 *
 * S333 [audit #2] — THIS LIST IS NO LONGER THE WHOLE ANSWER, and the comments
 * below record why. It was grown one specimen per session: S305 found two, S321
 * found one ("the receipt was on no list at all"), S324 found "the THIRD
 * unlisted receipt ledger in four sessions", and S333's /start was STOPPED by
 * the fourth and fifth. Every session patched the instance it tripped over and
 * none asked how many more there were. Measured at S333: this hand-written list
 * covered 8 of the 41 ledgers in the ledger census, leaving 33 unlisted /start
 * landmines -- while `portfolio/ops/ACTION_BOUND_RECEIPTS.json`, walked by
 * check-action-bound-receipts.mjs, already held the complete census and already
 * reported the two offenders as UNREGISTERED. Two lists described one set of
 * files, disagreed by 33 entries, and neither read the other.
 *
 * The ndjson half is now DERIVED from that registry (see receiptAllowlist()).
 * Registering a ledger there is already an explicit claim by its author that the
 * file is a receipt surface -- so deriving from it launders nothing, and a new
 * ledger can no longer be born unlisted. The literal entries below remain the
 * source of truth for the NON-ledger receipt paths (a status stamp, a compiled
 * surface, an emitted cargo file), which no census walks.
 */
export const RECEIPT_ALLOWLIST = [
  { pattern: /^portfolio\/ACCESS_LEDGER\.ndjson$/,          why: 'secret-scan access receipt (Step 4/finalize scan)' },
  { pattern: /^portfolio\/PENDING_PROPAGATION\.json$/,      why: 'Step 7b cross-repo sync queue' },
  { pattern: /^portfolio\/events\.ndjson$/,                 why: 'session-closed event (Step 7c)' },
  { pattern: /^portfolio\/ops\/obelisk-receipts\.ndjson$/,  why: 'Obelisk capability receipts' },
  { pattern: /^portfolio\/ark\/log\/[\d-]+\.ndjson$/,       why: 'Ark broadcast log (Step 7c2 / Step 8 cargo)' },
  { pattern: /^portfolio\/ark\/outbox\/.+\.json$/,          why: 'Ark cargo emitted at closeout' },
  { pattern: /^portfolio\/ark\/DRAIN_OPPORTUNITY\.ndjson$/, why: 'Ark drain telemetry' },
  { pattern: /^portfolio\/ark\/LIFECYCLE\.ndjson$/,         why: 'Ark v2 lifecycle ledger (drain records received — S362)' },
  { pattern: /^portfolio\/compiled\/.+\.json$/,             why: 'compiled derived surface refresh' },
  { pattern: /^context\/PROJECT_STATUS\.json$/,             why: 'lastUpdated stamp (Step 3)' },
  // S305 — found by check-tree-residue on its first live read: the closeout appends these two AFTER its
  // finalize commit and the allowlist did not name them, so the closeout's own residue read as substantive.
  { pattern: /^portfolio\/BLOCKER_DISCIPLINE_LOG\.ndjson$/, why: 'blocker-discipline evidence appended by enforce-blocker-discipline at closeout' },
  { pattern: /^portfolio\/CLOSEOUT_AUTOPILOT_RECEIPTS\.ndjson$/, why: 'closeout-autopilot run receipt (written when the run ends, after its own commit)' },
  // S321 [audit #2] — the propagation drain writes TWO files: it removes the drained
  // entry from PENDING_PROPAGATION.json (allowlisted above) and appends this receipt
  // proving it ran. The receipt was on no list at all, so the drain's own evidence
  // read as prior-session WIP and helped STOP the S321 /start.
  { pattern: /^portfolio\/ops\/propagation-drain-receipts\.ndjson$/, why: 'propagation queue drain receipt (drain-propagation-queue)' },
  // Same class, found by the same live read: an append-only ledger the DOCTOR writes
  // on every run, and no ceremony owns. Nothing that appends a receipt outside the
  // closeout was on this list, which is why the list kept coming up one short.
  { pattern: /^portfolio\/ops\/probe-execution-health\.ndjson$/, why: 'per-run doctor probe execution receipt (run-doctor)' },
  // S324 — the THIRD unlisted receipt ledger in four sessions (after propagation-drain
  // and probe-execution-health). Written by rescore-ignis alongside its registry write.
  // The registry itself stays substantive on purpose: a score-only edit and a real
  // content edit look identical in a diff, and allowlisting the source of truth to
  // silence its receipt is exactly the laundering this module exists to prevent.
  { pattern: /^portfolio\/ops\/registry-mutations\.ndjson$/, why: 'registry mutation receipt (rescore-ignis and other registry writers)' },
  // S410 [audit #2] — what a rotation of a REGISTERED ledger writes: one gzipped head per
  // rotation and one append-only index row. Derived from the rotation registry and
  // anchored to each ledger's exact archive name, so registering a ledger is the only way
  // to widen it. NOTE (review r1 #5): this list is path-only, and the hot ledgers are
  // already literal/derived entries, so a post-boundary rotation IS committed by finalize
  // on path alone (as any receipt edit was before S410). The exact archive + hot ⊇
  // committed proof is enforced where it gates a session: tree-residue / start-sync.
  ...rotationArchiveReceiptPatterns(),
];

function rotationArchiveReceiptPatterns() {
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const out = [];
  const dirs = new Set();
  for (const spec of rotationLedgerSpecs()) {
    const base = esc(spec.ledger.split('/').pop());
    out.push({ pattern: new RegExp(`^${esc(spec.archiveDir)}/${base}\\.\\d{4}-\\d{2}-\\d{2}(?:\\.\\d+)?\\.gz$`), why: `rotation archive of registered ledger '${spec.id}' (rotate-ledger)` });
    dirs.add(spec.archiveDir);
  }
  for (const d of dirs) out.push({ pattern: new RegExp(`^${esc(d)}/${esc(ARCHIVE_INDEX_NAME)}$`), why: 'rotation archive index (rotate-ledger, append-only)' });
  return out;
}

/** Normalize a git-reported path to the allowlist's forward-slash form. */
export function normalizePath(p) {
  return String(p).trim().replace(/\\/g, '/').replace(/^\.\//, '');
}

/** Registry of declared receipt ledgers — the census half of the allowlist (S333). */
export const RECEIPT_REGISTRY_PATH = 'portfolio/ops/ACTION_BOUND_RECEIPTS.json';

/** Escape a literal path so it can anchor an exact-match RegExp. */
function literalPathPattern(p) {
  return new RegExp(`^${normalizePath(p).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
}

/**
 * Receipt-ledger entries derived from the action-bound registry.
 *
 * Every `surfaces[].ledger` is, by the act of registering it, declared to be a
 * receipt surface by its author. That declaration is exactly the fact this
 * allowlist needs, so it is read rather than re-typed. Ledgers are matched as
 * exact literal paths -- never as a directory glob -- so widening the registry
 * can never widen this allowlist beyond the specific files someone declared.
 *
 * A missing/unreadable/malformed registry yields [] and the caller falls back to
 * the literal list. That is the honest degradation: fewer paths are recognised
 * as receipts, so an unknown write is REJECTED and surfaced. It never fails open.
 */
export function derivedReceiptLedgers(readFile) {
  let registry;
  try {
    registry = JSON.parse(readFile(RECEIPT_REGISTRY_PATH));
  } catch {
    return [];
  }
  const out = [];
  if (!Array.isArray(registry?.surfaces)) return out;
  for (const surface of registry.surfaces) {
    if (!surface?.ledger || typeof surface.ledger !== 'string') continue;
    out.push({
      pattern: literalPathPattern(surface.ledger),
      why: `declared receipt ledger '${surface.id}' (${surface.kind}) — ${RECEIPT_REGISTRY_PATH}`,
      derived: true,
      ledger: normalizePath(surface.ledger),
    });
  }
  return out;
}

/**
 * The effective allowlist: hand-authored non-ledger classes + declared ledgers.
 * Callers that already hold a registry-free fixture may keep passing an explicit
 * allowlist; this is the default resolution for anything reading a real repo.
 */
export function receiptAllowlist(readFile) {
  if (typeof readFile !== 'function') return RECEIPT_ALLOWLIST;
  return [...RECEIPT_ALLOWLIST, ...derivedReceiptLedgers(readFile)];
}

/**
 * Split post-boundary dirty paths into allowed receipts vs unexpected writes.
 * @param {string[]} paths dirty tracked paths (git status porcelain, path only)
 * @returns {{allowed: {path:string, why:string}[], rejected: string[]}}
 */
export function classifyPostBoundaryPaths(paths, allowlist = RECEIPT_ALLOWLIST, protectedPaths = []) {
  const protectedSet = new Set(protectedPaths.map(normalizePath));
  const allowed = [];
  const rejected = [];
  for (const raw of paths) {
    const path = normalizePath(raw);
    if (!path) continue;
    const hit = protectedSet.has(path) ? null : allowlist.find((e) => e.pattern.test(path));
    if (hit) allowed.push({ path, why: hit.why });
    else rejected.push(path);
  }
  return { allowed, rejected };
}

/**
 * Collapse duplicate same-scope scan receipts WITHIN THE PENDING TAIL ONLY.
 *
 * Why the tail only: ACCESS_LEDGER is an append-only ledger. Receipts carry
 * {type:"scan", scope, ts} and no session id, so collapsing by scope across the
 * whole file would silently erase every prior session's scan history and break
 * append-only discipline. `committedCount` is the line count at HEAD; only lines
 * after it belong to this closeout and may be collapsed. History is immutable.
 *
 * Why collapse at all: one closeout scans repeatedly (Step 4, then the finalize
 * re-scan), appending a near-identical receipt each time. Left alone, the
 * finalizer's own scan re-dirties the tree it just cleaned and never converges.
 * Keeping the LAST receipt per scope in the tail makes the window idempotent.
 *
 * @param {string[]} lines raw NDJSON lines (whole file)
 * @param {number} committedCount lines present in the HEAD version
 * @returns {{kept: string[], removed: number}}
 */
export function dedupeScanReceipts(lines, committedCount = 0) {
  const head = lines.slice(0, committedCount);   // immutable history
  const tail = lines.slice(committedCount);      // this closeout's appends

  const lastIndexByScope = new Map();
  const parsed = tail.map((line, i) => {
    const text = String(line);
    if (!text.trim()) return { i, text, scope: null };
    let obj = null;
    try { obj = JSON.parse(text); } catch { return { i, text, scope: null }; }
    // Only scan receipts collapse; any other ledger entry is distinct history.
    if (!obj || obj.type !== 'scan') return { i, text, scope: null };
    const scope = String(obj.scope ?? '?');
    lastIndexByScope.set(scope, i);
    return { i, text, scope };
  });

  const keptTail = [];
  let removed = 0;
  for (const row of parsed) {
    if (row.scope === null) { keptTail.push(row.text); continue; }
    if (lastIndexByScope.get(row.scope) === row.i) keptTail.push(row.text);
    else removed++;
  }
  return { kept: [...head, ...keptTail], removed };
}

/**
 * Decide the single finalize action from observed post-boundary state.
 * @param {{dirty: string[], dry?: boolean, allowlist?: any[]}} input
 * @returns {{shouldCommit: boolean, allowed: object[], rejected: string[],
 *            reason: string, message: string|null}}
 */
export function planFinalize({ dirty = [], dry = false, allowlist = RECEIPT_ALLOWLIST, protectedPaths = [] } = {}) {
  const { allowed, rejected } = classifyPostBoundaryPaths(dirty, allowlist, protectedPaths);

  if (rejected.length) {
    // Refuse to launder an undeclared write into a receipt commit.
    return {
      shouldCommit: false,
      allowed,
      rejected,
      reason: 'unexpected-post-boundary-paths',
      message: null,
    };
  }
  if (!allowed.length) {
    return { shouldCommit: false, allowed, rejected, reason: 'already-clean', message: null };
  }
  if (dry) {
    return { shouldCommit: false, allowed, rejected, reason: 'dry-run', message: null };
  }
  return {
    shouldCommit: true,
    allowed,
    rejected,
    reason: 'receipts-pending',
    message: buildFinalizeMessage(allowed),
  };
}

/** Deterministic message: same receipt set -> same text (no timestamps/ordering noise). */
export function buildFinalizeMessage(allowed) {
  const paths = [...new Set(allowed.map((a) => a.path))].sort();
  const body = paths.map((p) => `- ${p}`).join('\n');
  return `chore(closeout): finalize session receipts\n\n` +
    `Bounded finalization transaction (S239 audit #2): the durable side effects\n` +
    `emitted after the primary closeout push, committed once so that clean,\n` +
    `pushed, and session-closed describe the same remote state.\n\n${body}\n`;
}
/**
 * Drive receipt finalization to a bounded fixed point. Git and receipt producers
 * are callbacks so the convergence contract is deterministic and testable.
 */
export async function convergeCloseout({
  observeDirty,
  settle = async () => {},
  stage,
  commit,
  push,
  skipPush = false,
  dry = false,
  maxPasses = 3,
  allowlist = RECEIPT_ALLOWLIST,
  protectedPaths = [],
} = {}) {
  if (typeof observeDirty !== 'function') throw new TypeError('observeDirty callback required');
  const passes = [];
  for (let pass = 1; pass <= maxPasses; pass++) {
    await settle(pass);
    const dirty = await observeDirty();
    const plan = planFinalize({ dirty, dry, allowlist, protectedPaths });
    passes.push({ pass, dirty: [...dirty], reason: plan.reason, allowed: plan.allowed.map((row) => row.path), rejected: plan.rejected });
    if (plan.rejected.length) return { ok: false, converged: false, reason: plan.reason, passes, residue: plan.rejected };
    if (plan.reason === 'already-clean') return { ok: true, converged: true, reason: 'quiescent', passes, residue: [] };
    if (plan.reason === 'dry-run') return { ok: true, converged: false, reason: 'dry-run', passes, residue: plan.allowed.map((row) => row.path) };
    await stage(plan.allowed.map((row) => row.path), pass);
    const committed = await commit(plan.message, pass);
    if (!commandSucceeded(committed)) return { ok: false, converged: false, reason: 'commit-failed', failure: commandFailure(committed), passes, residue: await observeDirty() };
    if (!skipPush) {
      const pushed = await push(pass);
      if (!commandSucceeded(pushed)) return { ok: false, converged: false, reason: 'push-failed', failure: commandFailure(pushed), passes, residue: await observeDirty() };
    }
  }
  await settle(maxPasses + 1);
  const residue = await observeDirty();
  return { ok: residue.length === 0, converged: residue.length === 0, reason: residue.length ? 'pass-cap-exhausted' : 'quiescent-at-cap', passes, residue };
}

// Preserve boolean callers while requiring a genuine successful process result.
function commandSucceeded(result) {
  return result === true || (result !== null && typeof result === 'object'
    && result.code === 0 && !result.signal && !result.errorCode && !result.errorMessage);
}

function commandFailure(result) {
  const command = result && typeof result === 'object' ? result : null;
  return { cause: failureCause(command), command };
}

/** Redact raw command fields before JSON can escape a credential's characters. */
export function redactFinalizeCommand(result, redactText) {
  if (typeof redactText !== 'function') throw new TypeError('redactText callback required');
  if (result === true || result === false || result == null) return result;
  const command = {};
  for (const field of ['code', 'signal', 'errorCode', 'errorMessage', 'out', 'err']) {
    const value = result[field];
    if (value !== undefined) command[field] = typeof value === 'string' ? redactText(value) : value;
  }
  return command;
}

/** Fail the process at natural exit while allowing the caller's cleanup to finish. */
export function recordFinalizationFailure(result, {
  receipt, warnings, redactText, processState = process,
}) {
  processState.exitCode = processState.exitCode || 1;
  const residue = (result.residue || []).map((value) => redactText(String(value)));
  const command = result.failure?.command ? redactFinalizeCommand(result.failure.command, redactText) : null;
  const cause = redactText(result.failure?.cause || residue.join(', ') || 'no file residue; finalization did not converge');
  const diagnostic = {
    step: 'closeout-finalization', reason: result.reason,
    failure: { cause, command }, residue,
  };
  receipt.diagnostic(diagnostic);
  warnings.push(`closeout finalization ${result.reason}: ${cause}`);
  return diagnostic;
}

// Explicit staged scope keeps pre-existing unrelated work outside finalization.
export function preservedUnstagedPaths(dirty, staged) {
  const selected = new Set(staged.map(normalizePath));
  return [...new Set(dirty.map(normalizePath))].filter(p => !selected.has(p));
}
// Pre-commit residue is outside a staged-scope closeout, including generated
// outputs the caller did not stage. A matching blob preserves it without
// claiming which process wrote it. A subsequent change must be classified.
export function scopeFinalizationResidue(boundary, current) {
  if (!(boundary instanceof Map) || !(current instanceof Map)) {
    throw new Error('Cannot verify scoped closeout residue at the primary commit boundary');
  }
  const dirty = [];
  const preserved = [];
  for (const [path, blob] of current) {
    (boundary.get(path) === blob ? preserved : dirty).push(path);
  }
  return { dirty, preserved };
}
