import {act} from 'react';
import {preload} from 'react-dom';
import {createRoot, Root} from 'react-dom/client';
import {Provider} from 'react-redux';
import {MemoryRouter, NavigateFunction, Route, Routes, useNavigate} from 'react-router-dom';
import {configureStore} from '@reduxjs/toolkit';

import {getUnreadCount, getWhatsNew, updateNotification} from 'api/notifications';
import {getPopularPosts, getPosts} from 'api/posts';
import {getRoomPopularPosts} from 'api/rooms';
import {getOnlineMembers} from 'api/userSearch';
import {useIsAuthenticated, useWindowSize} from 'hooks';
import commentsReducer from 'store/comments';
import notificationsReducer, {setTotalUnreadCount} from 'store/notifications';
import outgoingPostsReducer, {setOutgoingPost} from 'store/outgoingPosts';
import postsReducer, {setPost, updatePostLikeStatus} from 'store/posts';
import {Post} from 'types';
import {FeedUpdate} from 'types/whatsNew';

import Feed from '.';

interface FakeSocket {
  close: jest.Mock;
  onclose: (() => void) | null;
  onmessage: ((event: {data: string}) => void) | null;
  onopen: (() => void) | null;
  url: string;
}

jest.mock('react-dom', () => ({...jest.requireActual('react-dom'), preload: jest.fn()}));
jest.mock('api/notifications', () => ({
  getUnreadCount: jest.fn(),
  getWhatsNew: jest.fn(),
  updateNotification: jest.fn(),
}));
jest.mock('api/posts', () => ({getPopularPosts: jest.fn(), getPosts: jest.fn()}));
jest.mock('api/rooms', () => ({getRoomPopularPosts: jest.fn()}));
jest.mock('api/userSearch', () => ({getOnlineMembers: jest.fn(), searchProfiles: jest.fn()}));
jest.mock('hooks', () => ({useIsAuthenticated: jest.fn(), useWindowSize: jest.fn()}));
jest.mock(
  'reconnecting-websocket',
  () =>
    function FakeWebSocket(url: string) {
      mockSocket = {close: jest.fn(), onclose: null, onmessage: null, onopen: null, url};
      return mockSocket;
    },
);
jest.mock('store', () => ({store: {getState: () => mockStore.getState()}}));
jest.mock('./Composer', () => () => <textarea aria-label="Write a post" />);
jest.mock('./Message', () => ({post}: {post: Post}) => <article data-message={post.id}>{post.content}</article>);
jest.mock('./Welcome', () => () => null);

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let mockSocket: FakeSocket;
let mockStore: ReturnType<typeof createStore>;
let navigate: NavigateFunction;
let root: Root;

const createStore = () =>
  configureStore({
    middleware: (getDefault) => getDefault({serializableCheck: false}),
    reducer: {
      comments: commentsReducer,
      notifications: notificationsReducer,
      outgoingPosts: outgoingPostsReducer,
      posts: postsReducer,
      self: () => ({id: 22, username: 'me'}),
    },
  });
const message = (id: number, changes: object = {}) =>
  ({
    content: `Post ${id}`,
    created_date: `2026-01-01T10:${String(id).padStart(2, '0')}:00Z`,
    id,
    modified_date: `2026-01-01T10:${String(id).padStart(2, '0')}:00Z`,
    owner: {id: 12},
    recipient: null,
    tip_amounts: [],
    ...changes,
  }) as unknown as Post;
const transfer = message(2, {content: 'Sent coins to someone', price_amount: 100, recipient: {id: 20}});

const byText = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.includes(text));
const order = () => Array.from(container.querySelectorAll('article'), (element) => element.textContent);
const page = (results: Post[], next: string | null = null) =>
  ({count: results.length, next, previous: null, results}) as any;
const receive = (data: object) => act(async () => mockSocket.onmessage!({data: JSON.stringify(data)}));
const viewport = () => container.querySelector<HTMLElement>('[role="region"]')!;

const NavigateCapture = () => {
  navigate = useNavigate();
  return null;
};

