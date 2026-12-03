import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {TribesPanelProps, TribesState} from 'types/tribes';

import {testState} from '../testState';

import Market from './index';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let state: TribesState;
const action = jest.fn();
const go = jest.fn();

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
const radio = (name: string, value: string) =>
  container.querySelector<HTMLInputElement>(`[name="${name}"][value="${value}"]`)!;
// The rows of a list section, found by the start of its heading
const rows = (title: string) =>
  Array.from(
    Array.from(container.querySelectorAll('section h3'))
      .find((heading) => heading.textContent?.startsWith(title))
      ?.closest('section')
      ?.querySelectorAll('li') ?? [],
  );
const search = () => container.querySelector<HTMLInputElement>('input[type="search"]')!;
const submit = async (form: HTMLFormElement | null) =>
  act(async () => {
    form!.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
  });
// The market's own order form comes first; the forms for new listings sit beside it
const submitOrder = async () => submit(container.querySelector('form'));
const card = (title: string) => container.querySelector(`[aria-labelledby="${title}"]`)!;
const createField = (name: string) => card('market-create-title').querySelector<HTMLInputElement>(`[name="${name}"]`)!;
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
  action.mockReset().mockResolvedValue(true);
  go.mockReset();
  state = testState();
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
  expect(container).toHaveTextContent('Bought 5 timber for 15 TNB. They are in country storage.');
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

test('asks for a single free tile, anywhere on the plot, when the leader buys a stone wall', async () => {
  state.catalog.defense_sizes = {stone_wall: 1};
  state.listings = [
    {id: 24, kind: 'sell', item: 'stone_wall', quantity: 1, price: 30, user_id: 3, tribe_id: 2, account: 'tribe'},
  ];
  await render();
  await click(radio('market-account', 'tribe'));
  await click(button('Add'));
  expect(container).toHaveTextContent('A stone wall needs 1 free tile on a land plot.');
  expect(container.querySelector('[name="column-24"]')).toHaveAttribute('max', '16');
  expect(container.querySelector('[name="row-24"]')).toHaveAttribute('max', '16');
});

test('lets the leader buy a weapon for the country and place it on owned land', async () => {
  state.listings = [
    {id: 23, kind: 'sell', item: 'catapult', quantity: 1, price: 50, user_id: 3, tribe_id: 2, account: 'tribe'},
  ];
  await render();
  expect(quantity(23)).toBeNull();
  await click(radio('market-account', 'tribe'));
  await click(button('Add'));
  expect(button('Added')).toHaveAttribute('aria-pressed', 'true');
  expect(button('Added')).toHaveAttribute('aria-label', 'Add India’s catapult to your order');
  expect(container).toHaveTextContent('Paid from the treasury · weapons stand on your land');
  const plot = container.querySelector<HTMLSelectElement>('[name="plot-23"]')!;
  expect(Array.from(plot.options, (option) => option.textContent)).toEqual(['Choose a plot', 'Land (1, 1)']);
  expect(container.querySelector('[name="column-23"]')).toHaveAttribute('max', '14');
  // Nothing is sent until the weapon has a place to stand
  await submitOrder();
  expect(action).not.toHaveBeenCalled();
  await change(plot, '1');
  await change(container.querySelector('[name="column-23"]'), '14');
  await change(container.querySelector('[name="row-23"]'), '2');
  await submitOrder();
  expect(action).toHaveBeenCalledWith('fill_listings', {
    account: 'tribe',
    orders: [{listing_id: 23, quantity: 1, plot_id: 1, tile_x: 13, tile_y: 1}],
  });
  expect(container).toHaveTextContent('Bought 1 catapult for 50 TNB. Weapons stand where you placed them.');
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
  expect(container).toHaveTextContent('Trading is closed while the final battle is fought.');
  expect(button('Buy')).toBeUndefined();
});

test('creates a sell listing from the pack, refusing more than the pack holds', async () => {
  await render();
  const create = card('market-create-title');
  expect(createField('item').value).toBe('timber');
  expect(create).toHaveTextContent('Lowest offer 3 TNB');
  expect(create).toHaveTextContent('Best request 2 TNB');
  await change(createField('quantity'), '6');
  await change(createField('price'), '3');
  expect(create).toHaveTextContent('Your pack holds only 5 timber.');
  expect(button('List for sale')).toBeDisabled();
  await change(createField('quantity'), '4');
  expect(create).toHaveTextContent('You receive when it sells12 TNB');
  expect(button('List for sale')).toBeEnabled();
  await submit(create.querySelector('form'));
  expect(action).toHaveBeenCalledWith('create_listing', {
    account: 'personal',
    item: 'timber',
    kind: 'sell',
    price: 3,
    quantity: 4,
  });
  expect(createField('quantity').value).toBe('');
  expect(createField('price').value).toBe('');
});

test('places a buy order with its TNB set aside, saying when the account is short', async () => {
  await render();
  const create = card('market-create-title');
  await click(radio('kind', 'buy'));
  await change(createField('item'), 'bread');
  await change(createField('quantity'), '300');
  await change(createField('price'), '4');
  expect(create).toHaveTextContent('This needs 200 TNB more than your wallet holds.');
  expect(button('Place buy order')).toBeDisabled();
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

test('lets the leader list one of the country’s weapons', async () => {
  state.units = [
    {
      controller_id: null,
      id: 9,
      item: 'catapult',
      plot_id: null,
      quantity: 1,
      size: 3,
      tribe_id: 1,
      valid_target_ids: [],
      x: null,
      y: null,
    },
  ];
  await render();
  const weapons = card('market-weapon-title');
  const unit = weapons.querySelector<HTMLSelectElement>('[name="unit_id"]')!;
  expect(Array.from(unit.options, (option) => option.textContent)).toEqual([
    'Choose a weapon',
    'Catapult · in the armory',
  ]);
  await change(unit, '9');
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
