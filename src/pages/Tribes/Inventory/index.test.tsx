import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {checkTribesTransfer} from 'api/tribes';
import {TribesPanelProps, TribesState, TribesTransferCheck} from 'types/tribes';

import {testState} from '../testState';

import Inventory from './index';
import {CHECK_DELAY} from './useTransferCheck';

jest.mock('api/tribes', () => ({checkTribesTransfer: jest.fn()}));
jest.mock('utils/analytics', () => ({captureAnalyticsEvent: jest.fn()}));

const FITS: TribesTransferCheck = {detail: null, full: false, ok: true};
const FULL: TribesTransferCheck = {
  detail: 'The receiving pack, warehouse or silo has no room for these goods.',
  full: true,
  ok: false,
};

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const amountInput = (form: HTMLFormElement) => form.querySelector<HTMLInputElement>('input[inputmode="numeric"]')!;
const buttonWith = (scope: ParentNode, text: string) =>
  Array.from(scope.querySelectorAll('button')).find((button) => button.textContent?.includes(text))!;
const click = async (element: HTMLElement) => act(async () => element.click());
const heading = (title: string) => Array.from(container.querySelectorAll('h2')).find((h2) => h2.textContent === title)!;
const coinsForm = () => heading('TNB').parentElement!.querySelector('form')!;
const goodsCard = () => container.querySelector<HTMLElement>('[aria-labelledby="inventory-goods"]')!;
const moveForm = () => heading('Move goods').parentElement!.querySelector('form')!;
const radio = (form: HTMLFormElement, group: string, value: string) =>
  form.querySelector<HTMLInputElement>(`input[name$="-${group}"][value="${value}"]`)!;
const rowButton = (name: string) =>
  Array.from(goodsCard().querySelectorAll<HTMLButtonElement>('button[aria-expanded]')).find(
    (button) => button.querySelector('strong')?.textContent === name,
  );
const status = (form: HTMLFormElement) => form.querySelector('[id$="-status"]')!.textContent;
const submitButton = (form: HTMLFormElement) => form.querySelector<HTMLButtonElement>('button[type="submit"]')!;

const choose = async (select: HTMLSelectElement, value: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(select, value);
    select.dispatchEvent(new Event('change', {bubbles: true}));
  });

const type = async (input: HTMLInputElement, value: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', {bubbles: true}));
  });

const render = async (overrides: Partial<TribesPanelProps> = {}) => {
  const state = overrides.state ?? testState();
  const props: TribesPanelProps = {
    act: jest.fn().mockResolvedValue(true),
    busy: false,
    canPlay: true,
    go: jest.fn(),
    now: Date.parse(state.server_time),
    state,
    tribe: state.tribes.find((entry) => entry.id === state.viewer?.tribe_id),
    ...overrides,
  };
  await act(async () => {
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <Inventory {...props} />
      </MemoryRouter>,
    );
  });
  return props;
};

// The viewer's pack has 5 timber free, 2 more listed for sale and 5 set aside for work. The country has 20 timber free,
// 3 listed and 7 set aside for work, and 8 bread in its silo.
const listedState = (): TribesState => {
  const state = testState();
  state.viewer!.reserved = {timber: 5};
  state.viewer!.storage = {capacity: 100, used: 12};
  state.tribes[0].reserved = {timber: 7};
  state.tribes[0].storage = {food: {capacity: 100, used: 8}, materials: {capacity: 100, used: 30}};
  state.listings = [
    {account: 'personal', id: 1, item: 'timber', kind: 'sell', price: 4, quantity: 2, tribe_id: 1, user_id: 1},
    {account: 'tribe', id: 2, item: 'timber', kind: 'sell', price: 4, quantity: 3, tribe_id: 1, user_id: 2},
    {account: 'personal', id: 3, item: 'wheat', kind: 'buy', price: 2, quantity: 10, tribe_id: 1, user_id: 1},
    {account: 'tribe', id: 4, item: 'wheat', kind: 'buy', price: 3, quantity: 5, tribe_id: 1, user_id: 2},
  ];
  return state;
};

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  jest.mocked(checkTribesTransfer).mockResolvedValue(FITS);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