const mount = () =>
  act(async () =>
    root.render(
      <Provider store={mockStore}>
        <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
          <NavigateCapture />
          <Routes>
            <Route element={<Feed />} path="/" />
            <Route element="Another page" path="*" />
          </Routes>
        </MemoryRouter>
      </Provider>,
    ),
  );

const render = async (posts: Post[], next: string | null = '/next') => {
  jest.mocked(getPosts).mockResolvedValueOnce(page(posts, next));
  await mount();
};

// The layout that jsdom does not have: the reader is this far from the top of a long conversation
const scrollTo = async (scrollTop: number) => {
  Object.defineProperties(viewport(), {
    clientHeight: {configurable: true, value: 500},
    scrollHeight: {configurable: true, value: 5000},
  });
  viewport().scrollTop = scrollTop;
  await act(async () => {
    viewport().dispatchEvent(new Event('scroll'));
  });
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.mocked(preload).mockClear();
  jest.mocked(getUnreadCount).mockReset().mockResolvedValue({unread_count: 0});
  jest.mocked(getWhatsNew).mockReset().mockResolvedValue({count: 0, results: []});
  jest.mocked(updateNotification).mockReset().mockResolvedValue(undefined);
  jest
    .mocked(getOnlineMembers)
    .mockReset()
    .mockResolvedValue({count: 0, results: []} as any);
  jest.mocked(getPopularPosts).mockReset().mockResolvedValue([]);
  jest.mocked(getRoomPopularPosts).mockReset().mockResolvedValue([]);
  jest.mocked(getPosts).mockReset();
  jest.mocked(useIsAuthenticated).mockReturnValue(true);
  jest.mocked(useWindowSize).mockReturnValue({height: 800, width: 1600});
  localStorage.clear();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  mockStore = createStore();
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.restoreAllMocks();
  jest.useRealTimers();
});

it.each([false, true])('keeps search available across feed states (signed in: %s)', async (signedIn) => {
  jest.mocked(useIsAuthenticated).mockReturnValue(signedIn);
  jest.mocked(getPosts).mockReturnValueOnce(new Promise(() => {}));
  await mount();
  const input = container.querySelector('input[role="combobox"]');
  expect(input).toHaveAccessibleName('Search people');
  expect(container.querySelector('[aria-label="Loading posts"]')).toBeInTheDocument();
  expect(container.querySelector('textarea') !== null).toBe(signedIn);

  act(() => mockStore.dispatch(setPost(message(1))));
  expect(container.querySelector('input[role="combobox"]')).toBe(input);
});

it('links from #general to the channel list on guest phones', async () => {
  jest.mocked(useIsAuthenticated).mockReturnValue(false);
  jest.mocked(useWindowSize).mockReturnValue({height: 800, width: 375});
  await render([message(1)]);
  expect(container.querySelector('a[aria-label="Browse channels"]')).toHaveAttribute('href', '/messages');
});

it('loads what the drawer of a small screen shows once it is opened', async () => {
  jest.mocked(useWindowSize).mockReturnValue({height: 800, width: 375});
  await render([message(1)]);
  const drawer = container.querySelector('dialog')!;
  drawer.showModal = jest.fn();
  expect(getPopularPosts).not.toHaveBeenCalled();
  await act(async () => drawer.parentElement!.querySelector<HTMLElement>('[aria-haspopup="dialog"]')!.click());
  expect(drawer.showModal).toHaveBeenCalledTimes(1);
  expect(drawer).toHaveTextContent('Online');
  expect(getPopularPosts).toHaveBeenCalledTimes(1);
});

it('requests only regular posts, and older ones as the reader gets close to the first', async () => {
  await render([message(3), message(2)]);
  expect(getPosts).toHaveBeenLastCalledWith('', {is_transfer: false}, expect.any(AbortSignal));

  await scrollTo(2000);
  expect(getPosts).toHaveBeenCalledTimes(1);
  jest.mocked(getPosts).mockResolvedValueOnce(page([message(1)]));
  await scrollTo(400);
  expect(getPosts).toHaveBeenLastCalledWith('', {before_id: 2, is_transfer: false}, expect.any(AbortSignal));
  expect(order()).toEqual(['Post 1', 'Post 2', 'Post 3']);
  expect(container).toHaveTextContent('This is where the conversation started.');

  await scrollTo(400);
  expect(getPosts).toHaveBeenCalledTimes(2);
});

