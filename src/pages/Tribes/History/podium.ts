import {TribesStanding} from 'types/tribes';

export interface PodiumStep {
  rank: number;
  rows: TribesStanding[];
}

// Countries with equal scores share a rank, so they share a step of the podium: one step for each rank up to third,
// holding every country on that rank however many there are. A tie skips the ranks it covers (1, 1, 3), so a podium
// can have fewer than three steps.
export const podiumSteps = (standings: TribesStanding[]): PodiumStep[] =>
  [1, 2, 3]
    .map((rank) => ({rank, rows: standings.filter((row) => row.rank === rank)}))
    .filter((step) => step.rows.length > 0);

// Whether another country finished on the same rank as this one
export const isTied = (standings: TribesStanding[], row: TribesStanding) =>
  standings.some((other) => other.rank === row.rank && other.tribe_id !== row.tribe_id);