describe('storage', () => {
  test('shows who owns each place, how full it is and what fills it', async () => {
    await render({state: listedState()});

    const meters = Array.from(container.querySelectorAll('[role="meter"]')).map((meter) => [
      meter.getAttribute('aria-label'),
      meter.getAttribute('aria-valuetext'),
    ]);
    expect(meters).toEqual([
      ['My pack space', '12 of 100 spaces used, 88 free'],
      ['Warehouse space', '30 of 100 spaces used, 70 free'],
      ['Silo space', '8 of 100 spaces used, 92 free'],
    ]);
    const pack = container.querySelector('[aria-label="What fills your pack"]')!.textContent;
    expect(pack).toContain('5 available');
    expect(pack).toContain('2 listed for sale');
    expect(pack).toContain('5 reserved for work');
    const warehouse = container.querySelector('[aria-label="What fills the warehouse"]')!.textContent;
    expect(warehouse).toContain('20 available');
    expect(warehouse).toContain('3 listed for sale');
    expect(warehouse).toContain('7 reserved for work');
    expect(container.textContent).toContain('Yours alone');
    expect(container.textContent).toContain('United States · shared');
    expect(container.textContent).toContain('8 meals feed 2 citizens for about 1 day.');
  });

  test('says what a part of a meter holds when the pointer is on it', async () => {
    await render({state: listedState()});
    const meter = container.querySelector('[role="meter"][aria-label="Warehouse space"]')!;
    const point = async (element: Element, kind = 'mousemove') =>
      act(async () => {
        element.dispatchEvent(new MouseEvent(kind, {bubbles: true, relatedTarget: document.body}));
      });
    const tip = () => document.body.querySelector(':scope > [aria-hidden]');
    expect(tip()).toBeNull();

    await point(meter.querySelector('[data-part="available"]')!);
    expect(tip()).toHaveTextContent('20 available');
    expect(tip()).toHaveTextContent('Free to use, move or sell');
    expect(tip()).toHaveTextContent('Timber20');

    await point(meter.querySelector('[data-part="listed"]')!);
    expect(tip()).toHaveTextContent('3 listed for sale');
    expect(tip()).toHaveTextContent('Takes space until sold or cancelled');

    await point(meter.querySelector('[data-part="reserved"]')!);
    expect(tip()).toHaveTextContent('7 reserved for work');
    expect(tip()).toHaveTextContent('Timber7');

    await point(meter, 'mouseout');
    expect(tip()).toBeNull();
    const silo = container.querySelector('[role="meter"][aria-label="Silo space"]')!;
    await point(silo.querySelector('[data-part="available"]')!);
    expect(tip()).toHaveTextContent('8 available');
    expect(tip()).toHaveTextContent('Bread8');
  });

  test('warns when a place is full', async () => {
    const state = testState();
    state.tribes[0].storage = {food: {capacity: 100, used: 8}, materials: {capacity: 100, used: 100}};
    await render({state});

    const warehouse = container.querySelector('[aria-label="What fills the warehouse"]')!.textContent;
    expect(warehouse).toContain('Full');
    expect(container.textContent).toContain('Full. Work that delivers here loses whatever does not fit.');
  });
});

