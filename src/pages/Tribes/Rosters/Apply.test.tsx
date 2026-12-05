import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {Tribe, TribesState} from 'types/tribes';

import {testState} from '../testState';

import Apply from './Apply';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let state: TribesState;
const action = jest.fn();
const onSent = jest.fn();
const onToggle = jest.fn();

const payer = () => container.querySelector<HTMLSelectElement>('[name="payer"]')!;
const render = async (country: Tribe, from?: Tribe, expanded = true) =>
  act(async () =>
    root.render(
      <Apply
        act={action}
        busy={false}
        country={country}
        expanded={expanded}
        from={from}
        onSent={onSent}
        onToggle={onToggle}
        state={state}
      />,
    ),
  );
const send = async () =>
  act(async () => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
  });

beforeEach(() => {
  jest.clearAllMocks();
  action.mockResolvedValue(true);
  state = testState();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('shows the fee beside what the wallet holds and sends the fee that was on screen', async () => {
  state.viewer = {...state.viewer!, id: 99, tribe_id: null};
  await render(state.tribes[1], undefined, false);
  expect(container).toHaveTextContent('Apply to join');
  expect(payer()).toBeNull();
  await act(async () => container.querySelector('button')!.click());
  expect(onToggle).toHaveBeenCalledTimes(1);

  await render(state.tribes[1]);
  expect(container).toHaveTextContent('Who pays the 20 TNB fee?');
  expect(Array.from(payer().options, (option) => [option.textContent, option.disabled])).toEqual([
    ['My wallet · 1,000 TNB', false],
    ['India’s treasury', false],
  ]);
  expect(payer().value).toBe('personal');
  // Both notes are in the page so the form keeps its height. Only the one for the chosen payer is shown.
  const notes = () =>
    Array.from(container.querySelectorAll<HTMLElement>('p[aria-hidden]'), (note) => [
      note.textContent!.split('.')[0],
      note.getAttribute('aria-hidden'),
      note.style.visibility,
    ]);
  expect(notes()).toEqual([
    ['Charged only if the leader approves', 'false', ''],
    ['You are not charged', 'true', 'hidden'],
  ]);
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(payer(), 'tribe');
    payer().dispatchEvent(new Event('change', {bubbles: true}));
  });
  expect(notes()).toEqual([
    ['Charged only if the leader approves', 'true', 'hidden'],
    ['You are not charged', 'false', ''],
  ]);
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(payer(), 'personal');
    payer().dispatchEvent(new Event('change', {bubbles: true}));
  });
  // Someone joining their first country has no work to lose, so the form does not talk about a move
  expect(container).not.toHaveTextContent('If the move fails');
  await send();
  expect(action).toHaveBeenLastCalledWith('apply_join', {max_fee: 20, payer: 'personal', tribe_id: 2});
  expect(onSent).toHaveBeenCalledTimes(1);
});

test('a wallet that does not cover the fee can only ask the country to pay, and says so before sending', async () => {
  state.viewer = {...state.viewer!, id: 99, tribe_id: null, wallet_balance: 0};
  await render(state.tribes[0]);
  expect(container).toHaveTextContent(
    'Joining costs 40 TNB and you have 0. You can ask United States to pay: its leader decides.',
  );
  expect(payer().value).toBe('tribe');
  expect(payer().options[0]).toBeDisabled();
  expect(payer().options[0]).toHaveTextContent('My wallet · 0 TNB');
  expect(payer().options[1]).toHaveTextContent('United States’ treasury');
  await send();
  expect(action).toHaveBeenLastCalledWith('apply_join', {max_fee: 40, payer: 'tribe', tribe_id: 1});
});

test('tells a citizen what moving does before they apply to move', async () => {
  state.viewer = {...state.viewer!, id: 2, username: 'alex'};
  await render(state.tribes[1], state.tribes[0]);
  expect(container).toHaveTextContent('Apply to move here');
  expect(container).toHaveTextContent(
    'If the move fails, nothing changes. If it succeeds, your unfinished work in United States stops and you keep your wallet, pack and listings.',
  );
  expect(container).toHaveTextContent('Goods from your pack already set aside for that work are lost.');
});

test('a full country takes no applications', async () => {
  state.tribes[1].shelter = 1;
  await render(state.tribes[1], state.tribes[0]);
  expect(container.querySelector('button')).toBeDisabled();
  expect(container).toHaveTextContent('No free houses right now.');
  expect(payer()).toBeNull();
});
