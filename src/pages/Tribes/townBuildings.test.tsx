// The marketplace and the town hall: two buildings on every capital that open whole pages. The market is entered at a
// marketplace, and a country is governed at its town hall.

import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, useLocation} from 'react-router-dom';

import {getTribesPlot} from 'api/tribes';
import {TribesBuilding, TribesSite, TribesState} from 'types/tribes';

import Tribes from './index';
import {testState} from './testState';
import {useTribes} from './useTribes';

jest.mock('react-redux', () => ({useSelector: () => ({id: 1})}));
jest.mock('selectors/state', () => ({getSelf: jest.fn()}));
jest.mock('store', () => ({store: {getState: () => ({authentication: {accessToken: null}})}}));
jest.mock('api/tribes', () => ({
  checkTribesRemoval: jest.fn(),
  getTribesActivity: jest.fn(),
  getTribesMessages: jest.fn(),
  getTribesPlot: jest.fn(),
}));
jest.mock('./useTribes', () => ({useTribes: jest.fn(), errorMessage: () => 'Could not load plot.'}));
jest.mock('./art/HeroScene', () => () => null);
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let address = '';
let container: HTMLDivElement;
let root: Root;
let state: TribesState;
const action = jest.fn();

// Notes where the game is, so a test can tell where a button or an old address led
const Address = () => {
  const location = useLocation();
  address = `${location.pathname}${location.search}`;
  return null;
};

const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent?.trim() === text)!;
// An entry in the list of what stands on the open plot, found by the item's name
const entity = (name: string) =>
  Array.from(container.querySelectorAll('button[data-building-id]')).find((entry) =>
    entry.textContent?.startsWith(name),
  ) as HTMLButtonElement;
// The build menu's cards
const menuCards = () => Array.from(container.querySelectorAll<HTMLButtonElement>('button[aria-label*=" tiles, "]'));
// The page that opens below the plot's card for a marketplace or a town hall
const place = (name: string) => container.querySelector<HTMLElement>(`section[aria-label="${name}"]`);
const render = async (section = 'home') =>
  act(async () =>
    root.render(
      <MemoryRouter
        future={{v7_relativeSplatPath: true, v7_startTransition: true}}
        initialEntries={[`/tribes/tournaments/1/${section}`]}
      >
        <Address />
        <Tribes />
      </MemoryRouter>,
    ),
  );
const site = (id: number, placed: Partial<TribesSite> = {}): TribesSite => ({
  id,
  level: 1,
  plot_id: 1,
  status: 'ready',
  x: 0,
  y: 0,
  ...placed,
});
const standing = (item: string, id: number, placed: Partial<TribesBuilding> = {}): TribesBuilding => ({
  capacity: 0,
  id,
  item,
  level: 1,
  rate: 0,
  size: 3,
  status: 'ready',
  stored: 0,
  x: 0,
  y: 0,
  ...placed,
});
const tab = (text: string) =>
  Array.from(container.querySelectorAll<HTMLButtonElement>('nav button')).find((entry) =>
    entry.textContent?.startsWith(text),
  );

// Voting in the viewer's country is open for twelve more hours
const open = {
  closed: false as const,
  closes_at: '2026-12-11T00:00:00Z',
  id: 1,
  my_vote: null as number | null,
  opens_at: '2026-12-10T00:00:00Z',
};

// A game with a marketplace and a town hall on both capitals: the viewer's United States on plot 1, India on plot 5
const withTowns = () => {
  state.catalog.buildings = {
    ...state.catalog.buildings,
    marketplace: {resource: null, size: 3},
    town_hall: {resource: null, size: 3},
  };
  state.catalog.town = ['marketplace', 'town_hall'];
  state.catalog.unlevelled = ['marketplace', 'town_hall'];
  state.plots[0].buildings = ['marketplace', 'town_hall'];
  state.plots.push({
    buildings: ['marketplace', 'town_hall'],
    country_code: 'IN',
    id: 5,
    price: 0,
    terrain: 'land',
    tribe_id: 2,
    x: 2,
    y: 0,
  });
  state.tribes[0].capital_id = 1;
  state.tribes[0].sites = {marketplace: site(51), town_hall: site(52, {x: 4})};
  state.tribes[1].capital_id = 5;
  const town = (first: number) => [standing('marketplace', first), standing('town_hall', first + 1, {x: 4})];
  jest.mocked(getTribesPlot).mockImplementation(async (_tournament, plotId) => ({
    buildings: {1: town(51), 5: town(61)}[plotId] ?? [],
    plot: state.plots.find((entry) => entry.id === plotId)!,
    tile_size: 16,
    tiles: Array.from({length: 256}, (_, index) => ({terrain: 'grass', x: index % 16, y: Math.floor(index / 16)})),
  }));
};

