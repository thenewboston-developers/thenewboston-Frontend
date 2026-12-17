import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {TribesState} from 'types/tribes';

import {testState} from '../testState';

import Coins from './Coins';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const amountInput = () => form().querySelector<HTMLInputElement>('input[inputmode="numeric"]')!;
const buttonWith = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.includes(text))!;
const click = async (element: HTMLElement) => act(async () => element.click());
const form = () => container.querySelector('form')!;
const radio = (value: string) => form().querySelector<HTMLInputElement>(`input[name$="-direction"][value="${value}"]`)!;
const status = () => form().querySelector('[id$="-status"]')!.textContent;
const submitButton = () => form().querySelector<HTMLButtonElement>('button[type="submit"]')!;

const type = async (value: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(amountInput(), value);
    amountInput().dispatchEvent(new Event('input', {bubbles: true}));
  });

// The viewer's wallet holds 1,000 TNB and their country's treasury 200
const render = async ({
  busy = false,
  closed = null,
  state = testState(),
}: {busy?: boolean; closed?: string | null; state?: TribesState} = {}) => {
  const action = jest.fn().mockResolvedValue(true);
  await act(async () => {
    root.render(<Coins act={action} busy={busy} closed={closed} state={state} tribe={state.tribes[0]} />);
  });
  return action;
};

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('shows the wallet beside the treasury, and notes the TNB held in buy orders', async () => {
  const state = testState();
  state.listings = [
    {account: 'personal', id: 3, item: 'wheat', kind: 'buy', price: 2, quantity: 10, tribe_id: 1, user_id: 1},
    {account: 'tribe', id: 4, item: 'wheat', kind: 'buy', price: 3, quantity: 5, tribe_id: 1, user_id: 2},
  ];
  await render({state});

  expect(container.querySelector('h2')!.textContent).toBe('TNB');
  expect(container.textContent).toContain(
    'Money never takes storage space. Buy orders hold their TNB until they fill or are cancelled.',
  );
  expect(form().textContent).toContain('+20 held in your buy orders');
  expect(form().textContent).toContain('+15 held in United States buy orders');
  // The treasury is opened where it stands, so the card does not lead to the map
  expect(buttonWith('on the map')).toBeUndefined();
});

test('deposits into and withdraws from the treasury', async () => {
  const action = await render();

  // Nothing is filled in for the player
  expect(amountInput().value).toBe('');
  await type('1500');
  expect(status()).toBe('Your wallet holds only 1,000 TNB.');
  expect(submitButton().disabled).toBe(true);

  await type('250');
  expect(status()).toBe('The treasury will hold 450 TNB.');
  expect(submitButton().textContent).toBe('Deposit 250 TNB into the treasury');
  await click(submitButton());
  expect(action).toHaveBeenLastCalledWith('treasury_deposit', {amount: 250});
  expect(status()).toBe('Deposited 250 TNB into the treasury.');
  expect(amountInput().value).toBe('');

  await click(radio('withdraw'));
  await click(buttonWith('Half'));
  expect(amountInput().value).toBe('100');
  expect(status()).toBe('Your wallet will hold 1,100 TNB.');
  await click(submitButton());
  expect(action).toHaveBeenLastCalledWith('treasury_withdraw', {amount: 100});
  expect(status()).toBe('Withdrew 100 TNB to your wallet.');
});

test('shows balances but disables both directions until the leader grants access', async () => {
  const state = testState();
  state.viewer!.has_asset_access = false;
  const blocked = await render({state});
  expect(form()).toHaveTextContent('My wallet');
  expect(form()).toHaveTextContent('Treasury');
  expect(status()).toContain('Ask your leader for access');
  expect(radio('deposit')).toBeDisabled();
  expect(radio('withdraw')).toBeDisabled();
  expect(amountInput()).toBeDisabled();
  expect(submitButton()).toBeDisabled();
  await click(submitButton());
  expect(blocked).not.toHaveBeenCalled();

  state.viewer!.has_asset_access = true;
  const allowed = await render({state});
  await click(radio('withdraw'));
  await type('20');
  await click(submitButton());
  expect(allowed).toHaveBeenCalledWith('treasury_withdraw', {amount: 20});
});

test('keeps the amount when the server refuses', async () => {
  const action = await render();
  action.mockResolvedValue(false);

  await type('250');
  await click(submitButton());
  expect(amountInput().value).toBe('250');
  expect(status()).not.toContain('Deposited');
});

test('says why and moves nothing once the tournament is over', async () => {
  const reason = 'This tournament is over. Goods are shown as it ended.';
  const action = await render({closed: reason});

  expect(status()).toBe(reason);
  expect(Array.from(form().querySelectorAll<HTMLInputElement>('input, select')).every((field) => field.disabled)).toBe(
    true,
  );
  expect(submitButton().disabled).toBe(true);
  await click(submitButton());
  expect(action).not.toHaveBeenCalled();
});
