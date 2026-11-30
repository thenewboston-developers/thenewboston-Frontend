import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, Route, Routes, useLocation} from 'react-router-dom';

import {getTribesMessages} from 'api/tribes';
import {TribesState} from 'types/tribes';

import Tribes from './index';
import {useTribes} from './useTribes';

jest.mock('api/tribes', () => ({
  getTribesActivity: jest.fn(),
  getTribesMessages: jest.fn(),
}));
let mockUserId = 7;
jest.mock('react-redux', () => ({useSelector: () => ({id: mockUserId})}));
jest.mock('selectors/state', () => ({getSelf: jest.fn()}));
jest.mock('utils/authentication', () => ({getAuthenticationPath: (path: string) => path}));
jest.mock('./useTribes', () => ({useTribes: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
const now = new Date('2026-11-26T12:00:00Z').getTime();
const makeState = (): TribesState => ({
  activity: [],
  battle: null,
  catalog: {
    building_capacity: 3,
    buildings: {workshop: {land: ['forest'], resource: null}},
    currency: 'TNB',
    defenses: {barricade: 30},
    gather_capacity: 5,
    gather_rate: 10,
    items: ['timber', 'lumber', 'catapult'],
    land: {forest: {price: 40, resource: 'timber'}},
    max_members: 8,
    queue_seconds: 86400,
    recipes: {
      lumber: {inputs: {timber: 2}, seconds: 120, facility: null},
      catapult: {inputs: {lumber: 20}, seconds: 7200, facility: 'workshop'},
    },
    trade_items: ['timber', 'lumber'],
    unit_capacity: 100,
    units: {catapult: {damage: 80, range: 2}},
  },
  jobs: [],
  listings: [
    {account: 'personal', id: 40, item: 'timber', kind: 'sell', price: 2, quantity: 100, tribe_id: null, user_id: null},
  ],
  messages: [],
  plots: [
    {id: 1, x: 0, y: 0, terrain: 'forest', tribe_id: 1, price: 40, buildings: ['workshop']},
    {id: 2, x: 1, y: 0, terrain: 'forest', tribe_id: 2, price: 40, buildings: []},
  ],
  tournament: {
    id: 1,
    title: 'Autumn Cup',
    max_players: 16,
    player_count: 3,
    is_participant: true,
    status: 'active',
    starts_at: '2026-11-25T12:00:00Z',
    ends_at: '2026-12-02T12:00:00Z',
  },
  server_time: '2026-11-26T12:00:00Z',
  tribes: [
    {
      id: 1,
      name: 'Iron Wolves',
      emblem: '🐺',
      color: '#43654b',
      description: 'Builders',
      motto: 'Together',
      founder_id: 7,
      members: [
        {id: 7, username: 'maya'},
        {id: 8, username: 'alex'},
      ],
      treasury: 200,
      inventory: {timber: 30},
    },
    {
      id: 2,
      name: 'Golden Owls',
      emblem: '🦉',
      color: '#876634',
      description: 'Neighbors',
      motto: 'Watchful',
      founder_id: 9,
      members: [{id: 9, username: 'sam'}],
      treasury: null,
      inventory: null,
    },
  ],
  units: [
    {
      id: 10,
      tribe_id: 1,
      controller_id: 7,
      item: 'catapult',
      quantity: 2,
      plot_id: 1,
      target_id: 2,
      valid_target_ids: [2],
    },
    {
      id: 11,
      tribe_id: 1,
      controller_id: 8,
      item: 'catapult',
      quantity: 1,
      plot_id: 1,
      target_id: null,
      valid_target_ids: [2],
    },
    {id: 12, tribe_id: 2, controller_id: 9, item: 'catapult', quantity: 1, plot_id: 2, valid_target_ids: [1]},
  ],
  viewer: {
    id: 7,
    username: 'maya',
    is_participant: true,
    tribe_id: 1,
    wallet_balance: 500,
    inventory: {timber: 12},
    production: {timber: 12},
    experience: {},
  },
});
let container: HTMLDivElement;
let root: Root;
let state: TribesState;
let game: ReturnType<typeof useTribes>;
const action = jest.fn().mockResolvedValue(true);
const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent === text)!;
const click = async (text: string) => act(async () => button(text).click());
let pathname = '';
const LocationProbe = () => {
  pathname = useLocation().pathname;
  return null;
};
const render = async (path = '/tribes/tournaments/1/home') =>
  act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={[path]}>
        <Routes>
          <Route element={<Tribes />} path="/tribes/*" />
          <Route element={<div>Profile</div>} path="/profile/:id" />
        </Routes>
        <LocationProbe />
      </MemoryRouter>,
    ),
  );
const type = async (input: HTMLInputElement, value: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', {bubbles: true}));
  });
const startUpcoming = () => {
  state.tournament = {
    ...state.tournament,
    ends_at: '2026-12-04T12:00:00Z',
    starts_at: '2026-11-27T12:00:00Z',
    status: 'upcoming',
  };
  state.listings = [];
  state.plots = [];
  state.units = [];
};
const submit = async (text: string) =>
  act(async () =>
    button(text)
      .closest('form')!
      .dispatchEvent(new Event('submit', {bubbles: true, cancelable: true})),
  );

beforeEach(() => {
  localStorage.clear();
  mockUserId = 7;
  state = makeState();
  action.mockClear();
  game = {
    act: action,
    busy: false,
    error: '',
    loading: false,
    markMessagesRead: jest.fn().mockResolvedValue(undefined),
    now,
    pending: null,
    refresh: jest.fn(),
    retry: jest.fn().mockResolvedValue(true),
    retrying: false,
    state,
    unconfirmed: false,
    uploadEmblem: jest.fn().mockResolvedValue(true),
  };
  jest.mocked(useTribes).mockImplementation(() => game);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.restoreAllMocks();
});

// jsdom never loads pictures, so a chosen file "loads" with the dimensions a test gives it
const stubPictures = (width: number, height = width) => {
  URL.createObjectURL = jest.fn(() => 'blob:preview');
  URL.revokeObjectURL = jest.fn();
  jest.spyOn(window, 'Image').mockImplementation(() => {
    const picture = {naturalHeight: height, naturalWidth: width} as HTMLImageElement;
    Object.defineProperty(picture, 'src', {set: () => window.setTimeout(() => picture.onload?.(new Event('load')))});
    return picture;
  });
};
const choose = async (scope: Element, file: File) => {
  const input = scope.querySelector('input[type="file"]') as HTMLInputElement;
  Object.defineProperty(input, 'files', {configurable: true, value: [file]});
  await act(async () => {
    input.dispatchEvent(new Event('change', {bubbles: true}));
    await new Promise((resolve) => {
      window.setTimeout(resolve, 5);
    });
  });
};
const emblemFile = () => new File(['picture'], 'otters.png', {type: 'image/png'});