it('starts one recent thumbnail without preloading more media when older posts arrive', async () => {
  const photo = {images: [{id: 5, image: '/original.png', thumbnail: '/preview.webp'}]};
  await render([message(4), message(3, photo), message(2, {content: 'https://youtu.be/old'})]);
  expect(preload).toHaveBeenCalledWith('/preview.webp', {as: 'image', fetchPriority: 'high'});

  jest.mocked(getPosts).mockResolvedValueOnce(page([message(1, photo)]));
  await scrollTo(400);
  expect(preload).toHaveBeenCalledTimes(1);
});

it('preloads only the still of a recent video', async () => {
  await render([message(1, {content: 'https://youtu.be/abc123'})]);
  expect(preload).toHaveBeenCalledWith('https://i.ytimg.com/vi/abc123/hqdefault.jpg', {
    as: 'image',
    fetchPriority: 'high',
  });
});

it('leaves distant media lazy', async () => {
  await render([message(4), message(3), message(2), message(1, {content: 'https://youtu.be/old'})]);
  expect(preload).not.toHaveBeenCalled();
});

it('fetches popular posts in parallel but puts the links in place only when the list above settles', async () => {
  let finish!: (value: any) => void;
  jest.mocked(getOnlineMembers).mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  jest.mocked(getPopularPosts).mockResolvedValue([message(1, {owner: {id: 1, username: 'maya'}})] as any);
  await render([message(1)]);
  expect(getPopularPosts).toHaveBeenCalledTimes(1);
  expect(container.querySelector('#popular-posts')).toBeNull();
  await act(async () => finish({count: 0, results: []}));
  expect(container.querySelector('#popular-posts')).toBeInTheDocument();
});

it('loads the posts before anything next to them', async () => {
  let finish!: (value: any) => void;
  jest.mocked(getPosts).mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  await mount();
  expect(getOnlineMembers).not.toHaveBeenCalled();
  expect(getWhatsNew).not.toHaveBeenCalled();
  expect(getPopularPosts).not.toHaveBeenCalled();
  await act(async () => finish(page([message(1)])));
  expect(getOnlineMembers).toHaveBeenCalledTimes(1);
  expect(getWhatsNew).toHaveBeenCalledTimes(1);
  expect(getPopularPosts).toHaveBeenCalledTimes(1);
});

it('keeps following the conversation when a tab from the background gets its real size', async () => {
  await render([message(1)]);
  // Unlike jsdom, a browser does not scroll beyond the end
  let position = 0;
  Object.defineProperty(viewport(), 'scrollTop', {
    get: () => position,
    set: (value: number) => {
      position = Math.min(value, viewport().scrollHeight - viewport().clientHeight);
    },
  });
  await scrollTo(4500);
  await receive({post: message(2), type: 'create.post'});
  // The window is less tall than before, and the zoom level of the page moved the position by about a pixel
  Object.defineProperty(viewport(), 'clientHeight', {configurable: true, value: 430});
  viewport().scrollTop -= 1.25;
  await act(async () => {
    viewport().dispatchEvent(new Event('scroll'));
  });
  expect(byText('Jump to latest')).toBeUndefined();
});

it('keeps tipped posts visible and leaves out transfers, also the ones sent from elsewhere', async () => {
  const tipped = message(3, {tip_amounts: [{total_amount: 50}]});
  await render([message(1), transfer, tipped]);
  act(() => mockStore.dispatch(setPost({...transfer, id: 9})));
  expect(order()).toEqual(['Post 1', 'Post 3']);
});

