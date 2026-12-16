import {TribesState} from 'types/tribes';

export const signed = (score: number) => `${score > 0 ? '+' : ''}${score.toLocaleString()}`;

// Older tournament snapshots keep their final standings under battle.
export const standingsFor = (state: TribesState) => state.standings ?? state.battle?.standings ?? [];
