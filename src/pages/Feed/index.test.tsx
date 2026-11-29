import {act, ReactNode} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {Provider} from 'react-redux';
import {configureStore} from '@reduxjs/toolkit';

import {getPosts} from 'dispatchers/posts';
import postsReducer, {setPost, setPosts} from 'store/posts';
import {Post} from 'types';

import Feed from '.';

jest.mock('components/Post', () => ({post}: {post: Post}) => <article>{post.content}</article>);
jest.mock('dispatchers/posts', () => ({
  getPosts: jest.fn(() => ({type: 'test/getPosts'})),
  resetPosts: () => ({type: 'test/resetPosts'}),
}));
jest.mock('hooks', () => ({useIsAuthenticated: () => true}));
jest.mock('react-infinite-scroll-component', () => ({children, next}: {children: ReactNode; next: () => void}) => (
  <div>
    {children}
    <button onClick={next} type="button">
      Load more posts
    </button>
  </div>
));
jest.mock('./Welcome', () => () => null);

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let store: ReturnType<typeof createStore>;

const createStore = () => configureStore({reducer: {posts: postsReducer}});
const regularPost = {content: 'A regular post', id: 1, recipient: null, tip_amounts: []} as unknown as Post;
const transferPost = {
  ...regularPost,
  content: 'Sent coins to someone',
  id: 2,
  price_amount: 100,
  price_currency: null,
  recipient: {id: 20},
} as Post;

const render = async (posts: Post[]) => {
  store.dispatch(
    setPosts({count: posts.length, next: 'https://example.com/api/posts?page=2', previous: null, results: posts}),
  );
  await act(async () =>
    root.render(
      <Provider store={store}>
        <Feed />
      </Provider>,
    ),
  );
};

beforeEach(() => {
  jest.clearAllMocks();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  store = createStore();
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('requests only regular posts on the first page and every subsequent page', async () => {
  await render([regularPost]);

  expect(getPosts).toHaveBeenLastCalledWith({is_transfer: false}, expect.any(AbortSignal));

  await act(async () => container.querySelector('button')!.click());

  expect(getPosts).toHaveBeenCalledTimes(2);
  expect(getPosts).toHaveBeenLastCalledWith({is_transfer: false}, expect.any(AbortSignal));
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

  act(() => store.dispatch(setPost(transferPost)));

  expect(store.getState().posts.posts).toContainEqual(transferPost);
  expect(container.textContent).toContain(regularPost.content);
  expect(container.textContent).not.toContain(transferPost.content);
});