it('applies changes as they happen, and loads the latest page only to make up for a lost connection', async () => {
  await render([message(2), message(1)]);
  expect(mockSocket.url).toContain('/ws/feed');
  // Something can have been posted between loading the page and being connected
  jest.mocked(getPosts).mockResolvedValueOnce(page([message(2), message(1)], '/next'));
  await act(async () => mockSocket.onopen!());
  expect(getPosts).toHaveBeenCalledTimes(2);

  await receive({post: message(3), type: 'create.post'});
  await receive({post: message(1, {content: 'Edited'}), type: 'update.post'});
  await receive({post_id: 2, type: 'delete.post'});
  expect(order()).toEqual(['Edited', 'Post 3']);
  await act(async () => jest.advanceTimersByTime(60000));
  expect(getPosts).toHaveBeenCalledTimes(2);

  await act(async () => mockSocket.onclose!());
  jest.mocked(getPosts).mockResolvedValueOnce(page([message(4), message(3)]));
  await act(async () => jest.advanceTimersByTime(30000));
  expect(order()).toEqual(['Post 3', 'Post 4']);
  jest.mocked(getPosts).mockResolvedValueOnce(page([message(5), message(4), message(3)]));
  await act(async () => mockSocket.onopen!());
  expect(order()).toEqual(['Post 3', 'Post 4', 'Post 5']);
});

it('loads the latest page once when the connection is there first', async () => {
  let finish!: (value: any) => void;
  jest.mocked(getPosts).mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  await mount();
  await act(async () => mockSocket.onopen!());
  await act(async () => finish(page([message(1)])));
  expect(order()).toEqual(['Post 1']);
  expect(getPosts).toHaveBeenCalledTimes(1);
});

it('still catches up when the connection returns during a request that fails, without leaving a hole', async () => {
  await render([message(2), message(1)]);
  jest.mocked(getPosts).mockResolvedValueOnce(page([message(2), message(1)], '/next'));
  await act(async () => mockSocket.onopen!());

  await act(async () => mockSocket.onclose!());
  let fail!: (error: Error) => void;
  jest.mocked(getPosts).mockReturnValueOnce(
    new Promise((_resolve, reject) => {
      fail = reject;
    }),
  );
  await act(async () => jest.advanceTimersByTime(30000));
  await act(async () => mockSocket.onopen!());
  await receive({post: message(50), type: 'create.post'});
  jest.mocked(getPosts).mockRejectedValueOnce(new Error('offline'));
  await act(async () => fail(new Error('offline')));
  expect(getPosts).toHaveBeenCalledTimes(4);
  expect(order()).toEqual(['Post 1', 'Post 2', 'Post 50']);

  jest.mocked(getPosts).mockResolvedValueOnce(page([message(50), message(49)], '/next'));
  await act(async () => jest.advanceTimersByTime(30000));
  expect(order()).toEqual(['Post 49', 'Post 50']);
});

it('works in a browser that does not let the site store anything', async () => {
  jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('Access denied');
  });
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('Access denied');
  });
  await render([message(1)]);
  expect(order()).toEqual(['Post 1']);
});

it('retries a failed first page, and aborts pending requests on navigation', async () => {
  jest.mocked(getPosts).mockRejectedValueOnce(new Error('offline'));
  await render([message(1)]);
  expect(container.querySelector('[role="alert"]')).toHaveTextContent('Couldn’t load posts.');
  await act(async () => byText('Try again')!.click());
  expect(order()).toEqual(['Post 1']);

  jest.mocked(getPosts).mockRejectedValueOnce(new Error('offline'));
  await scrollTo(100);
  expect(container.querySelector('[role="alert"]')).toHaveTextContent('Couldn’t load older posts.');
  expect(order()).toEqual(['Post 1']);

  jest.mocked(getPosts).mockReturnValueOnce(new Promise(() => {}));
  await act(async () => byText('Try again')!.click());
  const signal = jest.mocked(getPosts).mock.calls[3][2];
  act(() => root.unmount());
  expect(signal?.aborted).toBe(true);
  expect(mockSocket.close).toHaveBeenCalled();
});

