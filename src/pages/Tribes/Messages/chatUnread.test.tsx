import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getTribesMessages} from 'api/tribes';
import {Tribe, TribesMessage, TribesState} from 'types/tribes';
import {isReadingConversation} from 'utils/tribesChat';

import {forgetDrafts} from './drafts';
import Messages from './index';

jest.mock('api/tribes', () => ({getTribesMessages: jest.fn()}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

// A line in the viewer's country chat, by ada unless the viewer, maya, wrote it
const line = (id: number, userId = 9): TribesMessage => ({
  created_at: '2026-12-08T12:00:00Z',
  from_tribe_id: 1,
  id,
  text: `Line ${id}`,
  to_tribe_id: 1,
  user_id: userId,
  username: userId === 7 ? 'maya' : 'ada',
});
const makeState = (changes: Partial<TribesState> = {}): TribesState =>
  ({
    catalog: {reactions: ['👍']},
    chat_unread: {first_unread_id: 12, latest_message_id: 13, unread_count: 2},
    diplomacy_unread: [],
    messages: [line(10), line(11, 7), line(12), line(13)],
    tournament: {id: 1, status: 'active', ends_at: '2026-12-20T12:00:00Z'},
    tribes: [
      {
        country_code: 'US',
        id: 1,
        members: [
          {id: 7, username: 'maya'},
          {id: 9, username: 'ada'},
        ],
        name: 'United States',
      },
      {country_code: 'CA', id: 2, members: [{id: 8, username: 'alex'}], name: 'Canada'},
    ] as Tribe[],
    viewer: {id: 7, tribe_id: 1},
    ...changes,
  }) as TribesState;

let container: HTMLDivElement;
let root: Root;
let intersection: IntersectionObserverCallback;
let observed: Element;
let height: {client: number; scroll: number};
const markRead = jest.fn<Promise<void>, [number, number]>();

const render = async (state: TribesState, address = '/') =>
  act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={[address]}>
        <Messages
          act={jest.fn().mockResolvedValue(true)}
          busy={false}
          canPlay
          markMessagesRead={markRead}
          now={new Date('2026-12-08T12:00:00Z').getTime()}
          state={state}
          tribe={state.tribes[0]}
        />
      </MemoryRouter>,
    ),
  );
const show = async () =>
  act(async () =>
    intersection(
      [{isIntersecting: true, intersectionRatio: 1, target: observed} as IntersectionObserverEntry],
      {} as IntersectionObserver,
    ),
  );
const scrollTo = async (top: number) =>
  act(async () => {
    const thread = observed as HTMLElement;
    thread.scrollTop = top;
    thread.dispatchEvent(new Event('scroll', {bubbles: true}));
  });
const badge = () => container.querySelector('[aria-label="2 unread messages in your country’s chat"]');
// The message the line that says where unread messages begin stands before
const divided = () => container.querySelector('[data-new-messages] + article')?.getAttribute('data-message');
const jump = () =>
  Array.from(container.querySelectorAll('button')).find((button) =>
    /new message|Latest messages/.test(button.textContent ?? ''),
  );

beforeEach(() => {
  markRead.mockResolvedValue(undefined);
  jest.mocked(getTribesMessages).mockResolvedValue({results: [], next_before: null});
  // A thread whose messages fit in it, unless a test makes it taller
  height = {client: 300, scroll: 200};
  jest.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(() => height.client);
  jest.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(() => height.scroll);
  Object.defineProperty(window, 'IntersectionObserver', {
    configurable: true,
    value: jest.fn((callback: IntersectionObserverCallback) => {
      intersection = callback;
      return {
        disconnect: jest.fn(),
        observe: (element: Element) => {
          observed = element;
        },
      };
    }),
  });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.restoreAllMocks();
  Reflect.deleteProperty(window, 'IntersectionObserver');
  forgetDrafts();
});

test('counts the country chat, marks where its unread messages begin and reads them once they are seen', async () => {
  await render(makeState());
  expect(badge()).toHaveTextContent('2');
  expect(divided()).toBe('12');
  expect(markRead).not.toHaveBeenCalled();

  await show();
  expect(markRead).toHaveBeenCalledTimes(1);
  expect(markRead).toHaveBeenCalledWith(1, 13);

  // The line stays where it was while the conversation is open, so the reader keeps their place
  await render(makeState({chat_unread: {first_unread_id: null, latest_message_id: 13, unread_count: 0}}));
  expect(badge()).toBeNull();
  expect(divided()).toBe('12');
});

test('does not read the country chat for the viewer’s own message', async () => {
  await render(
    makeState({
      chat_unread: {first_unread_id: null, latest_message_id: 13, unread_count: 0},
      messages: [line(12), line(13), line(14, 7)],
    }),
  );
  await show();

  expect(markRead).not.toHaveBeenCalled();
  expect(divided()).toBeUndefined();
});

test('leaves a server that does not count the country chat alone', async () => {
  await render(makeState({chat_unread: undefined}));
  await show();

  expect(markRead).not.toHaveBeenCalled();
  expect(divided()).toBeUndefined();
});

test('opens at the first unread message when those fill more than the thread, and leads down to the latest', async () => {
  height = {client: 300, scroll: 800};
  await render(makeState());
  await show();

  // The reader is above the latest line, so nothing is read yet and the button says what waits below
  expect(markRead).not.toHaveBeenCalled();
  expect(jump()).toHaveTextContent('2 new messages');

  await act(async () => jump()!.click());
  expect((observed as HTMLElement).scrollTop).toBe(800);
  await scrollTo(800);
  expect(markRead).toHaveBeenCalledWith(1, 13);
  expect(jump()).toBeUndefined();
});

test('leaves a reader who scrolled up where they are when a message arrives', async () => {
  height = {client: 300, scroll: 800};
  const read = {chat_unread: {first_unread_id: null, latest_message_id: 13, unread_count: 0}};
  await render(makeState(read));
  await show();
  await scrollTo(100);
  expect(jump()).toHaveTextContent('Latest messages');

  await render(
    makeState({
      chat_unread: {first_unread_id: 14, latest_message_id: 14, unread_count: 1},
      messages: [line(10), line(11, 7), line(12), line(13), line(14)],
    }),
  );
  expect((observed as HTMLElement).scrollTop).toBe(100);
  expect(jump()).toHaveTextContent('1 new message');
  expect(divided()).toBe('14');
});

test('tells the rest of the site which conversation the viewer is reading', async () => {
  height = {client: 300, scroll: 800};
  await render(makeState({chat_unread: {first_unread_id: null, latest_message_id: 13, unread_count: 0}}));
  expect(isReadingConversation('1:1:1')).toBe(false);

  await show();
  expect(isReadingConversation('1:1:1')).toBe(true);

  await scrollTo(100);
  expect(isReadingConversation('1:1:1')).toBe(false);

  await act(async () => root.unmount());
  root = createRoot(container);
  expect(isReadingConversation('1:1:1')).toBe(false);
});

test.each([
  ['the country chat', '/?conversation=1&reply=1', 'Line 13'],
  ['letters from another country', '/?conversation=2&reply=1', 'No letters yet'],
])('opens %s from a notification, ready for a reply', async (_, address, text) => {
  jest.useFakeTimers();
  try {
    await render(makeState(), address);

    expect(container.querySelector('#messages')).toHaveTextContent(text);
    expect(document.activeElement).toBe(container.querySelector('textarea[name="text"]'));
  } finally {
    jest.useRealTimers();
  }
});