it('uses real wallet and treasury balances and submits a deposit without a tournamental currency grant', async () => {
  await render();
  await click('Inventory');
  expect(container).toHaveTextContent('500 TNB');
  expect(container).toHaveTextContent('200 TNB');
  const form = button('Deposit TNB').closest('form')!;
  (form.querySelector('[name="amount"]') as HTMLInputElement).value = '25';
  await submit('Deposit TNB');
  expect(action).toHaveBeenCalledWith('treasury_deposit', {amount: 25});
  expect(container).toHaveTextContent('All members can spend or withdraw shared TNB');
});

it('queues gathering against a selected owned plot with an explicit destination', async () => {
  await render();
  await click('Production');
  const form = button('Queue gathering').closest('form')!;
  await act(async () => (form.querySelector('[name="plot_id"][value="1"]') as HTMLInputElement).click());
  await submit('Queue gathering');
  expect(action).toHaveBeenCalledWith('queue', {kind: 'gather', plot_id: 1, hours: 4, destination: 'tribe'});
});

it('allows only the creator to retarget and submits an explicit null when clearing a target', async () => {
  await render();
  await click('Military');
  expect(container.querySelector('a[href="/profile/7"]:not([aria-hidden])')).toHaveTextContent('maya');
  expect(container.querySelector('a[href="/profile/7"][aria-hidden="true"]')).not.toBeNull();
  expect(
    Array.from(container.querySelectorAll('button')).filter((entry) => entry.textContent === 'Save deployment'),
  ).toHaveLength(1);
  expect(container).toHaveTextContent('Only the controlling player can change this deployment.');
  const form = button('Save deployment').closest('form')!;
  (form.querySelector('[name="target_id"]') as HTMLSelectElement).value = '';
  await submit('Save deployment');
  expect(action).toHaveBeenCalledWith('deploy', {unit_id: 10, plot_id: 1, target_id: null});
});

it('shows rival military targets as classified in public intelligence', async () => {
  await render();
  await click('World');
  await act(async () => (container.querySelector('[aria-label*="Golden Owls"]') as HTMLButtonElement).click());
  expect(container).toHaveTextContent('Target classified');
  expect(container.querySelector('a[href="/profile/9"]')).toHaveTextContent('sam');
});

it('stops economic mutations at the cutoff even before the server marks the tournament finished', async () => {
  game.now = new Date(state.tournament.ends_at).getTime();
  await render();
  await click('Inventory');
  expect(button('Deposit TNB')).toBeDisabled();
  await submit('Deposit TNB');
  expect(action).not.toHaveBeenCalled();
  expect(container).toHaveTextContent('The final battle cutoff has passed.');
});

const notices = () => container.querySelector('[aria-label="Notifications"]')!;
const field = (form: Element, name: string) => form.querySelector(`[name="${name}"]`) as HTMLInputElement;
const sheet = () => container.querySelector('[aria-label="Marketplace listings"]')!;
const quantityOf = (description: string) => sheet().querySelector(`[aria-label="${description}"]`) as HTMLInputElement;
const order = () => button('Buy')?.parentElement ?? button('Sell').parentElement!;

it('keeps uncertain transactions retryable and prevents a new economic action', async () => {
  game.busy = true;
  game.pending = {action: 'treasury_deposit', amount: 25, tournament_id: 1, request_id: 'pending-receipt'};
  game.unconfirmed = true;
  await render();
  await click('Inventory');
  expect(button('Deposit TNB')).toBeDisabled();
  await click('Retry last action');
  expect(game.retry).toHaveBeenCalledTimes(1);
  expect(notices()).toHaveTextContent('same transaction receipt prevents duplicate charges');
});

it('says nothing while a move is on its way and never puts a message into the page itself', async () => {
  game.busy = true;
  game.pending = {action: 'transfer_items', item: 'timber', tournament_id: 1, request_id: 'in-flight'};
  await render('/tribes/tournaments/1/inventory');
  expect(container.querySelector('[role="alert"]')).toBeNull();
  expect(container).not.toHaveTextContent('has not been confirmed');
  act(() => root.unmount());
  root = createRoot(container);
  game.busy = false;
  game.pending = null;
  game.error = 'Not enough iron ore in your pack.';
  await render('/tribes/tournaments/1/inventory');
  const alert = container.querySelector('[role="alert"]')!;
  expect(alert).toHaveTextContent('Not enough iron ore in your pack.');
  // Messages live in the floating stack, outside the flow of the page, so they cannot push it down
  expect(notices().contains(alert)).toBe(true);
  expect(container.querySelector('[aria-label="Tribes sections"]')!.parentElement!.contains(alert)).toBe(false);
  await act(async () => (notices().querySelector('[aria-label="Dismiss"]') as HTMLButtonElement).click());
  expect(container.querySelector('[role="alert"]')).toBeNull();
});

it('starts a purchase with an empty quantity that can be typed, cleared and typed again', async () => {
  await render();
  await click('Marketplace');
  const quantity = quantityOf('How many timber to buy at 2 TNB each');
  expect(quantity.value).toBe('');
  expect(order()).toHaveTextContent('Total—500 TNB in my wallet');
  // An order with nothing in it is not sent
  await submit('Buy');
  expect(action).not.toHaveBeenCalled();
  await type(quantity, '1');
  expect(order()).toHaveTextContent('Total2 TNBof 500 TNB in my wallet');
  await type(quantity, '');
  expect(quantity.value).toBe('');
  expect(order()).toHaveTextContent('Total—');
  await type(quantity, '25');
  expect(order()).toHaveTextContent('Total50 TNB');
  // No more than the listing has to offer
  await type(quantity, '2500');
  expect(quantity.value).toBe('100');
  await type(quantity, '3');
  action.mockResolvedValue(true);
  await submit('Buy');
  expect(action).toHaveBeenCalledWith('fill_listings', {account: 'personal', orders: [{listing_id: 40, quantity: 3}]});
  // What was bought is cleared, ready for the next order
  expect(quantityOf('How many timber to buy at 2 TNB each').value).toBe('');
});