it('shows the loaded conversation right away on the way back, and brings it up to date', async () => {
  await render([message(2), message(1)]);
  await act(async () => navigate('/games'));
  expect(container).toHaveTextContent('Another page');

  let finish!: (value: any) => void;
  jest.mocked(getPosts).mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  await act(async () => navigate(-1));
  expect(order()).toEqual(['Post 1', 'Post 2']);
  await act(async () => finish(page([message(3), message(2), message(1)])));
  expect(order()).toEqual(['Post 1', 'Post 2', 'Post 3']);
});

it('marks where the reader left off, and counts what arrives while they read further up', async () => {
  localStorage.setItem('feedLastRead:22', '2');
  await render([message(4), message(3, {owner: {id: 22}}), message(2), message(1)]);
  const line = container.querySelector('[role="separator"]')!;
  expect(line).toHaveTextContent('New');
  // Their own post is not news to them
  expect(line.nextElementSibling).toHaveTextContent('Post 4');
  expect(localStorage.getItem('feedLastRead:22')).toBe('4');

  await scrollTo(2000);
  expect(byText('Jump to latest')).toBeInTheDocument();
  await receive({post: message(5), type: 'create.post'});
  await receive({post: message(6), type: 'create.post'});
  expect(localStorage.getItem('feedLastRead:22')).toBe('4');
  await act(async () => byText('2 new posts')!.click());
  expect(localStorage.getItem('feedLastRead:22')).toBe('6');
  expect(byText('new posts')).toBeUndefined();
  expect(container.querySelector('[role="separator"]')!.nextElementSibling).toHaveTextContent('Post 5');
});

it('tells how much was missed, and keeps the line in place while older posts are loading', async () => {
  localStorage.setItem('feedLastRead:22', '2');
  jest.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function rect(this: Element) {
    const isLine = this.getAttribute('role') === 'separator';
    // The line is above what is in view
    return {bottom: isLine ? -100 : 500, height: 20, top: isLine ? -120 : 0} as DOMRect;
  });
  await render([message(5), message(4)]);
  expect(byText('2+ new posts since your last visit')).toBeInTheDocument();
  expect(container.querySelector('[role="separator"]')!.nextElementSibling).toHaveTextContent('Post 4');

  jest.mocked(getPosts).mockResolvedValueOnce(page([message(3), message(2), message(1)]));
  await scrollTo(400);
  expect(container.querySelector('[role="separator"]')!.nextElementSibling).toHaveTextContent('Post 3');
  expect(byText('3 new posts since your last visit')).toBeInTheDocument();
});

it('shows the number of new posts in the title of a tab in the background', async () => {
  document.title = '#general | Chats | thenewboston';
  const switchTab = async (hidden: boolean) => {
    jest.spyOn(document, 'hidden', 'get').mockReturnValue(hidden);
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
  };
  await render([message(1)]);
  await act(async () => mockSocket.onopen!());
  await switchTab(true);
  await receive({post: message(2), type: 'create.post'});
  await receive({post: message(3), type: 'create.post'});
  expect(document.title).toBe('(2) #general | Chats | thenewboston');
  await switchTab(false);
  expect(document.title).toBe('#general | Chats | thenewboston');
  expect(container.querySelector('[role="separator"]')!.nextElementSibling).toHaveTextContent('Post 2');
});

it('shows a post on its way, and lets its author discard one that failed', async () => {
  await render([message(1)]);
  const outgoing = {content: 'On its way', created_date: '2026-01-01T11:00:00Z', error: null, key: 'a'};
  act(() => mockStore.dispatch(setOutgoingPost(outgoing)));
  expect(viewport()).toHaveTextContent(/On its way\s*Sending post/);
  act(() => mockStore.dispatch(setOutgoingPost({...outgoing, error: 'Check your connection.'})));
  expect(viewport()).toHaveTextContent('Not sent. Check your connection.');
  await act(async () => byText('Discard')!.click());
  expect(viewport()).not.toHaveTextContent('On its way');
});

