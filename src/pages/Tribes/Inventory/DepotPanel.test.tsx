import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {checkTribesTransfer} from 'api/tribes';
import {TribesPanelProps, TribesTransferCheck} from 'types/tribes';

import {testState} from '../testState';

import DepotPanel from './DepotPanel';
import {Selection} from './model';
import {CHECK_DELAY} from './useTransferCheck';

jest.mock('api/tribes', () => ({checkTribesTransfer: jest.fn()}));
jest.mock('utils/analytics', () => ({captureAnalyticsEvent: jest.fn()}));

const FITS: TribesTransferCheck = {detail: null, full: false, ok: true};
const FULL: TribesTransferCheck = {
  detail: 'The receiving pack, warehouse or food store has no room for these goods.',
  full: true,
  ok: false,
};

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const amountInput = () => form().querySelector<HTMLInputElement>('input[inputmode="numeric"]')!;
const click = async (element: HTMLElement) => act(async () => element.click());
const form = () => container.querySelector('form')!;
const radio = (group: string, value: string) =>
  form().querySelector<HTMLInputElement>(`input[name$="-${group}"][value="${value}"]`)!;
const status = () => form().querySelector('[id$="-status"]')!.textContent;
const submitButton = () => form().querySelector<HTMLButtonElement>('button[type="submit"]')!;

const choose = async (select: HTMLSelectElement, value: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(select, value);
    select.dispatchEvent(new Event('change', {bubbles: true}));
  });

const chooseIndia = async () => {
  expect(status()).toBe('Choose the country that receives them.');
  const country = Array.from(form().querySelectorAll('select')).find((select) =>
    select.textContent?.includes('India'),
  )!;
  await choose(country, '2');
};

const type = async (value: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(amountInput(), value);
    amountInput().dispatchEvent(new Event('input', {bubbles: true}));
  });

// Waits out the pause after the last change, so the form asks the server whether the goods fit
const settle = async () =>
  act(async () => {
    jest.advanceTimersByTime(CHECK_DELAY);
  });

// The viewer carries 5 timber. Their country's warehouse holds 20 timber and its food store 8 bread.
const render = async (overrides: Partial<TribesPanelProps> & {start?: Selection} = {}) => {
  const state = overrides.state ?? testState();
  const props: TribesPanelProps & {start?: Selection} = {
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
    root.render(<DepotPanel {...props} />);
  });
  return props;
};

beforeEach(() => {
  jest.useFakeTimers();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  jest.mocked(checkTribesTransfer).mockReset().mockResolvedValue(FITS);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  jest.useRealTimers();
});

test('offers another country and never a fellow citizen', async () => {
  const props = await render();

  expect(container.querySelector('h2')!.textContent).toBe('Send goods to another country');
  // alex is a citizen of the same country, and goods cannot be given to them
  expect(testState().tribes[0].members.map((member) => member.username)).toContain('alex');
  expect(container.textContent).not.toMatch(/alex|citizen/i);
  expect(form().querySelector('input[name$="-to"]')).toBeNull();
  // Nothing is chosen or filled in for the player beyond the first good they hold
  expect(form().querySelector('select')!.value).toBe('timber');
  expect(radio('from', 'pack').checked).toBe(true);
  expect(amountInput().value).toBe('');
  expect(submitButton().textContent).toBe('Send timber to another country');
  expect(submitButton().disabled).toBe(true);
  await click(submitButton());
  expect(props.act).not.toHaveBeenCalled();
});

test('opens on the goods a stack handed over, ready for the amount', async () => {
  await render({start: {from: 'country', item: 'bread'}});

  expect(form().querySelector('select')!.value).toBe('bread');
  expect(radio('from', 'country').checked).toBe(true);
  expect(amountInput().value).toBe('');
  expect(document.activeElement).toBe(amountInput());

  // Other goods handed over while the depot is open take their place
  await render({start: {from: 'pack', item: 'timber'}});
  expect(form().querySelector('select')!.value).toBe('timber');
  expect(radio('from', 'pack').checked).toBe(true);
});

test('a shared storage link cannot send country goods without access, but the pack remains available', async () => {
  const state = testState();
  state.viewer!.has_asset_access = false;
  const props = await render({start: {from: 'country', item: 'timber'}, state});
  expect(container).toHaveTextContent('Ask your leader for access');
  expect(radio('from', 'country')).toBeDisabled();
  expect(radio('from', 'pack')).toBeChecked();
  await chooseIndia();
  await type('3');
  await settle();
  expect(checkTribesTransfer).toHaveBeenCalledWith(
    expect.objectContaining({source: 'personal'}),
    expect.any(AbortSignal),
  );
  await click(submitButton());
  expect(props.act).toHaveBeenCalledWith('transfer_items', expect.objectContaining({source: 'personal'}));
});

