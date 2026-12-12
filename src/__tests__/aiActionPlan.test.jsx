// @vitest-environment happy-dom
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { AIActionPlan } from '../components/AIActionPlan.jsx';
import { AppDataCtx } from '../contexts.jsx';
import { PROMO_SCHED } from '../data/promoSchedule.js';
import { recordPromoObservation } from '../lib/promoObservations.js';

const mocks = vi.hoisted(() => ({ getSession: vi.fn(), invoke: vi.fn() }));
vi.mock('../auth.js', () => ({ supabase: { auth: { getSession: mocks.getSession } } }));
vi.mock('../ai/gateway.js', () => ({ invokeProjectFunction: mocks.invoke }));
vi.mock('../lib/featureFlags.js', () => ({ normalizeFeatureTier: (tier) => tier, useFeatureFlag: () => ({ enabled: true }) }));

it('keeps a ranked plan out of persistent storage and hides it when accounts change', async () => {
  const promo = PROMO_SCHED[0];
  localStorage.setItem('pg_promo_observations_v1', JSON.stringify(recordPromoObservation({}, promo, 'confirmed')));
  mocks.getSession.mockResolvedValue({ data: { session: { user: { id: 'account-a' } } } });
  mocks.invoke.mockImplementation(async (_client, _function, { body }) => ({
    contextVersion: 1, analysisSource: 'model', summary: 'Account A ranked plan',
    actions: [{ title: 'Review terms', evidenceRefs: [body.observations[0].evidenceRef], requiresVerification: true, value: null }],
  }));
  const account = (id) => <AppDataCtx.Provider value={{ user: { id }, appData: {} }}>
    <AIActionPlan proStatus={{ plan: 'vault_sparked', status: 'active' }} />
  </AppDataCtx.Provider>;
  const page = render(account('account-a'));
  fireEvent.click(screen.getByRole('button', { name: /rank my verified workflow/i }));
  expect(await screen.findByText('Account A ranked plan')).toBeTruthy();
  expect(screen.getByText(/your sportsbook observation/i).textContent).toContain(promo.promo);
  expect(localStorage.getItem('pg_action_plan_cache')).toBeNull();
  page.rerender(account('account-b'));
  expect(screen.queryByText('Account A ranked plan')).toBeNull();
  expect(screen.getByRole('button', { name: /rank my verified workflow/i })).toBeTruthy();
  expect(mocks.invoke).toHaveBeenCalledTimes(1);
  localStorage.clear();
});
