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

const fee = () => container.querySelector('form p')!;
const sendButton = () => container.querySelector<HTMLButtonElement>('button[type="submit"]')!;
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

test('shows the fee paid from the wallet and sends the fee that was on screen', async () => {
  state.viewer = {...state.viewer!, id: 99, tribe_id: null};
  await render(state.tribes[1], undefined, false);
  expect(container).toHaveTextContent('Apply to join');
  expect(container.querySelector('form')).toBeNull();
  await act(async () => container.querySelector('button')!.click());
  expect(onToggle).toHaveBeenCalledTimes(1);

  await render(state.tribes[1]);
  // The applicant always pays, so there is nobody else to choose
  expect(container.querySelector('select')).toBeNull();
  expect(fee()).toHaveTextContent('Fee, paid from your wallet20 TNB');
  expect(container).toHaveTextContent(
    'Your wallet holds 1,000 TNB. You are charged only if the leader approves. If the fee rises above 20 TNB first, you are asked to agree again.',
  );
  // Someone joining their first country has no work to lose, so the form does not talk about a move
  expect(container).not.toHaveTextContent('If the move fails');
  expect(sendButton()).toBeEnabled();
  await send();
  expect(action).toHaveBeenLastCalledWith('apply_join', {max_fee: 20, tribe_id: 2});
  expect(onSent).toHaveBeenCalledTimes(1);
});

test('a wallet that does not cover the fee cannot apply, and says so before sending', async () => {
  state.viewer = {...state.viewer!, id: 99, tribe_id: null, wallet_balance: 0};
  await render(state.tribes[0]);
  expect(fee()).toHaveTextContent('Fee, paid from your wallet40 TNB');
  expect(container).toHaveTextContent(
    'Joining costs 40 TNB and your wallet holds 0 TNB. Add TNB to your wallet to apply.',
  );
  expect(container).not.toHaveTextContent('treasury');
  expect(sendButton()).toBeDisabled();
  await send();
  expect(action).not.toHaveBeenCalled();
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
  expect(container.querySelector('form')).toBeNull();
});
