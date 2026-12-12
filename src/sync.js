/**
 * PromoGrind — Cloud Sync
 *
 * Wraps localStorage with Supabase-backed persistence.
 * - Authenticated users: data syncs to promogrind_data table (cross-device)
 * - Unauthenticated / Supabase unavailable: falls back to localStorage only
 *
 * Usage (drop-in replacement for storage.js):
 *   import { loadData, saveData } from './sync.js';
 */

import { supabase } from './auth.js';
import { recordTrustReceipt } from './lib/trustReceipts.js';
import { _appendWorkflowHistory, _loadRemoteEntityData, buildWorkflowMirrors } from './lib/sync-workflows.js';
import { normalizeWorkflowEntry, resolveWorkflowStatusConflict, retainWorkflowInbox } from './promograph/index.js';
import { getQueueDepthSync, loadQueue as _queueLoad, saveQueue as _queueSave } from './lib/sync-queue.js';
import { quarantineLedgerData } from './lib/ledgerEvidence.js';
import { conflictingSettlement, reconcileSettlementLedger, settlementEdits, settlementRevision } from './lib/betSettlement.js';
import { recordProjectActivation } from './lib/projectActivation.js';
import { createImportEntityId } from './lib/entityId.js';

const LOCAL_KEY = 'promo_engine_v3';
const ACCOUNT_KEY_PREFIX = 'promo_engine_v3_account:';
let queuedOperation = Promise.resolve();

function withinSyncQueue(operation) {
  const run = () => globalThis.navigator?.locks?.request
    ? navigator.locks.request('promogrind-workspace-sync', operation)
    : operation();
  const next = queuedOperation.then(run);
  queuedOperation = next.catch(() => {});
  return next;
}
const MERGED_COLLECTION_KINDS = Object.freeze({
  ledger: 'ledger',
  bets: 'bet',
  workflowInbox: 'workflow',
  resultFeedback: 'workflow',
  workflowHistory: 'history',
  journal: 'journal',
  oddsCompare: 'oddsCompare',
  promoValueHistory: 'promoValueHistory',
});
const TOMBSTONE_RETENTION_MS = 180 * 24 * 60 * 60 * 1000;
const ENTITY_KEYS = [
  'ledger',
  'bets',
  'resultFeedback',
  'workflowInbox',
  'workflowHistory',
  'done',
  'bookExpiry',
  'promoValueHistory',
  'journal',
  'oddsCompare',
];

// ── Load ──────────────────────────────────────────────────────────────────────
// Returns the most up-to-date data: remote if newer, local otherwise.
// A device-only workspace is imported only by an explicit account action.
async function currentUserId() {
  try {
    const { data, error } = await supabase.auth.getSession();
    return error ? undefined : data?.session?.user?.id ?? null;
  } catch { return undefined; }
}

export async function loadData(expectedUserId, { strict = false } = {}) {
  const userId = expectedUserId === undefined ? await currentUserId() : expectedUserId;
  const local = readLocalWorkspace(userId ?? null);
  if (!userId) return local;

  try {
    if (await currentUserId() !== userId) return local;
    const { row } = await _readRemoteWorkspace(userId, strict);
    if (!row || await currentUserId() !== userId) return local;
    return await withinSyncQueue(() => {
      const merged = _mergeEntityAware(readLocalWorkspace(userId), row);
      _saveLocal(userId, merged);
      return merged;
    });

  } catch (error) {
    if (strict) throw error;
    return local; // any Supabase error → fall back to local
  }
}

