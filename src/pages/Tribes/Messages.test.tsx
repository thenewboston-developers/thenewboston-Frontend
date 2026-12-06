import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, useLocation} from 'react-router-dom';

import {getTribesMessages} from 'api/tribes';
import {Tribe, TribesAction, TribesState} from 'types/tribes';

import {forgetDrafts} from './Messages/drafts';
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
const render = async (state: TribesState, perform: TribesAction = jest.fn(), address = '/') =>
  act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={[address]}>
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
  forgetDrafts();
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
  expect(conversations.querySelector('button[aria-pressed="true"]')).toHaveTextContent('Iron Wolves');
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

// The viewer (maya) has three teammates, and the other tribe has two members
const team = () => {
  const state = letters();
  state.tribes[0].members = [
    {id: 7, username: 'maya'},
    {id: 8, username: 'alex'},
    {id: 11, username: 'Alma_2'},
    {id: 12, username: 'noor'},
  ];
  state.tribes[1].members = [
    {id: 9, username: 'sam'},
    {id: 10, username: 'nala'},
  ];
  return state;
};
const composer = () => container.querySelector('textarea[name="text"]') as HTMLTextAreaElement;
// The names on offer, each followed by the tribe it is shown with
const offered = () =>
  Array.from(document.querySelectorAll('[role="listbox"] [role="option"]')).map(
    (entry) => `${entry.querySelector('strong')!.textContent}${entry.querySelector('small')?.textContent ?? ''}`,
  );
const key = async (field: HTMLTextAreaElement, name: string) => {
  const event = new KeyboardEvent('keydown', {bubbles: true, cancelable: true, key: name});
  await act(async () => {
    field.dispatchEvent(event);
  });
  return event;
};

it('offers the teammates after an @, narrows them as a name is typed and puts the chosen name in the message', async () => {
  const perform = jest.fn().mockResolvedValue(true);
  await render(team(), perform);
  expect(document.querySelector('[role="listbox"]')).toBeNull();
  await write(composer(), 'Well done @');
  // Everyone in the tribe but the viewer, and nobody of another tribe
  expect(offered()).toEqual(['alex', 'Alma_2', 'noor']);
  expect(composer()).toHaveAttribute('aria-activedescendant', document.querySelector('[role="option"]')!.id);
  await write(composer(), 'Well done @AL');
  expect(offered()).toEqual(['alex', 'Alma_2']);
  await key(composer(), 'ArrowDown');
  expect(document.querySelector('[role="option"][aria-selected="true"]')).toHaveTextContent('Alma_2');
  // Enter takes the name instead of sending the message
  const enter = await key(composer(), 'Enter');
  expect(enter.defaultPrevented).toBe(true);
  expect(perform).not.toHaveBeenCalled();
  expect(composer().value).toBe('Well done @Alma_2 ');
  expect(document.querySelector('[role="listbox"]')).toBeNull();
  await act(async () => composer().form!.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true})));
  expect(perform).toHaveBeenCalledWith('message', {text: 'Well done @Alma_2 ', to_tribe_id: 1});
});

it('offers nobody for an email address or a name nobody has, and closes the list on Escape', async () => {
  await render(team());
  await write(composer(), 'write to maya@al');
  expect(offered()).toEqual([]);
  await write(composer(), '@zed');
  expect(offered()).toEqual([]);
  await write(composer(), '(@no');
  expect(offered()).toEqual(['noor']);
  const escape = await key(composer(), 'Escape');
  expect(escape.defaultPrevented).toBe(true);
  expect(offered()).toEqual([]);
  expect(composer().value).toBe('(@no');
  // Typing on brings it back
  await write(composer(), '(@noo');
  expect(offered()).toEqual(['noor']);
  // A name is also taken with a click, which keeps the caret in the message
  const option = document.querySelector('[role="option"]') as HTMLElement;
  const down = new MouseEvent('mousedown', {bubbles: true, cancelable: true});
  await act(async () => {
    option.dispatchEvent(down);
    option.click();
  });
  expect(down.defaultPrevented).toBe(true);
  expect(composer().value).toBe('(@noor ');
});

it('offers both tribes in a letter, the tribe written to first and each player with their tribe', async () => {
  await render(team());
  await openLetters();
  await write(composer(), '@');
  expect(offered()).toEqual([
    'samGolden Owls',
    'nalaGolden Owls',
    'alexIron Wolves',
    'Alma_2Iron Wolves',
    'noorIron Wolves',
  ]);
  expect(container).toHaveTextContent('Type @ and a name to tag a citizen of either country, who is then notified.');
});

