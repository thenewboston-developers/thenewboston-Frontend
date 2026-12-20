import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getChessPuzzle, playChessPuzzle} from 'api/chess';
import {ChessPuzzle, ChessPuzzlePosition} from 'types/chess';

import {applyMove} from '../engine';

import Puzzles from '.';

jest.mock('api/chess', () => ({getChessPuzzle: jest.fn(), playChessPuzzle: jest.fn()}));
jest.mock('axios', () => ({isAxiosError: (error: {isAxiosError?: boolean}) => !!error.isAxiosError}));
jest.mock('components/AuthButtons', () => () => null);

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const getPuzzle = jest.mocked(getChessPuzzle);
const play = jest.mocked(playChessPuzzle);

// A forced mate from Black's perspective. Only the legal moves needed by these tests are listed.
const start: ChessPuzzlePosition = {
  board: ['..k.....', '..p.....', '.p..p...', 'p..p.p.p', 'P......n', '.......P', '....n..N', '..b....K'],
  check: null,
  legal_moves: ['e2g3', 'e2g1'],
  move: null,
  san: null,
};
const first: ChessPuzzlePosition = {
  board: applyMove(start.board, 'e2g3').board,
  check: 'white',
  legal_moves: [],
  move: 'e2g3',
  san: 'Ng3+',
};
const reply: ChessPuzzlePosition = {
  board: applyMove(first.board, 'h1g1').board,
  check: null,
  legal_moves: ['c1e3', 'c1d2'],
  move: 'h1g1',
  san: 'Kg1',
};
const mate: ChessPuzzlePosition = {
  board: applyMove(reply.board, 'c1e3').board,
  check: 'white',
  legal_moves: [],
  move: 'c1e3',
  san: 'Be3#',
};
const puzzle: ChessPuzzle = {
  delta: null,
  difficulty: 1115,
  goal: 'Checkmate in two moves',
  id: 102,
  ply: 0,
  position: start,
  rated: true,
  rating: 1200,
  side: 'black',
  solution: null,
  status: 'active',
  theme: 'Bishop mate',
  training: {best_streak: 3, daily_goal: 5, solved_today: 4, streak: 2},
};
const continued: ChessPuzzle = {...puzzle, ply: 2, position: reply};
const solution = [start, first, reply, mate];
const missed: ChessPuzzle = {
  ...puzzle,
  delta: -20,
  rating: 1180,
  solution,
  status: 'missed',
  training: {...puzzle.training, streak: 0},
};
const solved: ChessPuzzle = {
  ...puzzle,
  delta: 12,
  ply: 3,
  position: mate,
  rating: 1212,
  solution,
  status: 'solved',
  training: {...puzzle.training, solved_today: 5, streak: 3},
};

const click = async (text: string) => {
  const button = Array.from(container.querySelectorAll('button')).find((element) => element.textContent === text);
  if (!button) throw new Error(`Missing button ${text}`);
  await act(async () => button.click());
};

const renderPuzzle = async (guest = false) => {
  await act(async () => {
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <Puzzles guest={guest} />
      </MemoryRouter>,
    );
  });
};

const square = (name: string) => container.querySelector<HTMLButtonElement>(`button[aria-label^="${name}:"]`)!;

const move = async (from: string, to: string) => {
  await act(async () => square(from).click());
  await act(async () => square(to).click());
};

const tick = async (milliseconds = 350) => {
  await act(async () => jest.advanceTimersByTime(milliseconds));
};

beforeEach(() => {
  jest.useFakeTimers();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  getPuzzle.mockReset().mockResolvedValue(puzzle);
  play.mockReset();
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
});