it('shows a popular post in the conversation when it is loaded, and on its own page otherwise', async () => {
  const popular = {comment_count: 1, content: 'Popular', cover_image: null, created_date: '', like_count: 2};
  const owner = {avatar: null, id: 12, username: 'maya'};
  jest.mocked(getPopularPosts).mockResolvedValue([
    {...popular, id: 1, owner},
    {...popular, id: 77, owner},
  ] as any);
  Element.prototype.scrollIntoView = jest.fn();
  await render([message(1)]);
  const links = Array.from(container.querySelectorAll<HTMLElement>('a[href^="/posts/"]'));
  await act(async () => links[0].click());
  expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  expect(order()).toEqual(['Post 1']);
  await act(async () => links[1].click());
  expect(container).toHaveTextContent('Another page');
});

it('keeps popular hearts in sync with likes and unlikes in #general', async () => {
  jest.mocked(getPopularPosts).mockResolvedValue([
    {
      comment_count: 0,
      content: 'Popular',
      cover_image: null,
      created_date: new Date(),
      id: 1,
      is_liked: false,
      like_count: 2,
      owner: {avatar: null, id: 12, username: 'maya'},
    },
  ]);
  await render([message(1, {is_liked: false, like_count: 2})]);
  const link = container.querySelector('a[href="/posts/1"]')!;
  expect(link.querySelector('svg')).toHaveAttribute('fill', 'none');
  act(() => mockStore.dispatch(updatePostLikeStatus({isLiked: true, likeCount: 3, postId: 1})));
  expect(link.querySelector('[aria-label="3 likes, liked by you"] svg')).toHaveAttribute('fill', 'currentColor');
  act(() => mockStore.dispatch(updatePostLikeStatus({isLiked: false, likeCount: 2, postId: 1})));
  expect(link.querySelector('[aria-label="2 likes"] svg')).toHaveAttribute('fill', 'none');
  expect(getPopularPosts).toHaveBeenCalledTimes(1);
});

