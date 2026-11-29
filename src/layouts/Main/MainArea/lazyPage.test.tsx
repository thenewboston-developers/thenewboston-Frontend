import {act, ComponentType, useState} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {Link, MemoryRouter, Route, Routes} from 'react-router-dom';

import {captureGameplayEvent} from 'utils/gameplayAnalytics';

import lazyPage from './lazyPage';

jest.mock('utils/gameplayAnalytics', () => ({
  ...jest.requireActual('utils/gameplayAnalytics'),
  captureGameplayEvent: jest.fn(),
}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const clickLink = async (label: string) => {
  const link = Array.from(container.querySelectorAll('a')).find((element) => element.textContent === label)!;
  await act(async () => link.click());
};

const render = async (Page: ComponentType) => {
  await act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <nav>
          <Link to="/">Feed</Link>
          <Link to="/checkers/home">Open game</Link>
          <Link to="/checkers/matches/1">Open match</Link>
        </nav>
        <Routes>
          <Route element={<p>The feed is ready</p>} path="/" />
          <Route element={<Page />} path="/checkers/*" />
        </Routes>
      </MemoryRouter>,
    ),
  );
};

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.restoreAllMocks();
});

it('downloads a product only when opened and shows a loading status without removing navigation', async () => {
  let resolveModule!: (module: {default: ComponentType}) => void;
  const load = jest.fn(
    () =>
      new Promise<{default: ComponentType}>((resolve) => {
        resolveModule = resolve;
      }),
  );
  const Page = lazyPage(load);
  await render(Page);

  expect(load).not.toHaveBeenCalled();
  expect(container.textContent).toContain('The feed is ready');

  await clickLink('Open game');

  expect(load).toHaveBeenCalledTimes(1);
  expect(container.querySelector('[role="status"]')?.textContent).toContain('Loading page');
  expect(container.querySelector('nav')).not.toBeNull();
  expect(captureGameplayEvent).not.toHaveBeenCalled();

  await act(async () => resolveModule({default: () => <p>The game is ready</p>}));

  expect(container.querySelector('[role="status"]')).toBeNull();
  expect(container.textContent).toContain('The game is ready');
  expect(captureGameplayEvent).toHaveBeenCalledWith('game_ready', 'checkers', {section: 'lobby'});
});

it('offers a manual document reload after a failed download and lets visitors navigate away', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  const load = jest.fn(() => Promise.reject(new Error('Loading chunk failed')));
  await render(lazyPage(load));

  await clickLink('Open game');

  expect(container.querySelector('[role="alert"]')?.textContent).toContain("We couldn't open this page");
  const reloadLink = container.querySelector('[role="alert"] a');
  expect(reloadLink?.textContent).toBe('Reload page');
  expect(reloadLink?.getAttribute('href')).toBe(window.location.href);
  expect(load).toHaveBeenCalledTimes(1);
  expect(captureGameplayEvent).toHaveBeenCalledWith('game_load_failed', 'checkers', {
    reason: 'render_failure',
    section: 'lobby',
  });
  expect((captureGameplayEvent as jest.Mock).mock.calls.some(([event]) => event === 'game_ready')).toBe(false);

  await clickLink('Feed');

  expect(container.querySelector('[role="alert"]')).toBeNull();
  expect(container.textContent).toContain('The feed is ready');
});

it('preserves product state across nested routes and does not download the module again', async () => {
  const Game = () => {
    const [count, setCount] = useState(0);
    return <button onClick={() => setCount(count + 1)}>{count} moves</button>;
  };
  const load = jest.fn(async () => ({default: Game}));
  await render(lazyPage(load));
  await clickLink('Open game');
  await act(async () => container.querySelector('button')!.click());

  await clickLink('Open match');

  expect(container.querySelector('button')?.textContent).toBe('1 moves');
  expect(load).toHaveBeenCalledTimes(1);
});
