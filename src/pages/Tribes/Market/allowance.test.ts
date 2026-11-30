import {TribesState} from 'types/tribes';

import {marketAllowance} from './allowance';

const now = Date.parse('2026-11-30T12:00:00Z');
const state = {
  market_allowances: {
    timber: {available: 10, capacity: 100, full_at: '2026-11-30T13:29:30Z', refill_per_hour: 60},
  },
  server_time: new Date(now).toISOString(),
} as unknown as TribesState;

it('preserves the server fractional refill and caps the displayed allowance', () => {
  expect(marketAllowance(state, 'timber', now)?.available).toBe(10);
  expect(marketAllowance(state, 'timber', now + 29999)?.available).toBe(10);
  expect(marketAllowance(state, 'timber', now + 30000)?.available).toBe(11);
  expect(marketAllowance(state, 'timber', now + 10 * 3600000)?.available).toBe(100);
});

it('uses the latest server snapshot after teammates spend the shared allowance', () => {
  const changed = {
    ...state,
    market_allowances: {timber: {...state.market_allowances!.timber, available: 0, full_at: '2026-11-30T13:40:00Z'}},
  };
  expect(marketAllowance(changed, 'timber', now)?.available).toBe(0);
  expect(marketAllowance(changed, 'lumber', now)).toBeUndefined();
});