it('buys everything typed into the list as one order with one account', async () => {
  state.catalog.trade_items = ['timber', 'lumber', 'stone'];
  state.listings = [
    {account: 'personal', id: 43, item: 'stone', kind: 'sell', price: 4, quantity: 30, tribe_id: null, user_id: null},
    {account: 'personal', id: 41, item: 'timber', kind: 'sell', price: 3, quantity: 50, tribe_id: null, user_id: null},
    {account: 'personal', id: 40, item: 'timber', kind: 'sell', price: 2, quantity: 100, tribe_id: 2, user_id: 9},
    {account: 'personal', id: 42, item: 'lumber', kind: 'sell', price: 6, quantity: 8, tribe_id: null, user_id: null},
    {account: 'personal', id: 44, item: 'stone', kind: 'buy', price: 5, quantity: 10, tribe_id: 2, user_id: 9},
  ];
  await render('/tribes/tournaments/1/market');
  // One list, one account choice and one button, however many listings there are
  const rows = Array.from(sheet().querySelectorAll('li'));
  expect(rows.map((row) => row.querySelector('strong')!.textContent)).toEqual(['Timber', 'Timber', 'Lumber', 'Stone']);
  // Listings of one item sit together, cheapest first
  expect(rows[0]).toHaveTextContent('2 TNB');
  expect(rows[0]).toHaveTextContent('sam · Golden Owls');
  expect(rows[1]).toHaveTextContent('3 TNB');
  expect(rows[1]).toHaveTextContent('Opening stock');
  expect(sheet().querySelectorAll('[role="radiogroup"][aria-label="Pay from"]')).toHaveLength(1);
  expect(Array.from(sheet().querySelectorAll('button')).map((entry) => entry.textContent)).toEqual(['Buy']);
  await type(quantityOf('How many timber to buy at 2 TNB each'), '20');
  await type(quantityOf('How many lumber to buy at 6 TNB each'), '5');
  await type(quantityOf('How many stone to buy at 4 TNB each'), '10');
  expect(rows[0]).toHaveTextContent('40 TNB');
  expect(order()).toHaveTextContent('Total110 TNBof 500 TNB in my wallet');
  expect(order()).toHaveTextContent('Goods go into my pack');
  await act(async () => (sheet().querySelector('[name="order-account"][value="tribe"]') as HTMLInputElement).click());
  expect(order()).toHaveTextContent('Goods go into the warehouse');
  expect(order()).toHaveTextContent('of 200 TNB in the treasury');
  await submit('Buy');
  expect(action).toHaveBeenCalledWith('fill_listings', {
    account: 'tribe',
    orders: [
      {listing_id: 40, quantity: 20},
      {listing_id: 42, quantity: 5},
      {listing_id: 43, quantity: 10},
    ],
  });
});

it('shares the resource allowance across listings and both payment accounts, then refills it', async () => {
  state.market_allowances = {
    timber: {available: 10, capacity: 100, full_at: '2026-11-26T13:30:00Z', refill_per_hour: 60},
  };
  state.listings.push({...state.listings[0], id: 41, price: 3});
  await render('/tribes/tournaments/1/market');
  expect(container.querySelector('[aria-label="Shared market purchase allowances"]')).toHaveTextContent('10 / 100');
  await type(quantityOf('How many timber to buy at 2 TNB each'), '8');
  await type(quantityOf('How many timber to buy at 3 TNB each'), '8');
  expect(button('Buy')).toBeDisabled();
  expect(order()).toHaveTextContent('Your tribe can buy 10 more timber now');
  await submit('Buy');
  expect(action).not.toHaveBeenCalled();
  await act(async () => (sheet().querySelector('[name="order-account"][value="tribe"]') as HTMLInputElement).click());
  expect(button('Buy')).toBeDisabled();
  game.now = now + 6 * 60000;
  await render();
  expect(button('Buy')).toBeEnabled();
  await submit('Buy');
  expect(action).toHaveBeenCalledWith('fill_listings', {
    account: 'tribe',
    orders: [
      {listing_id: 40, quantity: 8},
      {listing_id: 41, quantity: 8},
    ],
  });
});

it('says when an order costs more than the chosen account holds and offers the other one', async () => {
  state.viewer!.wallet_balance = 30;
  state.tribes[0].treasury = 150;
  await render('/tribes/tournaments/1/market');
  await type(quantityOf('How many timber to buy at 2 TNB each'), '40');
  expect(order()).toHaveTextContent('50 TNB more than my wallet holds.');
  await click('Use the treasury');
  expect(order()).toHaveTextContent('Total80 TNBof 150 TNB in the treasury');
  expect((sheet().querySelector('[name="order-account"][value="tribe"]') as HTMLInputElement).checked).toBe(true);
  // Neither account can pay for this one, so no way out is offered
  await type(quantityOf('How many timber to buy at 2 TNB each'), '100');
  expect(order()).toHaveTextContent('50 TNB more than the treasury holds.');
  expect(button('Use my wallet')).toBeUndefined();
});

it('only orders what the resource filter leaves on screen', async () => {
  state.listings.push({
    account: 'personal',
    id: 41,
    item: 'lumber',
    kind: 'sell',
    price: 6,
    quantity: 8,
    tribe_id: null,
    user_id: null,
  });
  await render('/tribes/tournaments/1/market');
  await type(quantityOf('How many timber to buy at 2 TNB each'), '10');
  await type(quantityOf('How many lumber to buy at 6 TNB each'), '2');
  expect(order()).toHaveTextContent('Total32 TNB');
  const filter = sheet().querySelector('select') as HTMLSelectElement;
  await act(async () => {
    filter.value = 'lumber';
    filter.dispatchEvent(new Event('change', {bubbles: true}));
  });
  expect(sheet().querySelectorAll('li')).toHaveLength(1);
  expect(order()).toHaveTextContent('Total12 TNB');
  await submit('Buy');
  expect(action).toHaveBeenCalledWith('fill_listings', {account: 'personal', orders: [{listing_id: 41, quantity: 2}]});
});

