import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, useLocation} from 'react-router-dom';

import {captureAnalyticsEvent} from 'utils/analytics';

import Welcome from '.';

jest.mock('utils/analytics', () => ({captureAnalyticsEvent: jest.fn()}));
jest.mock('utils/gameAnalytics', () => ({captureGameSignupClick: jest.fn()}));
jest.mock('store', () => ({store: {getState: jest.fn()}}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const Location = () => {
  const location = useLocation();
  return <output>{location.pathname + location.search}</output>;
};

beforeEach(() => {
  jest.clearAllMocks();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <Welcome />
        <Location />
      </MemoryRouter>,
    ),
  );
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('lets a visitor discover free games before creating an account', () => {
  const link = container.querySelector<HTMLAnchorElement>('a[href="/games"]')!;

  expect(link).toHaveTextContent('Play free games');
  expect(container).toHaveTextContent('No account needed to play against the computer.');

  act(() => link.click());

  expect(container.querySelector('output')).toHaveTextContent('/games');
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
