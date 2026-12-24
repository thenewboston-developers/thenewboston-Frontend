import {StartrailBoard} from 'types/startrail';

// Shared with the server's v1 generator: this must remain stable across deployments.
export const DAILY_BOARD: StartrailBoard = {
  date: '2026-12-24',
  finish: 35,
  id: 'daily-v1-2026-12-24',
  mode: 'daily',
  move_budget: 18,
  next_daily_at: '2026-12-25T00:00:00+00:00',
  personal_best: null,
  rocks: [2, 3, 4, 9, 10, 11, 20],
  rules_version: 1,
  seed: 20261224,
  size: 6,
  stars: [6, 7, 18, 23, 25, 27, 31, 32],
  start: 0,
  total_stars: 8,
};

export const FULL_ROUTE = [0, 6, 7, 13, 12, 18, 24, 25, 31, 32, 26, 27, 28, 22, 16, 17, 23, 29, 35];
