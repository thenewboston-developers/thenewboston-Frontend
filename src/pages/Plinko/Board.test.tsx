import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {CasinoBet} from 'types/casino';

import Board from './Board';
import {BEAM_DURATION, crystalPoint} from './utils';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;
let frames: Map<number, FrameRequestCallback>;
let frameId: number;
const complete = jest.fn();
const turn = jest.fn();
const bet = {
  game: 'plinko',
  request_id: 'first',
  rules_version: 1,
  status: 'settled',
  result: {draw: 0, path: Array(12).fill(0), slot: 0, multiplier: 50},
} as CasinoBet;
const secondBet = {
  ...bet,
  request_id: 'second',
  result: {draw: 4095, path: Array(12).fill(1), slot: 12, multiplier: 50},
};
const advance = (time: number) => {
  const current = [...frames.values()];
  frames.clear();
  act(() => current.forEach((callback) => callback(time)));
};
const render = (bets: CasinoBet[], animate = true, lastBet: CasinoBet | null = null) => {
  act(() => root.render(<Board animate={animate} bets={bets} lastBet={lastBet} onComplete={complete} onTurn={turn} />));
};

beforeEach(() => {
  jest.clearAllMocks();
  frames = new Map();
  frameId = 0;
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    frameId += 1;
    frames.set(frameId, callback);
    return frameId;
  });
  jest.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
    frames.delete(id);
  });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.restoreAllMocks();
});

it('keeps independent trajectories and completion times when another beam arrives', () => {
  render([bet]);
  advance(0);
  advance(400);
  const firstBeam = container.querySelector('[data-beam-id="first"] circle')!;
  const firstHeight = firstBeam.getAttribute('cy');
  render([bet, secondBet]);
  expect(firstBeam).toHaveAttribute('cy', firstHeight);
  expect(container.querySelectorAll('[data-beam-id]')).toHaveLength(2);
  advance(500);
  advance(BEAM_DURATION);
  expect(complete).toHaveBeenCalledTimes(1);
  expect(complete).toHaveBeenCalledWith(bet);
  expect(firstBeam).toHaveAttribute('cx', String(crystalPoint(12, 12, 0).x));
  expect(firstBeam).toHaveAttribute('cy', String(crystalPoint(12, 12, 0).y));
  const requests = (window.requestAnimationFrame as jest.Mock).mock.calls.length;
  render([secondBet], true, bet);
  advance(BEAM_DURATION + 500);
  expect(complete).toHaveBeenCalledTimes(2);
  expect(complete).toHaveBeenLastCalledWith(secondBet);
  expect(container.querySelector('[data-beam-id="second"] circle')).toHaveAttribute(
    'cx',
    String(crystalPoint(12, 12, 12).x),
  );
  expect(window.requestAnimationFrame).toHaveBeenCalledTimes(requests);
});

it('uses new sound callbacks without restarting a beam and skips a backlog after a delayed frame', () => {
  render([bet]);
  advance(0);
  advance(200);
  expect(turn).toHaveBeenCalledWith(0);
  const updatedTurn = jest.fn();
  const requests = (window.requestAnimationFrame as jest.Mock).mock.calls.length;
  act(() => root.render(<Board animate bets={[bet]} lastBet={null} onComplete={complete} onTurn={updatedTurn} />));
  expect(window.requestAnimationFrame).toHaveBeenCalledTimes(requests);
  advance(BEAM_DURATION - 100);
  expect(updatedTurn).toHaveBeenCalledTimes(1);
  advance(BEAM_DURATION);
  expect(updatedTurn).toHaveBeenCalledTimes(1);
  expect(complete).toHaveBeenCalledTimes(1);
});

it('finishes reduced-motion launches once and renders recovered receipts without cues', () => {
  render([bet], false);
  expect(complete).toHaveBeenCalledTimes(1);
  expect(window.requestAnimationFrame).not.toHaveBeenCalled();
  expect(turn).not.toHaveBeenCalled();
  render([], false, bet);
  expect(complete).toHaveBeenCalledTimes(1);
  expect(turn).not.toHaveBeenCalled();
});

it('renders and lands a sixteen-step jackpot on the matching board', () => {
  const standard = {...bet, rules_version: 2, result: {draw: 0, path: Array(16).fill(0), slot: 0, multiplier: 1000}};
  act(() =>
    root.render(
      <Board animate bets={[standard]} lastBet={null} onComplete={complete} onTurn={turn} rulesVersion={2} />,
    ),
  );
  expect(container.querySelector('svg')).toHaveAttribute('aria-label', '16 turns through crystals to 17 payout exits');
  expect(container.querySelectorAll('title')).toHaveLength(17);
  advance(0);
  advance(BEAM_DURATION);
  expect(complete).toHaveBeenCalledWith(standard);
  expect(container.querySelector('[data-beam-id="first"] circle')).toHaveAttribute(
    'cx',
    String(crystalPoint(16, 16, 0).x),
  );
  expect(container.querySelector('[data-beam-id="first"] circle')).toHaveAttribute(
    'cy',
    String(crystalPoint(16, 16, 0).y),
  );
});

it('cancels every currently scheduled beam frame on unmount', () => {
  render([bet, secondBet]);
  advance(0);
  advance(200);
  const scheduled = [...frames.keys()];
  act(() => root.render(<div />));
  scheduled.forEach((id) => expect(window.cancelAnimationFrame).toHaveBeenCalledWith(id));
  expect(frames.size).toBe(0);
});