beforeEach(() => {
  jest.clearAllMocks();
  address = '';
  state = testState();
  action.mockResolvedValue(true);
  jest.mocked(useTribes).mockImplementation(() => ({
    act: action,
    busy: false,
    error: '',
    loading: false,
    markMessagesRead: jest.fn(),
    now: Date.parse(state.server_time),
    pending: null,
    readFailed: false,
    refresh: jest.fn(),
    retry: jest.fn(),
    retrying: false,
    state,
    takeNotice: () => null,
    unconfirmed: false,
    uploadEmblem: jest.fn(),
    uploadMessageImage: jest.fn(),
  }));
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

describe('the marketplace', () => {
  test('takes the place of the Marketplace tab, and opens the whole market below the plot it stands on', async () => {
    withTowns();
    await render('world');
    expect(tab('Marketplace')).toBeUndefined();
    expect(tab('Countries')).toBeDefined();
    // It stands in every town from kickoff, so it is not in the build menu
    expect(menuCards().some((card) => card.getAttribute('aria-label')!.startsWith('Marketplace'))).toBe(false);

    await act(async () => entity('Marketplace').click());
    const market = place('Marketplace')!;
    expect(market).toHaveTextContent('Every country’s marketplace opens the same market');
    expect(market.querySelector('input[aria-label="Search the market"]')).not.toBeNull();
    expect(market).toHaveTextContent('How the market works');
    // The player is in the marketplace: the build menu and the list of what stands on the plot make way
    expect(menuCards()).toHaveLength(0);
    expect(entity('Town hall')).toBeUndefined();
    // It is a page of its own, below the plot's card and its map
    expect(market.closest('[role="group"]')!.contains(container.querySelector('[aria-label^="Plot map"]'))).toBe(false);

    await act(async () => button('Close').click());
    expect(place('Marketplace')).toBeNull();
    expect(entity('Marketplace')).toHaveFocus();
  });

  test('is where an address from when the market was a section leads', async () => {
    withTowns();
    await render('market');
    expect(address).toBe('/tribes/tournaments/1/world?plot=1&place=marketplace');
    expect(place('Marketplace')!.querySelector('input[aria-label="Search the market"]')).not.toBeNull();
  });

  test('of any country opens the market for a player without one', async () => {
    withTowns();
    state.viewer = {...state.viewer!, id: 9, tribe_id: null, username: 'newcomer'};
    await render('market');
    // The first marketplace standing: nobody needs a country to see what is for sale
    expect(address).toBe('/tribes/tournaments/1/world?plot=1&place=marketplace');
    const market = place('Marketplace')!;
    expect(market.querySelector('input[aria-label="Search the market"]')).not.toBeNull();
    expect(market).toHaveTextContent('Join a country to buy and sell.');
  });

  test('of another country opens the same market for a visitor', async () => {
    withTowns();
    await render('world?plot=5');
    await act(async () => entity('Marketplace').click());
    expect(place('Marketplace')!.querySelector('input[aria-label="Search the market"]')).not.toBeNull();
  });

  test('keeps its tab in a game where no marketplace stands', async () => {
    await render('market');
    expect(address).toBe('/tribes/tournaments/1/market');
    expect(tab('Marketplace')).toHaveAttribute('aria-current', 'page');
    expect(container.querySelector('input[aria-label="Search the market"]')).not.toBeNull();
  });

  test('is not open before kickoff, when an old address leads to the overview', async () => {
    state.tournament.status = 'upcoming';
    state.tournament.starts_at = '2026-12-11T00:00:00Z';
    await render('market');
    expect(address).toBe('/tribes/tournaments/1/home');
    expect(tab('Marketplace')).toBeUndefined();
  });
});

describe('the town hall', () => {
  const application = {
    id: 5,
    kind: 'application' as const,
    payer: 'personal' as const,
    status: 'pending',
    tribe_id: 1,
    user_id: 7,
    username: 'newcomer',
  };

  test('holds the country’s election, its citizens and the leader’s invitations and requests', async () => {
    withTowns();
    state.applications = [application];
    state.tribes[0].elections = [open];
    await render('world?plot=1&place=town_hall');
    const hall = place('Town hall')!;
    expect(hall).toHaveTextContent('Where your country is governed');
    // The ballot leads while the country votes
    expect(hall.querySelector('#election')).not.toBeNull();
    expect(hall).toHaveTextContent('2 citizens');
    expect(hall.querySelector('button[aria-label="Remove alex"]')).not.toBeNull();
    expect(hall.querySelector('[role="combobox"]')).not.toBeNull();
    expect(hall).toHaveTextContent('Membership requests');
    expect(hall).toHaveTextContent('newcomer');
    expect(menuCards()).toHaveLength(0);
  });

  test('brings the invite card into view for the overview’s link, ready for a name', async () => {
    withTowns();
    await render('world?plot=1&place=town_hall&invite=1');
    await act(async () => {
      await new Promise<void>((resolve) => {
        window.requestAnimationFrame(() => resolve());
      });
    });
    expect(place('Town hall')!.querySelector('[role="combobox"]')).toHaveFocus();
  });

  test('leaves the Countries page with what waits there and the way to it', async () => {
    withTowns();
    state.applications = [application];
    state.tribes[0].elections = [open];
    await render('rosters');
    // The count stays on the tab a player looks for their country under
    expect(tab('Countries')!.querySelector('[role="status"]')).toHaveAttribute(
      'aria-label',
      '1 request to join waiting for your answer, your vote in the election is needed',
    );
    expect(container).toHaveTextContent('Voting is open: your vote is needed');
    expect(container).toHaveTextContent('1 request to join waits for your answer');
    // The election, the citizens and the requests themselves are at the town hall
    expect(container.querySelector('#election')).toBeNull();
    expect(container.querySelector('button[aria-label="Remove alex"]')).toBeNull();
    expect(container.querySelector('[role="combobox"]')).toBeNull();
    expect(container).not.toHaveTextContent('Membership requests');
    // Every other country is still listed here
    expect(container).toHaveTextContent('Other countries');
    expect(container).toHaveTextContent('India');

    await act(async () => button('Open the town hall').click());
    expect(address).toBe('/tribes/tournaments/1/world?plot=1&place=town_hall');
    expect(place('Town hall')!.querySelector('#election')).not.toBeNull();
  });

  test('holds the vote that replaces the leader, and the Countries page says it waits there', async () => {
    withTowns();
    state.tribes[0].overthrows = [
      {
        against: 0,
        candidate_id: 2,
        closed_at: null,
        closes_at: '2026-12-11T00:00:00Z',
        id: 9,
        in_favor: 1,
        leader_id: 1,
        members: 2,
        my_vote: null,
        needed: 2,
        opened_at: '2026-12-10T00:00:00Z',
        proposer_id: 2,
        status: 'open',
        usernames: {'1': 'maya', '2': 'alex'},
      },
    ];
    await render('rosters');
    expect(tab('Countries')!.querySelector('[role="status"]')).toHaveAttribute(
      'aria-label',
      'your vote on replacing the leader is needed',
    );
    expect(container).toHaveTextContent('Vote on the leader: your vote is needed');
    expect(container.querySelector('#replace-leader')).toBeNull();

    await act(async () => button('Open the town hall').click());
    expect(address).toBe('/tribes/tournaments/1/world?plot=1&place=town_hall');
    expect(place('Town hall')!.querySelector('#replace-leader h2')).toHaveTextContent(
      'Should alex replace you as leader?',
    );
  });

  test('keeps a player’s own invitation on the Countries page, beside the countries', async () => {
    withTowns();
    state.tribes[0].leader_id = 2;
    state.applications = [{...application, inviter_id: 3, kind: 'invitation', payer: 'tribe', tribe_id: 2, user_id: 1}];
    await render('rosters');
    expect(container).toHaveTextContent('Membership requests');
    expect(button('Open the town hall')).toBeDefined();
  });

  test('is where the vote is asked for from the overview', async () => {
    withTowns();
    state.tribes[0].elections = [open];
    await render();
    await act(async () => button('Vote for your leader').click());
    expect(address).toBe('/tribes/tournaments/1/world?plot=1&place=town_hall');
    expect(place('Town hall')!.querySelector('#election')).not.toBeNull();

    await act(async () => tab('Overview')!.click());
    await act(async () => button('Vote now').click());
    expect(address).toBe('/tribes/tournaments/1/world?plot=1&place=town_hall');
  });

  test('is where a notification about the country’s government leads', async () => {
    withTowns();
    await render('town-hall');
    expect(address).toBe('/tribes/tournaments/1/world?plot=1&place=town_hall');
    expect(place('Town hall')).toHaveTextContent('2 citizens');
  });

  test('of another country shows a visitor that country, with the way to apply', async () => {
    withTowns();
    // A citizen who does not lead may apply to move
    state.tribes[0].leader_id = 2;
    await render('world?plot=5');
    await act(async () => entity('Town hall').click());
    const hall = place('Town hall')!;
    expect(hall).toHaveTextContent('Where India is governed.');
    expect(hall).toHaveTextContent('Fee to join');
    expect(hall).toHaveTextContent('sam');
    expect(hall.querySelector('button[aria-expanded]')).not.toBeNull();
    // Nothing of the visitor's own country is here
    expect(hall.querySelector('#election')).toBeNull();
    expect(hall).not.toHaveTextContent('Membership requests');

    await act(async () => button('See every country').click());
    expect(address).toBe('/tribes/tournaments/1/rosters');
  });

  test('does not stand in a game without one, where the Countries page holds the government', async () => {
    state.tribes[0].elections = [open];
    await render('town-hall');
    expect(address).toBe('/tribes/tournaments/1/rosters');
    expect(container.querySelector('#election')).not.toBeNull();
    expect(container.querySelector('button[aria-label="Remove alex"]')).not.toBeNull();
    expect(button('Open the town hall')).toBeUndefined();
  });
});