async function _readRemoteWorkspace(userId, strict = false) {
  const response = await supabase.from('promogrind_data').select('ledger, tracker, updated_at').eq('user_id', userId).maybeSingle();
  if (response.error) throw response.error;
  const revision = response.data?.updated_at ?? null;
  if (response.data?.tracker?._compat?.snapshotVersion === 1) return { revision, row: response.data };

  const entityData = await _loadRemoteEntityData(userId, { strict });
  const row = response.data ?? (Object.keys(entityData).length ? {
    ledger: [], tracker: {},
    updated_at: new Date(Math.max(0, ...Object.values(entityData._entities ?? {}).filter(Number.isFinite))).toISOString(),
  } : null);
  if (!row) return { revision, row };

  const tracker = _stripTrackerCompat(row.tracker);
  return { revision, row: {
    ...row,
    ledger: Array.isArray(entityData.ledger) ? entityData.ledger : row.ledger,
    tracker: { ...tracker, ...entityData, _entities: { ...tracker._entities, ...entityData._entities } },
  } };
}

// ── Save ──────────────────────────────────────────────────────────────────────
// Keeps changes in the owner cache before attempting the cloud transaction.

export async function saveData(data, expectedUserId, viewedData, { trackerImport } = {}) {
  const actualUserId = expectedUserId === null ? null : await currentUserId();
  const userId = expectedUserId === undefined ? actualUserId ?? null : expectedUserId;
  if (userId && actualUserId !== undefined && actualUserId !== userId) throw new Error('Account changed before the workspace save');
  return withinSyncQueue(async () => {
    const latest = readLocalWorkspace(userId);
    if (trackerImport) {
      if (!userId) {
        const result = _insertTrackerBets(latest, trackerImport);
        if (result.importedBets) localStorage.setItem(localKey(null), JSON.stringify(result.data));
        return { ...result, cloud: false };
      }
      // An account import must recheck the live collection on every retry.
      // Do not queue a full snapshot that could later revive a deleted bet.
      const result = await _saveRemote(userId, latest, new Map(), trackerImport);
      _saveLocal(userId, result.data);
      if (result.importedBets) void recordProjectActivation(userId, 'first_cloud_save');
      return { ...result, cloud: true };
    }
    const previous = viewedData ?? latest;
    const edits = settlementEdits(previous.bets, data.bets);
    if (conflictingSettlement(edits, latest.bets)) throw new Error('This settlement changed in another session.');
    const now = Math.max(Date.now(), _numericTimestamp(latest._updated) + 1);
    const stamped = _stampData(data, previous, now);
    const saved = viewedData && Object.keys(latest).length ? _mergeWithDeviceCache(stamped, previous, latest, edits) : stamped;
    if (!userId || !edits.size) _saveLocal(userId, saved);
    if (!userId) return { cloud: false, data: saved };
    try {
      if (await currentUserId() !== userId) throw new Error('Account unavailable for cloud sync');
      const { data: merged } = await _saveRemote(userId, saved, edits);
      _saveLocal(userId, merged);
      await _saveQueue((await _loadQueue()).filter((item) => item.userId !== userId));
      void recordProjectActivation(userId, 'first_cloud_save');
      recordTrustReceipt({
        type: "sync",
        title: "Cloud sync updated",
        summary: "PromoGrind saved your latest tracker, ledger, and workflow state for this account.",
        stored: ["tracker state", "ledger state", "workflow state"],
        notStored: ["sportsbook passwords", "payment card details"],
        undo: "Clear local data or contact account help for remote deletion.",
        dedupeKey: "sync:remote-save",
      });
      return { cloud: true, data: merged };
    } catch (error) {
      if (edits.size) throw error;
      await _enqueueWrite(userId, saved);
      recordTrustReceipt({
        type: "sync",
        title: "Offline sync queued",
        summary: "PromoGrind saved changes locally and queued them for cloud sync when the connection recovers.",
        stored: ["local tracker update", "offline sync queue"],
        notStored: ["new remote write yet"],
        undo: "Reconnect to flush the queue or clear local data before reconnecting.",
        dedupeKey: "sync:queued",
      });
      throw error;
    }
  });
}

// ── Internals ─────────────────────────────────────────────────────────────────

function localKey(userId) { return userId ? `${ACCOUNT_KEY_PREFIX}${userId}` : LOCAL_KEY; }

