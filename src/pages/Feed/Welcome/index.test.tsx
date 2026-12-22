import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {Provider} from 'react-redux';
import {MemoryRouter, Route, Routes, useLocation} from 'react-router-dom';
import {configureStore} from '@reduxjs/toolkit';

import {createCheckersMatch} from 'api/checkers';
import checkers from 'store/checkers';
import {captureAnalyticsEvent} from 'utils/analytics';

import Welcome from '.';

jest.mock('api/checkers', () => ({createCheckersMatch: jest.fn()}));
jest.mock('axios', () => ({isAxiosError: () => false}));
jest.mock('utils/analytics', () => ({captureAnalyticsEvent: jest.fn()}));
jest.mock('utils/gameAnalytics', () => ({captureGameSignupClick: jest.fn()}));
jest.mock('store', () => ({store: {getState: jest.fn()}}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let store: ReturnType<typeof createStore>;

const createStore = () =>
  configureStore({reducer: {authentication: () => ({accessToken: null}), checkers, self: () => ({id: null})}});
const match = {guest_mode: true, id: 123, version: 1};
const playButton = () =>
  container.querySelector<HTMLButtonElement>('[data-ph-capture-attribute-click_target="play_checkers"]')!;
const randomUUID = jest.fn();

const Location = () => {
  const location = useLocation();
  return <output>{location.pathname + location.search}</output>;
};

const originalObserver = window.IntersectionObserver;
const disconnect = jest.fn();
const observe = jest.fn();
let visibility: (entries: {isIntersecting: boolean; intersectionRatio: number}[]) => void;

beforeEach(() => {
  localStorage.clear();
  window.IntersectionObserver = jest.fn((callback) => {
    visibility = callback;
    return {disconnect, observe};
  }) as unknown as typeof IntersectionObserver;
  jest.clearAllMocks();
  randomUUID.mockReturnValue('6cee70ee-0bbd-444f-a997-8037953c7fc0');
  Object.defineProperty(window, 'crypto', {configurable: true, value: {randomUUID}});
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  store = createStore();
  act(() =>
    root.render(
      <Provider store={store}>
        <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
          <Routes>
            <Route element={<Welcome />} path="/" />
            <Route element={<div />} path="*" />
          </Routes>
          <Location />
        </MemoryRouter>
      </Provider>,
    ),
  );
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  window.IntersectionObserver = originalObserver;
});

it('records a guest offer when the shortcut becomes visible', () => {
  expect(observe).toHaveBeenCalledWith(playButton());
  visibility([{isIntersecting: true, intersectionRatio: 0.2}]);
  expect(captureAnalyticsEvent).not.toHaveBeenCalled();
  visibility([{isIntersecting: true, intersectionRatio: 0.5}]);
  visibility([{isIntersecting: true, intersectionRatio: 1}]);
  expect(captureAnalyticsEvent).toHaveBeenCalledTimes(1);
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('welcome_game_shown', {game: 'checkers', variant: 'quick_play'});
  expect(disconnect).toHaveBeenCalledTimes(1);
});

it('opens a free guest board directly from home with the short guided endgame', async () => {
  (createCheckersMatch as jest.Mock).mockResolvedValueOnce(match);
  expect(playButton()).toHaveTextContent('Play a quick game');
  expect(playButton()).toHaveTextContent('2 jumps to win · No signup');
  await act(async () => playButton().click());

  expect(createCheckersMatch).toHaveBeenCalledWith({
    difficulty: 'easy',
    quick_play: true,
    mode: 'computer',
    request_id: '6cee70ee-0bbd-444f-a997-8037953c7fc0',
    stake_amount: 0,
    time_limit_seconds: 300,
  });
  expect(store.getState().checkers.matchesById[123]).toEqual(match);
  expect(container.querySelector('output')).toHaveTextContent('/checkers/matches/123');
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('welcome_action_clicked', {
    action: 'play_checkers',
    variant: 'quick_play',
  });
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('game_selected', {
    game: 'checkers',
    source: 'welcome',
    variant: 'quick_play',
  });
});

it('shows a recoverable error and retries a lost response without starting a second match', async () => {
  (createCheckersMatch as jest.Mock).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(match);
  await act(async () => playButton().click());
  expect(container.querySelector('[role="alert"]')).toHaveTextContent('Please try again');
  expect(playButton()).toBeEnabled();
  await act(async () => playButton().click());
  expect(randomUUID).toHaveBeenCalledTimes(1);
  expect(container.querySelector('output')).toHaveTextContent('/checkers/matches/123');
});

it('locks a pending start and ignores a late response after the visitor navigates away', async () => {
  let finish!: (value: typeof match) => void;
  (createCheckersMatch as jest.Mock).mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  act(() => playButton().click());
  expect(playButton()).toBeDisabled();
  act(() => playButton().click());
  expect(createCheckersMatch).toHaveBeenCalledTimes(1);
  act(() => container.querySelector<HTMLAnchorElement>('a[href="/games"]')!.click());
  await act(async () => finish(match));
  expect(container.querySelector('output')).toHaveTextContent('/games');
  expect(store.getState().checkers.matchesById).toEqual({});
});

it('keeps browsing the directory separate from starting Checkers', () => {
  const link = container.querySelector<HTMLAnchorElement>('a[href="/games"]')!;

  expect(link).toHaveTextContent('Browse games');

  act(() => link.click());

  expect(container.querySelector('output')).toHaveTextContent('/games');
  expect(createCheckersMatch).not.toHaveBeenCalled();
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('welcome_action_clicked', {action: 'play_free_games'});
});

it.each([
  ['Sign In', '/sign-in', 'sign_in'],
  ['Create Account', '/create-account', 'create_account'],
])('preserves the %s action and records only its static name', (label, path, action) => {
  const button = Array.from(container.querySelectorAll('button')).find((element) => element.textContent === label)!;

  act(() => button.click());

  expect(container.querySelector('output')).toHaveTextContent(path);
  expect(captureAnalyticsEvent).toHaveBeenCalledTimes(1);
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('welcome_action_clicked', {action});
});

it('keeps the regular shortcut on subsequent visits', async () => {
  act(() =>
    root.render(
      <Provider store={store}>
        <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} key="return">
          <Welcome />
        </MemoryRouter>
      </Provider>,
    ),
  );
  expect(playButton()).toHaveTextContent('Play Checkers');
  (createCheckersMatch as jest.Mock).mockResolvedValueOnce(match);
  await act(async () => playButton().click());
  expect(createCheckersMatch).toHaveBeenCalledWith(
    expect.objectContaining({mode: 'computer', difficulty: 'normal', time_limit_seconds: 900}),
  );
});