describe('goods', () => {
  test('lists what the pack and the country hold, with listed and reserved goods noted', async () => {
    await render({state: listedState()});

    const counts = Array.from(rowButton('Timber')!.querySelectorAll('strong')).map((strong) => strong.textContent);
    expect(counts).toEqual(['Timber', 'In my pack: 5', 'In the warehouse: 20']);
    const notes = Array.from(rowButton('Timber')!.querySelectorAll('small')).map((small) => small.textContent);
    expect(notes).toEqual(['Used for buildings', '+2 listed', '+5 reserved', '+3 listed', '+7 reserved']);
    expect(rowButton('Wheat')).toBeUndefined();

    const toggle = buttonWith(goodsCard(), 'Show all 3 goods');
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    await click(toggle);
    expect(rowButton('Wheat')).toBeDefined();
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(toggle.textContent).toBe('Show only goods in storage');
  });

  test('opens the details of a good and closes them with Escape', async () => {
    const props = await render();
    const row = rowButton('Timber')!;

    await click(row);
    const details = container.querySelector<HTMLElement>('[role="region"][aria-label="Timber details"]')!;
    expect(row.getAttribute('aria-expanded')).toBe('true');
    expect(row.getAttribute('aria-controls')).toBe(details.id);
    expect(details.textContent).toContain('Used forBuildings (20 each)');

    await click(buttonWith(details, 'Buy or sell in the Marketplace'));
    expect(props.go).toHaveBeenCalledWith('market');

    const move = buttonWith(details, 'Move from my pack');
    move.focus();
    await act(async () => {
      move.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key: 'Escape'}));
    });
    expect(container.querySelector('[role="region"]')).toBeNull();
    expect(row.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(row);
  });

  test('explains the goods in sell listings and set aside for work', async () => {
    await render({state: listedState()});
    await click(rowButton('Timber')!);

    const details = container.querySelector<HTMLElement>('[role="region"][aria-label="Timber details"]')!;
    expect(details.textContent).toContain(
      "Also 2 in your sell listings, 3 in United States' sell listings, 5 set aside for your work and 7 set aside for United States' work.",
    );
    expect(details.textContent).toContain(
      'cannot move until they sell or the listing is cancelled in the Marketplace.',
    );
    expect(details.textContent).toContain(
      'Goods set aside for work still take space. The work uses them up as it runs, and cancelling it returns what is left.',
    );
  });

  test('hands a good to the move form with a fresh destination', async () => {
    await render();
    const form = moveForm();
    await click(radio(form, 'to', 'abroad'));
    expect(submitButton(form).textContent).toBe('Send timber to another country');

    await click(rowButton('Timber')!);
    await click(buttonWith(goodsCard(), 'Move from my pack'));
    expect(radio(form, 'to', 'country').checked).toBe(true);
    expect(submitButton(form).textContent).toBe('Store timber in the warehouse');
    expect(document.activeElement).toBe(amountInput(form));

    await click(rowButton('Bread')!);
    await click(buttonWith(goodsCard(), 'Move from the silo'));
    expect(form.querySelector('select')!.value).toBe('bread');
    expect(radio(form, 'from', 'country').checked).toBe(true);
    expect(radio(form, 'to', 'pack').checked).toBe(true);
    expect(submitButton(form).textContent).toBe('Take bread into my pack');
    expect(status(form)).toBe('Up to 8 can move.');
  });
});

