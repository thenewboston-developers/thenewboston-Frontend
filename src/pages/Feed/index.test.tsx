import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {Provider} from 'react-redux';
import {MemoryRouter} from 'react-router-dom';
import {configureStore} from '@reduxjs/toolkit';

import {getPosts} from 'api/posts';
import {useIsAuthenticated, useWindowSize} from 'hooks';
import postsReducer, {setPost, startLoading} from 'store/posts';
import {Post} from 'types';

import Feed from '.';

jest.mock('api/posts', () => ({getPosts: jest.fn()}));
jest.mock('api/userSearch', () => ({searchProfiles: jest.fn()}));
jest.mock('components/Post', () => ({post}: {post: Post}) => <article>{post.content}</article>);
jest.mock('hooks', () => ({useIsAuthenticated: jest.fn(), useWindowSize: jest.fn()}));
jest.mock('store', () => ({store: {getState: () => mockStore.getState()}}));
jest.mock('./Composer', () => () => <textarea aria-label="Write a post" />);
jest.mock('./Members', () => () => 'Member directory');
jest.mock('./Welcome', () => () => null);

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let mockStore: ReturnType<typeof createStore>;

const createStore = () => configureStore({reducer: {posts: postsReducer, self: () => ({id: 22})}});
const regularPost = {
  content: 'A regular post',
  created_date: '2026-01-01T10:00:00Z',
  id: 1,
  owner: {id: 12},
  recipient: null,
  tip_amounts: [],
} as unknown as Post;
const transferPost = {
  ...regularPost,
  content: 'Sent coins to someone',
  id: 2,
  price_amount: 100,
  price_currency: null,
  recipient: {id: 20},
} as Post;

const page = (results: Post[], next: string | null = null) => ({count: results.length, next, previous: null, results});

const render = async (posts: Post[]) => {
  jest.mocked(getPosts).mockResolvedValueOnce(page(posts, 'https://example.com/api/posts?page=2'));
  await act(async () =>
    root.render(
      <Provider store={mockStore}>
        <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
          <Feed />
        </MemoryRouter>
      </Provider>,
    ),
  );
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  jest.mocked(getPosts).mockReset();
  jest.mocked(useIsAuthenticated).mockReturnValue(true);
  jest.mocked(useWindowSize).mockReturnValue({height: 800, width: 1280});
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  mockStore = createStore();
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
});

it.each([false, true])('keeps search available across feed states (signed in: %s)', async (signedIn) => {
  jest.mocked(useIsAuthenticated).mockReturnValue(signedIn);
  await render([]);
  const input = container.querySelector('input[role="combobox"]');
  expect(input).toHaveAccessibleName('Search people');

  expect(container.querySelector('textarea') !== null).toBe(signedIn);
  expect(container.querySelector('aside')).toHaveTextContent('Member directory');
  act(() => mockStore.dispatch(startLoading()));
  expect(container.querySelector('input[role="combobox"]')).toBe(input);

  act(() => mockStore.dispatch(setPost(regularPost)));
  expect(container.querySelector('input[role="combobox"]')).toBe(input);
});

it('defers the mobile member list and its avatars until the drawer opens', async () => {
  jest.mocked(useWindowSize).mockReturnValue({height: 800, width: 375});
  await render([regularPost]);
  const drawer = container.querySelector('dialog')!;
  drawer.showModal = jest.fn();
  expect(drawer).not.toHaveTextContent('Member directory');
  act(() => container.querySelector<HTMLButtonElement>('[aria-label="Show members"]')!.click());
  expect(drawer.showModal).toHaveBeenCalledTimes(1);
  expect(drawer).toHaveTextContent('Member directory');
});

it('requests only regular posts on the first page and every subsequent page', async () => {
  await render([regularPost]);

  expect(getPosts).toHaveBeenLastCalledWith('', {is_transfer: false}, expect.any(AbortSignal));

  jest.mocked(getPosts).mockResolvedValueOnce(page([]));
  await act(async () => container.querySelector('button')!.click());

  expect(getPosts).toHaveBeenCalledTimes(2);
  expect(getPosts).toHaveBeenLastCalledWith(
    '',
    {before_id: regularPost.id, is_transfer: false},
    expect.any(AbortSignal),
  );
});

it('keeps tipped regular posts visible and excludes transfers even when their currency was deleted', async () => {
  const tippedPost = {...regularPost, content: 'A post with tips', id: 3, tip_amounts: [{total_amount: 50}]} as Post;
  await render([regularPost, transferPost, tippedPost]);

  expect(container.textContent).toContain(regularPost.content);
  expect(container.textContent).toContain(tippedPost.content);
  expect(container.textContent).not.toContain(transferPost.content);
});

it('keeps a newly sent transfer out of the feed when it is added to shared post state', async () => {
  await render([regularPost]);

  act(() => mockStore.dispatch(setPost(transferPost)));

  expect(mockStore.getState().posts.posts).toContainEqual(transferPost);
  expect(container.textContent).toContain(regularPost.content);
  expect(container.textContent).not.toContain(transferPost.content);
});

it('presents older pages, newly arrived posts and local sends in chronological order without duplicates', async () => {
  const message = (id: number) => ({...regularPost, content: `Post ${id}`, id});
  const order = () => Array.from(container.querySelectorAll('article'), (element) => element.textContent);
  await render([message(3), message(2)]);
  expect(order()).toEqual(['Post 2', 'Post 3']);
  act(() => mockStore.dispatch(setPost(message(5))));
  jest.mocked(getPosts).mockResolvedValueOnce(page([message(4), message(5)]));
  await act(async () => jest.advanceTimersByTime(15000));
  expect(getPosts).toHaveBeenLastCalledWith('', {after_id: 3, is_transfer: false}, expect.any(AbortSignal));
  expect(order()).toEqual(['Post 2', 'Post 3', 'Post 4', 'Post 5']);
  jest.mocked(getPosts).mockResolvedValueOnce(page([message(1)]));
  await act(async () => container.querySelector('button')!.click());
  expect(order()).toEqual(['Post 1', 'Post 2', 'Post 3', 'Post 4', 'Post 5']);
});

it('retries a failed first page and aborts pending requests on navigation', async () => {
  jest.mocked(getPosts).mockRejectedValueOnce(new Error('offline'));
  await render([regularPost]);
  expect(container.querySelector('[role="alert"]')).toHaveTextContent('Try again');
  await act(async () => container.querySelector('button')!.click());
  expect(container.textContent).toContain(regularPost.content);
  const signal = jest.mocked(getPosts).mock.calls[1][2];
  act(() => root.unmount());
  expect(signal?.aborted).toBe(true);
});
