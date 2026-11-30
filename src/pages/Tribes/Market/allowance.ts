import {TribesState} from 'types/tribes';

// Full-at preserves the fractional refill between polling responses; the UI only offers whole units.
export const marketAllowance = (state: TribesState, item: string, now: number) => {
  const allowance = state.market_allowances?.[item];
  if (!allowance) return undefined;
  const elapsedToFull = Math.max(0, Date.parse(allowance.full_at) - Math.max(now, Date.parse(state.server_time)));
  const available = allowance.refill_per_hour
    ? Math.min(
        allowance.capacity,
        Math.max(
          allowance.available,
          Math.floor(allowance.capacity - (elapsedToFull * allowance.refill_per_hour) / 3600000 + 1e-9),
        ),
      )
    : allowance.available;
  return {...allowance, available};
};
