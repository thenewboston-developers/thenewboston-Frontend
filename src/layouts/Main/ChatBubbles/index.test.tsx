import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {Provider} from 'react-redux';
import {MemoryRouter, useLocation} from 'react-router-dom';
import {configureStore} from '@reduxjs/toolkit';

import {updateNotification} from 'dispatchers/notifications';
import {NotificationType} from 'enums';
import chatBubbles, {ChatBubble, showChatBubble} from 'store/chatBubbles';

import ChatBubbles from '.';

jest.mock('dispatchers/notifications', () => ({updateNotification: jest.fn()}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const ada = {avatar: null, id: 8, username: 'ada'};
const eve = {avatar: null, id: 9, username: 'eve'};
const us = {country_code: 'US', id: 2, name: 'United States'};
const canada = {country_code: 'CA', id: 4, name: 'Canada'};

const chat = (changes: object = {}, key = '3:2:2', notificationId = 7): ChatBubble => ({
  key,
  notificationId,
  payload: {
    author: ada,
    author_count: 1,
    authors: [ada],
    first_unread_id: 40,
    from_tribe: us,
    image_count: 0,
    message_id: 41,
    message_preview: 'Meet at the quarry, @bucky',
    notification_type: NotificationType.TRIBES_NEW_MESSAGES,
    tournament_id: 3,
    tournament_title: 'Winter Cup',
    tribe: us,
    unread_count: 1,
    ...changes,
  } as ChatBubble['payload'],
  shownAt: 1,
});
const mention: ChatBubble = {
  key: 'mention:9',
  notificationId: 9,
  payload: {
    from_tribe: canada,
    mentioner: eve,
    message_id: 50,
    message_preview: 'Ready, @bucky?',
    notification_type: NotificationType.TRIBES_MENTION,
    to_tribe: us,
    tournament_id: 3,
    tournament_title: 'Winter Cup',
  } as unknown as ChatBubble['payload'],
  shownAt: 1,
};

const letter = (changes: object = {}, key = 'directMessage:8'): ChatBubble => ({
  key,
  payload: {
    message_preview: 'Are you around?',
    notification_type: 'DIRECT_MESSAGE',
    unread_count: 1,
    user: {avatar: null, avatar_thumbnail: null, id: 8, username: 'ada'},
    ...changes,
  } as ChatBubble['payload'],
  shownAt: 1,
});

let container: HTMLDivElement;
let root: Root;
let store: ReturnType<typeof makeStore>;

const makeStore = () => configureStore({reducer: {chatBubbles}});
const Address = () => {
  const {pathname, search} = useLocation();
  return <output>{pathname + search}</output>;
};
const show = async (...bubbles: ChatBubble[]) => {
  await act(async () => bubbles.forEach((bubble) => store.dispatch(showChatBubble(bubble))));
};
const bubbles = () => Array.from(container.querySelectorAll('article'));
const address = () => container.querySelector('output')!.textContent;
const button = (name: string, scope: ParentNode = container) =>
  Array.from(scope.querySelectorAll<HTMLButtonElement>('button')).find(
    (element) => element.textContent?.trim() === name || element.getAttribute('aria-label')?.startsWith(name),
  )!;
const click = (element: HTMLElement) => act(async () => element.click());

beforeEach(async () => {
  jest.useFakeTimers();
  jest.mocked(updateNotification).mockImplementation(() => () => Promise.resolve() as never);
  store = makeStore();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () =>
    root.render(
      <Provider store={store}>
        <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={['/feed']}>
          <ChatBubbles />
          <Address />
        </MemoryRouter>
      </Provider>,
    ),
  );
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
});

test('shows nothing until a message arrives', () => {
  expect(container.querySelector('section')).toBeNull();
});

test('says who wrote, where and what', async () => {
  await show(chat());

  const [bubble] = bubbles();
  expect(bubble).toHaveTextContent('Tribes · Winter Cup');
  expect(bubble).toHaveTextContent('ada');
  expect(bubble).toHaveTextContent('United States chat');
  expect(bubble).toHaveTextContent('Meet at the quarry, @bucky');
  expect(bubble.querySelector('[title="Flag of United States"]')).not.toBeNull();
  // One message needs no count
  expect(bubble).not.toHaveTextContent('new message');
});

test('counts the messages and names everyone who wrote them', async () => {
  await show(chat({author_count: 2, authors: [ada, eve], unread_count: 4}));
  expect(bubbles()[0]).toHaveTextContent('ada and eve');
  expect(bubbles()[0]).toHaveTextContent('4 new messages');

  await show(chat({author_count: 3, authors: [ada, eve], unread_count: 5}));
  expect(bubbles()[0]).toHaveTextContent('ada and 2 others');
  expect(bubbles()).toHaveLength(1);
});

test('names the country a letter came from and tells pictures without words', async () => {
  await show(chat({from_tribe: canada, image_count: 2, message_preview: ''}, '3:2:4'));

  expect(bubbles()[0]).toHaveTextContent('Letter from Canada');
  expect(bubbles()[0]).toHaveTextContent('Sent 2 pictures');
});

test('opens the conversation at the first unread message', async () => {
  await show(chat());

  await click(button('1 new message from ada in United States chat'));
  expect(address()).toBe('/tribes/tournaments/3/messages?conversation=2');
  expect(bubbles()).toHaveLength(0);
  // Reading the conversation marks its notification read
  expect(updateNotification).not.toHaveBeenCalled();
});

test('opens the conversation ready for a reply', async () => {
  await show(chat({from_tribe: canada}, '3:2:4'));

  await click(button('Reply'));
  expect(address()).toBe('/tribes/tournaments/3/messages?conversation=4&reply=1');
});

test('opens a mention at its message and marks it read', async () => {
  await show(mention);

  expect(bubbles()[0]).toHaveTextContent('eve mentioned you');
  expect(bubbles()[0]).toHaveTextContent('Canada to United States');
  await click(button('eve mentioned you'));
  expect(address()).toBe('/tribes/tournaments/3/home?message=50');
  expect(updateNotification).toHaveBeenCalledWith(9);
});

test('slides away when dismissed', async () => {
  await show(chat());

  await click(button('Dismiss'));
  expect(bubbles()).toHaveLength(1);
  await act(async () => jest.advanceTimersByTime(200));
  expect(bubbles()).toHaveLength(0);
});

test('slides away once its time is up', async () => {
  await show(chat());

  const timer = bubbles()[0].lastElementChild!;
  await act(async () => timer.dispatchEvent(new Event('animationend', {bubbles: true})));
  await act(async () => jest.advanceTimersByTime(200));
  expect(bubbles()).toHaveLength(0);
});

test('keeps the newest three and leads to the rest', async () => {
  await show(
    chat({}, '3:2:2', 1),
    chat({from_tribe: canada}, '3:2:4', 2),
    chat({tournament_id: 5}, '5:2:2', 3),
    mention,
    chat({tournament_id: 6}, '6:2:2', 4),
  );

  expect(bubbles()).toHaveLength(3);
  await click(button('2 more conversations · See all'));
  expect(address()).toBe('/notifications');
  expect(container.querySelector('section')).toBeNull();
});

test('shows a direct message with who wrote it and leads to the conversation', async () => {
  await show(letter({unread_count: 3}));

  const [bubble] = bubbles();
  expect(bubble).toHaveTextContent('Direct message');
  expect(bubble).toHaveTextContent('ada');
  expect(bubble).toHaveTextContent('Are you around?');
  expect(bubble).toHaveTextContent('3 new messages');
  // A member without a picture is shown by their initial
  expect(bubble.querySelector('[data-initial="A"]')).not.toBeNull();
  await click(button('Reply'));
  expect(address()).toBe('/messages/8');
  expect(updateNotification).not.toHaveBeenCalled();
  expect(bubbles()).toHaveLength(0);
});

test('leads to the messages when only direct messages wait behind the newest three', async () => {
  await show(
    letter({}, 'directMessage:8'),
    letter({user: {...eve, avatar_thumbnail: null}}, 'directMessage:9'),
    chat({}, '3:2:2', 1),
    chat({from_tribe: canada}, '3:2:4', 2),
    chat({tournament_id: 5}, '5:2:2', 3),
  );

  await click(button('2 more conversations · See all'));
  expect(address()).toBe('/messages');
});
