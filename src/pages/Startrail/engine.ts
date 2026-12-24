import {StartrailBoard, StartrailRewardOffer, StartrailScore} from 'types/startrail';

export const TUTORIAL_BOARD: StartrailBoard = {
  date: null,
  finish: 2,
  id: 'tutorial-v1',
  mode: 'practice',
  move_budget: 6,
  next_daily_at: null,
  personal_best: null,
  rocks: [5],
  rules_version: 1,
  seed: 0,
  size: 3,
  stars: [1, 3, 4],
  start: 6,
  total_stars: 3,
};

export const areAdjacent = (first: number, second: number, size: number): boolean =>
  Math.abs(Math.floor(first / size) - Math.floor(second / size)) + Math.abs((first % size) - (second % size)) === 1;

export const canMoveTo = (board: StartrailBoard, path: number[], cell: number): boolean =>
  Number.isInteger(cell) &&
  cell >= 0 &&
  cell < board.size ** 2 &&
  path.length > 0 &&
  path.length <= board.move_budget &&
  path[path.length - 1] !== board.finish &&
  !path.includes(cell) &&
  !board.rocks.includes(cell) &&
  areAdjacent(path[path.length - 1], cell, board.size);

export const getScore = (board: StartrailBoard, path: number[]): StartrailScore => ({
  moves: Math.max(0, path.length - 1),
  stars: board.stars.filter((cell) => path.includes(cell)).length,
});

export const isBetterScore = (candidate: StartrailScore, previous: StartrailScore | null): boolean =>
  !previous ||
  candidate.stars > previous.stars ||
  (candidate.stars === previous.stars && candidate.moves < previous.moves);

export const isValidRewardOffer = (value: unknown): value is StartrailRewardOffer => {
  if (!value || typeof value !== 'object') return false;
  const offer = value as StartrailRewardOffer;
  return (
    Number.isSafeInteger(offer.amount) &&
    offer.amount >= 0 &&
    offer.currency === 'TNB' &&
    typeof offer.available === 'boolean' &&
    typeof offer.claimed === 'boolean' &&
    typeof offer.can_claim === 'boolean' &&
    !(offer.claimed && offer.can_claim) &&
    (!offer.available || offer.amount > 0)
  );
};

export const isValidBoard = (value: unknown): value is StartrailBoard => {
  if (!value || typeof value !== 'object') return false;
  const board = value as StartrailBoard;
  const isCell = (cell: number) => Number.isInteger(cell) && cell >= 0 && cell < 36;
  const validBest =
    board.personal_best === null ||
    (typeof board.personal_best === 'object' &&
      board.personal_best !== null &&
      Number.isInteger(board.personal_best.stars) &&
      board.personal_best.stars >= 0 &&
      board.personal_best.stars <= board.total_stars &&
      Number.isInteger(board.personal_best.moves) &&
      board.personal_best.moves >= 1 &&
      board.personal_best.moves <= board.move_budget);
  return (
    typeof board.id === 'string' &&
    board.id.length > 0 &&
    board.id.length <= 80 &&
    ['daily', 'practice'].includes(board.mode) &&
    board.rules_version === 1 &&
    board.size === 6 &&
    isCell(board.start) &&
    isCell(board.finish) &&
    board.start !== board.finish &&
    Number.isInteger(board.move_budget) &&
    board.move_budget > 0 &&
    board.move_budget <= 35 &&
    Number.isInteger(board.seed) &&
    board.seed >= 0 &&
    board.seed <= 4294967295 &&
    Array.isArray(board.rocks) &&
    board.rocks.every(isCell) &&
    new Set(board.rocks).size === board.rocks.length &&
    !board.rocks.includes(board.start) &&
    !board.rocks.includes(board.finish) &&
    Array.isArray(board.stars) &&
    board.stars.every(
      (cell) => isCell(cell) && !board.rocks.includes(cell) && cell !== board.start && cell !== board.finish,
    ) &&
    new Set(board.stars).size === board.stars.length &&
    board.stars.length === board.total_stars &&
    board.total_stars > 0 &&
    board.total_stars <= 8 &&
    validBest &&
    (board.reward === undefined || isValidRewardOffer(board.reward)) &&
    (board.mode === 'practice'
      ? board.next_daily_at === null
      : typeof board.next_daily_at === 'string' && Number.isFinite(Date.parse(board.next_daily_at))) &&
    (board.mode === 'practice'
      ? board.date === null
      : typeof board.date === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(board.date) &&
        Number.isFinite(Date.parse(`${board.date}T00:00:00Z`)) &&
        new Date(`${board.date}T00:00:00Z`).toISOString().slice(0, 10) === board.date)
  );
};

export const isValidPath = (board: StartrailBoard, value: unknown): value is number[] => {
  if (!Array.isArray(value) || value.length === 0 || value.length > board.move_budget + 1 || value[0] !== board.start)
    return false;
  return value.every((cell, index) => index === 0 || canMoveTo(board, value.slice(0, index), cell));
};

export const nextCell = (current: number, key: string, size: number): number | null => {
  const row = Math.floor(current / size);
  const column = current % size;
  if (key === 'ArrowUp' && row > 0) return current - size;
  if (key === 'ArrowDown' && row < size - 1) return current + size;
  if (key === 'ArrowLeft' && column > 0) return current - 1;
  if (key === 'ArrowRight' && column < size - 1) return current + 1;
  return null;
};

// A run keeps the server's date through midnight. Yesterday's run still has a full day to be saved.
export const canSaveDate = (date: string | null, now = Date.now()): boolean => {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const today = new Date(now).toISOString().slice(0, 10);
  const yesterday = new Date(now - 86400000).toISOString().slice(0, 10);
  return date === today || date === yesterday;
};

export const formatBoardDate = (date: string): string =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
    year: 'numeric',
  });