it('plays a black puzzle, animates the automatic reply and updates the rating and daily goal', async () => {
  play.mockResolvedValueOnce(continued).mockResolvedValueOnce(solved);
  await renderPuzzle();
  expect(container).toHaveTextContent('Black to move');
  expect(container).not.toHaveTextContent('Bishop mate');
  expect(container.querySelector('[aria-label="Chess board"] button')).toBe(square('h1'));
  await move('e2', 'g3');
  expect(square('g3')).toBeDisabled();
  expect(play).toHaveBeenCalledWith(puzzle, 'e2g3');
  await tick();
  expect(container).toHaveTextContent('White replied with Kg1.');
  expect(square('g1')).toHaveAttribute('aria-label', 'g1: White king, last move');
  await move('c1', 'e3');
  await tick();
  expect(play).toHaveBeenLastCalledWith(continued, 'c1e3');
  expect(container).toHaveTextContent('Puzzle solved!');
  expect(container).toHaveTextContent('1212+12');
  expect(container).toHaveTextContent('Daily goal reached');
  expect(container.querySelector('a')).toHaveAttribute('href', '/chess/progress?pool=puzzles');
  await click('Next puzzle');
  expect(getPuzzle).toHaveBeenLastCalledWith(true, expect.any(AbortSignal));
});

it('allows a full retry after a miss without submitting or scoring the puzzle again', async () => {
  play.mockResolvedValueOnce(missed);
  await renderPuzzle();
  await move('e2', 'g1');
  await tick();
  expect(container).toHaveTextContent('e2–g1 missed it');
  expect(container).toHaveTextContent('1180-20');
  await click('Retry unrated');
  expect(container).toHaveTextContent('Practice won’t change your rating');
  await move('e2', 'g3');
  await tick();
  await move('c1', 'd2');
  await tick();
  expect(container).toHaveTextContent('Try another move');
  await move('c1', 'e3');
  await tick();
  expect(container).toHaveTextContent('Puzzle solved!');
  expect(container).toHaveTextContent('Unrated retry');
  expect(play).toHaveBeenCalledTimes(1);
});

it('confirms the rating cost before revealing a solution and supports stepping through it', async () => {
  play.mockResolvedValueOnce(missed);
  await renderPuzzle();
  await click('Show solution');
  expect(container).toHaveTextContent('counts as a miss');
  expect(play).not.toHaveBeenCalled();
  await click('Keep trying');
  expect(square('e2')).toBeEnabled();
  await click('Show solution');
  await click('Reveal anyway');
  await tick();
  expect(play).toHaveBeenCalledWith(puzzle, 'reveal');
  expect(container).toHaveTextContent('Solution · Bishop mate');
  await tick(900);
  expect(container).toHaveTextContent('Black played Ng3+');
  await click('Be3#');
  expect(container).toHaveTextContent('Follow the checking diagonal');
  expect(square('e3')).toHaveAttribute('aria-label', 'e3: Black bishop, last move');
  await click('Start');
  await tick(3000);
  expect(square('e2')).toHaveAttribute('aria-label', 'e2: Black knight');
});

it('resumes a saved position after a stale move instead of resubmitting', async () => {
  getPuzzle.mockResolvedValueOnce(puzzle).mockResolvedValueOnce(continued);
  play.mockRejectedValueOnce({isAxiosError: true, response: {status: 409}});
  await renderPuzzle();
  await move('e2', 'g3');
  expect(getPuzzle).toHaveBeenLastCalledWith(false, expect.any(AbortSignal));
  expect(container).toHaveTextContent('White replied with Kg1.');
  expect(play).toHaveBeenCalledTimes(1);
});

it('recovers from failed puzzle loads and network errors without double posting', async () => {
  getPuzzle.mockRejectedValueOnce(new Error('offline'));
  play.mockRejectedValueOnce(new Error('offline'));
  await renderPuzzle();
  await click('Try again');
  await move('e2', 'g3');
  expect(square('e2')).toBeDisabled();
  expect(container).toHaveTextContent('couldn’t confirm');
  await click('Reload puzzle');
  expect(square('e2')).toBeEnabled();
  expect(play).toHaveBeenCalledTimes(1);
});

it('lets guests practice without showing a personal rating, goal or streak', async () => {
  getPuzzle.mockResolvedValueOnce({...puzzle, rated: false});
  play.mockResolvedValueOnce({...missed, rated: false, delta: null});
  await renderPuzzle(true);
  expect(container).toHaveTextContent('Puzzle practice');
  expect(container).toHaveTextContent('Sign in to earn a puzzle rating and save your progress.');
  expect(container).not.toHaveTextContent('Solve streak');
  expect(container).not.toHaveTextContent('Daily goal');
  expect(container.querySelector('a')).toBeNull();
  await click('Show solution');
  await tick();
  expect(container).toHaveTextContent('Solution · Bishop mate');
});
