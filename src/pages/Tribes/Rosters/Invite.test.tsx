import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {getTribesInviteCandidates} from 'api/tribes';
import {TribesInviteCandidate, TribesState} from 'types/tribes';

import {testState} from '../testState';

import Invite from './Invite';

jest.mock('api/tribes', () => ({getTribesInviteCandidates: jest.fn()}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const KAI: TribesInviteCandidate = {avatar: null, eligible: true, id: 99, reason: '', username: 'kai'};
const KAISER: TribesInviteCandidate = {
  avatar: null,
  eligible: false,
  id: 7,
  reason: 'Already a citizen of India.',
  username: 'kaiser',
};

let container: HTMLDivElement;
let root: Root;
let state: TribesState;
const action = jest.fn();
const find = jest.mocked(getTribesInviteCandidates);
const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent?.trim() === text)!;
const input = () => container.querySelector<HTMLInputElement>('[role="combobox"]')!;
const options = () => Array.from(container.querySelectorAll<HTMLElement>('[role="option"]'));
const payer = (value: string) => container.querySelector<HTMLInputElement>(`[name="payer"][value="${value}"]`)!;
const status = () => container.querySelector('[role="status"]')!;
// Lets the pause after the last keystroke pass and the answer arrive
const pause = async () => act(async () => jest.advanceTimersByTime(250));
const press = async (key: string) =>
  act(async () => {
    input().dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, cancelable: true, key}));
  });
const render = async () =>
  act(async () => root.render(<Invite act={action} busy={false} country={state.tribes[0]} state={state} />));
const submit = async () =>
  act(async () => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
  });
const type = async (value: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input(), value);
    input().dispatchEvent(new Event('input', {bubbles: true}));
  });
// Types a name, waits for the list and picks the highlighted player with the keyboard
const pick = async (value: string) => {
  await type(value);
  await pause();
  await press('Enter');
};

beforeEach(() => {
  jest.useFakeTimers();
  action.mockReset().mockResolvedValue(true);
  find.mockReset().mockResolvedValue([KAISER, KAI]);
  state = testState();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  jest.useRealTimers();
});

test('asks the server once for a name typed in one go and says who can be invited', async () => {
  await render();
  expect(button('Send invitation')).toBeDisabled();
  await type('k');
  expect(container).toHaveTextContent('Type at least 2 letters of a username.');
  await type('ka');
  await type('@kai ');
  expect(find).not.toHaveBeenCalled();
  await pause();
  expect(find).toHaveBeenCalledTimes(1);
  expect(find).toHaveBeenCalledWith(1, 'kai', expect.anything());
  expect(options().map((option) => option.textContent)).toEqual([
    'kkaiserAlready a citizen of India.',
    'kkaiCan be invited',
  ]);
  expect(options()[0]).toHaveAttribute('aria-disabled', 'true');
  // The first player who can be invited is the one Enter picks
  expect(options()[1]).toHaveAttribute('aria-selected', 'true');
  expect(input()).toHaveAttribute('aria-activedescendant', options()[1].id);
  expect(container.querySelector('[aria-live="polite"].sr-only')).toHaveTextContent(
    '2 players found, 1 can be invited.',
  );
});

