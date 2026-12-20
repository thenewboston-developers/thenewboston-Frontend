import {act, ReactNode} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, Route, Routes} from 'react-router-dom';

import Photos from './index';

jest.mock('dispatchers/posts', () => ({
  getPosts: (params: object) => ({params, type: 'getPosts'}),
  resetPosts: () => ({type: 'resetPosts'}),
}));
jest.mock('modals/PhotoLightboxModal', () => ({post}: {post: {id: number}}) => <div>Photos of post {post.id}</div>);
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn()}));
jest.mock(
  'react-infinite-scroll-component',
  () =>
    ({children, hasMore, loader}: {children: ReactNode; hasMore: boolean; loader: ReactNode}) => (
      <div>
        {children}
        {hasMore ? loader : null}
      </div>
    ),
);
const mockDispatch = jest.fn();
let mockPosts: {hasMore: boolean; isLoading: boolean; posts: object[]};
let mockSelfId: number | null = null;
jest.mock('hooks', () => ({useUser: (id: string) => ({id: Number(id), username: 'bucky'})}));
jest.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
  useSelector: (selector: (state: unknown) => unknown) => selector({posts: mockPosts, self: {id: mockSelfId}}),
}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

const makePost = (id: number, images: object[], ownerId = 5) => ({
  id,
  images,
  owner: {id: ownerId, username: 'bucky'},
});

const click = async (element: Element) => {
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
  });
};
const placeholders = () => container.querySelector('[aria-label="Loading photos"]')?.children.length;
const render = async () => {
  await act(async () =>
    root.render(
      <MemoryRouter initialEntries={['/profile/5/photos']}>
        <Routes>
          <Route element={<Photos />} path="/profile/:id/photos" />
        </Routes>
      </MemoryRouter>,
    ),
  );
};

beforeEach(() => {
  mockDispatch.mockResolvedValue(undefined);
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

it('reads the posts of the member that have pictures', async () => {
  await render();

  expect(mockDispatch.mock.calls.map(([action]) => action)).toEqual([
    {type: 'resetPosts'},
    {params: {has_image: true, owner: 5, page_size: 40}, type: 'getPosts'},
  ]);
});

it('holds the places of the photos while they are on their way', async () => {
  mockPosts = {hasMore: true, isLoading: true, posts: []};
  await render();

  expect(placeholders()).toBe(12);
  expect(container.querySelector('button')).toBeNull();
});

it('does not say that there are no photos before the request for them has come back', async () => {
  let finishRequest = () => {};
  mockDispatch.mockImplementation((action: {type: string}) =>
    action.type === 'getPosts'
      ? new Promise<void>((resolve) => {
          finishRequest = resolve;
        })
      : undefined,
  );
  await render();

  expect(placeholders()).toBe(12);
  expect(container.textContent).not.toContain('no photos');

  await act(async () => finishRequest());

  expect(container.textContent).toContain('bucky has no photos yet');
});

it('says that the photos could not be loaded, and reads them again on request', async () => {
  mockDispatch.mockImplementation((action: {type: string}) =>
    action.type === 'getPosts' ? Promise.reject(new Error('offline')) : undefined,
  );
  await render();

  expect(container.querySelector('[role="alert"]')!.textContent).toContain('The photos could not be loaded');
  expect(container.textContent).not.toContain('no photos');

  mockDispatch.mockResolvedValue(undefined);
  await click(container.querySelector('button')!);

  expect(mockDispatch.mock.calls.filter(([action]) => action.type === 'getPosts')).toHaveLength(2);
  expect(container.querySelector('[role="alert"]')).toBeNull();
  expect(container.textContent).toContain('bucky has no photos yet');
});

it('shows the small version of the first picture of each post, and how many more there are', async () => {
  mockPosts.posts = [
    makePost(1, [
      {id: 1, image: '/full-1.jpg', thumbnail: '/small-1.webp'},
      {id: 2, image: '/full-2.jpg'},
    ]),
    makePost(2, [{id: 3, image: '/full-3.jpg', thumbnail: null}]),
  ];
  await render();

  const tiles = Array.from(container.querySelectorAll('button'));

  expect(tiles.map((tile) => tile.getAttribute('aria-label'))).toEqual([
    'Open 2 photos from bucky',
    'Open photo from bucky',
  ]);
  expect(tiles.map((tile) => tile.querySelector('img')!.getAttribute('src'))).toEqual(['/small-1.webp', '/full-3.jpg']);
  expect(tiles.map((tile) => tile.textContent)).toEqual(['2', '']);
});

it('leaves out the posts that another section left behind', async () => {
  mockPosts.posts = [
    makePost(1, [{id: 1, image: '/own.jpg'}]),
    makePost(2, [{id: 2, image: '/sent-to-the-member.jpg'}], 7),
    makePost(3, []),
  ];
  await render();

  expect(container.querySelectorAll('button')).toHaveLength(1);
});

it('opens the photos of a post', async () => {
  mockPosts.posts = [makePost(4, [{id: 1, image: '/full-1.jpg'}])];
  await render();
  await click(container.querySelector('button')!);

  expect(container.textContent).toContain('Photos of post 4');
});

it('holds the places of the next photos while more are on their way', async () => {
  mockPosts = {hasMore: true, isLoading: true, posts: [makePost(1, [{id: 1, image: '/full-1.jpg'}])]};
  await render();

  expect(container.querySelector('[aria-hidden="true"]')!.children).toHaveLength(4);
});

it('says that another member has no photos yet', async () => {
  await render();

  expect(container.textContent).toContain('bucky has no photos yet');
});

it('says that the member has not posted photos yet on their own profile', async () => {
  mockSelfId = 5;
  await render();

  expect(container.textContent).toContain('You have not posted any photos yet');
});