export function readLocalWorkspace(userId = null) {
  try {
    const key = localKey(userId);
    const raw = JSON.parse(localStorage.getItem(key)) || {};
    const quarantined = quarantineLedgerData(raw);
    if (quarantined.changed) localStorage.setItem(key, JSON.stringify(quarantined.data));
    return quarantined.data;
  }
  catch { return {}; }
}

function _saveLocal(userId, data) {
  try { localStorage.setItem(localKey(userId), JSON.stringify(data)); }
  catch {}
}

export function readSyncDiagnostics(userId) {
  const queueDepth = getQueueDepthSync(userId);
  const local = readLocalWorkspace(userId);
  const tombstoneCount = Object.values(_normalizeTombstones(local._tombstones))
    .reduce((sum, domain) => sum + Object.keys(domain).length, 0);
  return {
    queueDepth,
    hasPendingWrites: queueDepth > 0,
    tombstoneCount,
  };
}

export function previewDeviceWorkspaceImport(account, device = readLocalWorkspace()) {
  const additions = {};
  for (const [key, kind] of [['ledger', 'ledger'], ['bets', 'bet'], ['workflowInbox', 'workflow']]) {
    const existing = Array.isArray(account?.[key]) ? account[key] : [];
    const occupied = new Set(existing.map((row) => String(row?.id ?? '')));
    const removed = account?._tombstones?.[key] || {};
    additions[key] = [];
    (Array.isArray(device?.[key]) ? device[key] : []).forEach((row, index) => {
      if (!row || typeof row !== 'object' || Array.isArray(row)) return;
      const id = String(row.id ?? '').trim() || createImportEntityId(kind, 'device', row, index);
      if (occupied.has(id) || Object.hasOwn(removed, id)) return;
      occupied.add(id);
      additions[key].push({ ...row, id });
    });
  }
  return additions;
}

export function mergeDeviceWorkspace(account, additions = previewDeviceWorkspaceImport(account)) {
  const safe = previewDeviceWorkspaceImport(account, additions);
  return Object.fromEntries([...Object.entries(account), ...Object.entries(safe).map(([key, rows]) => [key, [...(Array.isArray(account[key]) ? account[key] : []), ...rows]])]);
}

/** Flush any queued offline writes. Safe to call on reconnect — no-ops if queue is empty. */
export async function triggerQueueFlush(expectedUserId) {
  const userId = await currentUserId();
  if (!userId || (expectedUserId !== undefined && expectedUserId !== userId)) return;
  await withinSyncQueue(() => _flushQueue(userId));
}

function _insertTrackerBets(data, rows) {
  const { bets } = previewDeviceWorkspaceImport(data, { bets: rows });
  if (!bets.length) return { data, importedBets: 0 };
  const now = Math.max(Date.now(), _numericTimestamp(data._updated) + 1);
  const next = _stampData({ ...data, bets: [...bets, ...(data.bets ?? [])] }, data, now);
  return { data: next, importedBets: bets.length };
}