it('supplies several buy orders at once from the pack or the warehouse', async () => {
  state.listings = [
    {account: 'personal', id: 50, item: 'timber', kind: 'buy', price: 5, quantity: 40, tribe_id: 2, user_id: 9},
    {account: 'personal', id: 51, item: 'timber', kind: 'buy', price: 7, quantity: 6, tribe_id: 2, user_id: 9},
    {account: 'personal', id: 52, item: 'lumber', kind: 'buy', price: 9, quantity: 6, tribe_id: 2, user_id: 9},
  ];
  await render('/tribes/tournaments/1/market');
  expect(sheet()).toHaveTextContent('The stalls are empty');
  await radio('listing-view', 'Wanted3');
  const rows = Array.from(sheet().querySelectorAll('li'));
  // The best paid request comes first
  expect(rows[0]).toHaveTextContent('7 TNB');
  expect(rows[0]).toHaveTextContent('You have 12');
  // The pack holds no lumber, and the row says so instead of offering a field that cannot be used
  expect(rows[2]).toHaveTextContent('None in my pack');
  expect(rows[2].querySelector('input')).toBeNull();
  const best = quantityOf('How many timber to sell at 7 TNB each');
  const rest = quantityOf('How many timber to sell at 5 TNB each');
  // Never more than the request wants, or than the pack holds
  await type(best, '90');
  expect(best.value).toBe('6');
  await type(rest, '90');
  expect(rest.value).toBe('12');
  expect(order()).toHaveTextContent('You receive102 TNB');
  expect(order()).toHaveTextContent('My pack holds only 12 timber.');
  expect(order()).toHaveTextContent('TNB goes into my wallet');
  await type(rest, '6');
  expect(order()).toHaveTextContent('You receive72 TNBFor 2 orders');
  await submit('Sell');
  expect(action).toHaveBeenCalledWith('fill_listings', {
    account: 'personal',
    orders: [
      {listing_id: 51, quantity: 6},
      {listing_id: 50, quantity: 6},
    ],
  });
});

it('lists the player’s own orders with a way to cancel each', async () => {
  state.listings = [
    {account: 'personal', id: 60, item: 'timber', kind: 'sell', price: 3, quantity: 9, tribe_id: 1, user_id: 7},
    {account: 'tribe', id: 61, item: 'lumber', kind: 'buy', price: 8, quantity: 4, tribe_id: 1, user_id: 7},
  ];
  await render('/tribes/tournaments/1/market');
  // In the market itself the player's own listing is marked, and has no quantity to fill
  expect(sheet().querySelector('li')).toHaveTextContent('Your listing');
  expect(sheet().querySelector('li input')).toBeNull();
  await radio('listing-view', 'My listings2');
  const rows = Array.from(sheet().querySelectorAll('li'));
  expect(rows[0]).toHaveTextContent('Selling from my pack');
  expect(rows[1]).toHaveTextContent('Paying from the treasury');
  expect(sheet().querySelector('[aria-label="Pay from"]')).toBeNull();
  await act(async () => (rows[1].querySelector('button') as HTMLButtonElement).click());
  expect(action).toHaveBeenCalledWith('cancel_listing', {listing_id: 61});
});

it('draws a scene where a panel has nothing to show yet', async () => {
  state.units = [];
  state.jobs = [];
  const scenes = () =>
    Array.from(container.querySelectorAll('svg[data-scene]')).map((entry) => entry.getAttribute('data-scene'));
  await render();
  expect(container).toHaveTextContent('All quiet on the border');
  expect(container).toHaveTextContent('No weapons to aim yet');
  expect(container).toHaveTextContent('Your queue is empty');
  expect(container).toHaveTextContent('The campfire is lit');
  expect(container).toHaveTextContent('Your tribe’s story starts here');
  expect(scenes()).toEqual(['camp', 'camp', 'scroll', 'watch', 'range']);
  // A scene is decoration: the headline and the line under it carry the meaning
  expect(container.querySelector('svg[data-scene]')).toHaveAttribute('aria-hidden', 'true');
  await click('Military');
  expect(container).toHaveTextContent('No army yet');
  expect(scenes()).toEqual(['range']);
  state.listings = [];
  await click('Marketplace');
  expect(container).toHaveTextContent('The stalls are empty');
  expect(scenes()).toEqual(['stall']);
});

it('shows the market without anything to fill in to someone who cannot trade', async () => {
  state.tournament.status = 'finished';
  await render('/tribes/tournaments/1/market');
  expect(sheet().querySelector('li')).toHaveTextContent('Timber');
  expect(sheet().querySelector('li input')).toBeNull();
  expect(sheet().querySelector('button')).toBeNull();
});

it('leaves every amount for the player to enter', async () => {
  await render('/tribes/tournaments/1/inventory');
  const deposit = button('Deposit TNB').closest('form')!;
  expect(field(deposit, 'amount').value).toBe('');
  await submit('Deposit TNB');
  expect(action).not.toHaveBeenCalled();
  expect(field(button('Withdraw to my wallet').closest('form')!, 'amount').value).toBe('');
  // The tray suggests the whole stack, and that suggestion can be cleared and typed over
  await pick('Timber: 12 in your pack');
  const amount = container.querySelector('[aria-label="How many timber to move"]') as HTMLInputElement;
  expect(amount.value).toBe('12');
  await type(amount, '');
  expect(amount.value).toBe('');
  await submit('Store in the warehouse');
  expect(action).not.toHaveBeenCalled();
  await type(amount, '7');
  await submit('Store 7 in the warehouse');
  expect(action).toHaveBeenCalledWith('transfer_items', {
    destination: 'tribe',
    item: 'timber',
    quantity: 7,
    source: 'personal',
  });
  await click('Production');
  const workshop = button('Queue production').closest('form')!;
  expect(field(workshop, 'quantity').value).toBe('');
  expect(workshop).toHaveTextContent('Enter a quantity to see how long it takes.');
  await type(field(workshop, 'quantity'), '10');
  expect(workshop).toHaveTextContent('Takes you 20m. Done around');
  await type(field(workshop, 'quantity'), '');
  expect(field(workshop, 'quantity').value).toBe('');
  await click('Marketplace');
  const listing = button('Place listing').closest('form')!;
  expect(field(listing, 'quantity').value).toBe('');
  expect(field(listing, 'price').value).toBe('');
  expect(listing).toHaveTextContent('You receive when filled—');
  await type(field(listing, 'quantity'), '4');
  await type(field(listing, 'price'), '6');
  expect(listing).toHaveTextContent('You receive when filled24 TNB');
});

