export interface PackRevealState {
  total: number;
  revealed: number;
  ready: boolean;
}

export type PackRevealAction = {type: 'ready'; total: number; reducedMotion: boolean} | {type: 'next'} | {type: 'all'};

export const initialPackReveal: PackRevealState = {
  total: 0,
  revealed: 0,
  ready: false,
};

/** A purchased pack can start only once; a refresh never restarts its reveal. */
export function packRevealReducer(state: PackRevealState, action: PackRevealAction): PackRevealState {
  if (action.type === 'ready') {
    if (state.ready) return state;
    const total = Math.max(0, Math.floor(action.total));
    return {total, revealed: action.reducedMotion ? total : 0, ready: true};
  }
  if (!state.ready || state.revealed === state.total) return state;
  return {
    ...state,
    revealed: action.type === 'all' ? state.total : Math.min(state.total, state.revealed + 1),
  };
}

/** Calls in the same pending purchase share one request, including rapid clicks. */
export function createPackPurchaseGate<T>() {
  let pending: Promise<T> | null = null;
  return (purchase: () => Promise<T>): Promise<T> => {
    if (pending) return pending;
    pending = Promise.resolve()
      .then(purchase)
      .finally(() => {
        pending = null;
      });
    return pending;
  };
}