async function _saveRemote(userId, data, edits = new Map(), trackerImport) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const { revision, row } = await _readRemoteWorkspace(userId, true);
    if (await currentUserId() !== userId) throw new Error('Account changed during workspace sync');
    if (conflictingSettlement(edits, row?.tracker?.bets)) {
      if (row) _saveLocal(userId, _mergeEntityAware(readLocalWorkspace(userId), row));
      throw new Error('This settlement changed in another session.');
    }
    let merged = row ? _mergeEntityAware(data, row, edits) : data;
    let importedBets;
    if (trackerImport) {
      // Check the source snapshots as well as the merged view, which may prune
      // converged tombstones as part of ordinary sync.
      const local = previewDeviceWorkspaceImport(data, { bets: trackerImport });
      const remote = previewDeviceWorkspaceImport(row?.tracker, local);
      const result = _insertTrackerBets(merged, remote.bets);
      if (!result.importedBets) return result;
      ({ data: merged, importedBets } = result);
    }
    const { ledger = [], _updated, ...tracker } = merged;
    const { workflows, history } = buildWorkflowMirrors(merged);
    const result = await supabase.rpc('save_promogrind_workspace', {
      p_account: userId, p_expected: revision, p_ledger: ledger, p_tracker: tracker,
      p_workflows: workflows, p_history: history,
    });
    if (result.error) throw result.error;
    if (typeof result.data === 'string' && Number.isFinite(Date.parse(result.data))) {
      return { data: { ...merged, _updated: Math.max(merged._updated, Date.parse(result.data)) }, importedBets };
    }
    if (result.data !== null) throw new Error('Invalid workspace save acknowledgment');
  }
  throw new Error(trackerImport
    ? 'Another device is updating this workspace. Review the tracker and retry the import.'
    : 'Another device is updating this workspace. Changes are queued.');
}

function _stampData(data, previous, now) {
  let next = _normalizeSyncDomains(previous, { ...data, _updated: now }, now);
  for (const [domain, kind] of [['bets', 'bet'], ['ledger', 'ledger']]) {
    if (!Array.isArray(next[domain])) continue;
    const observed = _collectionKeyMap(previous, domain);
    next[domain] = next[domain].map((entry, index) => {
      const old = observed.get(_entryKey(entry, kind, index));
      if (typeof entry !== 'object' || !entry || Array.isArray(entry) || JSON.stringify(old) === JSON.stringify(entry)) return entry;
      return { ...entry, updatedAt: new Date(now).toISOString() };
    });
  }
  next.workflowHistory = _appendWorkflowHistory(previous, next, now);
  next = quarantineLedgerData(next, now).data;
  next._tombstones = _recordCollectionTombstones(previous, next, now);
  next._entities = _buildEntityMeta(previous, next, now);
  return next;
}

function _mergeWithDeviceCache(stamped, previous, latest, edits) {
  const { ledger, _updated, ...tracker } = latest;
  const merged = _mergeEntityAware(stamped, { ledger, tracker, updated_at: new Date(_numericTimestamp(_updated)).toISOString() }, edits);
  // A tab may submit an old render after another tab has changed a scalar preference.
  for (const key of Object.keys(latest)) {
    if (key.startsWith('_') || Object.hasOwn(MERGED_COLLECTION_KINDS, key)) continue;
    if (JSON.stringify(stamped[key]) === JSON.stringify(previous[key])) merged[key] = latest[key];
  }
  return merged;
}

function _buildEntityMeta(previous = {}, next = {}, now = Date.now()) {
  const previousMeta = previous._entities && typeof previous._entities === 'object' ? previous._entities : {};
  const meta = { ...previousMeta };
  for (const key of ENTITY_KEYS) {
    const prevValue = JSON.stringify(previous?.[key] ?? null);
    const nextValue = JSON.stringify(next?.[key] ?? null);
    if (prevValue !== nextValue) meta[key] = now;
  }
  return meta;
}

function _normalizeTracker(tracker) {
  return tracker && typeof tracker === 'object' && !Array.isArray(tracker) ? tracker : {};
}

function _stripTrackerCompat(tracker) {
  const normalized = _normalizeTracker(tracker);
  const { _compat, ...rest } = normalized;
  return rest;
}

function _numericTimestamp(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && /^\d+$/.test(value)) return Number(value);
  const parsed = new Date(value || 0).getTime();
  return Number.isFinite(parsed) ? parsed : 0;
}

function _normalizeTombstones(input = {}) {
  const normalized = {};
  for (const domain of Object.keys(MERGED_COLLECTION_KINDS)) {
    const source = input?.[domain];
    normalized[domain] = {};
    if (!source || typeof source !== 'object' || Array.isArray(source)) continue;
    for (const [key, value] of Object.entries(source)) {
      const timestamp = _numericTimestamp(value);
      if (key && timestamp > 0) normalized[domain][key] = timestamp;
    }
  }
  return normalized;
}