it('supports buying military batches with a required destination plot', async () => {
  state.listings = [
    {
      account: 'personal',
      escrow_unit: {controller_id: 9, plot_id: 2},
      id: 40,
      item: 'catapult',
      kind: 'sell',
      price: 12,
      quantity: 2,
      tribe_id: 2,
      user_id: 9,
    },
  ];
  await render();
  await click('Marketplace');
  expect(container.querySelector('a[href="/profile/9"]:not([aria-hidden])')).toHaveTextContent('sam');
  expect(container.querySelector('a[href="/profile/9"][aria-hidden="true"]')).not.toBeNull();
  const plot = sheet().querySelector('[aria-label="Where the catapult will be stationed"]') as HTMLSelectElement;
  await type(quantityOf('How many catapult to buy at 12 TNB each'), '1');
  // A batch of soldiers has to be stationed somewhere before it can be bought
  await submit('Buy');
  expect(action).not.toHaveBeenCalled();
  await act(async () => {
    plot.value = '1';
    plot.dispatchEvent(new Event('change', {bubbles: true}));
  });
  await submit('Buy');
  expect(action).toHaveBeenCalledWith('fill_listings', {
    account: 'personal',
    orders: [{listing_id: 40, plot_id: 1, quantity: 1}],
  });
});

it('reveals finished standings and personal contributions without enabling stale actions', async () => {
  state.tournament.status = 'finished';
  state.battle = {
    standings: [
      {
        tribe_id: 1,
        name: 'Iron Wolves',
        outgoing: 160,
        incoming: 80,
        raw_incoming: 100,
        blocked: 20,
        defense: 20,
        score: 80,
        rank: 1,
        attacks: [],
      },
    ],
    attacks: [{unit_id: 10, tribe_id: 1, target_id: 2, controller_id: 7, raw_damage: 160, effective_damage: 160}],
  };
  await render();
  expect(container).toHaveTextContent('The targeting reveal');
  expect(container.querySelector('a[href="/profile/7"]')).toHaveTextContent('maya');
  expect(container).toHaveTextContent('Your economic contribution');
  expect(container).toHaveTextContent('+80');
  await click('Inventory');
  expect(button('Deposit TNB')).toBeDisabled();
});

it('preserves the chosen payment account after buying goods', async () => {
  await render();
  await click('Marketplace');
  expect(container.querySelector('a[href^="/profile/"]')).toBeNull();
  const account = sheet().querySelector('[name="order-account"][value="tribe"]') as HTMLInputElement;
  await act(async () => account.click());
  await type(quantityOf('How many timber to buy at 2 TNB each'), '1');
  await submit('Buy');
  expect(action).toHaveBeenCalledWith('fill_listings', {account: 'tribe', orders: [{listing_id: 40, quantity: 1}]});
  expect(account.checked).toBe(true);
});

it('prevents teammates from filling their own shared treasury listing', async () => {
  state.listings[0] = {...state.listings[0], user_id: 8, tribe_id: 1, account: 'tribe'};
  await render();
  await click('Marketplace');
  expect(sheet().querySelector('li')).toHaveTextContent('Your tribe’s listing');
  expect(sheet().querySelector('li input')).toBeNull();
});

it('has no tribe page and no shared projects, and sends an old tribe address to the rosters', async () => {
  const sections = () =>
    Array.from(container.querySelectorAll('nav[aria-label="Tribes sections"] button')).map(
      (entry) => entry.textContent,
    );
  await render();
  // The rosters are looked at now and then, so they come after the sections a player works in. The battle report
  // has no section while there is no battle to report.
  expect(sections()).toEqual([
    'Overview',
    'World',
    'Production',
    'Inventory',
    'Marketplace',
    'Military',
    'Rosters',
    'How to play',
  ]);
  expect(container).not.toHaveTextContent(/project/i);
  act(() => root.unmount());
  root = createRoot(container);
  await render('/tribes/tournaments/1/tribe');
  expect(pathname).toBe('/tribes/tournaments/1/rosters');
  expect(button('Rosters')).toHaveAttribute('aria-current', 'page');
  // What the tribe page said about the viewer's own tribe is on the rosters
  const own = Array.from(container.querySelectorAll('article')).find(
    (entry) => entry.querySelector('h3')?.textContent === 'Iron Wolves',
  )!;
  expect(own).toHaveTextContent('Your tribe');
  expect(own.querySelector('a[href="/profile/8"]:not([aria-hidden])')).toHaveTextContent('alex');
  expect(own).toHaveTextContent('Captain');
  expect(own).toHaveTextContent('Every member has an equal say over the warehouse and the treasury.');
  expect(container).not.toHaveTextContent(/project/i);
  // Before kickoff the rosters are the overview, so that is where the old address lands
  act(() => root.unmount());
  root = createRoot(container);
  startUpcoming();
  await render('/tribes/tournaments/1/tribe');
  expect(pathname).toBe('/tribes/tournaments/1/rosters');
  expect(button('Overview')).toHaveAttribute('aria-current', 'page');
  expect(container).toHaveTextContent('The tribes of this tournament');
});

it('keeps the activity record on the overview in every phase', async () => {
  const record = () =>
    Array.from(container.querySelectorAll('section')).filter((entry) => entry.textContent?.includes('Tribe activity'));
  state.activity = [
    {
      created_at: '2026-11-26T09:00:00Z',
      id: 1,
      text: 'Stored 5 timber in the warehouse.',
      tribe_id: 1,
      user_id: 7,
      username: 'maya',
    },
  ];
  await render();
  expect(record()).toHaveLength(1);
  expect(record()[0]).toHaveTextContent('maya stored 5 timber in the warehouse.');
  // Shown once: the rosters of a tournament under way are not its overview
  await click('Rosters');
  expect(record()).toHaveLength(0);
  // Before kickoff the lobby is the overview
  act(() => root.unmount());
  root = createRoot(container);
  startUpcoming();
  await render();
  expect(container).toHaveTextContent('The tribes of this tournament');
  expect(record()).toHaveLength(1);
  // Once it is over the battle report is
  act(() => root.unmount());
  root = createRoot(container);
  state.tournament.status = 'finished';
  await render();
  expect(container).toHaveTextContent('Your economic contribution');
  expect(record()).toHaveLength(1);
  // The record belongs to a tribe, so a player without one is not shown an empty one
  act(() => root.unmount());
  root = createRoot(container);
  state.viewer = {...state.viewer!, tribe_id: null};
  await render();
  expect(record()).toHaveLength(0);
});

it('opens a section from its address and moves the address when another section is chosen', async () => {
  await render('/tribes/tournaments/1/market');
  expect(container).toHaveTextContent('Every tribe has something to offer.');
  expect(button('Marketplace')).toHaveAttribute('aria-current', 'page');
  await click('Inventory');
  expect(pathname).toBe('/tribes/tournaments/1/inventory');
  expect(container).toHaveTextContent('Only you can use what is in here');
  expect(container).not.toHaveTextContent('Every tribe has something to offer.');
});

