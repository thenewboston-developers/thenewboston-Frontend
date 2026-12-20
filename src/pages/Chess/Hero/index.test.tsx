import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import Hero from '.';

jest.mock('api/chess', () => ({createChessMatch: jest.fn()}));
jest.mock('axios', () => ({isAxiosError: jest.fn()}));
jest.mock('components/AuthButtons', () => () => null);
jest.mock('components/UserSearchInput', () => () => <input name="opponent" />);
jest.mock('dispatchers/wallets', () => ({getAllUserWallets: jest.fn()}));
jest.mock('react-redux', () => ({useDispatch: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const renderHero = (pool: string, authenticated = true) => {
  act(() => {
    root.render(
      <MemoryRouter
        future={{v7_relativeSplatPath: true, v7_startTransition: true}}
        initialEntries={[`/chess/home?pool=${pool}`]}
      >
        <Hero authenticated={authenticated} />
      </MemoryRouter>,
    );
  });
};

beforeEach(() => {
  container = document.createElement('div');
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  localStorage.clear();
});

it.each([
  ['blitz', 300],
  ['rapid', 900],
  ['classical', 1800],
] as const)('opens a rated %s challenge from the selected progress chart', (pool, seconds) => {
  renderHero(pool);
  expect(container.querySelector('[value="human"]')).toBeChecked();
  expect(container.querySelector(`[value="${seconds}"]`)).toBeChecked();
  expect(container.querySelector('[name="stake_amount"]')).toHaveValue(null);
  expect(container).toHaveTextContent('Time per player · Rated');
  expect(
    Array.from(container.querySelectorAll('[name="time_limit_seconds"] + span small'), (node) => node.textContent),
  ).toEqual(['Blitz', 'Rapid', 'Rapid', 'Classical']);
});

it('keeps a saved ten minute clock for a Rapid challenge', () => {
  localStorage.setItem('thenewboston.chess.setup', JSON.stringify({time: 600}));
  renderHero('rapid');
  expect(container.querySelector('[value="600"]')).toBeChecked();
});

it.each([
  ['puzzles', true],
  ['blitz', false],
] as const)('keeps practice selected for pool %s when authenticated is %s', (pool, authenticated) => {
  renderHero(pool, authenticated);
  expect(container.querySelector('[value="computer"]')).toBeChecked();
  expect(container).toHaveTextContent('Time per player · Unrated');
});
