import {readProgress, saveProgress} from './storage';
import {DAILY_BOARD, FULL_ROUTE} from './testFixtures';

const KEY = 'tnb-startrail-progress-v1';

beforeEach(() => localStorage.clear());
afterEach(() => jest.restoreAllMocks());

test('restores a legal route and retains a completed best when the player starts again', () => {
  expect(saveProgress(DAILY_BOARD, [0, 6, 7], false)).toBe(true);
  expect(readProgress(DAILY_BOARD)).toEqual({best: null, completed: false, path: [0, 6, 7], storageAvailable: true});
  saveProgress(DAILY_BOARD, FULL_ROUTE, true);
  saveProgress(DAILY_BOARD, [0], false);
  expect(readProgress(DAILY_BOARD)).toEqual({
    best: {moves: 18, stars: 8},
    completed: false,
    path: [0],
    storageAvailable: true,
  });
});

test('recovers malformed storage and can save the next move', () => {
  localStorage.setItem(KEY, '{not json');
  expect(readProgress(DAILY_BOARD).path).toEqual([0]);
  expect(saveProgress(DAILY_BOARD, [0, 6], false)).toBe(true);
  expect(readProgress(DAILY_BOARD).path).toEqual([0, 6]);
});

test.each([{path: [0, 35]}, {rulesVersion: 99}, {path: []}, {path: [0, 6, 0]}])(
  'discards illegal or outdated saved progress %j',
  (change) => {
    localStorage.setItem(
      KEY,
      JSON.stringify([
        {bestPath: null, completed: false, id: DAILY_BOARD.id, path: [0, 6], rulesVersion: 1, ...change},
      ]),
    );
    expect(readProgress(DAILY_BOARD).path).toEqual([0]);
  },
);

test('does not accept a completed or best score that has no valid route to the portal', () => {
  localStorage.setItem(
    KEY,
    JSON.stringify([{bestPath: [0, 35], completed: true, id: DAILY_BOARD.id, path: [0, 6], rulesVersion: 1}]),
  );
  expect(readProgress(DAILY_BOARD)).toEqual({best: null, completed: false, path: [0, 6], storageAvailable: true});
});

test('keeps storage bounded to four boards and scopes saved paths to the board id', () => {
  for (let seed = 1; seed <= 8; seed += 1) saveProgress({...DAILY_BOARD, id: `practice-${seed}`, seed}, [0, 6], false);
  expect(JSON.parse(localStorage.getItem(KEY)!)).toHaveLength(4);
  expect(readProgress(DAILY_BOARD).path).toEqual([0]);
});

test('reports blocked browser storage without throwing or interfering with play', () => {
  jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new DOMException('Blocked', 'SecurityError');
  });
  expect(readProgress(DAILY_BOARD)).toEqual({best: null, completed: false, path: [0], storageAvailable: false});
  expect(saveProgress(DAILY_BOARD, [0, 6], false)).toBe(false);
});