test('Enter picks the highlighted player without sending, and the invitation carries the fee on screen', async () => {
  await render();
  await pick('kai');
  expect(action).not.toHaveBeenCalled();
  expect(input()).toBeNull();
  expect(container.querySelector('a[href="/profile/99"]')).toHaveTextContent('kai');
  expect(container).toHaveTextContent('Not in this tournament yet. Can be invited.');
  // The invited player is never one of the choices: the treasury pays unless the leader takes the fee on
  expect(Array.from(container.querySelectorAll<HTMLInputElement>('[name="payer"]'), (entry) => entry.value)).toEqual([
    'tribe',
    'inviter',
  ]);
  expect(payer('tribe')).toBeChecked();
  expect(container).toHaveTextContent('joining costs them nothing.');
  expect(container).toHaveTextContent('The treasury holds 200 TNB.');
  expect(container).toHaveTextContent('Fee now40 TNB20 TNB × 2 citizens');
  expect(container).toHaveTextContent(
    'Never more than 40 TNB. The invitation keeps this fee if United States grows before they accept.',
  );
  expect(container).toHaveTextContent('Houses2 of 4 freeA new citizen takes one house and eats from the food store.');
  await act(async () => payer('inviter').click());
  expect(container).toHaveTextContent('Your wallet holds 1,000 TNB.');
  await submit();
  expect(action).toHaveBeenCalledTimes(1);
  expect(action).toHaveBeenCalledWith('invite', {max_fee: 40, payer: 'inviter', user_id: 99});
  // The field is ready for the next player
  expect(input()).not.toBeNull();
  expect(button('Send invitation')).toBeDisabled();
});

test('confirms the invitation in place while it is waiting, and stops once it is withdrawn', async () => {
  await render();
  expect(status()).toHaveTextContent('The invited player answers on this tournament’s Countries page.');
  await pick('kai');
  await submit();
  state.applications = [
    {
      id: 5,
      inviter_id: 1,
      kind: 'invitation',
      payer: 'tribe',
      status: 'pending',
      tribe_id: 1,
      user_id: 99,
      username: 'kai',
    },
  ];
  await render();
  expect(status()).toHaveTextContent('kai is invited. They answer on this tournament’s Countries page.');
  state.applications = [];
  await render();
  expect(status()).toHaveTextContent('The invited player answers on this tournament’s Countries page.');
});

test('keeps the player picked when the invitation is refused', async () => {
  action.mockResolvedValue(false);
  await render();
  await pick('kai');
  await submit();
  expect(button('Invite kai')).not.toBeDisabled();
  expect(status()).toHaveTextContent('The invited player answers on this tournament’s Countries page.');
});

test('a player who cannot be invited is never picked, by pointer or by keyboard', async () => {
  await render();
  await type('ka');
  await pause();
  await act(async () => options()[0].click());
  expect(input()).not.toBeNull();
  await press('ArrowDown');
  expect(options()[0]).toHaveAttribute('aria-selected', 'true');
  await press('Enter');
  expect(input()).not.toBeNull();
  expect(button('Send invitation')).toBeDisabled();
  await press('Escape');
  expect(options()).toHaveLength(0);
  expect(input()).toHaveAttribute('aria-expanded', 'false');
  await submit();
  expect(action).not.toHaveBeenCalled();
});

test('a picked player can be changed, and the keyboard lands back in the search field', async () => {
  await render();
  await pick('kai');
  await act(async () => button('Change').click());
  expect(input()).toHaveValue('');
  expect(document.activeElement).toBe(input());
  expect(button('Send invitation')).toBeDisabled();
});

test('says so when nobody matches and when the search fails', async () => {
  find.mockResolvedValueOnce([]);
  await render();
  await type('zz');
  expect(container).toHaveTextContent('Searching…');
  await pause();
  expect(container).toHaveTextContent('No player has a username with “zz”.');
  find.mockRejectedValueOnce(new Error('offline'));
  await type('zzz');
  await pause();
  expect(container.querySelector('[role="alert"]')).toHaveTextContent(
    'Could not search right now. Keep typing to try again.',
  );
});

test('warns before sending when the country has no free house or the tournament is full', async () => {
  state.tribes[0].shelter = 2;
  state.tribes[0].treasury = 10;
  await render();
  expect(container).toHaveTextContent('No free houseThey can accept once United States builds another.');
  expect(container).toHaveTextContent('The treasury holds 10 TNB, less than the fee. Top it up before they accept.');
  state.tournament.player_count = 100;
  await render();
  expect(container).toHaveTextContent(
    'Tournament is fullAll 100 places are taken, so nobody new can accept an invitation.',
  );
});
