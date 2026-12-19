import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {useDispatch, useSelector} from 'react-redux';
import {MemoryRouter, Route, Routes} from 'react-router-dom';

import {getPostLikes} from 'api/postLikes';
import {getWallets} from 'api/wallets';
import {deletePost, likePost, unlikePost} from 'dispatchers/posts';
import {Currency, Post as PostData, UserReadSerializer} from 'types';

jest.mock('axios', () => ({}));
jest.mock('api/postLikes', () => ({getPostLikes: jest.fn()}));
jest.mock('api/wallets', () => ({getWallets: jest.fn()}));
jest.mock('components/SaveButton');
jest.mock('dispatchers/posts', () => ({deletePost: jest.fn(), likePost: jest.fn(), unlikePost: jest.fn()}));
jest.mock('react-redux', () => ({useDispatch: jest.fn(), useSelector: jest.fn()}));
jest.mock('utils/analytics', () => ({captureAnalyticsEvent: jest.fn()}));
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn(), displayToast: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const author = {avatar: null, id: 1, username: 'maya'} as UserReadSerializer;
const viewer = {avatar: null, id: 2, username: 'omar'} as UserReadSerializer;
const timestamp = new Date('2026-12-07T14:12:00Z');
const post: PostData = {
  content: 'Hello!',
  created_date: timestamp,
  id: 12,
  image: null,
  images: [],
  is_liked: false,
  like_count: 1,
  mentioned_users: [],
  modified_date: timestamp,
  owner: author,
  price_amount: null,
  price_currency: null,
  recipient: null,
  tip_amounts: [{currency: {id: 8, logo: '/coin.png', ticker: 'TNB'} as Currency, total_amount: 20}],
};
const reply = {content: 'Great post!', created_date: timestamp, id: 3, owner: author, post: post.id};

const dropdown = document.createElement('div');
const modal = document.createElement('div');
let Post: typeof import('.').default;
let container: HTMLDivElement;
let root: Root;

const button = (label: string) =>
  Array.from(container.querySelectorAll('button')).find(
    (element) => element.getAttribute('aria-label') === label || element.textContent?.trim() === label,
  )!;

const click = async (element: HTMLElement) => {
  await act(async () => element.click());
};

const commentToggle = () =>
  Array.from(container.querySelectorAll<HTMLButtonElement>('button[aria-expanded]')).find((element) =>
    /comment|reply|replies/i.test(element.getAttribute('aria-label') || element.textContent || ''),
  )!;

const menuItem = (label: string) =>
  Array.from(dropdown.querySelectorAll<HTMLElement>('[role="menuitem"]')).find(
    (element) => element.textContent?.trim() === label,
  );

const openComments = async () => {
  if (commentToggle().getAttribute('aria-expanded') === 'false') await click(commentToggle());
  expect(commentToggle()).toHaveAttribute('aria-expanded', 'true');
};

const render = async (overrides: Partial<PostData> = {}) => {
  await act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <Routes>
          <Route element={<Post post={{...post, ...overrides}} />} path="/" />
          <Route element={<div>Post details</div>} path="/posts/12" />
        </Routes>
      </MemoryRouter>,
    ),
  );
};

beforeAll(async () => {
  // DropdownMenu resolves its portal when its module loads.
  dropdown.id = 'dropdown-root';
  modal.id = 'modal-root';
  document.body.append(dropdown, modal);
  ({default: Post} = await import('.'));
});

beforeEach(() => {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  const state = {
    authentication: {accessToken: 'token'},
    comments: {3: reply, 4: {...reply, content: 'Unrelated reply', id: 4, post: 99}},
    manager: {activeCommentCurrency: null},
    self: viewer,
  };
  (useDispatch as unknown as jest.Mock).mockReturnValue(jest.fn());
  (useSelector as unknown as jest.Mock).mockImplementation((selector) => selector(state));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

afterAll(() => {
  dropdown.remove();
  modal.remove();
});

describe('Post', () => {
  it('offers distinct bookmarks for a post of your own and a reply from another member', async () => {
    await render({owner: viewer});
    expect(container.querySelector(`[data-save="post:${post.id}"]`)).toBeInTheDocument();
    expect(container.querySelector(`[data-save="comment:${reply.id}"]`)).toBeInTheDocument();
    await click(commentToggle());
    expect(container.querySelectorAll('[data-save]')).toHaveLength(1);
    expect(button('Save for later')).toHaveAttribute('data-save', `post:${post.id}`);
  });

  it('shows the content, the comments and the controls', async () => {
    await render({content: 'Watch https://youtu.be/abc123', images: [{id: 5, image: '/picture.png'}]});
    expect(container.querySelector('a[href="/profile/1"]:not([aria-hidden])')).toHaveTextContent('maya');
    expect(container.querySelector('a[href="https://youtu.be/abc123"]')).toBeInTheDocument();
    expect(button('Play YouTube video')).toBeInTheDocument();
    await openComments();
    expect(container).toHaveTextContent(reply.content);
    expect(container).not.toHaveTextContent('Unrelated reply');
    expect(container.querySelector('[title="20 TNB in tips"]')).toHaveAttribute('href', '/currencies/8');
    await click(container.querySelector<HTMLElement>('[aria-label="View image full screen"]')!);
    expect(modal.querySelector('img')).toHaveAttribute('src', '/picture.png');
  });

  it('asks before it deletes a post', async () => {
    await render({owner: viewer});
    await click(button('Open menu'));
    await click(menuItem('Delete')!);
    expect(deletePost).not.toHaveBeenCalled();
    await click(Array.from(modal.querySelectorAll('button')).find((element) => element.textContent === 'Delete')!);
    expect(deletePost).toHaveBeenCalledWith(post.id);
  });
});
