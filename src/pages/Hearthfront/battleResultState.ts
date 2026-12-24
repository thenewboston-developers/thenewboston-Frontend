import type {Match} from './api';

export interface BattleResultState {
  matchId: string | null;
  phase: 'idle' | 'waiting' | 'visible' | 'dismissed';
}

export type BattleResultAction =
  | {type: 'received'; previous: Match; next: Match}
  | {type: 'replay-complete' | 'dismiss'; matchId: string};

export const initialBattleResult: BattleResultState = {
  matchId: null,
  phase: 'idle',
};

/** Only a live completion queues a reveal. Loading a result never does. */
export function battleResultReducer(state: BattleResultState, action: BattleResultAction): BattleResultState {
  if (action.type === 'received') {
    const {previous, next} = action;
    if (
      previous.id !== next.id ||
      previous.status !== 'active' ||
      next.status !== 'finished' ||
      next.round < previous.round ||
      state.matchId === next.id
    )
      return state;
    return {matchId: next.id, phase: 'waiting'};
  }
  if (action.matchId !== state.matchId) return state;
  if (action.type === 'replay-complete' && state.phase === 'waiting') return {...state, phase: 'visible'};
  if (action.type === 'dismiss' && state.phase === 'visible') return {...state, phase: 'dismissed'};
  return state;
}
