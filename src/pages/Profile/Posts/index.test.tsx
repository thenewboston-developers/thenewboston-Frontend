import {act, ReactNode} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, Route, Routes} from 'react-router-dom';

import Posts from './index';

jest.mock('components/Post', () => ({post}: {post: {content: string}}) => <div>{post.content}</div>);
jest.mock('components/Post/PostSkeleton', () => () => <div>Loading posts</div>);
jest.mock('dispatchers/posts', () => ({
  getPosts: (params: object) => ({params, type: 'getPosts'}),
  resetPosts: () => ({type: 'resetPosts'}),
}));
jest.mock('modals/PostModal', () => () => <div>Post form</div>);
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn()}));
jest.mock('react-infinite-scroll-component', () => ({children}: {children: ReactNode}) => <div>{children}</div>);
const mockDispatch = jest.fn();
let mockIsMobile = false;
let mockPosts: {hasMore: boolean; isLoading: boolean; posts: object[]};
let mockSelfId: number | null = null;
jest.mock('hooks', () => ({
  useIsMobile: () => mockIsMobile,
  useToggle: jest.requireActual('hooks/useToggle').default,
  useUser: (id: string) => ({id: Number(id), username: 'bucky'}),
}));
jest.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
  useSelector: (selector: (state: unknown) => unknown) =>
    selector({posts: mockPosts, self: {avatar: null, id: mockSelfId}}),
}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

const makePost = (id: number, content: string, ownerId = 5, recipientId?: number) => ({
  content,
  id,
  owner: {id: ownerId},
  recipient: recipientId ? {id: recipientId} : null,
});

const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((element) => element.textContent!.includes(text));
const click = async (element: Element) => {
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
  });
};
const render = async () => {
  await act(async () =>
    root.render(
      <MemoryRouter initialEntries={['/profile/5']}>
        <Routes>
          <Route element={<Posts />} path="/profile/:id" />
        </Routes>
      </MemoryRouter>,
    ),
  );
};

beforeEach(() => {
  mockDispatch.mockResolvedValue(undefined);
  mockIsMobile = false;
  mockPosts = {hasMore: false, isLoading: false, posts: []};
  mockSelfId = 9;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('reads the posts of the member', async () => {
  await render();

  expect(mockDispatch.mock.calls.map(([action]) => action)).toEqual([
    {type: 'resetPosts'},
    {params: {user: 5}, type: 'getPosts'},
  ]);
});

it('shows what the member posted and what was sent to them', async () => {
  mockPosts.posts = [makePost(1, 'From the member'), makePost(2, 'To the member', 7, 5), makePost(3, 'Of another', 7)];
  await render();

  expect(container.textContent).toContain('From the member');
  expect(container.textContent).toContain('To the member');
  expect(container.textContent).not.toContain('Of another');
});

it('holds the place of the posts while they are on their way', async () => {
  mockPosts.isLoading = true;
  await render();

  expect(container.textContent).toBe('Loading posts');
});

it('holds the place of the posts until the request for them has come back', async () => {
  let finishRequest = () => {};
  mockDispatch.mockImplementation((action: {type: string}) =>
    action.type === 'getPosts'
      ? new Promise<void>((resolve) => {
          finishRequest = resolve;
        })
      : undefined,
  );
  await render();

  expect(container.textContent).toBe('Loading posts');

  await act(async () => finishRequest());

  expect(container.textContent).toContain('bucky has not posted yet');
});

it('says that the posts could not be loaded, and reads them again on request', async () => {
  mockDispatch.mockImplementation((action: {type: string}) =>
    action.type === 'getPosts' ? Promise.reject(new Error('offline')) : undefined,
  );
  mockSelfId = 5;
  await render();

  expect(container.querySelector('[role="alert"]')!.textContent).toContain('The posts could not be loaded');
  expect(container.textContent).not.toContain('You have not posted yet');

  mockDispatch.mockResolvedValue(undefined);
  await click(button('Try again')!);

  expect(mockDispatch.mock.calls.filter(([action]) => action.type === 'getPosts')).toHaveLength(2);
  expect(container.querySelector('[role="alert"]')).toBeNull();
  expect(container.textContent).toContain('You have not posted yet');
});

it('says that another member has not posted yet', async () => {
  await render();

  expect(container.textContent).toContain('bucky has not posted yet');
  expect(button('Write a post')).toBeUndefined();
  expect(button("What's on your mind?")).toBeUndefined();
});

it('invites the member to write their first post on their own profile', async () => {
  mockSelfId = 5;
  await render();

  expect(container.textContent).toContain('You have not posted yet');

  await click(button('Write a post')!);

  expect(container.textContent).toContain('Post form');
});

it('opens the post form from the top of the own profile', async () => {
  mockPosts.posts = [makePost(1, 'From the member')];
  mockSelfId = 5;
  await render();

  expect(container.textContent).not.toContain('Post form');

  await click(button("What's on your mind?")!);

  expect(container.textContent).toContain('Post form');
});

it('leaves a new post to the button over the page on a phone', async () => {
  mockIsMobile = true;
  mockSelfId = 5;
  await render();

  expect(button("What's on your mind?")).toBeUndefined();
  expect(button('Write a post')).toBeDefined();
});