function _promoValueEntryKey(promoKey, entry = {}, index = 0) {
  return [promoKey, entry?.date || '', entry?.id || index].join('|');
}

function _collectionKeyMap(data = {}, domain) {
  const kind = MERGED_COLLECTION_KINDS[domain];
  const map = new Map();
  if (domain === 'promoValueHistory') {
    const history = data?.promoValueHistory;
    if (!history || typeof history !== 'object' || Array.isArray(history)) return map;
    for (const [promoKey, entries] of Object.entries(history)) {
      (Array.isArray(entries) ? entries : []).forEach((entry, index) => {
        map.set(_promoValueEntryKey(promoKey, entry, index), entry);
      });
    }
    return map;
  }
  (Array.isArray(data?.[domain]) ? data[domain] : []).forEach((entry, index) => {
    map.set(_entryKey(entry, kind, index), entry);
  });
  return map;
}

function _recordCollectionTombstones(previous = {}, next = {}, now = Date.now()) {
  const tombstones = _mergeTombstones(previous._tombstones, next._tombstones);
  for (const [domain, kind] of Object.entries(MERGED_COLLECTION_KINDS)) {
    const previousRows = _collectionKeyMap(previous, domain);
    const nextRows = _collectionKeyMap(next, domain);
    for (const key of previousRows.keys()) {
      if (!nextRows.has(key)) tombstones[domain][key] = now;
    }
    for (const [key, entry] of nextRows.entries()) {
      const tombstone = tombstones[domain][key] || 0;
      const entryClock = domain === 'promoValueHistory'
        ? _numericTimestamp(entry?.updatedAt || entry?.date)
        : _entryTime(entry, kind);
      if (!previousRows.has(key) || entryClock > tombstone) delete tombstones[domain][key];
    }
  }
  return tombstones;
}

function _mergeTombstones(localInput = {}, remoteInput = {}) {
  const local = _normalizeTombstones(localInput);
  const remote = _normalizeTombstones(remoteInput);
  const merged = {};
  for (const domain of Object.keys(MERGED_COLLECTION_KINDS)) {
    merged[domain] = { ...remote[domain] };
    for (const [key, timestamp] of Object.entries(local[domain])) {
      merged[domain][key] = Math.max(timestamp, merged[domain][key] || 0);
    }
  }
  return merged;
}

function _entrySurvivesTombstone(entry, kind, key, tombstones = {}) {
  const deletedAt = _numericTimestamp(tombstones[key]);
  if (!deletedAt) return true;
  return _entryTime(entry, kind) > deletedAt;
}

function _pruneConvergedTombstones(tombstones, local, remote, now = Date.now()) {
  const pruned = _normalizeTombstones(tombstones);
  for (const domain of Object.keys(MERGED_COLLECTION_KINDS)) {
    const localRows = _collectionKeyMap(local, domain);
    const remoteRows = _collectionKeyMap(remote, domain);
    for (const [key, timestamp] of Object.entries(pruned[domain])) {
      const oldEnough = now - timestamp >= TOMBSTONE_RETENTION_MS;
      if (oldEnough && !localRows.has(key) && !remoteRows.has(key)) delete pruned[domain][key];
    }
  }
  return pruned;
}

function _entryKey(entry = {}, kind, index = 0) {
  if (kind !== 'history' && entry?.id !== undefined && entry?.id !== null && entry.id !== '') return String(entry.id);
  if (kind === 'history' && entry?.eventKey) return entry.eventKey;
  const parts = kind === 'ledger'
    ? [entry?.date, entry?.book, entry?.type, entry?.profit]
    : kind === 'bet'
      ? [entry?.date, entry?.book, entry?.event || entry?.game, entry?.odds, entry?.stake]
    : kind === 'journal'
      ? [entry?.date, entry?.book, entry?.type, entry?.profit]
      : kind === 'oddsCompare'
        ? [entry?.event, JSON.stringify(entry?.odds || {})]
    : kind === 'history'
      ? [entry?.workflowId, entry?.status, entry?.eventAt]
      : [entry?.title, entry?.calculatorSlug || entry?.calculatorKey, entry?.createdAt];
  return `${parts.map((value) => value || '').join('|')}|${index}`;
}