describe('moving goods', () => {
  test('stores goods in the warehouse after checking the amount', async () => {
    const props = await render();
    const form = moveForm();
    expect(status(form)).toBe('Up to 5 can move.');
    expect(submitButton(form).disabled).toBe(true);

    await type(amountInput(form), '7');
    expect(status(form)).toBe('Only 5 timber are free in your pack.');
    expect(amountInput(form).getAttribute('aria-invalid')).toBe('true');
    expect(submitButton(form).disabled).toBe(true);

    await type(amountInput(form), '3');
    expect(status(form)).toBe('The warehouse will have 77 free spaces left.');
    expect(submitButton(form).textContent).toBe('Store 3 timber in the warehouse');
    await click(submitButton(form));
    expect(props.act).toHaveBeenCalledWith('transfer_items', {
      destination: 'tribe',
      item: 'timber',
      quantity: 3,
      source: 'personal',
    });
    expect(status(form)).toBe('Stored 3 timber in the warehouse.');
    expect(amountInput(form).value).toBe('');
  });

  test("gives goods to a teammate as far as the teammate's pack has room", async () => {
    const state = testState();
    state.tribes[0].members[1].pack_room = 3;
    const props = await render({state});
    const form = moveForm();

    await click(radio(form, 'to', 'teammate'));
    expect(status(form)).toBe('Choose the teammate who receives them.');
    expect(radio(form, 'teammate', '2').parentElement!.textContent).toContain('3 free');
    await click(radio(form, 'teammate', '2'));
    expect(status(form)).toBe("Up to 3 can move. alex's pack has room for 3.");

    await type(amountInput(form), '4');
    expect(status(form)).toBe("alex's pack has room for only 3 more.");
    expect(submitButton(form).disabled).toBe(true);

    await type(amountInput(form), '2');
    expect(status(form)).toBe("alex's pack will have 1 free space left.");
    await click(submitButton(form));
    expect(props.act).toHaveBeenLastCalledWith('transfer_items', {
      destination: 'personal',
      item: 'timber',
      quantity: 2,
      recipient_user_id: 2,
      source: 'personal',
    });
    expect(status(form)).toBe('Gave 2 timber to alex.');
    expect(checkTribesTransfer).not.toHaveBeenCalled();
  });

  test('still gives goods to a teammate when the server does not say how much room they have', async () => {
    const props = await render();
    const form = moveForm();

    await click(radio(form, 'to', 'teammate'));
    expect(radio(form, 'teammate', '2').parentElement!.textContent).not.toContain('free');
    await click(radio(form, 'teammate', '2'));
    await type(amountInput(form), '2');
    expect(status(form)).toBe("If alex's pack lacks room for all 2, nothing moves.");
    await click(submitButton(form));
    expect(props.act).toHaveBeenLastCalledWith('transfer_items', {
      destination: 'personal',
      item: 'timber',
      quantity: 2,
      recipient_user_id: 2,
      source: 'personal',
    });
  });

  test('says why goods in sell listings or set aside for work cannot move', async () => {
    const state = listedState();
    state.viewer!.inventory = {};
    state.viewer!.storage = {capacity: 100, used: 7};
    await render({state});
    const form = moveForm();

    await click(radio(form, 'from', 'pack'));
    expect(status(form)).toBe(
      'Your pack has no timber free to move. 2 are listed for sale and 5 are set aside for work.',
    );
    expect(submitButton(form).disabled).toBe(true);
  });

  test('takes goods from the warehouse only as far as the pack has room', async () => {
    const state = testState();
    state.viewer!.storage = {capacity: 100, used: 97};
    const props = await render({state});
    const form = moveForm();

    await click(radio(form, 'from', 'country'));
    expect(radio(form, 'to', 'pack').checked).toBe(true);
    expect(status(form)).toBe('Up to 3 can move. Your pack has room for 3.');

    await type(amountInput(form), '5');
    expect(status(form)).toBe('Your pack has room for only 3 more.');
    expect(submitButton(form).disabled).toBe(true);

    await type(amountInput(form), '3');
    expect(status(form)).toBe('Your pack will have 0 free spaces left.');
    await click(submitButton(form));
    expect(props.act).toHaveBeenCalledWith('transfer_items', {
      destination: 'personal',
      item: 'timber',
      quantity: 3,
      source: 'tribe',
    });
  });

  test('explains a full pack and offers the other destinations', async () => {
    const state = testState();
    state.viewer!.storage = {capacity: 100, used: 100};
    state.tribes[0].members[1].pack_room = 0;
    await render({state});
    const form = moveForm();

    await click(radio(form, 'from', 'country'));
    expect(status(form)).toBe('Your pack is full. Make room or choose another destination.');
    expect(amountInput(form).getAttribute('aria-invalid')).toBe('false');
    expect(buttonWith(form, 'Max').disabled).toBe(true);

    await type(amountInput(form), '1');
    expect(amountInput(form).getAttribute('aria-invalid')).toBe('true');
    expect(submitButton(form).disabled).toBe(true);

    await click(radio(form, 'to', 'teammate'));
    expect(status(form)).toBe('Choose the teammate who receives them.');
    await click(radio(form, 'teammate', '2'));
    expect(status(form)).toBe("alex's pack is full. Choose another teammate or destination.");
    expect(submitButton(form).disabled).toBe(true);
  });

  test('keeps the amount when the server refuses a move', async () => {
    await render({act: jest.fn().mockResolvedValue(false)});
    const form = moveForm();

    await type(amountInput(form), '3');
    await click(submitButton(form));
    expect(status(form)).toBe('Nothing moved. The reason is shown at the bottom of the screen.');
    expect(amountInput(form).value).toBe('3');
  });
});