test('discards the amount rather than switching an open transfer to another source on an access change', async () => {
  const state = testState();
  state.viewer!.has_asset_access = true;
  await render({start: {from: 'country', item: 'timber'}, state});
  await chooseIndia();
  await type('3');
  expect(submitButton()).toBeEnabled();
  state.viewer!.has_asset_access = false;
  await render({state});
  expect(amountInput().value).toBe('');
  expect(radio('from', 'country')).toBeDisabled();
  expect(submitButton()).toBeDisabled();
});

test('asks the server whether the amount fits before sending', async () => {
  jest.mocked(checkTribesTransfer).mockImplementation(async (payload) => (payload.quantity === 5 ? FULL : FITS));
  const props = await render();

  await chooseIndia();
  expect(status()).toBe("Up to 5 can move if India's warehouse has room for them.");
  await type('6');
  expect(status()).toBe('Only 5 timber are free in your pack.');
  await settle();
  expect(checkTribesTransfer).not.toHaveBeenCalled();

  await type('5');
  expect(status()).toBe("Checking that India's warehouse has room…");
  expect(submitButton().disabled).toBe(false);
  await settle();
  expect(checkTribesTransfer).toHaveBeenLastCalledWith(
    {destination: 'tribe', item: 'timber', quantity: 5, recipient_tribe_id: 2, source: 'personal', tournament_id: 1},
    expect.any(AbortSignal),
  );
  expect(status()).toBe("India's warehouse lacks room for 5 timber. Try a smaller amount.");
  expect(amountInput().getAttribute('aria-invalid')).toBe('true');
  expect(submitButton().disabled).toBe(true);

  // Only the amount the player settles on is asked about
  await type('4');
  await type('3');
  await settle();
  expect(checkTribesTransfer).toHaveBeenCalledTimes(2);
  expect(status()).toBe("India's warehouse has room for 3 timber.");
  expect(submitButton().textContent).toBe('Send 3 timber to India');

  await click(submitButton());
  expect(props.act).toHaveBeenLastCalledWith('transfer_items', {
    destination: 'tribe',
    item: 'timber',
    quantity: 3,
    recipient_tribe_id: 2,
    source: 'personal',
  });
  expect(status()).toBe('Sent 3 timber to India.');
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

  await chooseIndia();
  await type('5');
  await settle();
  await type('3');
  await act(async () => answer(FULL));
  expect(status()).toBe("Checking that India's warehouse has room…");

  await settle();
  expect(status()).toBe("India's warehouse has room for 3 timber.");
});

test('says why the server would refuse a move', async () => {
  jest
    .mocked(checkTribesTransfer)
    .mockResolvedValueOnce(FULL)
    .mockResolvedValueOnce({detail: 'Not enough timber.', full: false, ok: false});
  await render();

  await chooseIndia();
  await type('1');
  await settle();
  expect(status()).toBe("India's warehouse is full. Choose another country.");
  expect(submitButton().disabled).toBe(true);

  await type('2');
  await settle();
  expect(status()).toBe('Not enough timber.');
  expect(submitButton().disabled).toBe(true);
});

test('still sends goods when the server cannot be asked', async () => {
  jest.mocked(checkTribesTransfer).mockRejectedValue(new Error('Network Error'));
  const props = await render();

  await chooseIndia();
  await type('2');
  await settle();
  expect(status()).toBe("If India's warehouse lacks room for all 2, nothing moves.");
  await click(submitButton());
  expect(props.act).toHaveBeenLastCalledWith('transfer_items', {
    destination: 'tribe',
    item: 'timber',
    quantity: 2,
    recipient_tribe_id: 2,
    source: 'personal',
  });
});

test('sends goods out of the warehouse too', async () => {
  const props = await render();

  await click(radio('from', 'country'));
  await chooseIndia();
  await type('4');
  await click(submitButton());
  expect(props.act).toHaveBeenLastCalledWith('transfer_items', {
    destination: 'tribe',
    item: 'timber',
    quantity: 4,
    recipient_tribe_id: 2,
    source: 'tribe',
  });
});

test('keeps the amount when the server refuses', async () => {
  await render({act: jest.fn().mockResolvedValue(false)});

  await chooseIndia();
  await type('3');
  await click(submitButton());
  expect(status()).toBe('Nothing moved. The reason is shown at the bottom of the screen.');
  expect(amountInput().value).toBe('3');
});

test('says why and sends nothing once the tournament is over', async () => {
  const state = testState();
  state.tournament.status = 'finished';
  const props = await render({canPlay: false, state});
  const reason = 'This tournament is over. Goods are shown as it ended.';

  expect(status()).toBe(reason);
  expect(Array.from(form().querySelectorAll<HTMLInputElement>('input, select')).every((field) => field.disabled)).toBe(
    true,
  );
  expect(submitButton().disabled).toBe(true);
  expect(props.act).not.toHaveBeenCalled();
});

test('shows nothing to a player without a country or a visitor', async () => {
  const state = testState();
  state.viewer!.tribe_id = null;
  await render({canPlay: false, state, tribe: undefined});
  expect(container.textContent).toBe('');

  state.viewer = null;
  await render({canPlay: false, state, tribe: undefined});
  expect(container.textContent).toBe('');
});
