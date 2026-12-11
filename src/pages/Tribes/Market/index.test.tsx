import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getTribesPlot, getTribesPrices, getTribesTrades} from 'api/tribes';
import {
  TribesBuilding,
  TribesPanelProps,
  TribesPlotDetail,
  TribesPriceBoard,
  TribesState,
  TribesTrade,
  TribesTradesPage,
  TribesUnit,
} from 'types/tribes';
import {captureAnalyticsEvent} from 'utils/analytics';

import {testState} from '../testState';

import Market from './index';

jest.mock('utils/analytics', () => ({captureAnalyticsEvent: jest.fn()}));
jest.mock('api/tribes', () => ({getTribesPlot: jest.fn(), getTribesPrices: jest.fn(), getTribesTrades: jest.fn()}));
jest.mock('../useTribes', () => ({errorMessage: () => 'Could not load plot.'}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

// What stands on each plot, as the server would list it the next time the plot is read
let buildings: Record<number, TribesBuilding[]>;
let container: HTMLDivElement;
let root: Root;
let state: TribesState;
const action = jest.fn();
const go = jest.fn();
const catapult = {
  account: 'tribe' as const,
  id: 23,
  item: 'catapult',
  kind: 'sell' as const,
  price: 50,
  quantity: 1,
  tribe_id: 2,
  unit_id: 9,
  user_id: 3,
};

const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent?.trim() === text);
const change = async (element: Element | null, value: string) =>
  act(async () => {
    const prototype = element instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(element, value);
    element!.dispatchEvent(new Event('change', {bubbles: true}));
    element!.dispatchEvent(new Event('input', {bubbles: true}));
  });
const click = async (element: Element | null | undefined) => act(async () => (element as HTMLElement).click());
const labelled = (label: string) => container.querySelector(`[aria-label="${label}"]`);
const quantity = (id: number) => container.querySelector<HTMLInputElement>(`[name="quantity-${id}"]`);
// The listing forms open in dialogs drawn over the whole page, so their radios are found on the page
const radio = (name: string, value: string) =>
  document.querySelector<HTMLInputElement>(`[name="${name}"][value="${value}"]`)!;
// The rows of a list section, found by the start of its heading
const rows = (title: string) =>
  Array.from(
    Array.from(container.querySelectorAll('section h3'))
      .find((heading) => heading.textContent?.startsWith(title))
      ?.closest('section')
      ?.querySelectorAll('li') ?? [],
  );
const search = () => container.querySelector<HTMLInputElement>('input[type="search"]')!;
// A trade in the market's log: by default sam of India bought wheat from the opening market, as many as its ID
const trade = (id: number, fields: Partial<TribesTrade> = {}): TribesTrade => ({
  buyer: {account: 'personal', avatar: null, tribe_id: 2, user_id: 3, username: 'sam'},
  created_at: state.server_time,
  id,
  item: 'wheat',
  price: 1,
  quantity: id,
  seller: null,
  total: id,
  ...fields,
});
const tradePage = (results: TribesTrade[], fields: Partial<TribesTradesPage> = {}): TribesTradesPage => ({
  count: results.length,
  next_before: null,
  results,
  volume: results.reduce((sum, entry) => sum + entry.total, 0),
  ...fields,
});
// What the market's goods last sold for, half a day into the tournament: timber rose from 2 to 3 and wheat held at 1
const priceBoard = (): TribesPriceBoard => {
  const start = Date.parse(state.tournament.starts_at) / 1000;
  const quiet = {high: null, low: null, quantity: 0, trades: 0, volume: 0};
  return {
    as_of: state.server_time,
    interval: 3600,
    items: [
      {
        basis: 'first',
        candles: [
          [start + 3600, 2, 2, 2, 2, 4, 8],
          [start + 7200, 3, 3, 3, 3, 2, 6],
        ],
        change: 1,
        day: {high: 3, low: 2, quantity: 6, trades: 2, volume: 14},
        high: 3,
        item: 'timber',
        last: 3,
        last_at: state.server_time,
        low: 2,
        quantity: 6,
        reference: 2,
        trades: 2,
        volume: 14,
      },
      {
        basis: 'first',
        candles: [[start + 3600, 1, 1, 1, 1, 9, 9]],
        change: 0,
        day: {...quiet, high: 1, low: 1, quantity: 9, trades: 1, volume: 9},
        high: 1,
        item: 'wheat',
        last: 1,
        last_at: state.server_time,
        low: 1,
        quantity: 9,
        reference: 1,
        trades: 1,
        volume: 9,
      },
    ],
  };
};
const priceRows = () => Array.from(container.querySelectorAll('[aria-label="Prices"] li'));
const tape = () => container.querySelector('[aria-label="Prices over the past 24 hours"]')!;
const tradeRows = () => Array.from(container.querySelectorAll('[aria-label="Trade log"] li'));
// What a row of the log says, with its spaces evened out
const says = (row: Element) => row.textContent!.replace(/\s+/g, ' ');
const submit = async (form: HTMLFormElement | null) =>
  act(async () => {
    form!.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
  });
// The market's own order form is the only one on the page; the forms for new listings open in dialogs
const submitOrder = async () => submit(container.querySelector('form'));
// A card beside the market, or a dialog over the page, found by its title
const card = (title: string) => document.querySelector(`[aria-labelledby="${title}"]`)!;
const createField = (name: string) => card('market-create-title').querySelector<HTMLInputElement>(`[name="${name}"]`)!;
// A dialog: the one a weapon is bought in, or a listing form. It is drawn over the whole page, outside the market's
// own element.
const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
const dialogButton = (text: string) =>
  Array.from(dialog()?.querySelectorAll('button') ?? []).find((entry) => entry.textContent?.trim() === text);
// One of the dialog's two maps, found by the start of its label. Both are driven by the keyboard here.
const map = (name: string) => dialog()!.querySelector<HTMLElement>(`[role="application"][aria-label^="${name}"]`)!;
// The row button that opens the dialog for a listing
const placeAndBuy = (who: string, item: string, price: number) =>
  labelled(`Choose where ${who}’s ${item} stands, then buy it for ${price} TNB`) as HTMLButtonElement | null;
// Opens the dialog for a listing the way a browser does: the listing's button has the focus when it is pressed
const open = async (who: string, item: string, price: number) => {
  const opener = placeAndBuy(who, item, price)!;
  await act(async () => opener.focus());
  await click(opener);
};
// Opens a listing form the way a browser does: its button has the focus when it is pressed
const openForm = async (text: string) => {
  const opener = button(text)!;
  await act(async () => opener.focus());
  await click(opener);
};
const press = async (element: HTMLElement, keys: string[]) =>
  keys.reduce(
    (previous, key) =>
      previous.then(() =>
        act(async () => {
          element.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key}));
        }),
      ),
    Promise.resolve(),
  );
