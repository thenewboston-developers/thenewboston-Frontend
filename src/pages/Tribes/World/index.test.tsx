import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {TribesState} from 'types/tribes';

import {clearRequestedSite, requestedSite} from '../Workers/site';

import World from './index';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
// The viewer's tribe owns its home plot, an upgraded forest with the furnace, and a wilderness nothing can be built on
const makeState = (): TribesState => ({
  activity: [],
  battle: null,
  catalog: {
    building_capacity: 3,
    buildings: {
      farm: {land: ['plains'], resource: 'wheat'},
      furnace: {land: ['forest', 'plains', 'wilderness'], resource: null},
      lumber_camp: {land: ['forest'], resource: 'timber'},
    },
    currency: 'TNB',
    defenses: {},
    gather_capacity: 5,
    gather_rate: 10,
    items: ['timber', 'wheat', 'animal_hide'],
    land: {
      forest: {price: 40, resource: 'timber'},
      plains: {price: 30, resource: 'wheat'},
      wilderness: {price: 40, resource: 'animal_hide'},
    },
    max_members: 8,
    queue_seconds: 86400,
    recipes: {
      farm: {inputs: {timber: 15}, seconds: 3600, facility: null},
      furnace: {inputs: {timber: 15}, seconds: 3600, facility: null},
      lumber_camp: {inputs: {timber: 20}, seconds: 3600, facility: null},
    },
    trade_items: ['timber', 'wheat', 'animal_hide'],
    unit_capacity: 100,
    units: {},
  },
  jobs: [],
  listings: [],
  messages: [],
  plots: [
    {id: 1, x: 0, y: 0, terrain: 'plains', tribe_id: 1, price: 0, buildings: []},
    {id: 2, x: 1, y: 0, terrain: 'forest', tribe_id: 1, price: 40, buildings: ['lumber_camp', 'furnace']},
    {id: 3, x: 0, y: 1, terrain: 'wilderness', tribe_id: 1, price: 40, buildings: []},
    {id: 4, x: 1, y: 1, terrain: 'forest', tribe_id: null, price: 40, buildings: []},
  ],
  server_time: '2026-11-26T12:00:00Z',
  tournament: {
    ends_at: '2026-12-02T12:00:00Z',
    id: 1,
    is_participant: true,
    max_players: 16,
    player_count: 1,
    starts_at: '2026-11-25T12:00:00Z',
    status: 'active',
    title: 'Autumn Cup',
  },
  tribes: [
    {
      color: '#43654b',
      description: '',
      emblem: '🐺',
      founder_id: 7,
      id: 1,
      inventory: {},
      members: [{id: 7, username: 'maya'}],
      motto: '',
      name: 'Iron Wolves',
      treasury: 200,
    },
  ],
  units: [],
  viewer: {
    experience: {},
    id: 7,
    inventory: {},
    is_participant: true,
    production: {},
    tribe_id: 1,
    username: 'maya',
    wallet_balance: 500,
  },
  work_orders: [],
});

let container: HTMLDivElement;
let root: Root;
let state: TribesState;
const go = jest.fn();
const render = async () =>
  act(async () =>
    root.render(
      <MemoryRouter>
        <World act={jest.fn()} busy={false} canPlay go={go} now={0} state={state} tribe={state.tribes[0]} />
      </MemoryRouter>,
    ),
  );
const select = async (plotId: number) =>
  act(async () => (container.querySelector(`button[data-plot="${plotId}"]`) as HTMLButtonElement).click());
const buttonWith = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent!.trim() === text);

beforeEach(() => {
  clearRequestedSite();
  go.mockReset();
  state = makeState();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('tells a plot’s land upgrade apart from the tribe’s facilities and sends the player to build the upgrade', async () => {
  await render();
  // The home plot is selected to begin with: plains, with no farm yet
  expect(container).toHaveTextContent('Land upgradeNone yet');
  expect(container).not.toHaveTextContent('Tribe facilities');
  await act(async () => buttonWith('Add a farm')!.click());
  expect(requestedSite()).toEqual({plotId: 1});
  expect(go).toHaveBeenCalledWith('production');

  await select(2);
  expect(container).toHaveTextContent('Land upgradeLumber camp · +10 an hour');
  expect(container).toHaveTextContent('Tribe facilitiesFurnace');
  expect(buttonWith('Add a lumber camp')).toBeUndefined();

  await select(3);
  expect(container).toHaveTextContent('Land upgradeNone for this land');

  // Land nobody owns can be upgraded by whoever buys it, and there is nothing to build on it yet
  await select(4);
  expect(container).toHaveTextContent('Land upgradeNone yet');
  expect(buttonWith('Add a lumber camp')).toBeUndefined();
});