function _entryTime(entry = {}, kind) {
  if (kind === 'ledger') return _numericTimestamp(entry?.updatedAt || entry?.date);
  if (kind === 'journal' || kind === 'bet') return _numericTimestamp(entry?.updatedAt || entry?.createdAt || entry?.date);
  if (kind === 'oddsCompare') return _numericTimestamp(entry?.updatedAt || entry?.createdAt);
  if (kind === 'history') return _numericTimestamp(entry?.eventAt);
  return Math.max(_numericTimestamp(entry?.updatedAt), _numericTimestamp(entry?.createdAt));
}

function _preferNewerEntry(existing, incoming, kind) {
  if (kind === 'workflow') {
    return resolveWorkflowStatusConflict(existing, incoming);
  }
  const existingTs = _entryTime(existing, kind);
  const incomingTs = _entryTime(incoming, kind);
  if (incomingTs > existingTs) return { ...existing, ...incoming };
  return { ...incoming, ...existing };
}

function _mergeCollection(localEntries, remoteEntries, { kind, normalize = (entry) => entry, limit = null, tombstones = {} } = {}) {
  const merged = new Map();
  const applyEntries = (entries = []) => {
    if (!Array.isArray(entries)) return;
    entries.forEach((rawEntry, index) => {
      const rawKey = _entryKey(rawEntry, kind, index);
      if (!_entrySurvivesTombstone(rawEntry, kind, rawKey, tombstones)) return;
      const entry = normalize(rawEntry);
      const key = _entryKey(entry, kind, index);
      if (key !== rawKey && !_entrySurvivesTombstone(entry, kind, key, tombstones)) return;
      const existing = merged.get(key);
      merged.set(key, existing ? _preferNewerEntry(existing, entry, kind) : entry);
    });
  };

  applyEntries(remoteEntries);
  applyEntries(localEntries);

  const values = [...merged.values()];
  return limit ? values.sort((a, b) => _entryTime(b, kind) - _entryTime(a, kind)).slice(0, limit) : values;
}

function _normalizeJournalEntries(previousEntries = [], nextEntries = [], now = Date.now()) {
  const previousById = new Map(
    (Array.isArray(previousEntries) ? previousEntries : [])
      .filter((entry) => entry?.id !== undefined && entry?.id !== null)
      .map((entry) => [String(entry.id), entry]),
  );
  const isoNow = new Date(now).toISOString();
  return (Array.isArray(nextEntries) ? nextEntries : []).map((entry, index) => {
    const previousEntry = entry?.id !== undefined && entry?.id !== null ? previousById.get(String(entry.id)) : null;
    const id = entry?.id ?? previousEntry?.id ?? `journal-${now}-${index}`;
    return {
      ...entry,
      id,
      createdAt: entry?.createdAt || previousEntry?.createdAt || isoNow,
      updatedAt: entry?.updatedAt || previousEntry?.updatedAt || isoNow,
    };
  });
}

