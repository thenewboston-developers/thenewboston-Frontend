import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, useLocation} from 'react-router-dom';

import {getTribesMessages} from 'api/tribes';
import {Tribe, TribesAction, TribesState} from 'types/tribes';

import Messages from './Messages';

jest.mock('api/tribes', () => ({getTribesMessages: jest.fn()}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;
let pathname = '';
const LocationProbe = () => {
  pathname = useLocation().pathname;
  return null;
};
const tribe = {id: 1, name: 'Iron Wolves', members: []} as unknown as Tribe;
const stateFor = (userId = 7, tournamentId = 1, tribeId = 1) =>
  ({
    catalog: {reactions: ['👍', '🤝', '🔥']},
    tournament: {id: tournamentId, status: 'active', ends_at: '2026-12-01T12:00:00Z'},
    viewer: {id: userId, tribe_id: tribeId},
    tribes: [{...tribe, id: tribeId, members: [{id: userId, username: 'maya'}]}],
    messages: Array.from({length: 200}, (_, index) => ({
      id: 101 + index,
      from_tribe_id: tribeId,
      to_tribe_id: tribeId,
      user_id: userId,
      username: 'maya',
      text: `Letter ${101 + index}`,
      created_at: '2026-11-26T12:00:00Z',
    })),
  }) as TribesState;
const render = async (state: TribesState, perform: TribesAction = jest.fn()) =>
  act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <Messages
          act={perform}
          busy={false}
          canPlay
          now={new Date('2026-11-26T12:00:00Z').getTime()}
          state={state}
          tribe={state.tribes[0]}
        />
        <LocationProbe />
      </MemoryRouter>,
    ),
  );
const load = async () =>
  act(async () =>
    Array.from(container.querySelectorAll('button'))
      .find((button) => button.textContent === 'Load earlier correspondence')!
      .click(),
  );