describe('moving goods to another country', () => {
  const chooseIndia = async (form: HTMLFormElement) => {
    await click(radio(form, 'to', 'abroad'));
    expect(status(form)).toBe('Choose the country that receives them.');
    const country = Array.from(form.querySelectorAll('select')).find((select) =>
      select.textContent?.includes('India'),
    )!;
    await choose(country, '2');
  };

  // Waits out the pause after the last change, so the form asks the server whether the goods fit
  const settle = async () =>
    act(async () => {
      jest.advanceTimersByTime(CHECK_DELAY);
    });

  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test('asks the server whether the amount fits before sending', async () => {
    jest.mocked(checkTribesTransfer).mockImplementation(async (payload) => (payload.quantity === 5 ? FULL : FITS));
    const props = await render();
    const form = moveForm();

    await chooseIndia(form);
    expect(status(form)).toBe("Up to 5 can move if India's warehouse has room for them.");
    await type(amountInput(form), '6');
    expect(status(form)).toBe('Only 5 timber are free in your pack.');
    await settle();
    expect(checkTribesTransfer).not.toHaveBeenCalled();

    await type(amountInput(form), '5');
    expect(status(form)).toBe("Checking that India's warehouse has room…");
    expect(submitButton(form).disabled).toBe(false);
    await settle();
    expect(checkTribesTransfer).toHaveBeenLastCalledWith(
      {destination: 'tribe', item: 'timber', quantity: 5, recipient_tribe_id: 2, source: 'personal', tournament_id: 1},
      expect.any(AbortSignal),
    );
    expect(status(form)).toBe("India's warehouse lacks room for 5 timber. Try a smaller amount.");
    expect(amountInput(form).getAttribute('aria-invalid')).toBe('true');
    expect(submitButton(form).disabled).toBe(true);

    // Only the amount the player settles on is asked about
    await type(amountInput(form), '4');
    await type(amountInput(form), '3');
    await settle();
    expect(checkTribesTransfer).toHaveBeenCalledTimes(2);
    expect(status(form)).toBe("India's warehouse has room for 3 timber.");
    expect(submitButton(form).textContent).toBe('Send 3 timber to India');

    await click(submitButton(form));
    expect(props.act).toHaveBeenLastCalledWith('transfer_items', {
      destination: 'tribe',
      item: 'timber',
      quantity: 3,
      recipient_tribe_id: 2,
      source: 'personal',
    });
    expect(status(form)).toBe('Sent 3 timber to India.');
  });

  test('ignores an answer about an amount the player has since changed', async () => {
    let answer: (check: TribesTransferCheck) => void = () => undefined;
    jest.mocked(checkTribesTransfer).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );
    await render();
    const form = moveForm();

    await chooseIndia(form);
    await type(amountInput(form), '5');
    await settle();
    await type(amountInput(form), '3');
    await act(async () => answer(FULL));
    expect(status(form)).toBe("Checking that India's warehouse has room…");

    await settle();
    expect(status(form)).toBe("India's warehouse has room for 3 timber.");
  });

  test('says why the server would refuse a move', async () => {
    jest
      .mocked(checkTribesTransfer)
      .mockResolvedValueOnce(FULL)
      .mockResolvedValueOnce({detail: 'Not enough timber.', full: false, ok: false});
    await render();
    const form = moveForm();

    await chooseIndia(form);
    await type(amountInput(form), '1');
    await settle();
    expect(status(form)).toBe("India's warehouse is full. Choose another country.");
    expect(submitButton(form).disabled).toBe(true);

    await type(amountInput(form), '2');
    await settle();
    expect(status(form)).toBe('Not enough timber.');
    expect(submitButton(form).disabled).toBe(true);
  });

  test('still sends goods when the server cannot be asked', async () => {
    jest.mocked(checkTribesTransfer).mockRejectedValue(new Error('Network Error'));
    const props = await render();
    const form = moveForm();

    await chooseIndia(form);
    await type(amountInput(form), '2');
    await settle();
    expect(status(form)).toBe("If India's warehouse lacks room for all 2, nothing moves.");
    await click(submitButton(form));
    expect(props.act).toHaveBeenLastCalledWith('transfer_items', {
      destination: 'tribe',
      item: 'timber',
      quantity: 2,
      recipient_tribe_id: 2,
      source: 'personal',
    });
  });
});

