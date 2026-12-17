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

test('Enter picks the highlighted player before sending a free invitation', async () => {
  await render();
  await pick('kai');
  expect(action).not.toHaveBeenCalled();
  expect(input()).toBeNull();
  expect(container.querySelector('a[href="/profile/99"]')).toHaveTextContent('kai');
  expect(container).toHaveTextContent('Not in this tournament yet. Can be invited.');
  expect(container.querySelector('[name="payer"]')).toBeNull();
  expect(container).not.toHaveTextContent('fee');
  await submit();
  expect(action).toHaveBeenCalledTimes(1);
  expect(action).toHaveBeenCalledWith('invite', {user_id: 99});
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

test('no housing, treasury or tournament limit prevents a free invitation', async () => {
  state.tribes[0].shelter = 0;
  state.tribes[0].treasury = 0;
  state.tournament.player_count = 100;
  await render();
  await pick('kai');
  await submit();
  expect(action).toHaveBeenCalledWith('invite', {user_id: 99});
});
