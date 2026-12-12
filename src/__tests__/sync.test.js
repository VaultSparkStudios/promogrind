/**
 * PromoGrind — Sync Helper Tests
 *
 * Tests saveData, loadData, sync diagnostics, and the absence of raw-activity
 * reward hooks.
 * All Supabase I/O is mocked. localStorage is shimmed for the Node test env.
 *
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

// ── localStorage shim ─────────────────────────────────────────────────────────
// Vitest runs in Node; window.localStorage does not exist by default.
const _store = {};
global.localStorage = {
  getItem:    (k)    => (Object.prototype.hasOwnProperty.call(_store, k) ? _store[k] : null),
  setItem:    (k, v) => { _store[k] = String(v); },
  removeItem: (k)    => { delete _store[k]; },
  clear:      ()     => { Object.keys(_store).forEach((k) => delete _store[k]); },
};

// ── Supabase mock (via vi.hoisted so refs are available in the factory) ────────
const mocks = vi.hoisted(() => ({
  getSession:  vi.fn(),
  rpc:         vi.fn().mockResolvedValue({ data: null, error: null }),
  maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
  tableSelect: vi.fn().mockResolvedValue({ data: [], error: null }),
  tableMaybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
}));

vi.mock('../auth.js', () => ({
  supabase: {
    auth: { getSession: mocks.getSession },
    from: vi.fn((table) => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => {
          if (table === 'promogrind_data') {
            return { maybeSingle: mocks.maybeSingle };
          }
          if (table === 'workflow_state' || table === 'workflow_history') {
            return mocks.tableSelect(table);
          }
          return { maybeSingle: () => mocks.tableMaybeSingle(table) };
        }),
      })),
    })),
    rpc: mocks.rpc,
  },
}));

import * as syncApi from '../sync.js';
import { saveData, loadData, readSyncDiagnostics } from '../sync.js';
import { saveBetSettlement } from '../lib/betSettlement.js';

// ── Session fixtures ──────────────────────────────────────────────────────────
const NO_SESSION   = { data: { session: null } };
const WITH_SESSION = { data: { session: { user: { id: 'test-user-1' } } } };

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  mocks.getSession.mockResolvedValue(NO_SESSION);
  mocks.rpc.mockImplementation(async (name) => ({ data: name === 'save_promogrind_workspace' ? new Date().toISOString() : true, error: null }));
  mocks.maybeSingle.mockResolvedValue({ data: null, error: null });
  mocks.tableSelect.mockResolvedValue({ data: [], error: null });
  mocks.tableMaybeSingle.mockResolvedValue({ data: null, error: null });
});

// ── saveData ──────────────────────────────────────────────────────────────────

describe('saveData', () => {
  it('checks tracker imports against the latest device cache before inserting', async () => {
    const edited = { id: 'existing-csv', status: 'lost', notes: 'Edited in another tab' };
    const added = { id: 'new-csv', status: 'open' };
    localStorage.setItem('promo_engine_v3', JSON.stringify({ bets: [edited], _tombstones: { bets: { 'deleted-csv': Date.now() } } }));
    const stale = { bets: [] };
    const result = await saveData(stale, null, stale, { trackerImport: [
      { id: edited.id, status: 'won' }, { id: 'deleted-csv', status: 'won' }, added,
    ] });
    expect(result.importedBets).toBe(1);
    expect(result.data.bets).toEqual([expect.objectContaining(added), edited]);
    expect(result.data._tombstones.bets).toHaveProperty('deleted-csv');
  });

  it('imports into an empty device cache without restoring an obsolete rendered workspace', async () => {
    const stale = { bets: [{ id: 'cleared-bet' }], ledger: [{ id: 'cleared-ledger', profit: 12 }] };
    const newBet = { id: 'new-csv', status: 'open' };
    localStorage.setItem('promo_engine_v3', '{}');
    const result = await saveData(stale, null, stale, { trackerImport: [newBet] });
    expect(result.data.bets).toEqual([expect.objectContaining(newBet)]);
    expect(result.data.ledger ?? []).toEqual([]);
  });

  it('rechecks tracker imports after a cloud revision conflict, preserving edits and deletions', async () => {
    mocks.getSession.mockResolvedValue(WITH_SESSION);
    mocks.rpc.mockResolvedValueOnce({ data: null, error: null });
    const revised = new Date().toISOString();
    const edited = { id: 'existing-csv', status: 'lost', notes: 'Edited on another device' };
    const added = { id: 'new-csv', status: 'open' };
    mocks.maybeSingle.mockResolvedValueOnce({ data: null, error: null }).mockResolvedValueOnce({
      error: null, data: { ledger: [], updated_at: revised, tracker: {
        _compat: { snapshotVersion: 1 }, bets: [edited], _tombstones: { bets: { 'deleted-csv': Date.parse(revised) } },
      } },
    });
    const stale = { bets: [] };
    const result = await saveData(stale, 'test-user-1', stale, { trackerImport: [
      { id: edited.id, status: 'won' }, { id: 'deleted-csv', status: 'won' }, added,
    ] });
    expect(result.importedBets).toBe(1);
    expect(result.data.bets).toEqual([expect.objectContaining(added), edited]);
    expect(result.data._tombstones.bets).toHaveProperty('deleted-csv');
    expect(mocks.rpc).toHaveBeenNthCalledWith(2, 'save_promogrind_workspace', expect.objectContaining({
      p_expected: revised, p_tracker: expect.objectContaining({ bets: result.data.bets }),
    }));
  });

  it('leaves account imports available for a manual retry when the remote check fails', async () => {
    mocks.getSession.mockResolvedValue(WITH_SESSION);
    mocks.maybeSingle.mockResolvedValueOnce({ data: null, error: { message: 'offline' } });
    const stale = { bets: [] };
    await expect(saveData(stale, 'test-user-1', stale, { trackerImport: [{ id: 'new-csv' }] })).rejects.toEqual({ message: 'offline' });
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(syncApi.readLocalWorkspace('test-user-1').bets ?? []).toEqual([]);
    expect(readSyncDiagnostics('test-user-1').queueDepth).toBe(0);
  });

  it('writes data to localStorage immediately', async () => {
    await saveData({ ledger: [{ id: 1, profit: '50.00' }] });
    const raw = localStorage.getItem('promo_engine_v3');
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw).ledger).toHaveLength(1);
  });

  it('stamps a numeric _updated timestamp on the persisted record', async () => {
    const before = Date.now();
    await saveData({ ledger: [] });
    const after = Date.now();
    const parsed = JSON.parse(localStorage.getItem('promo_engine_v3'));
    expect(typeof parsed._updated).toBe('number');
    expect(parsed._updated).toBeGreaterThanOrEqual(before);
    expect(parsed._updated).toBeLessThanOrEqual(after);
  });

  it('does not mutate the original data object passed in', async () => {
    const original = { ledger: [] };
    await saveData(original);
    // The original object should not gain _updated
    expect(original._updated).toBeUndefined();
  });

  it('commits a full snapshot and its reporting mirrors in one RPC', async () => {
    mocks.getSession.mockResolvedValue(WITH_SESSION);
    await saveData({
      ledger: [{ id: 1 }],
      resultFeedback: [{ id: 'rf-1', status: 'queued' }],
      workflowInbox: [{ id: 'wf-1', title: 'Workflow' }],
      promoValueHistory: { 'DraftKings-Bonus Bet': [{ date: '2026-04-16', value: 24 }] },
    });
    expect(mocks.rpc).toHaveBeenCalledWith('save_promogrind_workspace', expect.objectContaining({
      p_account: 'test-user-1', p_expected: null, p_ledger: [expect.objectContaining({ id: 1 })],
      p_tracker: expect.objectContaining({ workflowInbox: [{ id: 'wf-1', title: 'Workflow' }] }),
      p_workflows: expect.arrayContaining([expect.objectContaining({ workflow_id: 'wf-1' })]),
      p_history: expect.arrayContaining([expect.objectContaining({ workflow_id: 'wf-1' })]),
    }));
  });

  it('retains local data when a dedicated legacy read returns a PostgREST error', async () => {
    mocks.getSession.mockResolvedValue(WITH_SESSION);
    mocks.tableMaybeSingle.mockResolvedValueOnce({ data: null, error: { message: 'missing table' } });
    await expect(saveData({ ledger: [{ id: 'offline' }] })).rejects.toEqual({ message: 'missing table' });
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(syncApi.readLocalWorkspace('test-user-1').ledger).toEqual([expect.objectContaining({ id: 'offline' })]);
  });

  it('refetches after a revision conflict and preserves both devices’ tracked bets', async () => {
    mocks.getSession.mockResolvedValue(WITH_SESSION);
    const remoteRevision = new Date(Date.now() - 500).toISOString();
    mocks.rpc.mockResolvedValueOnce({ data: null, error: null });
    mocks.maybeSingle.mockResolvedValueOnce({ data: null, error: null }).mockResolvedValueOnce({
      error: null,
      data: { ledger: [], updated_at: remoteRevision, tracker: {
        _compat: { snapshotVersion: 1 }, bets: [{ id: 'other-device', date: '2026-12-11' }],
      } },
    });
    const result = await saveData({ bets: [{ id: 'this-device', date: '2026-12-11' }] });
    const both = expect.arrayContaining([expect.objectContaining({ id: 'this-device' }), expect.objectContaining({ id: 'other-device' })]);
    expect(result.data.bets).toEqual(both);
    expect(mocks.rpc).toHaveBeenNthCalledWith(2, 'save_promogrind_workspace', expect.objectContaining({
      p_expected: remoteRevision, p_tracker: expect.objectContaining({ bets: both }),
    }));
  });

  it('preserves a different tab’s changes when a stale render saves a new row', async () => {
    const old = { id: 'original', profit: '1', date: '2026-12-10' };
    const observed = { ledger: [old], bankroll: 100 };
    const changed = { ...old, profit: '7', updatedAt: '2026-12-11T20:00:00Z' };
    const secondTab = { id: 'second-tab', profit: '3', date: '2026-12-11' };
    localStorage.setItem('promo_engine_v3', JSON.stringify({ ledger: [changed, secondTab], bankroll: 200, _updated: Date.now() - 30_000 }));

    const { data } = await saveData({ ...observed, ledger: [old, { id: 'first-tab', profit: '5' }] }, null, observed);

    expect(data.ledger).toEqual(expect.arrayContaining([changed, secondTab, expect.objectContaining({ id: 'first-tab' })]));
    expect(data.ledger).toHaveLength(3);
    expect(data._tombstones.ledger).toEqual({});
    expect(data.bankroll).toBe(200);
  });

  it('writes an explicit ledger edit without treating an unedited row as a new mutation', async () => {
    const original = { id: 'edit', profit: '1', date: '2026-12-10' };
    const unedited = { id: 'leave', profit: '3', date: '2026-12-10' };
    const previous = { ledger: [original, unedited] };
    const { data } = await saveData({ ledger: [{ ...original, profit: '7' }, unedited] }, null, previous);
    expect(data.ledger).toEqual([
      expect.objectContaining({ id: 'edit', profit: '7', updatedAt: expect.any(String) }),
      unedited,
    ]);
  });

  it('rejects a conflicting settlement during a cloud revision retry and keeps the acknowledged cash', async () => {
    mocks.getSession.mockResolvedValue(WITH_SESSION);
    const base = { bets: [{ id: 'shared-slip', stake: '100', status: 'open', book: 'Test book' }], ledger: [] };
    const proposed = (id, cash) => saveBetSettlement(base, 'shared-slip', {
      accepted: '100', parts: [{ id, date: '2026-12-10', kind: 'cash', stake: '40', cash }],
    }).data;
    const firstDevice = proposed('posted-first', '50');
    const secondDevice = proposed('draft-on-second', '0');
    const asRow = (snapshot, updated_at) => ({ data: { ledger: snapshot.ledger, updated_at,
      tracker: { bets: snapshot.bets, _compat: { snapshotVersion: 1 } } }, error: null });
    mocks.maybeSingle.mockResolvedValueOnce(asRow(base, '2026-12-10T00:00:00Z')).mockResolvedValueOnce(asRow(firstDevice, '2026-12-11T00:00:00Z'));
    mocks.rpc.mockResolvedValueOnce({ data: null, error: null });
    localStorage.setItem('promo_engine_v3_account:test-user-1', JSON.stringify(base));

    await expect(saveData(secondDevice, 'test-user-1', base)).rejects.toThrow('This settlement changed in another session.');
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
    expect(syncApi.readLocalWorkspace('test-user-1').ledger).toMatchObject([{ profit: '10.00' }]);
    expect(readSyncDiagnostics('test-user-1').hasPendingWrites).toBe(false);
  });

  it.each(['stale deletion', 'stale settlement'])('keeps the authoritative tracker after a %s', async (scenario) => {
    const accountId = 'test-user-1';
    const opened = { bets: [{ id: 'shared-slip', stake: '100', status: 'open' }], ledger: [] };
    const posted = saveBetSettlement(opened, 'shared-slip', {
      accepted: '100', parts: [{ id: 'portion', date: '2026-12-10', kind: 'cash', stake: '40', cash: '50' }],
    }).data;
    const removed = { bets: [], ledger: [], _tombstones: { bets: { 'shared-slip': Date.now() } } };
    const deleting = scenario === 'stale deletion';
    const acknowledged = deleting ? posted : removed;
    const proposal = deleting ? removed : posted;
    const { ledger, ...tracker } = acknowledged;
    mocks.getSession.mockResolvedValue(WITH_SESSION);
    mocks.maybeSingle.mockResolvedValue({ error: null, data: {
      ledger, updated_at: new Date().toISOString(), tracker: { ...tracker, _compat: { snapshotVersion: 1 } },
    } });
    localStorage.setItem(`promo_engine_v3_account:${accountId}`, JSON.stringify(opened));

    await expect(saveData(proposal, accountId, opened)).rejects.toThrow('This settlement changed in another session.');
    expect(mocks.rpc).not.toHaveBeenCalled();
    const workspace = syncApi.readLocalWorkspace(accountId);
    expect(workspace.bets).toHaveLength(deleting ? 1 : 0);
    if (deleting) expect(workspace.ledger).toMatchObject([{ profit: '10.00' }]);
    else expect(workspace.ledger).toEqual([]);
    expect(readSyncDiagnostics(accountId).hasPendingWrites).toBe(false);
  });

  it('tracks per-entity timestamps for changed sync domains', async () => {
    localStorage.setItem('promo_engine_v3', JSON.stringify({
      ledger: [{ id: 1 }],
      resultFeedback: [],
      _updated: Date.now() - 5000,
      _entities: { ledger: Date.now() - 5000, resultFeedback: Date.now() - 5000 },
    }));

    await saveData({ ledger: [{ id: 1 }], resultFeedback: [{ id: 'wf-1' }] });
    const parsed = JSON.parse(localStorage.getItem('promo_engine_v3'));
    expect(parsed._entities.resultFeedback).toBeTypeOf('number');
    expect(parsed._entities.ledger).toBeTypeOf('number');
  });

  it('records and clears exact collection tombstones as rows are deleted and intentionally re-added', async () => {
    localStorage.setItem('promo_engine_v3', JSON.stringify({
      ledger: [{ id: 'ledger-gone', profit: '12', updatedAt: '2026-08-04T08:00:00.000Z' }],
      _updated: Date.now() - 5000,
    }));

    await saveData({ ledger: [] });
    let parsed = JSON.parse(localStorage.getItem('promo_engine_v3'));
    expect(parsed._tombstones.ledger['ledger-gone']).toBeTypeOf('number');
    expect(readSyncDiagnostics()).toEqual(expect.objectContaining({ tombstoneCount: 1 }));

    await saveData({ ledger: [{ id: 'ledger-gone', profit: '14', updatedAt: '2026-08-04T08:10:00.000Z' }] });
    parsed = JSON.parse(localStorage.getItem('promo_engine_v3'));
    expect(parsed._tombstones.ledger['ledger-gone']).toBeUndefined();
    expect(parsed.ledger).toHaveLength(1);
  });

  it('preserves collection tombstones in the revisioned snapshot', async () => {
    mocks.getSession.mockResolvedValue(WITH_SESSION);
    localStorage.setItem('promo_engine_v3_account:test-user-1', JSON.stringify({
      workflowInbox: [{ id: 'wf-gone', title: 'Remove me', status: 'queued' }],
      _updated: Date.now() - 5000,
    }));

    await saveData({ workflowInbox: [] });
    const tracker = mocks.rpc.mock.calls[0][1].p_tracker;
    expect(tracker._tombstones.workflowInbox['wf-gone']).toBeTypeOf('number');
  });

  it('stamps stable ids for odds comparison rows so tracker merges can reconcile them', async () => {
    await saveData({ oddsCompare: [{ event: 'Chiefs ML', odds: { DraftKings: '-110' } }] });
    const parsed = JSON.parse(localStorage.getItem('promo_engine_v3'));
    expect(parsed.oddsCompare[0]).toEqual(expect.objectContaining({
      id: expect.any(String),
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    }));
  });

  it('queues a failed remote write for later retry', async () => {
    mocks.getSession.mockResolvedValue(WITH_SESSION);
    mocks.rpc.mockResolvedValueOnce({ data: null, error: new Error('offline') });

    await expect(saveData({ ledger: [{ id: 1 }] })).rejects.toThrow('offline');
    const queue = JSON.parse(localStorage.getItem('pg_sync_queue'));
    expect(queue).toHaveLength(1);
    expect(queue[0].data.ledger).toHaveLength(1);
    expect(readSyncDiagnostics()).toEqual(expect.objectContaining({
      queueDepth: 1,
      hasPendingWrites: true,
    }));
  });

  it('appends workflow history when workflow status changes', async () => {
    const now = new Date().toISOString();
    localStorage.setItem('promo_engine_v3', JSON.stringify({
      workflowInbox: [{
        id: 'wf-1',
        title: 'Old workflow',
        status: 'queued',
        updatedAt: new Date(Date.now() - 60_000).toISOString(),
      }],
      workflowHistory: [],
      _updated: Date.now() - 60_000,
    }));

    await saveData({
      workflowInbox: [{
        id: 'wf-1',
        title: 'Old workflow',
        status: 'placed',
        updatedAt: now,
      }],
    });

    const parsed = JSON.parse(localStorage.getItem('promo_engine_v3'));
    expect(parsed.workflowHistory).toHaveLength(1);
    expect(parsed.workflowHistory[0]).toEqual(expect.objectContaining({
      workflowId: 'wf-1',
      fromStatus: 'queued',
      status: 'placed',
    }));
  });
});

// ── loadData ──────────────────────────────────────────────────────────────────

describe('semantic engagement boundary', () => {
  it('does not export login, calculation, or ledger activity reward hooks', () => {
    expect(syncApi).not.toHaveProperty('onDailyLogin');
    expect(syncApi).not.toHaveProperty('onCalculation');
    expect(syncApi).not.toHaveProperty('onLedgerEntry');
  });

  it('does not call the points RPC during ordinary local persistence', async () => {
    mocks.getSession.mockResolvedValue(WITH_SESSION);
    await saveData({ ledger: [{ id: 'decision-1', profit: '-5.00' }] });
    expect(mocks.rpc).not.toHaveBeenCalledWith('award_vault_points', expect.anything());
  });
});