describe('TNB', () => {
  test('notes the TNB held in buy orders', async () => {
    await render({state: listedState()});

    expect(coinsForm().textContent).toContain('+20 held in your buy orders');
    expect(coinsForm().textContent).toContain('+15 held in United States buy orders');
  });

  test('deposits into and withdraws from the treasury', async () => {
    const props = await render();
    const form = coinsForm();

    await type(amountInput(form), '1500');
    expect(status(form)).toBe('Your wallet holds only 1,000 TNB.');
    expect(submitButton(form).disabled).toBe(true);

    await type(amountInput(form), '250');
    expect(status(form)).toBe('The treasury will hold 450 TNB.');
    expect(submitButton(form).textContent).toBe('Deposit 250 TNB into the treasury');
    await click(submitButton(form));
    expect(props.act).toHaveBeenLastCalledWith('treasury_deposit', {amount: 250});
    expect(status(form)).toBe('Deposited 250 TNB into the treasury.');
    expect(amountInput(form).value).toBe('');

    await click(radio(form, 'direction', 'withdraw'));
    await click(buttonWith(form, 'Half'));
    expect(amountInput(form).value).toBe('100');
    expect(status(form)).toBe('Your wallet will hold 1,100 TNB.');
    await click(submitButton(form));
    expect(props.act).toHaveBeenLastCalledWith('treasury_withdraw', {amount: 100});
    expect(status(form)).toBe('Withdrew 100 TNB to your wallet.');
  });
});

describe('when goods cannot move', () => {
  test('explains why and disables every move once the tournament is over', async () => {
    const state = testState();
    state.tournament.status = 'finished';
    await render({canPlay: false, state});
    const reason = 'This tournament is over. Goods are shown as it ended.';

    expect(container.textContent).toContain(reason);
    for (const form of [moveForm(), coinsForm()]) {
      expect(status(form)).toBe(reason);
      expect(
        Array.from(form.querySelectorAll<HTMLInputElement>('input, select')).every((field) => field.disabled),
      ).toBe(true);
      expect(submitButton(form).disabled).toBe(true);
    }

    await click(rowButton('Timber')!);
    const details = container.querySelector<HTMLElement>('[role="region"]')!;
    expect(buttonWith(details, 'Move from my pack').disabled).toBe(true);
    expect(buttonWith(details, 'Move from the warehouse').disabled).toBe(true);
    expect(details.textContent).toContain(reason);
  });

  test('shows a player without a country their pack and where to find one', async () => {
    const state = testState();
    state.viewer!.tribe_id = null;
    const props = await render({canPlay: false, state, tribe: undefined});

    expect(container.querySelector('#inventory-title')!.textContent).toBe('Your pack');
    expect(container.querySelectorAll('[role="meter"]')).toHaveLength(1);
    expect(container.textContent).toContain('Join a country to move goods or TNB. Your pack stays with you.');
    expect(radio(moveForm(), 'from', 'country').disabled).toBe(true);

    await click(buttonWith(container, 'Find a country'));
    expect(props.go).toHaveBeenCalledWith('rosters');
  });

  test('asks a visitor to sign in', async () => {
    const state = testState();
    state.viewer = null;
    await render({canPlay: false, state, tribe: undefined});

    expect(container.textContent).toContain('Sign in to see your inventory');
    expect(container.querySelector('[role="meter"]')).toBeNull();
    expect(container.querySelector('form')).toBeNull();
  });
});