describe('What’s new for you', () => {
  const updated_at = '2026-01-01T10:00:00Z';
  const turn = {game: 'battleship', id: 23, kind: 'turn', mode: 'human', opponent: 'river', updated_at} as const;
  const reply = {
    comment_id: 98,
    id: 14,
    kind: 'reply',
    mentioned: false,
    post_id: 7,
    preview: 'Nice opening!',
    updated_at,
    username: 'maya',
  } as const;
  const results: FeedUpdate[] = [
    turn,
    {...turn, game: 'connect_five', kind: 'rematch'},
    reply,
    {...turn, game: 'connect_five'},
    {...turn, game: 'texas_holdem', id: 'table-id', kind: 'invite'},
    {...turn, game: 'chess', kind: 'rematch'},
  ];
  const section = () => container.querySelector<HTMLElement>('[data-ph-capture-attribute-click_area="whats_new"]');
  const links = () => Array.from(section()!.querySelectorAll('a'), (link) => link.getAttribute('href'));

  it('puts a short preview above Online and Popular and opens all destinations directly', async () => {
    jest.mocked(getWhatsNew).mockResolvedValue({count: results.length, results});
    jest.mocked(getPopularPosts).mockResolvedValue([message(1, {owner: {id: 1, username: 'maya'}})] as any);
    await render([message(1)]);
    expect(section()!.closest('aside')).toHaveAccessibleName('Community');
    expect(section()!.nextElementSibling).toHaveAccessibleName('Online 0');
    expect(section()!.nextElementSibling!.nextElementSibling).toHaveAccessibleName('Popular this week');
    expect(section()).toHaveTextContent('Your turn');
    expect(section()).toHaveTextContent('Shoal Survey vs. river');
    expect(section()).toHaveTextContent('Rematch invite');
    expect(section()).toHaveTextContent('maya replied');
    expect(section()).toHaveTextContent('Nice opening!');
    expect(links()).toEqual(['/shoal-survey/matches/23', '/connect-five/challenges/23', '/posts/7?comment=98']);
    await act(async () => byText('See all')!.click());
    expect(links().slice(3)).toEqual(['/connect-five/matches/23', '/texas-holdem/table/table-id', '/chess/matches/23']);
    await act(async () => byText('Show less')!.click());
    expect(links()).toHaveLength(3);
    expect(updateNotification).not.toHaveBeenCalled();
    await act(async () => section()!.querySelector<HTMLAnchorElement>('a[href^="/posts/"]')!.click());
    expect(updateNotification).toHaveBeenCalledTimes(1);
    expect(updateNotification).toHaveBeenCalledWith(14);
    expect(container).toHaveTextContent('Another page');
  });

  it.each([375, 1450])('expands below the header at width %i and stays out of the community drawer', async (width) => {
    jest.mocked(useWindowSize).mockReturnValue({height: 800, width});
    jest.mocked(getWhatsNew).mockResolvedValue({count: results.length, results});
    await render([message(1)]);
    const bar = byText('What’s new for you')!;
    expect(container.querySelector('header')!.nextElementSibling).toBe(section());
    expect(bar).toHaveAttribute('aria-expanded', 'false');
    expect(bar).toHaveTextContent('6');
    expect(links()).toHaveLength(0);
    await act(async () => bar.click());
    expect(bar).toHaveAttribute('aria-expanded', 'true');
    expect(links()).toHaveLength(3);
    await act(async () => byText('See all')!.click());
    expect(links()).toHaveLength(6);
    await act(async () => bar.click());
    expect(links()).toHaveLength(0);
    expect(order()).toEqual(['Post 1']);
    expect(container.querySelector('textarea')).toBeInTheDocument();
    expect(getPopularPosts).not.toHaveBeenCalled();
    expect(container.querySelector('dialog')).not.toHaveTextContent('What’s new for you');
  });

  it.each([375, 1451])('leaves no space for empty, loading or failed updates at width %i', async (width) => {
    jest.mocked(useWindowSize).mockReturnValue({height: 800, width});
    jest
      .mocked(getWhatsNew)
      .mockReturnValueOnce(new Promise(() => {}))
      .mockRejectedValueOnce(new Error('offline'));
    await render([message(1)]);
    expect(section()).toBeNull();
    await act(async () => mockStore.dispatch(setTotalUnreadCount(1)));
    expect(jest.mocked(getWhatsNew).mock.calls[0][1].aborted).toBe(true);
    expect(section()).toBeNull();
    await act(async () => jest.advanceTimersByTime(60000));
    expect(getWhatsNew).toHaveBeenCalledTimes(3);
    expect(section()).toBeNull();
    expect(order()).toEqual(['Post 1']);
  });

  it('does not fetch personalized data for guests', async () => {
    jest.mocked(useIsAuthenticated).mockReturnValue(false);
    await render([message(1)]);
    expect(getWhatsNew).not.toHaveBeenCalled();
    expect(section()).toBeNull();
  });

  it('refreshes for new notifications, keeps links through a transient error and hides when caught up', async () => {
    await render([message(1)]);
    jest
      .mocked(getWhatsNew)
      .mockResolvedValueOnce({count: 1, results: [{...reply, mentioned: true}]})
      .mockRejectedValueOnce(new Error('offline'));
    await act(async () => mockStore.dispatch(setTotalUnreadCount(1)));
    expect(section()).toHaveTextContent('maya mentioned you');
    expect(byText('See all')).toBeUndefined();
    await act(async () => jest.advanceTimersByTime(60000));
    expect(links()).toEqual(['/posts/7?comment=98']);
    await act(async () => mockStore.dispatch(setTotalUnreadCount(0)));
    expect(section()).toBeNull();
  });

  it('keeps links available while retrying more results and filters duplicates when pages shift', async () => {
    jest
      .mocked(getWhatsNew)
      .mockResolvedValueOnce({count: 5, results: results.slice(0, 4)})
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({count: 5, results: results.slice(3, 5)});
    await render([message(1)]);
    await act(async () => byText('See all')!.click());
    await act(async () => byText('Load more')!.click());
    expect(links()).toHaveLength(4);
    await act(async () => byText('Try again')!.click());
    expect(getWhatsNew).toHaveBeenLastCalledWith(4, expect.any(AbortSignal));
    await act(async () => jest.advanceTimersByTime(60000));
    expect(links()).toHaveLength(5);
    expect(byText('Load more')).toBeUndefined();
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(section()).toBeNull();
  });
});
