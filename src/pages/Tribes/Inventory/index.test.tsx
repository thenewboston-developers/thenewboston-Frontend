import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {TribesState} from 'types/tribes';

import Inventory from './index';

jest.mock('utils/analytics', () => ({captureAnalyticsEvent: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const makeState = (): TribesState => ({
  activity: [],
  battle: null,
  catalog: {
    building_capacity: 3,
    buildings: {},
    currency: 'TNB',
    defenses: {},
    gather_capacity: 5,
    gather_rate: 10,
    items: ['timber'],
    land: {forest: {price: 40, resource: 'timber'}},
    max_members: 8,
    queue_seconds: 86400,
    recipes: {},
    trade_items: ['timber'],
    unit_capacity: 100,
    units: {},
  },
  jobs: [],
  listings: [],
  messages: [],
  plots: [],
  server_time: '2026-11-29T12:00:00Z',
  tournament: {
    ends_at: '2026-12-02T12:00:00Z',
    id: 1,
    is_participant: true,
    max_players: 16,
    player_count: 2,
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
      inventory: {timber: 20},
      members: [{id: 7, username: 'maya'}],
      motto: '',
      name: 'Iron Wolves',
      treasury: 200,
    },
    {
      color: '#43654b',
      description: '',
      emblem: '🦅',
      founder_id: 8,
      id: 2,
      inventory: null,
      members: [{id: 8, username: 'lee'}],
      motto: '',
      name: 'Rival Eagles',
      treasury: null,
    },
  ],
  units: [],
  viewer: {
    experience: {},
    id: 7,
    inventory: {timber: 10},
    is_participant: true,
    production: {},
    tribe_id: 1,
    username: 'maya',
    wallet_balance: 500,
  },
});

let container: HTMLDivElement;
let root: Root;
const action = jest.fn();
const buttonWith = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((button) => button.textContent!.trim() === text)!;
const click = async (text: string) => act(async () => buttonWith(text).click());

beforeEach(async () => {
  action.mockReset();
  action.mockResolvedValue(true);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  const state = makeState();
  await act(async () =>
    root.render(
      <MemoryRouter>
        <Inventory
          act={action}
          busy={false}
          canPlay
          now={Date.parse(state.server_time)}
          state={state}
          tribe={state.tribes[0]}
        />
      </MemoryRouter>,
    ),
  );
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

it('does not offer a TNB transfer even when another tribe is present', () => {
  expect(container).not.toHaveTextContent('Send TNB');
  expect(container.querySelector('[name="recipient_tribe_id"]')).toBeNull();
  expect(container.querySelectorAll('form')).toHaveLength(2);
  expect(buttonWith('Deposit TNB')).toBeEnabled();
  expect(buttonWith('Withdraw to my wallet')).toBeEnabled();
});

it.each([
  ['Deposit TNB', 'treasury_deposit'],
  ['Withdraw to my wallet', 'treasury_withdraw'],
])('keeps %s usable', async (button, expectedAction) => {
  const form = buttonWith(button).closest('form')!;
  const amount = form.querySelector<HTMLInputElement>('[name="amount"]')!;
  amount.value = '25';
  await click(button);
  expect(action).toHaveBeenCalledTimes(1);
  expect(action).toHaveBeenCalledWith(expectedAction, {amount: 25});
  expect(amount).toHaveValue(null);
  expect(container.querySelector('[data-flight="tnb"]')).not.toBeNull();
});

it('still sends goods from the warehouse to another tribe', async () => {
  await act(async () =>
    container.querySelector<HTMLButtonElement>('[aria-label="Timber: 20 in the warehouse"]')!.click(),
  );
  await act(async () => container.querySelector<HTMLInputElement>('[name="move-to-warehouse"]:not(:checked)')!.click());
  await click('Send 20 to Rival Eagles');
  expect(action).toHaveBeenCalledTimes(1);
  expect(action).toHaveBeenCalledWith('transfer_items', {
    destination: 'tribe',
    item: 'timber',
    quantity: 20,
    recipient_tribe_id: 2,
    source: 'tribe',
  });
  expect(container.querySelector('[data-flight="timber"]')).not.toBeNull();
});