function _normalizeOddsCompareRows(previousRows = [], nextRows = [], now = Date.now()) {
  const priorRows = Array.isArray(previousRows) ? previousRows : [];
  const isoNow = new Date(now).toISOString();
  return (Array.isArray(nextRows) ? nextRows : []).map((row, index) => {
    const previousRow = priorRows[index];
    const id = row?.id || previousRow?.id || `odds-compare-${now}-${index}`;
    const normalizedOdds = row?.odds && typeof row.odds === 'object' && !Array.isArray(row.odds) ? row.odds : {};
    const previousComparable = previousRow
      ? JSON.stringify({ event: previousRow.event || '', odds: previousRow.odds || {} })
      : null;
    const nextComparable = JSON.stringify({ event: row?.event || '', odds: normalizedOdds });
    const changed = !previousRow || previousComparable !== nextComparable;
    return {
      ...row,
      id,
      odds: normalizedOdds,
      createdAt: row?.createdAt || previousRow?.createdAt || isoNow,
      updatedAt: changed ? isoNow : (row?.updatedAt || previousRow?.updatedAt || isoNow),
    };
  });
}

function _mergePromoValueHistory(localHistory = {}, remoteHistory = {}, tombstones = {}) {
  const local = localHistory && typeof localHistory === 'object' && !Array.isArray(localHistory) ? localHistory : {};
  const remote = remoteHistory && typeof remoteHistory === 'object' && !Array.isArray(remoteHistory) ? remoteHistory : {};
  const merged = {};

  for (const key of new Set([...Object.keys(remote), ...Object.keys(local)])) {
    const values = new Map();
    const applyEntries = (entries = []) => {
      entries.forEach((entry, index) => {
        if (!entry || typeof entry !== 'object') return;
        const tombstoneKey = _promoValueEntryKey(key, entry, index);
        const deletedAt = _numericTimestamp(tombstones[tombstoneKey]);
        const entryClock = _numericTimestamp(entry.updatedAt || entry.date);
        if (deletedAt && entryClock <= deletedAt) return;
        const entryKey = entry.date || `index-${index}`;
        values.set(entryKey, entry);
      });
    };

    applyEntries(remote[key]);
    applyEntries(local[key]);

    merged[key] = [...values.values()]
      .sort((a, b) => String(a?.date || '').localeCompare(String(b?.date || '')))
      .slice(-6);
  }

  return merged;
}

function _normalizeSyncDomains(previous = {}, next = {}, now = Date.now()) {
  return {
    ...next,
    journal: _normalizeJournalEntries(previous.journal, next.journal, now),
    oddsCompare: _normalizeOddsCompareRows(previous.oddsCompare, next.oddsCompare, now),
    promoValueHistory: _mergePromoValueHistory(next.promoValueHistory, {}),
  };
}