beforeEach(() => {
  jest.clearAllMocks();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('loads and deduplicates earlier private correspondence in chronological order', async () => {
  const state = stateFor();
  jest.mocked(getTribesMessages).mockResolvedValue({
    results: [state.messages[0], {...state.messages[0], id: 100, text: 'Earlier agreement'}],
    next_before: null,
  });
  await render(state);
  await load();
  expect(getTribesMessages).toHaveBeenCalledWith(1, 101, expect.any(AbortSignal));
  expect(container.querySelectorAll('article')).toHaveLength(201);
  expect(container.querySelector('article')).toHaveTextContent('Earlier agreement');
  const message = container.querySelector('article')!;
  expect(message.querySelector('a[aria-hidden="true"]')).toHaveAttribute('href', '/profile/7');
  expect(message.querySelector('a[aria-hidden="true"]')).toHaveAttribute('tabindex', '-1');
  expect(message.querySelector('header a')).toHaveAttribute('href', '/profile/7');
  expect(message.querySelector('header a')).toHaveTextContent('maya');
});

it('opens preview authors separately from switching conversations', async () => {
  const state = stateFor();
  state.tribes.push({...tribe, id: 2, name: 'Golden Owls'});
  state.messages.push({
    ...state.messages[0],
    id: 301,
    from_tribe_id: 2,
    to_tribe_id: 1,
    user_id: 8,
    username: 'alex',
  });
  await render(state);
  const conversations = container.querySelector('[aria-label="Conversations"]')!;
  expect(conversations.querySelector('button a')).toBeNull();
  await act(async () => (conversations.querySelector('a[href="/profile/8"]') as HTMLAnchorElement).click());
  expect(pathname).toBe('/profile/8');
  expect(conversations.querySelector('button[aria-pressed="true"]')).toHaveTextContent('Around the campfire');
  const diplomacy = Array.from(conversations.querySelectorAll('button')).find(
    (button) => button.textContent === 'Golden Owls',
  )!;
  await act(async () => diplomacy.click());
  expect(diplomacy).toHaveAttribute('aria-pressed', 'true');
  expect(container.querySelectorAll('article')).toHaveLength(1);
  expect(container.querySelector('article header a')).toHaveTextContent('alex');
  expect(container.querySelector('article header a')).toHaveAttribute('href', '/profile/8');
});

it.each(['account', 'tournament', 'tribe'])('discards private correspondence when the %s changes', async (change) => {
  let resolve!: (value: Awaited<ReturnType<typeof getTribesMessages>>) => void;
  jest.mocked(getTribesMessages).mockImplementation(
    () =>
      new Promise((done) => {
        resolve = done;
      }),
  );
  const old = stateFor();
  await render(old);
  await load();
  const fresh = stateFor(change === 'account' ? 8 : 7, change === 'tournament' ? 2 : 1, change === 'tribe' ? 2 : 1);
  fresh.messages = [];
  await render(fresh);
  await act(async () =>
    resolve({results: [{...old.messages[0], id: 100, text: 'Secret old agreement'}], next_before: null}),
  );
  expect(container).not.toHaveTextContent('Secret old agreement');
  expect(container).not.toHaveTextContent('Letter 101');
});

// A short conversation between two tribes: the viewer (maya, tribe 1) wrote the first letter, alex (tribe 2) the second
const letters = () => {
  const state = stateFor();
  state.tribes.push({...tribe, id: 2, name: 'Golden Owls', members: [{id: 8, username: 'alex'}]});
  state.messages = [
    {...state.messages[0], id: 301, to_tribe_id: 2, text: 'We will not attack you.'},
    {...state.messages[0], id: 302, from_tribe_id: 2, to_tribe_id: 1, user_id: 8, username: 'alex', text: 'Agreed.'},
  ];
  return state;
};
const openLetters = async () =>
  act(async () =>
    Array.from(container.querySelectorAll('button'))
      .find((button) => button.textContent === 'Golden Owls')!
      .click(),
  );
const button = (scope: Element, name: string) =>
  Array.from(scope.querySelectorAll('button')).find(
    (candidate) => candidate.getAttribute('aria-label') === name || candidate.textContent?.trim() === name,
  );
const press = async (scope: Element, name: string) => act(async () => button(scope, name)!.click());
const write = async (field: HTMLTextAreaElement, text: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(field, text);
    field.dispatchEvent(new Event('input', {bubbles: true}));
  });

it('offers editing and deleting on the viewer’s own messages only, and reactions on every message', async () => {
  await render(letters());
  await openLetters();
  const [own, theirs] = Array.from(container.querySelectorAll('article'));
  const labels = (message: Element) =>
    Array.from(message.querySelectorAll('[role="toolbar"] button')).map((entry) => entry.getAttribute('aria-label'));
  expect(labels(own)).toEqual(['Add a reaction', 'Edit message', 'Delete message']);
  expect(labels(theirs)).toEqual(['Add a reaction']);
  // The row of buttons is one stop in the tab order
  expect(own.querySelectorAll('[role="toolbar"] button:not([tabindex="-1"])')).toHaveLength(1);
});

it('reacts with an emoji from the picker and takes a reaction back from its chip', async () => {
  const perform = jest.fn().mockResolvedValue(true);
  const state = letters();
  state.messages[1].reactions = [
    {emoji: '🤝', user_ids: [7, 8]},
    {emoji: '🔥', user_ids: [8]},
  ];
  await render(state, perform);
  await openLetters();
  const theirs = container.querySelectorAll('article')[1];
  const chips = Array.from(theirs.querySelectorAll('[aria-label="Reactions"] button'));
  expect(
    chips.map((chip) => [chip.textContent, chip.getAttribute('aria-pressed'), chip.getAttribute('title')]),
  ).toEqual([
    ['🤝2', 'true', 'You and alex reacted with 🤝'],
    ['🔥1', 'false', 'alex reacted with 🔥'],
  ]);
  await press(theirs, 'Add a reaction');
  expect(
    Array.from(theirs.querySelectorAll('[aria-label="Choose a reaction"] button')).map((entry) => entry.textContent),
  ).toEqual(['👍', '🤝', '🔥']);
  await press(theirs, 'React with 👍');
  expect(perform).toHaveBeenLastCalledWith('react_message', {emoji: '👍', message_id: 302});
  expect(theirs.querySelector('[aria-label="Choose a reaction"]')).toBeNull();
  await act(async () => (chips[0] as HTMLButtonElement).click());
  expect(perform).toHaveBeenLastCalledWith('react_message', {emoji: '🤝', message_id: 302});
});

it('rewords a message in place and sends nothing when the words are unchanged', async () => {
  const perform = jest.fn().mockResolvedValue(true);
  await render(letters(), perform);
  await openLetters();
  const own = container.querySelector('article')!;
  await press(own, 'Edit message');
  const field = own.querySelector('textarea')!;
  expect(field.value).toBe('We will not attack you.');
  expect(own.querySelector('[role="toolbar"]')).toBeNull();
  await press(own, 'Save');
  expect(perform).not.toHaveBeenCalled();
  expect(own.querySelector('textarea')).toBeNull();

  await press(own, 'Edit message');
  await write(own.querySelector('textarea')!, '  We may attack you.  ');
  await press(own, 'Save');
  expect(perform).toHaveBeenCalledWith('edit_message', {message_id: 301, text: 'We may attack you.'});
  expect(own.querySelector('textarea')).toBeNull();

  await press(own, 'Edit message');
  await write(own.querySelector('textarea')!, 'Never mind');
  await press(own, 'Cancel');
  expect(perform).toHaveBeenCalledTimes(1);
  expect(own).toHaveTextContent('We will not attack you.');
});

it('keeps the editor open with the new words when the change is refused', async () => {
  const perform = jest.fn().mockResolvedValue(false);
  await render(letters(), perform);
  await openLetters();
  const own = container.querySelector('article')!;
  await press(own, 'Edit message');
  await write(own.querySelector('textarea')!, 'A better offer');
  await press(own, 'Save');
  expect(own.querySelector('textarea')!.value).toBe('A better offer');
});

it('asks before deleting a message', async () => {
  const perform = jest.fn().mockResolvedValue(true);
  await render(letters(), perform);
  await openLetters();
  const own = container.querySelector('article')!;
  await press(own, 'Delete message');
  expect(own).toHaveTextContent('Delete this message?');
  await press(own, 'Keep it');
  expect(perform).not.toHaveBeenCalled();
  expect(own).not.toHaveTextContent('Delete this message?');
  await press(own, 'Delete message');
  await press(own, 'Delete');
  expect(perform).toHaveBeenCalledWith('delete_message', {message_id: 301});
});

it('shows that a message was edited or deleted without its buttons or old words', async () => {
  const state = letters();
  state.messages[0] = {...state.messages[0], edited_at: '2026-11-26T13:00:00Z'};
  state.messages[1] = {...state.messages[1], deleted_at: '2026-11-26T13:05:00Z', text: ''};
  await render(state);
  const preview = container.querySelector('[aria-label="Conversations"]')!;
  expect(preview).toHaveTextContent('alex deleted a message');
  await openLetters();
  const [edited, deleted] = Array.from(container.querySelectorAll('article'));
  expect(edited.querySelector('small')).toHaveTextContent('· edited');
  expect(deleted).toHaveTextContent('This message was deleted.');
  expect(deleted.querySelector('small')).not.toHaveTextContent('edited');
  expect(deleted.querySelector('[role="toolbar"]')).toBeNull();
});

it('leaves a finished tournament’s conversation as a record that can only be read', async () => {
  const state = letters();
  state.tournament.status = 'finished';
  state.messages[1].reactions = [{emoji: '🤝', user_ids: [7]}];
  await render(state);
  await openLetters();
  expect(container.querySelector('[role="toolbar"]')).toBeNull();
  expect(container.querySelector('[aria-label="Reactions"] button')).toBeDisabled();
});

it('shows the current version of a message over an earlier copy and rereads an earlier page after a change', async () => {
  const perform = jest.fn().mockResolvedValue(true);
  const state = stateFor();
  jest.mocked(getTribesMessages).mockResolvedValue({
    results: [{...state.messages[0], id: 100, text: 'Earlier agreement'}],
    next_before: null,
  });
  await render(state, perform);
  await load();
  // The copy kept with the earlier pages is older than what the state reports now
  const fresh = stateFor();
  fresh.messages[199] = {...fresh.messages[199], edited_at: '2026-11-26T13:00:00Z', text: 'Reworded letter'};
  await render(fresh, perform);
  const all = Array.from(container.querySelectorAll('article'));
  expect(all[all.length - 1]).toHaveTextContent('Reworded letter');

  // Message 100 is not among the latest 200 the action answers with, so its page is read again
  jest.mocked(getTribesMessages).mockResolvedValue({
    results: [{...state.messages[0], id: 100, reactions: [{emoji: '🔥', user_ids: [7]}], text: 'Earlier agreement'}],
    next_before: null,
  });
  await press(all[0], 'Add a reaction');
  await press(all[0], 'React with 🔥');
  expect(perform).toHaveBeenCalledWith('react_message', {emoji: '🔥', message_id: 100});
  expect(getTribesMessages).toHaveBeenLastCalledWith(1, 101);
  expect(container.querySelector('article [aria-label="Reactions"]')).toHaveTextContent('🔥1');
});
