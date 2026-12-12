/** @vitest-environment happy-dom */
import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { trackEvent } from '../analytics.js';
import { flagCalcUsed } from '../lib/missions.js';
import { useCalculatorActivation } from '../lib/useCalculatorActivation.js';

vi.mock('../analytics.js', () => ({ trackEvent: vi.fn() }));
vi.mock('../lib/missions.js', () => ({ flagCalcUsed: vi.fn() }));

afterEach(() => {
  vi.useRealTimers();
  sessionStorage.clear();
});

it('emits one first-session milestone and only one slug-only result per manually edited tool', () => {
  vi.useFakeTimers();
  const target = document.createElement('input');
  target.value = '173.91';
  const valid = Object.freeze({ modeledAmount: '77.82' });
  const initial = { slug: 'ev', model: valid, practice: false };
  const { rerender, result } = renderHook(({ slug, model, practice }) => useCalculatorActivation(slug, model, practice), { initialProps: initial });
  const waitForResult = () => act(() => vi.advanceTimersByTime(501));
  const edit = (isTrusted = true) => act(() => result.current({ target, isTrusted }));

  waitForResult();
  edit(false);
  waitForResult();
  rerender({ ...initial, model: null });
  edit();
  waitForResult();
  rerender(initial);
  waitForResult();
  rerender({ ...initial, practice: true });
  edit();
  waitForResult();
  rerender(initial);
  waitForResult();
  expect(trackEvent).not.toHaveBeenCalled();
  expect(flagCalcUsed).not.toHaveBeenCalled();

  edit();
  waitForResult();
  edit();
  waitForResult();
  rerender({ ...initial, slug: 'kelly' });
  edit();
  waitForResult();
  expect(trackEvent.mock.calls).toEqual([
    ['first_calc_run', { slug: 'ev' }],
    ['calculator_result_valid', { slug: 'ev' }],
    ['calculator_result_valid', { slug: 'kelly' }],
  ]);
  expect(flagCalcUsed.mock.calls).toEqual([['ev'], ['ev'], ['kelly']]);
});