function _mergeEntityAware(local, row, settlementEdits = new Map()) {
  const trackerData = _stripTrackerCompat(row.tracker);
  const remote = {
    ...trackerData,
    ledger: row.ledger ?? [],
    _updated: new Date(row.updated_at).getTime(),
  };
  const localMeta = local._entities && typeof local._entities === 'object' ? local._entities : {};
  const remoteMeta = trackerData._entities && typeof trackerData._entities === 'object' ? trackerData._entities : {};
  const mergedTombstones = _mergeTombstones(local._tombstones, remote._tombstones);
  const base = remote._updated >= (local._updated ?? 0) ? { ...local, ...remote } : { ...remote, ...local };
  const mergedMeta = { ...remoteMeta, ...localMeta };
  for (const key of new Set([...Object.keys(remoteMeta), ...Object.keys(localMeta)])) {
    mergedMeta[key] = Math.max(_numericTimestamp(remoteMeta[key]), _numericTimestamp(localMeta[key]));
  }

  base.ledger = _mergeCollection(local.ledger, remote.ledger, { kind: 'ledger', tombstones: mergedTombstones.ledger });
  base.bets = _mergeCollection(local.bets, remote.bets, { kind: 'bet', tombstones: mergedTombstones.bets });
  const remoteBets = _collectionKeyMap(remote, 'bets');
  const localBets = _collectionKeyMap(local, 'bets');
  base.bets = base.bets.map((bet, index) => {
    const key = _entryKey(bet, 'bet', index);
    const remoteBet = remoteBets.get(key);
    const localBet = localBets.get(key);
    if (!remoteBet || !localBet || settlementRevision(remoteBet) === settlementRevision(localBet)) return bet;
    const source = settlementEdits.has(bet.id) ? localBet : remoteBet;
    return { ...bet, status: source.status, settlement: source.settlement };
  });
  base.workflowInbox = retainWorkflowInbox(_mergeCollection(local.workflowInbox, remote.workflowInbox, { kind: 'workflow', normalize: normalizeWorkflowEntry, limit: Infinity, tombstones: mergedTombstones.workflowInbox }));
  base.resultFeedback = _mergeCollection(local.resultFeedback, remote.resultFeedback, { kind: 'workflow', normalize: normalizeWorkflowEntry, limit: 250, tombstones: mergedTombstones.resultFeedback });
  base.workflowHistory = _mergeCollection(local.workflowHistory, remote.workflowHistory, { kind: 'history', limit: 500, tombstones: mergedTombstones.workflowHistory });
  base.journal = _mergeCollection(local.journal, remote.journal, { kind: 'journal', normalize: (entry) => entry, limit: 500, tombstones: mergedTombstones.journal });
  base.oddsCompare = _mergeCollection(local.oddsCompare, remote.oddsCompare, { kind: 'oddsCompare', normalize: (entry) => entry, limit: 100, tombstones: mergedTombstones.oddsCompare });
  base.promoValueHistory = _mergePromoValueHistory(local.promoValueHistory, remote.promoValueHistory, mergedTombstones.promoValueHistory);

  for (const key of ENTITY_KEYS) {
    const localStamp = Number(localMeta[key] || 0);
    const remoteStamp = Number(remoteMeta[key] || 0);
    if (
      key === 'ledger' ||
      key === 'bets' ||
      key === 'workflowInbox' ||
      key === 'resultFeedback' ||
      key === 'workflowHistory' ||
      key === 'journal' ||
      key === 'oddsCompare' ||
      key === 'promoValueHistory'
    ) {
      mergedMeta[key] = Math.max(localStamp, remoteStamp);
      continue;
    }
    if (localStamp > remoteStamp) {
      base[key] = local[key];
    } else if (remoteStamp > localStamp) {
      base[key] = remote[key];
    }
  }

  base._updated = Math.max(remote._updated || 0, local._updated || 0);
  base._entities = mergedMeta;
  base._ledgerQuarantine = [
    ...(Array.isArray(remote._ledgerQuarantine) ? remote._ledgerQuarantine : []),
    ...(Array.isArray(local._ledgerQuarantine) ? local._ledgerQuarantine : []),
  ];
  base._tombstones = _pruneConvergedTombstones(mergedTombstones, local, remote);
  base.ledger = reconcileSettlementLedger(base.bets, base.ledger);
  return quarantineLedgerData(base).data;
}

async function _loadQueue() {
  try { return await _queueLoad(); } catch { return []; }
}

async function _saveQueue(queue) {
  try { await _queueSave(queue); } catch { /* mirror keeps state */ }
}

async function _enqueueWrite(userId, data) {
  const queue = (await _loadQueue()).filter((item) => item.userId !== userId);
  await _saveQueue([...queue, { userId, data, queuedAt: Date.now() }]);
}

async function _flushQueue(userId) {
  const queue = await _loadQueue();
  if (!queue.length) return;
  const remaining = [];
  let failed = false;
  for (const item of queue) {
    if (failed || item.userId !== userId) { remaining.push(item); continue; }
    try {
      if (await currentUserId() !== userId) throw new Error('Account changed before queue replay');
      const { data: merged } = await _saveRemote(userId, item.data);
      if (readLocalWorkspace(userId)._updated === item.data._updated) _saveLocal(userId, merged);
      void recordProjectActivation(userId, 'first_cloud_save');
    } catch {
      remaining.push(item);
      failed = true;
    }
  }
  await _saveQueue(remaining);
}
