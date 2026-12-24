import {StartrailBoard, StartrailScore} from 'types/startrail';

import {getScore, isBetterScore, isValidPath} from './engine';

const STORAGE_KEY = 'tnb-startrail-progress-v1';
const MAX_SAVED_BOARDS = 4;

interface SavedProgress {
  bestPath: number[] | null;
  completed: boolean;
  id: string;
  path: number[];
  rulesVersion: number;
}

const readEntries = (): SavedProgress[] => {
  const raw = localStorage.getItem(STORAGE_KEY) || '[]';
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return [];
  }
  return Array.isArray(value)
    ? value
        .filter((entry) => entry && typeof entry === 'object' && typeof entry.id === 'string')
        .slice(0, MAX_SAVED_BOARDS)
    : [];
};

export const readProgress = (
  board: StartrailBoard,
): {best: StartrailScore | null; completed: boolean; path: number[]; storageAvailable: boolean} => {
  const empty = {best: null, completed: false, path: [board.start], storageAvailable: true};
  try {
    const saved = readEntries().find((entry) => entry.id === board.id && entry.rulesVersion === board.rules_version);
    if (!saved || !isValidPath(board, saved.path)) return empty;
    const best =
      isValidPath(board, saved.bestPath) && saved.bestPath[saved.bestPath.length - 1] === board.finish
        ? getScore(board, saved.bestPath)
        : null;
    return {
      best,
      completed: saved.completed === true && saved.path[saved.path.length - 1] === board.finish,
      path: saved.path,
      storageAvailable: true,
    };
  } catch {
    return {...empty, storageAvailable: false};
  }
};

export const saveProgress = (board: StartrailBoard, path: number[], completed: boolean): boolean => {
  try {
    const entries = readEntries();
    const previous = entries.find((entry) => entry.id === board.id && entry.rulesVersion === board.rules_version);
    let bestPath = previous?.bestPath ?? null;
    if (!isValidPath(board, bestPath) || bestPath[bestPath.length - 1] !== board.finish) bestPath = null;
    if (
      completed &&
      path[path.length - 1] === board.finish &&
      isBetterScore(getScore(board, path), bestPath ? getScore(board, bestPath) : null)
    )
      bestPath = path;
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(
        [
          {bestPath, completed, id: board.id, path, rulesVersion: board.rules_version},
          ...entries.filter((entry) => entry.id !== board.id),
        ].slice(0, MAX_SAVED_BOARDS),
      ),
    );
    return true;
  } catch {
    // Private browsing, a full disk, and old malformed data must never prevent play.
    return false;
  }
};