it('offers names while a message is reworded and keeps Escape for the list before the editor', async () => {
  const perform = jest.fn().mockResolvedValue(true);
  await render(team(), perform);
  await openLetters();
  const own = container.querySelector('article')!;
  await press(own, 'Edit message');
  const field = () => own.querySelector('textarea') as HTMLTextAreaElement;
  await write(field(), 'We will not attack you, @na');
  expect(offered()).toEqual(['nalaGolden Owls']);
  await key(field(), 'Escape');
  expect(offered()).toEqual([]);
  // The editor is still open with the words typed so far
  expect(field().value).toBe('We will not attack you, @na');
  await write(field(), 'We will not attack you, @nal');
  await key(field(), 'Tab');
  expect(field().value).toBe('We will not attack you, @nala ');
  await press(own, 'Save');
  expect(perform).toHaveBeenCalledWith('edit_message', {message_id: 301, text: 'We will not attack you, @nala'});
});

it('sets the tagged names apart, links them to the player and marks a message that tags the viewer', async () => {
  const state = team();
  state.messages = [
    {
      ...state.messages[0],
      id: 301,
      mentions: [{id: 8, username: 'alex'}],
      text: 'Ask @Alex, not @nobody or mail@alex.',
      to_tribe_id: 1,
    },
    {
      ...state.messages[1],
      from_tribe_id: 1,
      id: 302,
      mentions: [
        {id: 7, username: 'maya'},
        {id: 12, username: 'noor'},
      ],
      text: '@maya and @noor, the furnace first.',
    },
  ];
  await render(state);
  const [own, theirs] = Array.from(container.querySelectorAll('article'));
  const tags = (message: Element) =>
    Array.from(message.querySelectorAll('p a')).map((entry) => [entry.textContent, entry.getAttribute('href')]);
  // Only the names the server recorded are tags
  expect(tags(own)).toEqual([['@Alex', '/profile/8']]);
  expect(own.querySelector('p')).toHaveTextContent('Ask @Alex, not @nobody or mail@alex.');
  expect(tags(theirs)).toEqual([
    ['@maya', '/profile/7'],
    ['@noor', '/profile/12'],
  ]);
  expect(theirs).toHaveAttribute('data-tagged');
  expect(own).not.toHaveAttribute('data-tagged');
});

it('opens the conversation of the message a notification names and marks that message', async () => {
  const state = team();
  state.messages.push({
    ...state.messages[0],
    from_tribe_id: 1,
    id: 303,
    mentions: [{id: 7, username: 'maya'}],
    text: 'Campfire note for @maya',
    to_tribe_id: 1,
    user_id: 8,
    username: 'alex',
  });
  const marked = () => Array.from(container.querySelectorAll('article[data-highlighted]'));
  // A letter from the other tribe: its conversation opens instead of the tribe's own chat
  await render(state, jest.fn(), '/?message=302');
  expect(container.querySelector('[aria-pressed="true"]')).toHaveTextContent('Golden Owls');
  expect(marked().map((entry) => entry.getAttribute('data-message'))).toEqual(['302']);
  // The player can then go on to another conversation
  await press(container, 'Iron Wolves');
  expect(container.querySelector('[aria-pressed="true"]')).toHaveTextContent('Iron Wolves');
  act(() => root.unmount());
  root = createRoot(container);
  await render(state, jest.fn(), '/?message=303');
  expect(container.querySelector('[aria-pressed="true"]')).toHaveTextContent('Iron Wolves');
  expect(marked().map((entry) => entry.getAttribute('data-message'))).toEqual(['303']);
  // A message that is not among the ones loaded changes nothing
  act(() => root.unmount());
  root = createRoot(container);
  await render(state, jest.fn(), '/?message=999');
  expect(container.querySelector('[aria-pressed="true"]')).toHaveTextContent('Iron Wolves');
  expect(marked()).toEqual([]);
});

it('takes the mark off the message again, so it does not flash each time the conversation is opened', async () => {
  jest.useFakeTimers();
  try {
    await render(team(), jest.fn(), '/?message=302');
    expect(container.querySelectorAll('article[data-highlighted]')).toHaveLength(1);
    await act(async () => {
      jest.advanceTimersByTime(3000);
    });
    expect(container.querySelectorAll('article[data-highlighted]')).toHaveLength(0);
    // The conversation stays open on the letter
    expect(container.querySelector('[aria-pressed="true"]')).toHaveTextContent('Golden Owls');
  } finally {
    jest.useRealTimers();
  }
});
