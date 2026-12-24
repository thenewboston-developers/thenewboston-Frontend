import {act} from 'react';
import {preload} from 'react-dom';
import {createRoot} from 'react-dom/client';
import {MemoryRouter, useLocation, useNavigationType} from 'react-router-dom';

import {preloadLobbyHero} from 'pages/Tribes/art/HeroScene';
import {RootState} from 'types';
import {getPageTitle} from 'utils/pageTitles';

import MainArea from './index';

jest.mock('react-dom', () => ({...jest.requireActual('react-dom'), preload: jest.fn()}));
jest.mock('api/assetPairs', () => ({getAssetPair: jest.fn(async () => ({id: 12, primary_currency: {id: 7}}))}));
jest.mock('components/Logout', () => () => null);
jest.mock('components/RequireAuthentication', () => () => null);
jest.mock('pages/Messages', () => () => null);
jest.mock('pages/Chess', () => () => <p>Chess game</p>);
jest.mock('pages/GameInvite', () => () => <p>Invitation preview</p>);
jest.mock('pages/Cometline', () => () => <p>Cometline sky</p>);
jest.mock('pages/Games', () => () => null);
jest.mock('pages/Startrail', () => () => <p>Startrail puzzle</p>);
jest.mock('pages/TexasHoldem', () => () => {
  const {useParams} = jest.requireActual('react-router-dom');
  const {id} = useParams();
  return <p>{id || 'Poker lobby'}</p>;
});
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
  ['/', '#general | Chats'],
  ['/feed', '#general | Chats'],
  ['/messages', 'Chats'],
  ['/messages/rooms/7', 'Chats'],
  ['/messages/saved', 'Saved | Chats'],
  ['/messages/7', 'alex (you) | Chats'],
  ['/messages/8', 'Sam | Chats'],
])('uses consistent chat titles for %s', (path, title) => {
  const state = {
    directMessages: {conversations: {8: {user: {username: 'Sam'}}}},
    self: {id: 7, username: 'alex'},
  } as unknown as RootState;
  expect(getPageTitle(path, '', state)).toBe(`${title} | thenewboston`);
});

it('labels the poker lobby and table without showing the table ID in the title', () => {
  const state = {} as RootState;
  expect(getPageTitle('/texas-holdem/home', '', state)).toBe("Texas Hold'em | thenewboston");
  expect(getPageTitle('/texas-holdem/table/95f00f61-f4da-4477-a52e-51d2ce793716', '', state)).toBe(
    "Table | Texas Hold'em | thenewboston",
  );
});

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
  ['/games/invite/1d14a893-86b7-4e33-babf-65c6b06c9321', 'Invitation preview'],
  ['/chess/home', 'Chess game'],
  ['/cometline/home', 'Cometline sky'],
  ['/startrail/home?date=2026-12-24', 'Startrail puzzle'],
  ['/chess/matches/42', 'Chess game'],
  ['/texas-holdem', 'Poker lobby'],
  ['/texas-holdem/home', 'Poker lobby'],
  ['/texas-holdem/table/95f00f61-f4da-4477-a52e-51d2ce793716', '95f00f61-f4da-4477-a52e-51d2ce793716'],
  ['/tribes', 'Tournament list'],
  ['/tribes/?source=home', 'Tournament list'],
  ['/tribes/guide', 'Full game'],
  ['/tribes/tournaments/12/world', 'Full game'],
])('routes %s to its own lazy entry', async (path, expected) => {
  window.matchMedia = jest.fn().mockReturnValue({matches: true});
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

it.each([
  {matches: true, src: 'tribes-hero-mobile.webp'},
  {matches: false, src: 'tribes-hero.webp'},
])('starts just the matching lobby picture ($src)', ({matches, src}) => {
  jest.mocked(preload).mockClear();
  window.matchMedia = jest.fn().mockReturnValue({matches});
  preloadLobbyHero();
  expect(preload).toHaveBeenCalledTimes(1);
  expect(preload).toHaveBeenCalledWith(src, {as: 'image', fetchPriority: 'high'});
});
