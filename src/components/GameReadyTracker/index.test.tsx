import {act, StrictMode} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {useLocation} from 'react-router-dom';

import {captureGameplayEvent} from 'utils/gameplayAnalytics';

import GameReadyTracker from './index';

jest.mock('react-router-dom', () => ({useLocation: jest.fn()}));
jest.mock('utils/gameplayAnalytics', () => ({
  ...jest.requireActual('utils/gameplayAnalytics'),
  captureGameplayEvent: jest.fn(),
}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const visibility = (state: DocumentVisibilityState) => {
  Object.defineProperty(document, 'visibilityState', {configurable: true, value: state});
  act(() => document.dispatchEvent(new Event('visibilitychange')));
};

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  (useLocation as jest.Mock).mockReturnValue({pathname: '/blackjack/home'});
  visibility('visible');
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.restoreAllMocks();
});

it('counts a mounted game once in StrictMode and only resumes after a visibility transition', () => {
  act(() =>
    root.render(
      <StrictMode>
        <GameReadyTracker />
      </StrictMode>,
    ),
  );
  expect(captureGameplayEvent).toHaveBeenCalledTimes(1);
  expect(captureGameplayEvent).toHaveBeenCalledWith('game_ready', 'blackjack', {section: 'game'});
  visibility('visible');
  expect(captureGameplayEvent).toHaveBeenCalledTimes(1);
  visibility('hidden');
  visibility('visible');
  visibility('visible');
  expect(captureGameplayEvent).toHaveBeenCalledTimes(2);
  expect(captureGameplayEvent).toHaveBeenLastCalledWith('game_resumed', 'blackjack', {
    elapsed_ms: expect.any(Number),
    reason: 'visibility_return',
    section: 'game',
  });
});

it('ignores unsupported routes and never counts polling or a disconnected listener as a return', () => {
  (useLocation as jest.Mock).mockReturnValue({pathname: '/profile/1'});
  act(() => root.render(<GameReadyTracker />));
  visibility('hidden');
  visibility('visible');
  expect(captureGameplayEvent).not.toHaveBeenCalled();
  (useLocation as jest.Mock).mockReturnValue({pathname: '/tribes/tournaments/4/home'});
  act(() => root.render(<GameReadyTracker />));
  act(() => root.render(<GameReadyTracker />));
  expect(captureGameplayEvent).toHaveBeenCalledTimes(1);
  act(() => root.render(null));
  visibility('hidden');
  visibility('visible');
  expect(captureGameplayEvent).toHaveBeenCalledTimes(1);
});

it('does not count the first reveal of a page opened in a hidden tab as a return', () => {
  visibility('hidden');
  act(() =>
    root.render(
      <StrictMode>
        <GameReadyTracker />
      </StrictMode>,
    ),
  );
  visibility('visible');
  expect(captureGameplayEvent).toHaveBeenCalledTimes(1);

  const now = jest.spyOn(Date, 'now').mockReturnValue(1000);
  visibility('hidden');
  now.mockReturnValue(2000);
  visibility('hidden');
  now.mockReturnValue(4000);
  visibility('visible');

  expect(captureGameplayEvent).toHaveBeenCalledTimes(2);
  expect(captureGameplayEvent).toHaveBeenLastCalledWith('game_resumed', 'blackjack', {
    elapsed_ms: 3000,
    reason: 'visibility_return',
    section: 'game',
  });
});