const good = (description: string) => container.querySelector(`[aria-label="${description}"]`) as HTMLElement;
const pick = async (description: string) => act(async () => good(description).click());
const radio = async (name: string, text: string) =>
  act(async () =>
    Array.from(container.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`))
      .find((entry) => entry.closest('label')!.textContent === text)!
      .click(),
  );

it('shows the pack and the warehouse as two separate stores and stores a picked good in the warehouse', async () => {
  await render('/tribes/tournaments/1/inventory');
  const pack = container.querySelector('[data-store="pack"]')!;
  const warehouse = container.querySelector('[data-store="warehouse"]')!;
  expect(pack).toHaveTextContent('My pack');
  expect(pack.querySelector('a[aria-label="View maya\'s profile"]')).toHaveAttribute('href', '/profile/7');
  expect(pack).toHaveTextContent('12 goods');
  expect(warehouse).toHaveTextContent('Warehouse');
  expect(warehouse).toHaveTextContent('Shared by everyone in Iron Wolves');
  expect(warehouse).toHaveTextContent('30 goods');
  expect(pack.contains(good('Timber: 12 in your pack'))).toBe(true);
  expect(pack.contains(good('Lumber: none in your pack'))).toBe(true);
  expect(warehouse.contains(good('Timber: 30 in the warehouse'))).toBe(true);
  expect(container).not.toHaveTextContent('mine');
  await pick('Timber: 12 in your pack');
  expect(good('Timber: 12 in your pack')).toHaveAttribute('aria-pressed', 'true');
  expect(pack).toHaveTextContent('12 in your pack · 30 in the warehouse');
  await submit('Store 12 in the warehouse');
  expect(action).toHaveBeenCalledWith('transfer_items', {
    destination: 'tribe',
    item: 'timber',
    quantity: 12,
    source: 'personal',
  });
});

it('takes a chosen amount out of the warehouse and sends goods to another tribe or a teammate', async () => {
  state.tribes[0].members.push({id: 10, username: 'liam'});
  await render('/tribes/tournaments/1/inventory');
  await pick('Timber: 30 in the warehouse');
  await click('Half');
  await submit('Take 15 into my pack');
  expect(action).toHaveBeenLastCalledWith('transfer_items', {
    destination: 'personal',
    item: 'timber',
    quantity: 15,
    source: 'tribe',
  });
  await radio('move-to-warehouse', 'Another tribe');
  await submit('Send 15 to Golden Owls');
  expect(action).toHaveBeenLastCalledWith('transfer_items', {
    destination: 'tribe',
    item: 'timber',
    quantity: 15,
    recipient_tribe_id: 2,
    source: 'tribe',
  });
  await pick('Timber: 12 in your pack');
  await radio('move-to-pack', 'A teammate');
  const recipients = container.querySelector('[aria-label="Teammate"]')!;
  const alexProfile = recipients.querySelector('a[href="/profile/8"]') as HTMLAnchorElement;
  const alexChoice = recipients.querySelector('[aria-label="Give goods to alex"]') as HTMLInputElement;
  const liamChoice = recipients.querySelector('[aria-label="Give goods to liam"]') as HTMLInputElement;
  expect(alexProfile).toHaveTextContent('alex');
  expect(alexProfile.closest('label, button')).toBeNull();
  await act(async () => liamChoice.click());
  expect(button('Give 12 to liam')).toBeTruthy();
  await act(async () => alexChoice.click());
  await submit('Give 12 to alex');
  expect(action).toHaveBeenLastCalledWith('transfer_items', {
    destination: 'personal',
    item: 'timber',
    quantity: 12,
    recipient_user_id: 8,
    source: 'personal',
  });
  await act(async () => alexProfile.click());
  expect(pathname).toBe('/profile/8');
  expect(action).toHaveBeenCalledTimes(3);
});

it('puts a picked good back and keeps goods in view but out of reach once the tournament has closed', async () => {
  await render('/tribes/tournaments/1/inventory');
  await pick('Timber: 12 in your pack');
  await act(async () => good('Put the timber back').click());
  expect(good('Timber: 12 in your pack')).toHaveAttribute('aria-pressed', 'false');
  act(() => root.unmount());
  root = createRoot(container);
  game.now = new Date(state.tournament.ends_at).getTime();
  await render('/tribes/tournaments/1/inventory');
  expect(good('Timber: 12 in your pack').tagName).toBe('DIV');
  expect(good('Timber: 30 in the warehouse').tagName).toBe('DIV');
  expect(container).toHaveTextContent('Moving goods is closed for this tournament.');
});

it('keeps the warehouse closed to a player without a tribe', async () => {
  state.viewer = {...state.viewer!, inventory: {}, tribe_id: null};
  await render('/tribes/tournaments/1/inventory');
  expect(container).toHaveTextContent('The doors are closed');
  expect(container.querySelector('[data-store="warehouse"] [data-slot]')).toBeNull();
  expect(good('Timber: none in your pack')).not.toBeNull();
});

it('names the pack, warehouse, wallet and treasury the same way in every form, with the player’s own first', async () => {
  const names = (label: string) =>
    Array.from(container.querySelector(`[role="radiogroup"][aria-label="${label}"]`)!.querySelectorAll('label')).map(
      (entry) => entry.textContent,
    );
  await render('/tribes/tournaments/1/production');
  expect(names('Deposit output into')).toEqual(['My pack', 'Warehouse']);
  expect(names('Use materials from')).toEqual(['My pack', 'Warehouse']);
  await click('Marketplace');
  expect(names('Pay from')).toEqual(['My wallet', 'Treasury']);
  expect(names('Sell from')).toEqual(['My pack', 'Warehouse']);
});

it('leaves what the tribe holds to the inventory and the header instead of repeating it on the overview', async () => {
  await render();
  expect(container).not.toHaveTextContent('What we hold');
  expect(container).not.toHaveTextContent('Stock check');
  // The two TNB balances a player keeps an eye on stay in the header of every section
  const stats = Array.from(container.querySelectorAll('small'))
    .filter((entry) => entry.textContent === 'TNB')
    .map((entry) => entry.parentElement!.querySelector('span')!.textContent);
  expect(stats).toEqual(['Wallet', 'Treasury']);
});

it('has no history section: its old address opens the overview, which is the battle report once there is one', async () => {
  await render('/tribes/tournaments/1/history');
  expect(pathname).toBe('/tribes/tournaments/1/home');
  expect(button('Overview')).toHaveAttribute('aria-current', 'page');
  expect(button('History')).toBeUndefined();
  expect(container).toHaveTextContent('Make your next hour count.');
  expect(container).not.toHaveTextContent('The podium is waiting');
  // Before kickoff there is no battle to report either
  act(() => root.unmount());
  root = createRoot(container);
  startUpcoming();
  await render('/tribes/tournaments/1/history');
  expect(button('History')).toBeUndefined();
  expect(container).toHaveTextContent('The tribes of this tournament');
  // After the battle the report is the overview
  act(() => root.unmount());
  root = createRoot(container);
  state.tournament.status = 'finished';
  await render('/tribes/tournaments/1/history');
  expect(pathname).toBe('/tribes/tournaments/1/home');
  expect(button('Overview')).toHaveAttribute('aria-current', 'page');
  expect(button('History')).toBeUndefined();
  expect(container).toHaveTextContent('Tournament 1 / The Great War');
});

it('shows a facility with the tribe from the moment a member starts building it', async () => {
  state.plots[0].buildings = [];
  await render('/tribes/tournaments/1/production');
  const workshop = () => container.querySelector('[data-facility="workshop"]');
  expect(container).toHaveTextContent('0 of 1 built');
  expect(workshop()).toHaveTextContent('Not built');
  expect(workshop()).toHaveTextContent('Lets every member make catapult.');
  act(() => root.unmount());
  root = createRoot(container);
  state.jobs = [
    {
      completed: 0,
      destination: null,
      end_at: '2026-11-26T13:00:00Z',
      id: 60,
      item: 'workshop',
      kind: 'build',
      plot_id: 1,
      quantity: 1,
      source: 'tribe',
      start_at: '2026-11-26T12:00:00Z',
      status: 'working',
      tribe_id: 1,
      user_id: 8,
    },
  ];
  await render('/tribes/tournaments/1/production');
  expect(workshop()).toHaveTextContent('On its way');
  expect(workshop()).toHaveTextContent('alex is building it · ready around');
});

it('keeps the conversations on the overview, in every phase, and sends an old messages address there', async () => {
  const sections = () =>
    Array.from(container.querySelectorAll('nav[aria-label="Tribes sections"] button')).map(
      (entry) => entry.textContent,
    );
  const messages = () => container.querySelector('#messages');
  await render();
  expect(sections()).not.toContain('Messages');
  expect(messages()).toHaveTextContent('Talk with your tribe and the world');
  expect(messages()).toHaveTextContent('Around the campfire');
  const form = button('Send message').closest('form')!;
  (form.querySelector('[name="text"]') as HTMLTextAreaElement).value = 'Meet at the forge';
  await submit('Send message');
  expect(action).toHaveBeenCalledWith('message', {text: 'Meet at the forge', to_tribe_id: 1});
  await click('Production');
  expect(messages()).toBeNull();
  act(() => root.unmount());
  root = createRoot(container);
  await render('/tribes/tournaments/1/messages');
  expect(pathname).toBe('/tribes/tournaments/1/home');
  expect(button('Overview')).toHaveAttribute('aria-current', 'page');
  expect(messages()).not.toBeNull();
  // Before kickoff the lobby is the overview, and a tribe that is already formed can talk there
  act(() => root.unmount());
  root = createRoot(container);
  startUpcoming();
  await render();
  expect(container).toHaveTextContent('The tribes of this tournament');
  expect(messages()).not.toBeNull();
  // Conversations belong to tribes, so a player without one is not shown an empty chat
  act(() => root.unmount());
  root = createRoot(container);
  state.viewer = {...state.viewer!, tribe_id: null};
  await render();
  expect(messages()).toBeNull();
});

it('falls back to the overview for an address that is not a section', async () => {
  await render('/tribes/tournaments/1/nowhere');
  expect(button('Overview')).toHaveAttribute('aria-current', 'page');
  expect(container).toHaveTextContent('Make your next hour count.');
});

it('confirms a successful action and stays quiet when the action is rejected', async () => {
  // The confirmation follows the server's answer, which arrives after the submit handler has returned
  const settle = async () =>
    act(async () => {
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 0);
      });
    });
  const enter = () => {
    field(button('Deposit TNB').closest('form')!, 'amount').value = '25';
  };
  action.mockResolvedValue(true);
  await render('/tribes/tournaments/1/inventory');
  enter();
  await submit('Deposit TNB');
  await settle();
  expect(container.querySelector('[role="status"]')).toHaveTextContent('Deposited into the treasury.');
  expect(notices().contains(container.querySelector('[role="status"]'))).toBe(true);
  act(() => root.unmount());
  root = createRoot(container);
  action.mockResolvedValue(false);
  await render('/tribes/tournaments/1/inventory');
  enter();
  await submit('Deposit TNB');
  await settle();
  expect(action).toHaveBeenCalledTimes(2);
  expect(container.querySelector('[role="status"]')).toBeNull();
});

it('shows the lobby as the overview before kickoff and explains sections that open with the tournament', async () => {
  startUpcoming();
  await render();
  expect(container).toHaveTextContent('The tribes of this tournament');
  expect(container).toHaveTextContent('Tournament starts in');
  expect(Array.from(container.querySelectorAll('button')).some((entry) => entry.textContent === 'Rosters')).toBe(false);
  await click('World');
  expect(container).toHaveTextContent('A new world is being drawn');
  await click('Inventory');
  expect(container).toHaveTextContent('Empty shelves, for now');
  expect(Array.from(container.querySelectorAll('button')).some((entry) => entry.textContent === 'Deposit TNB')).toBe(
    false,
  );
});

it('shows organizer enrollment and assignment without self-service recruitment actions', async () => {
  startUpcoming();
  state.viewer = {...state.viewer!, tribe_id: null, is_participant: true};
  await render();
  expect(container).toHaveTextContent('You are enrolled. Your organizer will assign your tribe');
  expect(container).toHaveTextContent('The organizer enrolls players and assigns tribes');
  expect(container.querySelector('form')).toBeNull();
  expect(container).not.toHaveTextContent('Create tribe');
  expect(container).not.toHaveTextContent('Apply to join');
  expect(action).not.toHaveBeenCalled();
});

it('uses tournament dates instead of assuming a seven-day duration', async () => {
  state.tournament.ends_at = '2026-11-28T12:00:00Z';
  await render();
  expect(container).toHaveTextContent('Day 2 of 3');
  expect(container).not.toHaveTextContent('of 7');
  expect(container).toHaveTextContent('Autumn Cup');
});

it('lets only the founder change the emblem from the rosters, also after the tournament started', async () => {
  stubPictures(512);
  await render('/tribes/tournaments/1/rosters');
  const file = emblemFile();
  expect(container).toHaveTextContent('Upload emblem');
  await choose(container, file);
  expect(game.uploadEmblem).toHaveBeenCalledWith(file);
  act(() => root.unmount());
  root = createRoot(container);
  state.tribes[0].founder_id = 8;
  state.tribes[0].emblem_image = 'https://media.example/wolves.png';
  await render('/tribes/tournaments/1/rosters');
  expect(container).toHaveTextContent('Iron Wolves');
  expect(container.querySelector('input[type="file"]')).toBeNull();
});

it('shows uploaded emblems and player avatars in place of the emoji and the initial', async () => {
  startUpcoming();
  state.tribes[0].emblem_image = 'https://media.example/wolves.png';
  state.tribes[0].members[0].avatar = 'https://media.example/maya.png';
  await render();
  const card = Array.from(container.querySelectorAll('article')).find(
    (entry) => entry.querySelector('h3')!.textContent === 'Iron Wolves',
  )!;
  expect(card.querySelector('img[src="https://media.example/wolves.png"]')).not.toBeNull();
  expect(card).not.toHaveTextContent('🐺');
  // Every player is listed once, on their own tribe's card, with their picture, name and role
  const roster = card.querySelector('ul')!;
  expect(roster).toHaveAccessibleName('Iron Wolves: 2 of 8 members');
  const [maya, alex] = Array.from(roster.querySelectorAll('li'));
  expect(maya.querySelector('a[aria-hidden="true"] img')).toHaveAttribute('src', 'https://media.example/maya.png');
  expect(maya.querySelector('a[aria-hidden="true"]')).toHaveAttribute('href', '/profile/7');
  expect(maya.querySelector('a:not([aria-hidden])')).toHaveTextContent('maya');
  expect(maya).toHaveTextContent('You');
  expect(maya).toHaveTextContent('Captain');
  expect(alex.querySelector('a[aria-hidden="true"]')).toHaveTextContent('a');
  expect(alex.querySelector('a[aria-hidden="true"] img')).toBeNull();
  expect(alex.querySelector('a:not([aria-hidden])')).toHaveAttribute('href', '/profile/8');
  expect(alex).not.toHaveTextContent('Captain');
  expect(card).toHaveTextContent('2 of 8 places filled');
  expect(container.querySelectorAll('a[href="/profile/7"]:not([aria-hidden])')).toHaveLength(1);
  // A tribe without a picture keeps its shield and emoji
  const rival = Array.from(container.querySelectorAll('article')).find(
    (entry) => entry.querySelector('h3')!.textContent === 'Golden Owls',
  )!;
  expect(rival).toHaveTextContent('🦉');
  expect(rival.querySelector('a[href="/profile/9"]:not([aria-hidden])')).toHaveTextContent('sam');
  // A picture that fails to load falls back to the initial instead of a broken image
  await act(async () => {
    maya.querySelector('img')!.dispatchEvent(new Event('error'));
  });
  expect(maya.querySelector('a[aria-hidden="true"]')).toHaveTextContent('m');
});

it('marks the selected plot on the map and lets an adjacent unowned plot be purchased from the treasury', async () => {
  state.plots.push({buildings: [], id: 3, price: 40, terrain: 'forest', tribe_id: null, x: 0, y: 1});
  await render('/tribes/tournaments/1/world');
  const plot = container.querySelector('[data-plot="3"]') as HTMLButtonElement;
  await act(async () => plot.click());
  expect(plot).toHaveAttribute('aria-pressed', 'true');
  await click('Queue settlement');
  expect(action).toHaveBeenCalledWith('purchase_land', {plot_id: 3});
});

it('writes a lone tribe, player and plot in the singular', async () => {
  startUpcoming();
  state.tribes = [state.tribes[1]];
  await render();
  expect(container).toHaveTextContent('1 tribe');
  expect(container).toHaveTextContent('1 player');
  expect(container).not.toHaveTextContent('1 tribes');
  expect(container).not.toHaveTextContent('1 players');
});

it('puts what to build first at the head of the overview and opens Production on it', async () => {
  // A tribe with no workshop yet, in a tournament whose rules have a recipe for one
  state.catalog.recipes.workshop = {facility: null, inputs: {timber: 30}, seconds: 3600};
  state.plots[0].buildings = [];
  await render();
  expect(container).toHaveTextContent(
    'Build the workshop first.It lets every member make catapult. It costs 30 timber.',
  );
  const first = Array.from(container.querySelectorAll('strong')).find(
    (entry) => entry.textContent === 'Build the workshop first.',
  )!;
  const nothingQueued = Array.from(container.querySelectorAll('strong')).find(
    (entry) => entry.textContent === 'You have nothing queued.',
  )!;
  // eslint-disable-next-line no-bitwise
  expect(first.compareDocumentPosition(nothingQueued) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  jest.useFakeTimers();
  try {
    await act(async () =>
      Array.from(container.querySelectorAll('button'))
        .find((entry) => entry.textContent!.trim() === 'Build the workshop')!
        .click(),
    );
    expect(pathname).toBe('/tribes/tournaments/1/production');
    await act(async () => {
      jest.advanceTimersByTime(100);
    });
    // The form for the workshop is open, with nothing else to find first
    expect(container.querySelector('#facilities form')).not.toBeNull();
    expect(container.querySelector('#facilities h3')).toHaveTextContent('Build a workshop');
  } finally {
    jest.useRealTimers();
  }
});

it('shows unread diplomacy on every game section and leads back to the letters', async () => {
  state.diplomacy_unread = [{tribe_id: 2, unread_count: 3, latest_message_id: 40}];
  jest.mocked(getTribesMessages).mockResolvedValue({results: [], next_before: null});
  await render('/tribes/tournaments/1/production');
  const navigation = container.querySelector('[aria-label="Tribes sections"]')!;
  expect(navigation.querySelector('[aria-label="3 unread diplomacy messages"]')).toHaveTextContent('3');
  expect(container).toHaveTextContent('3 unread diplomacy messages from other tribes.');
  expect(container.querySelector('#messages')).toBeNull();
  await click('Read letters');
  expect(pathname).toBe('/tribes/tournaments/1/home');
  expect(container.querySelector('#messages')).not.toBeNull();
  expect(container.querySelector('[aria-label="3 unread messages from Golden Owls"]')).toHaveTextContent('3');
  expect(container.querySelector('[aria-label="Conversations"] [aria-pressed="true"]')).toHaveTextContent(
    'Golden Owls',
  );
});