// The bar under the dialog's maps: what is bought, where it will stand and what the treasury pays
const review = () => dialog()!.querySelector('footer')!;
const render = async (props: Partial<TribesPanelProps> = {}) =>
  act(async () => {
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <Market
          act={action}
          busy={false}
          canPlay
          go={go}
          now={Date.parse(state.server_time)}
          state={state}
          tribe={state.tribes[0]}
          {...props}
        />
      </MemoryRouter>,
    );
  });

beforeEach(() => {
  jest.mocked(captureAnalyticsEvent).mockClear();
  action.mockReset().mockResolvedValue(true);
  buildings = {};
  go.mockReset();
  state = testState();
  // A plot's detail as the server sends it: every tile of the plot's own ground, and what stands there
  jest.mocked(getTribesPlot).mockReset();
  jest.mocked(getTribesPlot).mockImplementation(
    async (_tournament, plotId): Promise<TribesPlotDetail> => ({
      buildings: buildings[plotId] ?? [],
      plot: state.plots.find((entry) => entry.id === plotId)!,
      tile_size: 16,
      tiles: Array.from({length: 256}, (_, index) => ({terrain: 'grass', x: index % 16, y: Math.floor(index / 16)})),
    }),
  );
  jest.mocked(getTribesPrices).mockReset();
  jest.mocked(getTribesPrices).mockResolvedValue({as_of: state.server_time, interval: 3600, items: []});
  jest.mocked(getTribesTrades).mockReset();
  jest.mocked(getTribesTrades).mockResolvedValue(tradePage([]));
  // maya leads the United States and holds 5 timber; sam lives in India
  state.listings = [
    {id: 11, kind: 'sell', item: 'wheat', quantity: 50, price: 1, user_id: null, tribe_id: null, account: 'tribe'},
    {id: 21, kind: 'sell', item: 'timber', quantity: 12, price: 3, user_id: 3, tribe_id: 2, account: 'personal'},
    {id: 22, kind: 'sell', item: 'bread', quantity: 6, price: 4, user_id: 3, tribe_id: 2, account: 'tribe'},
    {id: 31, kind: 'buy', item: 'timber', quantity: 10, price: 2, user_id: 3, tribe_id: 2, account: 'personal'},
    {id: 32, kind: 'buy', item: 'wheat', quantity: 20, price: 1, user_id: 3, tribe_id: 2, account: 'tribe'},
    {id: 41, kind: 'sell', item: 'timber', quantity: 3, price: 5, user_id: 1, tribe_id: 1, account: 'personal'},
    {id: 42, kind: 'buy', item: 'bread', quantity: 4, price: 3, user_id: 2, tribe_id: 1, account: 'tribe'},
  ];
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('lists the opening market apart from players and countries, with each seller and their flag', async () => {
  await render();
  expect(radio('market-view', 'sale').closest('label')).toHaveTextContent('For sale4');
  expect(radio('market-view', 'wanted').closest('label')).toHaveTextContent('Wanted3');
  expect(radio('market-view', 'mine').closest('label')).toHaveTextContent('My listings2');
  expect(rows('Opening market')).toHaveLength(1);
  const [sam, own, india] = rows('Players and countries');
  expect(sam).toHaveTextContent('Timber');
  expect(sam).toHaveTextContent('sam · India');
  expect(sam.querySelector('[title="Flag of India"]')).not.toBeNull();
  expect(sam.querySelector('a[href="/profile/3"]')).not.toBeNull();
  expect(own).toHaveTextContent('Your listing');
  expect(own.querySelector('input')).toBeNull();
  expect(india).toHaveTextContent('India · listed by sam');
  expect(india.querySelector('[name="quantity-22"]')).not.toBeNull();
});

test('searches, filters by category and sorts the list', async () => {
  await render();
  await change(search(), 'india');
  expect(rows('Opening market')).toHaveLength(0);
  expect(rows('Players and countries')).toHaveLength(2);
  await click(labelled('Clear the search'));
  expect(search().value).toBe('');
  await click(radio('market-category', 'food'));
  expect(rows('Opening market')).toHaveLength(1);
  expect(rows('Players and countries').map((row) => row.querySelector('strong')?.textContent)).toEqual(['Bread']);
  await change(search(), 'stone');
  expect(container).toHaveTextContent('Nothing matches');
  expect(container).toHaveTextContent('No listing here matches “stone” in that category.');
  await click(button('Show everything'));
  expect(radio('market-category', 'all').checked).toBe(true);
  expect(search().value).toBe('');
  await change(labelled('Sort listings'), 'price-high');
  expect(
    rows('Players and countries').map((row) => row.querySelector('input')?.getAttribute('name') ?? 'your listing'),
  ).toEqual(['your listing', 'quantity-22', 'quantity-21']);
});

test('buys from several sellers in one order and says where the goods went', async () => {
  await render();
  await change(quantity(11), '5');
  await change(quantity(21), '4');
  await change(quantity(22), '99');
  // No more than a listing has left
  expect(quantity(22)!.value).toBe('6');
  expect(container).toHaveTextContent('3 lines · 15 items');
  expect(container).toHaveTextContent('Total41 TNB');
  expect(container).toHaveTextContent('Paid from your wallet · goods go into your pack');
  await submitOrder();
  expect(action).toHaveBeenCalledTimes(1);
  expect(action).toHaveBeenCalledWith('fill_listings', {
    account: 'personal',
    orders: [
      {listing_id: 11, quantity: 5},
      {listing_id: 21, quantity: 4},
      {listing_id: 22, quantity: 6},
    ],
  });
  expect(container).toHaveTextContent('Bought 5 wheat, 4 timber and 6 bread for 41 TNB. They are in your pack.');
  expect(quantity(21)!.value).toBe('');
  expect(container).toHaveTextContent('Nothing in your order yet');
});

test('keeps the order when the trade does not go through', async () => {
  action.mockResolvedValue(false);
  await render();
  await change(quantity(21), '2');
  await submitOrder();
  expect(action).toHaveBeenCalledTimes(1);
  expect(quantity(21)!.value).toBe('2');
  expect(container).not.toHaveTextContent('Bought');
});

test('points at the first quantity instead of sending an empty order', async () => {
  await render();
  await submitOrder();
  expect(action).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(quantity(11));
});

test('sells into buy orders, up to what the pack holds', async () => {
  await render();
  await click(radio('market-view', 'wanted'));
  const [timber, wheat, bread] = rows('Buy orders');
  expect(timber).toHaveTextContent('You have 5');
  expect(wheat).toHaveTextContent('None in your pack');
  expect(bread).toHaveTextContent('Your country’s listing');
  await change(quantity(31), '9');
  expect(quantity(31)!.value).toBe('5');
  expect(container).toHaveTextContent('You receive10 TNB');
  await submitOrder();
  expect(action).toHaveBeenCalledWith('fill_listings', {account: 'personal', orders: [{listing_id: 31, quantity: 5}]});
  expect(container).toHaveTextContent('Sold 5 timber for 10 TNB, paid into your wallet.');
});

test('offers the treasury when the wallet cannot cover the order', async () => {
  state.viewer!.wallet_balance = 10;
  await render();
  await change(quantity(21), '5');
  expect(container).toHaveTextContent('This order costs 5 TNB more than your wallet holds.');
  expect(button('Buy')).toBeDisabled();
  await submitOrder();
  expect(action).not.toHaveBeenCalled();
  await click(button('Pay from the treasury'));
  expect(radio('market-account', 'tribe').checked).toBe(true);
  expect(container).not.toHaveTextContent('more than your wallet holds');
  expect(button('Buy')).toBeEnabled();
  await submitOrder();
  expect(action).toHaveBeenCalledWith('fill_listings', {account: 'tribe', orders: [{listing_id: 21, quantity: 5}]});
  expect(container).toHaveTextContent('Bought 5 timber for 15 TNB. They are in the warehouse.');
});

test('offers no other account when it could not take the whole order', async () => {
  state.viewer!.wallet_balance = 10;
  state.tribes[0].storage!.materials = {used: 100, capacity: 100};
  await render();
  await change(quantity(21), '5');
  expect(container).toHaveTextContent('This order costs 5 TNB more than your wallet holds.');
  expect(button('Pay from the treasury')).toBeUndefined();
});

test('warns when the search hides part of the order', async () => {
  await render();
  await change(quantity(11), '2');
  await change(search(), 'timber');
  expect(quantity(11)).toBeNull();
  expect(container).toHaveTextContent('1 line in your order is hidden by your search.');
  await click(button('Show all'));
  expect(quantity(11)!.value).toBe('2');
});

test('asks before cancelling a listing and says what comes back', async () => {
  await render();
  await click(radio('market-view', 'mine'));
  expect(rows('Personal')).toHaveLength(1);
  expect(rows('Personal')[0]).toHaveTextContent('From your pack');
  expect(rows('United States')[0]).toHaveTextContent('Listed by alex');
  const cancel = labelled('Cancel the listing for 3 timber at 5 TNB each');
  await click(cancel);
  expect(cancel).toHaveAttribute('aria-expanded', 'true');
  expect(container).toHaveTextContent('Cancel this listing? 3 timber go back to your pack.');
  expect(document.activeElement).toBe(button('Keep it'));
  await click(button('Keep it'));
  expect(container).not.toHaveTextContent('Cancel this listing?');
  await click(labelled('Cancel the buy order for 4 bread at 3 TNB each'));
  expect(container).toHaveTextContent('Cancel this buy order? The 12 TNB set aside returns to the treasury.');
  await click(button('Cancel buy order'));
  expect(action).toHaveBeenCalledWith('cancel_listing', {listing_id: 42});
  expect(container).not.toHaveTextContent('Cancel this buy order?');
});

test('leaves weapons to the leader', async () => {
  state.viewer!.id = 2;
  state.listings = [
    {id: 23, kind: 'sell', item: 'catapult', quantity: 1, price: 50, user_id: 3, tribe_id: 2, account: 'tribe'},
    {id: 43, kind: 'sell', item: 'catapult', quantity: 1, price: 60, user_id: 1, tribe_id: 1, account: 'tribe'},
  ];
  await render();
  expect(rows('Players and countries')[0]).toHaveTextContent('Your leader buys weapons');
  expect(container).not.toHaveTextContent('Sell a weapon');
  await click(radio('market-view', 'mine'));
  expect(rows('United States')[0]).toHaveTextContent('Your leader manages it');
  expect(button('Cancel')).toBeUndefined();
});

test('gives a weapon no quantity, plot, column or row to fill in', async () => {
  state.listings = [catapult, {...catapult, id: 24, price: 70, unit_id: 10}];
  await render();
  expect(rows('Players and countries')).toHaveLength(2);
  expect(rows('Players and countries').some((row) => row.querySelector('input, select'))).toBe(false);
  expect(placeAndBuy('India', 'catapult', 50)).toHaveTextContent('Place and buy');
  expect(placeAndBuy('India', 'catapult', 70)).toHaveAttribute('aria-haspopup', 'dialog');
  // Weapons are bought one at a time, so the goods order never holds one
  expect(container).toHaveTextContent('Nothing in your order yet');
  expect(dialog()).toBeNull();
  expect(getTribesPlot).not.toHaveBeenCalled();
});

test('lets the leader choose a weapon’s spot on the plot map, review the charge and then buy it', async () => {
  state.listings = [catapult];
  await render();
  // The treasury pays for a weapon whichever account the goods order uses
  expect(radio('market-account', 'personal').checked).toBe(true);
  await open('India', 'catapult', 50);
  expect(dialog()).toHaveAttribute('aria-modal', 'true');
  expect(dialog()).toHaveAccessibleName('Buy and place the catapult');
  expect(dialog()).toHaveTextContent('Sold byIndia·3 × 3·80 damage, range 2 plots');
  expect(getTribesPlot).toHaveBeenCalledWith(1, 1, expect.any(AbortSignal));
  expect(dialog()).toHaveTextContent('Choose its spot on Capital');
  expect(dialog()).toHaveTextContent('No other country is within 2 plots of Capital.');
  expect(review()).toHaveTextContent('Choose where the catapult stands');
  expect(review()).toHaveTextContent(
    'Nothing is bought until you press Buy: 50 TNB from the treasury, which holds 200 TNB.',
  );
  expect(dialogButton('Buy for 50 TNB')).toBeDisabled();
  // The keyboard opened the listing, so the arrow keys carry the catapult straight away
  expect(map('Plot map')).toHaveFocus();
  await press(map('Plot map'), ['ArrowRight', 'ArrowDown', 'ArrowDown', 'Enter']);
  expect(action).not.toHaveBeenCalled();
  expect(dialog()).toHaveTextContent('Its spot on Capital');
  expect(review()).toHaveTextContent('Catapult from India, standing on Capital, tile 9, 10');
  expect(review()).toHaveTextContent('50 TNB from the United States treasury, which keeps 150 TNB.');
  // Enter chose the spot, and the next thing to press has the focus
  expect(dialogButton('Buy for 50 TNB')).toHaveFocus();
  await click(dialogButton('Buy for 50 TNB'));
  expect(action).toHaveBeenCalledTimes(1);
  expect(action).toHaveBeenCalledWith('fill_listings', {
    account: 'tribe',
    orders: [{listing_id: 23, plot_id: 1, quantity: 1, tile_x: 8, tile_y: 9}],
  });
  expect(review()).toHaveTextContent('Bought for 50 TNB from the treasury');
  expect(review()).toHaveTextContent('The catapult stands on Capital, tile 9, 10. It keeps its health and ammunition.');
  expect(dialogButton('Done')).toHaveFocus();
  // The Military page opens on the catapult, to aim it
  await click(dialogButton('Open Military'));
  expect(go).toHaveBeenCalledWith('military?weapon=9');
  expect(dialog()).toBeNull();
});

test('says which countries a weapon reaches from the open plot, and opens another of the country’s plots', async () => {
  state.listings = [catapult];
  state.plots = [
    ...state.plots,
    {id: 3, x: 2, y: 0, terrain: 'land', tribe_id: 2, country_code: 'IN', price: 0, buildings: []},
    {id: 4, x: 0, y: 1, terrain: 'land', tribe_id: 1, country_code: 'US', price: 0, buildings: []},
  ];
  await render();
  await open('India', 'catapult', 50);
  expect(dialog()).toHaveTextContent('From Capital it reaches India.');
  await press(map('Plot map'), ['Enter']);
  expect(review()).toHaveTextContent('standing on Capital, tile 8, 8');
  // Another plot of the country is opened on the world map, and the catapult is back in hand to be placed there
  await act(async () => map('World map').focus());
  await press(map('World map'), ['ArrowDown', 'Enter']);
  expect(getTribesPlot).toHaveBeenLastCalledWith(1, 4, expect.any(AbortSignal));
  expect(dialog()).toHaveTextContent('Choose its spot on South land');
  expect(review()).toHaveTextContent('Choose where the catapult stands');
  expect(dialogButton('Buy for 50 TNB')).toBeDisabled();
  // It can go back to the spot it had
  await click(dialogButton('Leave it where it was'));
  expect(dialog()).toHaveTextContent('Its spot on Capital');
  expect(review()).toHaveTextContent('standing on Capital, tile 8, 8');
  await click(dialogButton('Move it'));
  await act(async () => map('World map').focus());
  await press(map('World map'), ['ArrowDown', 'Enter']);
  await act(async () => map('Plot map').focus());
  await press(map('Plot map'), ['Enter']);
  await click(dialogButton('Buy for 50 TNB'));
  expect(action).toHaveBeenCalledWith('fill_listings', {
    account: 'tribe',
    orders: [{listing_id: 23, plot_id: 4, quantity: 1, tile_x: 7, tile_y: 7}],
  });
});

test('keeps a refused weapon order as it was, so only the spot has to be chosen again', async () => {
  action.mockResolvedValue(false);
  state.listings = [catapult];
  await render();
  await open('India', 'catapult', 50);
  await press(map('Plot map'), ['Enter']);
  await click(dialogButton('Buy for 50 TNB'));
  expect(action).toHaveBeenCalledTimes(1);
  expect(review()).toHaveTextContent('Catapult from India, standing on Capital, tile 8, 8');
  expect(review()).toHaveTextContent('The order did not go through, and nothing was paid.');
  expect(review()).toHaveTextContent('It is still here as you left it: 50 TNB from the United States treasury.');
  // The plot is read again, which shows whether something took the spot
  expect(getTribesPlot).toHaveBeenCalledTimes(2);
  expect(dialogButton('Buy for 50 TNB')).toBeEnabled();
  action.mockResolvedValue(true);
  await click(dialogButton('Move it'));
  expect(map('Plot map')).toHaveFocus();
  await press(map('Plot map'), ['ArrowRight', 'Enter']);
  await click(dialogButton('Buy for 50 TNB'));
  expect(action).toHaveBeenLastCalledWith('fill_listings', {
    account: 'tribe',
    orders: [{listing_id: 23, plot_id: 1, quantity: 1, tile_x: 8, tile_y: 7}],
  });
  expect(review()).toHaveTextContent('Bought for 50 TNB from the treasury');
});

test('hands the weapon back when something takes its spot before it is paid for', async () => {
  state.listings = [catapult];
  await render();
  await open('India', 'catapult', 50);
  await press(map('Plot map'), ['Enter']);
  expect(dialogButton('Buy for 50 TNB')).toBeEnabled();
  // A farm goes up on the chosen tiles, and the snapshot says the plot has changed
  buildings[1] = [{capacity: 100, id: 5, item: 'farm', level: 1, rate: 20, size: 2, status: 'ready', x: 8, y: 8}];
  state = {...state, plots: state.plots.map((plot) => (plot.id === 1 ? {...plot, buildings: ['farm']} : plot))};
  await render();
  expect(review()).toHaveTextContent('That spot is no longer free');
  expect(review()).toHaveTextContent('Your order is kept, and nothing was paid: choose another spot for the catapult.');
  expect(dialogButton('Buy for 50 TNB')).toBeDisabled();
  expect(action).not.toHaveBeenCalled();
  await press(map('Plot map'), ['ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'Enter']);
  expect(review()).toHaveTextContent('Catapult from India, standing on Capital, tile 4, 8');
  await click(dialogButton('Buy for 50 TNB'));
  expect(action).toHaveBeenCalledWith('fill_listings', {
    account: 'tribe',
    orders: [{listing_id: 23, plot_id: 1, quantity: 1, tile_x: 3, tile_y: 7}],
  });
});

test('says so when a weapon is sold to someone else while its spot is being chosen', async () => {
  state.listings = [catapult];
  await render();
  await open('India', 'catapult', 50);
  await press(map('Plot map'), ['Enter']);
  state = {...state, listings: []};
  await render();
  expect(review()).toHaveTextContent('This catapult is no longer for sale');
  expect(review()).toHaveTextContent('Nothing was paid.');
  expect(dialogButton('Buy for 50 TNB')).toBeUndefined();
  await click(dialogButton('Close'));
  expect(dialog()).toBeNull();
  expect(action).not.toHaveBeenCalled();
  // The listing's own button left with the listing, so the focus goes to the market itself
  expect(card('market-title')).toHaveFocus();
});

test('says what the treasury is short of before and after a spot is chosen, and sends nothing', async () => {
  state.listings = [catapult];
  state.tribes[0].treasury = 30;
  await render();
  await open('India', 'catapult', 50);
  expect(review()).toHaveTextContent('The United States treasury holds 30 TNB, 20 TNB short of the price.');
  await press(map('Plot map'), ['Enter']);
  expect(review()).toHaveTextContent('Catapult from India, standing on Capital, tile 8, 8');
  expect(review()).toHaveTextContent('The United States treasury holds 30 TNB, 20 TNB short of the price.');
  expect(dialogButton('Buy for 50 TNB')).toBeDisabled();
  // Buy cannot take the focus, so it rests on the way to move the catapult
  expect(dialogButton('Move it')).toHaveFocus();
  await click(dialogButton('Buy for 50 TNB'));
  expect(action).not.toHaveBeenCalled();
});

test('puts the purchase away on Escape and hands the focus back to the listing', async () => {
  state.listings = [catapult];
  await render();
  await open('India', 'catapult', 50);
  await press(map('Plot map'), ['Enter']);
  await click(dialogButton('Move it'));
  expect(dialogButton('Leave it where it was')).toBeDefined();
  // The first Escape only puts the catapult back on the spot it had
  await press(map('Plot map'), ['Escape']);
  expect(dialog()).not.toBeNull();
  expect(review()).toHaveTextContent('standing on Capital, tile 8, 8');
  await press(dialog()!, ['Escape']);
  expect(dialog()).toBeNull();
  expect(action).not.toHaveBeenCalled();
  expect(placeAndBuy('India', 'catapult', 50)).toHaveFocus();
});

test('offers a weapon no spot when the country holds no ground it can stand on', async () => {
  state.listings = [catapult];
  state.plots = state.plots.map((plot) => (plot.id === 1 ? {...plot, terrain: 'sea'} : plot));
  await render();
  expect(placeAndBuy('India', 'catapult', 50)).toBeNull();
  expect(rows('Players and countries')[0]).toHaveTextContent('No land plot to place it');
});

test('explains how a player without a country can trade again, and lets them cancel their own listings', async () => {
  state.viewer!.tribe_id = null;
  state.tribes[0].members = state.tribes[0].members.filter((member) => member.id !== 1);
  await render({canPlay: false, tribe: undefined});
  expect(container).toHaveTextContent('Join a country to buy and sell.');
  await click(button('Find a country'));
  expect(go).toHaveBeenCalledWith('rosters');
  expect(container.querySelector('[name^="quantity-"]')).toBeNull();
  expect(button('Buy')).toBeUndefined();
  expect(button('New listing')).toBeUndefined();
  expect(container).not.toHaveTextContent('Create a listing');
  await click(radio('market-view', 'mine'));
  expect(rows('Personal')).toHaveLength(1);
  await click(button('Cancel'));
  await click(button('Cancel listing'));
  expect(action).toHaveBeenCalledWith('cancel_listing', {listing_id: 41});
});

test('closes trading when the tournament ends', async () => {
  state.tournament.status = 'finished';
  await render({canPlay: false});
  expect(container).toHaveTextContent('Trading has closed. These listings were open when the tournament ended.');
  expect(container.querySelector('[name^="quantity-"]')).toBeNull();
  await click(radio('market-view', 'mine'));
  expect(labelled('Cancel the listing for 3 timber at 5 TNB each')).toBeDisabled();
});

test('closes trading while the final battle is fought', async () => {
  await render({canPlay: false, now: Date.parse(state.tournament.ends_at)});
  expect(container).toHaveTextContent('Trading is closed after the tournament ends.');
  expect(button('Buy')).toBeUndefined();
});

test('keeps the listing form out of the way, saying why to list, until it is asked for', async () => {
  await render();
  expect(document.querySelector('[name="kind"]')).toBeNull();
  const prompt = card('market-prompt-title');
  expect(prompt).toHaveTextContent('Trade on your own terms');
  expect(prompt).toHaveTextContent('Sell what you have spare for the TNB you ask.');
  expect(prompt).toHaveTextContent('Ask for what you need.');
  expect(prompt).toHaveTextContent('Cancel it and get back whatever has not sold.');

  // It opens on what is chosen first, with nothing filled in, and Escape puts it away
  await openForm('Create a listing');
  expect(dialog()).toHaveAttribute('aria-labelledby', 'market-create-title');
  expect(createField('item')).toHaveFocus();
  expect(createField('quantity').value).toBe('');
  expect(createField('price').value).toBe('');
  await press(createField('item'), ['Escape']);
  expect(dialog()).toBeNull();
  expect(button('Create a listing')).toHaveFocus();

  // Its close button, and a press on the dimmed page around it
  await openForm('Create a listing');
  await click(dialog()!.querySelector('[aria-label="Close"]'));
  expect(dialog()).toBeNull();
  await openForm('New listing');
  const overlay = document.querySelector('[data-tribes-dialog]')!;
  await act(async () => {
    overlay.dispatchEvent(new MouseEvent('pointerdown', {bubbles: true}));
  });
  await click(overlay);
  expect(dialog()).toBeNull();
  expect(button('New listing')).toHaveFocus();
  expect(action).not.toHaveBeenCalled();
});

test('creates a sell listing from the pack, refusing more than the pack holds', async () => {
  await render();
  await openForm('Create a listing');
  const create = card('market-create-title');
  expect(createField('item').value).toBe('timber');
  expect(create).toHaveTextContent('Lowest offer 3 TNB');
  expect(create).toHaveTextContent('Best request 2 TNB');
  await change(createField('quantity'), '6');
  await change(createField('price'), '3');
  expect(create).toHaveTextContent('Your pack holds only 5 timber.');
  expect(dialogButton('List for sale')).toBeDisabled();
  await change(createField('quantity'), '4');
  expect(create).toHaveTextContent('You receive when it sells12 TNB');
  expect(dialogButton('List for sale')).toBeEnabled();
  // A refused listing keeps the form open as it was
  action.mockResolvedValueOnce(false);
  await submit(create.querySelector('form'));
  expect(dialog()).not.toBeNull();
  expect(createField('quantity').value).toBe('4');
  await submit(create.querySelector('form'));
  expect(action).toHaveBeenLastCalledWith('create_listing', {
    account: 'personal',
    item: 'timber',
    kind: 'sell',
    price: 3,
    quantity: 4,
  });
  expect(dialog()).toBeNull();
  expect(button('Create a listing')).toHaveFocus();
});

test('places a buy order with its TNB set aside, saying when the account is short', async () => {
  await render();
  await openForm('Create a listing');
  const create = card('market-create-title');
  await click(radio('kind', 'buy'));
  await change(createField('item'), 'bread');
  await change(createField('quantity'), '300');
  await change(createField('price'), '4');
  expect(create).toHaveTextContent('This needs 200 TNB more than your wallet holds.');
  expect(dialogButton('Place buy order')).toBeDisabled();
  await change(createField('quantity'), '10');
  expect(create).toHaveTextContent('Set aside now40 TNB');
  await submit(create.querySelector('form'));
  expect(action).toHaveBeenCalledWith('create_listing', {
    account: 'personal',
    item: 'bread',
    kind: 'buy',
    price: 4,
    quantity: 10,
  });
});

// A weapon of the United States, standing on the capital unless a test says otherwise
const unit = (id: number, values: Partial<TribesUnit> = {}): TribesUnit => ({
  controller_id: 1,
  id,
  item: 'catapult',
  plot_id: 1,
  quantity: 1,
  size: 3,
  target_id: null,
  tribe_id: 1,
  valid_target_ids: [],
  x: id,
  y: 2,
  ...values,
});

test('sends a leader with no weapon to sell to the build menu', async () => {
  // A defense is never sold
  state.units = [unit(13, {item: 'stone_wall', size: 1})];
  await render();
  await openForm('Sell a weapon');
  const weapons = card('market-weapon-title');
  expect(weapons).toHaveTextContent(
    'Your country has no finished weapon to sell. Weapons are built on your land, from the build menu in World.',
  );
  expect(weapons.querySelector('[name="unit_id"]')).toBeNull();
  expect(dialogButton('Build a weapon in World')).toHaveFocus();
  await click(dialogButton('Build a weapon in World'));
  expect(go).toHaveBeenLastCalledWith('world?build=weapons');
  expect(dialog()).toBeNull();
});

test('lets the leader list one of the country’s weapons from where it stands', async () => {
  state.units = [unit(9, {x: 2})];
  await render();
  await openForm('Sell a weapon');
  const weapons = card('market-weapon-title');
  expect(weapons).toHaveTextContent(
    'A listed weapon stays where it stands and cannot fire. Its health and ammunition stay with it when sold.',
  );
  const select = weapons.querySelector<HTMLSelectElement>('[name="unit_id"]')!;
  expect(select).toHaveFocus();
  expect(Array.from(select.options, (option) => option.textContent)).toEqual([
    'Choose a weapon',
    'Catapult · Capital, tile 3, 3, 80 health, armed',
  ]);
  await change(select, '9');
  await change(weapons.querySelector('[name="price"]'), '120');
  await submit(weapons.querySelector('form'));
  expect(action).toHaveBeenCalledWith('create_listing', {
    account: 'tribe',
    item: 'catapult',
    kind: 'sell',
    price: 120,
    quantity: 1,
    unit_id: 9,
  });
  expect(dialog()).toBeNull();
});

test('tells the country’s weapons of one kind apart by where they stand and their condition', async () => {
  state.plots = [
    ...state.plots,
    {id: 4, x: 0, y: 1, terrain: 'land', tribe_id: 1, country_code: 'US', price: 0, buildings: []},
  ];
  // Sent in no order, as the server sends them
  state.units = [
    unit(14, {item: 'stone_wall', plot_id: 4, size: 1}),
    unit(12, {plot_id: 4, target_id: 2, valid_target_ids: [2]}),
    // One that is for sale already cannot be listed again
    unit(10, {listing_id: 50}),
    unit(11),
  ];
  await render();
  await openForm('Sell a weapon');
  const weapons = card('market-weapon-title');
  const select = weapons.querySelector<HTMLSelectElement>('[name="unit_id"]')!;
  // Plot by plot, and no defenses
  expect(select.querySelector('optgroup')).toBeNull();
  expect(Array.from(select.options, (option) => option.textContent)).toEqual([
    'Choose a weapon',
    'Catapult · Capital, tile 12, 3, 80 health, armed',
    'Catapult · South land, tile 13, 3, 80 health, armed',
  ]);
  expect(weapons).toHaveTextContent('Choose which weapon to sell. Each is listed with where it stands.');
  await change(select, '12');
  expect(weapons).toHaveTextContent('80 damage, range 2 plots. Its health and ammunition stay with it when sold.');
  await change(select, '11');
  expect(weapons).toHaveTextContent('80 damage, range 2 plots. Its health and ammunition stay with it when sold.');
});

test('says so when every weapon of the country is listed already', async () => {
  state.units = [unit(10, {listing_id: 50})];
  await render();
  await openForm('Sell a weapon');
  const weapons = card('market-weapon-title');
  expect(weapons).toHaveTextContent(
    'Every finished weapon is already listed, pinned by an incoming attack, or undergoing recovery work.',
  );
  expect(weapons.querySelector('[name="unit_id"]')).toBeNull();
});

test('says what a weapon for sale does, and where it stands only to its own country', async () => {
  state.units = [unit(12, {listing_id: 43, x: 4, y: 6}), unit(9, {listing_id: 23, plot_id: 3, tribe_id: 2})];
  state.listings = [
    catapult,
    {
      account: 'tribe',
      id: 43,
      item: 'catapult',
      kind: 'sell',
      price: 60,
      quantity: 1,
      tribe_id: 1,
      unit_id: 12,
      user_id: 1,
    },
  ];
  await render();
  const [theirs, ours] = rows('Players and countries');
  expect(theirs).toHaveTextContent('Catapult80 damage, range 2 plots · 80/80 health · ArmedIndia');
  expect(theirs).not.toHaveTextContent('tile');
  expect(ours).toHaveTextContent('Catapult80 damage, range 2 plots · 80/80 health · Armed · Capital, tile 5, 7');
  expect(ours).toHaveTextContent('Your listing');
  await click(radio('market-view', 'mine'));
  expect(rows('United States')[0]).toHaveTextContent(
    '80 damage, range 2 plots · 80/80 health · Armed · Capital, tile 5, 7',
  );
  // Cancelling leaves the weapon where it stands, without the target it lost when it was listed
  await click(button('Cancel'));
  expect(labelled('Confirm cancellation')).toHaveTextContent(
    'The catapult stays where it stands. It keeps its health and ammunition.',
  );
  await click(button('Cancel listing'));
  expect(action).toHaveBeenCalledWith('cancel_listing', {listing_id: 43});
});

test('sends an empty market’s visitors to a buy order', async () => {
  state.listings = [];
  await render();
  expect(container).toHaveTextContent('The stalls are empty');
  expect(button('Buy')).toBeUndefined();
  await click(button('Place a buy order'));
  expect(radio('kind', 'buy').checked).toBe(true);
  expect(document.activeElement).toBe(createField('item'));
});

test('tracks the disabled pack-full order once, its remedy, then resolution before a successful action', async () => {
  state.viewer!.storage = {used: 100, capacity: 100};
  await render();
  await change(quantity(21), '2');
  expect(button('Buy')).toBeDisabled();
  const properties = {
    action: 'fill_listings',
    game: 'tribes',
    reason: 'pack_full',
    screen: 'market',
    tournament_id: state.tournament.id,
  };
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('game_blocker_presented', expect.objectContaining(properties));
  await render();
  await render();
  expect(
    jest.mocked(captureAnalyticsEvent).mock.calls.filter(([event]) => event === 'game_blocker_presented'),
  ).toHaveLength(1);
  await click(radio('market-account', 'tribe'));
  expect(captureAnalyticsEvent).toHaveBeenCalledWith(
    'game_blocker_remedy_clicked',
    expect.objectContaining({...properties, remedy: 'switch_material_source'}),
  );
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('game_blocker_resolved', expect.objectContaining(properties));
  expect(button('Buy')).not.toBeDisabled();
  await submitOrder();
  expect(action).toHaveBeenCalledWith('fill_listings', {account: 'tribe', orders: [{listing_id: 21, quantity: 2}]});
});

test('leaving or clearing a blocked market order never reports resolution', async () => {
  state.viewer!.storage = {used: 100, capacity: 100};
  await render();
  await change(quantity(21), '2');
  await click(button('Clear'));
  expect(captureAnalyticsEvent).not.toHaveBeenCalledWith('game_blocker_resolved', expect.anything());
  await change(quantity(21), '2');
  await click(radio('market-view', 'mine'));
  expect(captureAnalyticsEvent).not.toHaveBeenCalledWith('game_blocker_resolved', expect.anything());
});

test('a visible listing materials shortage resolves when polling shows the items arrived', async () => {
  await render();
  await openForm('Create a listing');
  await change(createField('quantity'), '8');
  const properties = {
    action: 'create_listing',
    reason: 'insufficient_materials',
    screen: 'market',
    tournament_id: state.tournament.id,
  };
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('game_blocker_presented', expect.objectContaining(properties));
  state.viewer!.inventory.timber = 10;
  await render();
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('game_blocker_resolved', expect.objectContaining(properties));
});

test('a higher priority market warning does not resolve a full pack', async () => {
  state.viewer!.storage = {used: 100, capacity: 100};
  await render();
  await change(quantity(21), '2');
  state.viewer!.wallet_balance = 0;
  await render();
  expect(container).toHaveTextContent('This order costs 6 TNB more');
  expect(captureAnalyticsEvent).not.toHaveBeenCalledWith('game_blocker_resolved', expect.anything());
  state.viewer!.wallet_balance = 100;
  await render();
  expect(
    jest.mocked(captureAnalyticsEvent).mock.calls.filter(([event]) => event === 'game_blocker_presented'),
  ).toHaveLength(1);
  state.viewer!.storage.used = 0;
  await render();
  expect(captureAnalyticsEvent).toHaveBeenCalledWith(
    'game_blocker_resolved',
    expect.objectContaining({reason: 'pack_full'}),
  );
});

test('shows every trade in a public log: who bought how many of what, from whom and for how much', async () => {
  const yesterday = new Date(Date.parse(state.server_time) - 86400000).toISOString();
  jest.mocked(getTribesTrades).mockResolvedValue(
    tradePage([
      trade(9, {
        buyer: {account: 'tribe', avatar: null, tribe_id: 1, user_id: 2, username: 'alex'},
        item: 'bread',
        price: 4,
        quantity: 6,
        seller: {account: 'tribe', avatar: null, tribe_id: 2, user_id: null, username: null},
        total: 24,
      }),
      trade(8, {
        item: 'timber',
        price: 3,
        quantity: 5,
        seller: {account: 'personal', avatar: null, tribe_id: 1, user_id: 1, username: 'maya'},
        total: 15,
      }),
      trade(7, {created_at: yesterday}),
    ]),
  );
  await render({canPlay: false, state: {...state, viewer: null}, tribe: undefined});
  expect(getTribesTrades).toHaveBeenCalledWith(state.tournament.id, undefined, expect.any(AbortSignal));
  expect(radio('market-view', 'log').closest('label')).toHaveTextContent('Trades3');
  await click(radio('market-view', 'log'));
  expect(container.querySelector('input[type="search"]')).toBeNull();
  expect(container.querySelector('form')).toBeNull();
  expect(container).toHaveTextContent('3 trades · 46 TNB changed hands');
  const days = Array.from(container.querySelectorAll('[aria-label="Trade log"] h3'));
  expect(days.map((day) => day.textContent)).toEqual(['Today', 'Yesterday']);
  const [bread, timber, wheat] = tradeRows();
  expect(bread).toHaveTextContent('6 bread');
  expect(bread).toHaveTextContent('4 TNB each');
  expect(says(bread)).toMatch(/Buyer.*United States · by alex.*Seller.*India.*24 TNB/);
  expect(bread).not.toHaveTextContent('India · by');
  expect(says(timber)).toMatch(/Buyer.*sam · India.*Seller.*maya · United States.*15 TNB/);
  expect(timber.querySelector('a[href="/profile/1"]')).not.toBeNull();
  expect(says(wheat)).toMatch(/Seller.*Opening market/);
});

test('reads the newest trades again when a listing changes, and older trades when asked', async () => {
  jest.mocked(getTribesTrades).mockResolvedValueOnce(tradePage([trade(8)], {count: 2, next_before: 8, volume: 13}));
  await render();
  await click(radio('market-view', 'log'));
  expect(tradeRows()).toHaveLength(1);
  jest.mocked(getTribesTrades).mockResolvedValueOnce(tradePage([trade(5)], {count: 2, volume: 13}));
  await click(button('Show older trades'));
  expect(getTribesTrades).toHaveBeenLastCalledWith(state.tournament.id, 8, expect.any(AbortSignal));
  expect(tradeRows().map((row) => row.querySelector('strong')?.textContent)).toEqual(['8 wheat', '5 wheat']);
  expect(button('Show older trades')).toBeUndefined();
  // Someone buys elsewhere: the snapshot shows a listing with less left, and the newest page is laid over the log
  jest
    .mocked(getTribesTrades)
    .mockResolvedValueOnce(tradePage([trade(12), trade(8)], {count: 3, next_before: 8, volume: 25}));
  state = {...state, listings: state.listings.map((entry) => (entry.id === 11 ? {...entry, quantity: 38} : entry))};
  await render();
  expect(getTribesTrades).toHaveBeenCalledTimes(3);
  expect(tradeRows().map((row) => row.querySelector('strong')?.textContent)).toEqual([
    '12 wheat',
    '8 wheat',
    '5 wheat',
  ]);
  expect(radio('market-view', 'log').closest('label')).toHaveTextContent('Trades3');
  expect(container).toHaveTextContent('3 trades · 25 TNB changed hands');
  expect(button('Show older trades')).toBeUndefined();
  // A snapshot with the same listings asks for nothing
  state = {...state};
  await render();
  expect(getTribesTrades).toHaveBeenCalledTimes(3);
});

test('says when the trade log could not be read, and reads it again when asked', async () => {
  jest.mocked(getTribesTrades).mockRejectedValueOnce(new Error('offline'));
  await render();
  await click(radio('market-view', 'log'));
  expect(container).toHaveTextContent('The trade log could not be loaded.');
  await click(button('Try again'));
  expect(getTribesTrades).toHaveBeenCalledTimes(2);
  expect(container).toHaveTextContent('No trades yet');
  expect(radio('market-view', 'log').closest('label')).toHaveTextContent('Trades0');
});

test('runs the latest prices on a tape and lists them with every good’s move', async () => {
  jest.mocked(getTribesPrices).mockResolvedValue(priceBoard());
  await render();
  expect(getTribesPrices).toHaveBeenCalledWith(state.tournament.id, expect.any(AbortSignal));
  expect(says(tape())).toContain('Live24h');
  expect(Array.from(tape().querySelectorAll('button'), says)).toEqual([
    'Timber350%up 1 TNB (50%)',
    'Wheat10%unchanged',
  ]);
  expect(radio('market-view', 'prices').closest('label')).toHaveTextContent('Prices2');
  await click(radio('market-view', 'prices'));
  expect(labelled('Sort prices')).not.toBeNull();
  expect(search().placeholder).toBe('Search goods');
  const [timber, wheat, bread] = priceRows();
  expect(says(timber)).toContain('TimberOffered at 3 · wanted at 2 TNB3 TNB');
  expect(says(timber)).toContain('up 1 TNB (50%)');
  expect(says(wheat)).toContain('unchanged');
  expect(says(bread)).toContain('No trades yet');
  // The search and the categories narrow the goods, and the order follows the player's pick
  await click(radio('market-category', 'food'));
  expect(priceRows().map((row) => row.querySelector('span + span')!.textContent)).toEqual(['Wheat', 'Bread']);
  await click(radio('market-category', 'all'));
  await change(search(), 'tim');
  expect(priceRows()).toHaveLength(1);
  await change(search(), 'iron');
  expect(container).toHaveTextContent('No good matches your search or that category.');
  await click(button('Show everything'));
  await change(labelled('Sort prices'), 'rise');
  expect(priceRows().map((row) => row.querySelector('span + span')!.textContent)).toEqual(['Timber', 'Wheat', 'Bread']);
});

test('opens the chart of a good picked on the tape, and leads from it to the good’s listings', async () => {
  jest.mocked(getTribesPrices).mockResolvedValue(priceBoard());
  await render();
  await click(radio('market-category', 'food'));
  await click(tape().querySelector('button'));
  expect(radio('market-view', 'prices').checked).toBe(true);
  expect(radio('market-category', 'all').checked).toBe(true);
  const detail = container.querySelector('#market-price-timber')!;
  expect(detail.querySelector('[role="img"]')).toHaveAttribute(
    'aria-label',
    'Timber price over the whole tournament: 3 TNB, up 1 TNB (50%)',
  );
  expect(says(detail)).toContain('Cheapest offer3 TNB');
  await click(button('See 2 offers'));
  expect(radio('market-view', 'sale').checked).toBe(true);
  expect(search().value).toBe('Timber');
  expect(rows('Players and countries')).toHaveLength(2);
});

test('reads the prices again when a listing changes, and keeps the tape’s place when they cannot be read', async () => {
  jest.mocked(getTribesPrices).mockRejectedValueOnce(new Error('offline'));
  await render();
  expect(tape()).toHaveTextContent('Prices are not available right now.');
  await click(radio('market-view', 'prices'));
  expect(container).toHaveTextContent('The prices could not be loaded.');
  jest.mocked(getTribesPrices).mockResolvedValue(priceBoard());
  await click(button('Try again'));
  expect(priceRows()).toHaveLength(3);
  expect(getTribesPrices).toHaveBeenCalledTimes(2);
  state = {...state, listings: state.listings.map((entry) => (entry.id === 21 ? {...entry, quantity: 11} : entry))};
  await render();
  expect(getTribesPrices).toHaveBeenCalledTimes(3);
  // A snapshot with the same listings asks for nothing
  state = {...state};
  await render();
  expect(getTribesPrices).toHaveBeenCalledTimes(3);
});

test('keeps pinned weapons and recovery jobs out of the weapon sale selector', async () => {
  state.units = [unit(8, {targeted: true}), unit(9, {recovery_job_id: 40}), unit(10, {health: 35, armed: false})];
  await render();
  await openForm('Sell a weapon');
  const select = card('market-weapon-title').querySelector<HTMLSelectElement>('[name="unit_id"]')!;
  expect(Array.from(select.options, (option) => option.value)).toEqual(['', '10']);
  expect(select).toHaveTextContent('35 health, needs ammunition');
});

test('prevents buying an already-listed weapon while an incoming attack pins it', async () => {
  state.units = [unit(9, {listing_id: catapult.id, tribe_id: 2, targeted: true})];
  state.listings = [catapult];
  await render();
  expect(rows('Players and countries')[0]).toHaveTextContent('An incoming attack pins this weapon until it lands');
  expect(placeAndBuy('India', 'catapult', 50)).toBeNull();
  expect(action).not.toHaveBeenCalled();
});

test('blocks a reviewed purchase if the weapon becomes an incoming target and resumes after landing', async () => {
  state.units = [unit(9, {listing_id: catapult.id, tribe_id: 2})];
  state.listings = [catapult];
  await render();
  await open('India', 'catapult', 50);
  await press(map('Plot map'), ['ArrowRight', 'Enter']);
  expect(dialogButton('Buy for 50 TNB')).toBeEnabled();
  state.units = state.units.map((entry) => ({...entry, targeted: true}));
  await render();
  expect(review()).toHaveTextContent('An incoming attack pins this weapon');
  expect(dialogButton('Buy for 50 TNB')).toBeDisabled();
  await click(dialogButton('Buy for 50 TNB'));
  expect(action).not.toHaveBeenCalled();
  state.units = state.units.map((entry) => ({...entry, targeted: false, health: 0, armed: false}));
  await render();
  expect(dialogButton('Buy for 50 TNB')).toBeEnabled();
  expect(dialog()).toHaveTextContent('0/80 health');
  expect(dialog()).toHaveTextContent('Needs ammunition');
  await click(dialogButton('Buy for 50 TNB'));
  expect(action).toHaveBeenCalledWith('fill_listings', {
    account: 'tribe',
    orders: [{listing_id: catapult.id, plot_id: 1, quantity: 1, tile_x: 8, tile_y: 7}],
  });
});
