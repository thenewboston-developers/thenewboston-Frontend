import {act} from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter, useLocation, useNavigationType} from 'react-router-dom';

import {RootState} from 'types';
import {getPageTitle} from 'utils/pageTitles';

import MainArea from './index';

jest.mock('components/Logout', () => () => null);
jest.mock('components/RequireAuthentication', () => () => null);
jest.mock('pages/Feed', () => () => null);
jest.mock('pages/Games', () => () => null);
jest.mock('pages/Tribes/Tournaments', () => () => <p>Tournament list</p>);
jest.mock('pages/Tribes', () => () => <p>Full game</p>);
jest.mock('components/GameReadyTracker', () => () => null);
jest.mock('pages/Battleship', () => () => null);
jest.mock('pages/LetItRide', () => () => null);
jest.mock('pages/Plinko', () => () => null);

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const Location = () => {
  const {hash, pathname, search} = useLocation();
  const navigation = useNavigationType();
  return (
    <output>
      {navigation} {pathname}
      {search}
      {hash} {getPageTitle(pathname, search, {} as RootState)}
    </output>
  );
};

it.each([
  ['/battleship', '/shoal-survey/home', 'Shoal Survey'],
  ['/battleship/matches/32', '/shoal-survey/matches/32', 'Match #32 | Shoal Survey'],
  ['/let-it-ride/home', '/lantern-five/home', 'Lantern Five'],
  ['/plinko/home', '/lumen-switchback/home', 'Lumen Switchback'],
])('replaces %s with the current page, preserving the query and fragment', async (from, to, title) => {
  const container = document.createElement('div');
  const root = createRoot(container);
  await act(async () =>
    root.render(
      <MemoryRouter
        future={{v7_relativeSplatPath: true, v7_startTransition: true}}
        initialEntries={[`${from}?source=link#history`]}
      >
        <Location />
        <MainArea />
      </MemoryRouter>,
    ),
  );
  expect(container).toHaveTextContent(`REPLACE ${to}?source=link#history ${title} | thenewboston`);
  act(() => root.unmount());
});

it.each([
  ['/tribes', 'Tournament list'],
  ['/tribes/?source=home', 'Tournament list'],
  ['/tribes/guide', 'Full game'],
  ['/tribes/tournaments/12/world', 'Full game'],
])('routes %s to its own lazy entry', async (path, expected) => {
  const container = document.createElement('div');
  const root = createRoot(container);
  await act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={[path]}>
        <MainArea />
      </MemoryRouter>,
    ),
  );
  expect(container).toHaveTextContent(expected);
  act(() => root.unmount());
});
