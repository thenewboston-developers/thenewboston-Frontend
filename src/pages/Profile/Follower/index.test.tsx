import {act, ReactNode} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {Link, MemoryRouter, Route, Routes, useLocation} from 'react-router-dom';

import {createFollower, deleteFollower, getFollowers} from 'api/followers';
import {FollowerType} from 'enums';
import {FollowerReadSerializer, PaginatedResponse} from 'types';
import {displayErrorToast} from 'utils/toasts';

import Follower from './index';
import {clearRememberedLists} from './utils';

jest.mock('api/followers', () => ({createFollower: jest.fn(), deleteFollower: jest.fn(), getFollowers: jest.fn()}));
jest.mock('dispatchers/userStats', () => ({getUserStats: (id: number) => ({id, type: 'getUserStats'})}));
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn()}));
// The list asks for its next rows when it is scrolled to its end, here when the button is clicked
jest.mock(
  'react-infinite-scroll-component',
  () =>
    ({children, hasMore, next}: {children: ReactNode; hasMore: boolean; next(): void}) => (
      <div>
        {children}
        {hasMore ? (
          <button onClick={next} type="button">
            Scroll to the end
          </button>
        ) : null}
      </div>
    ),
);
const mockDispatch = jest.fn();
const mockRequireAuthentication = jest.fn();
let mockSelfId: number | null = null;
let mockUserStats: Record<string, {followers_count: number; following_count: number}> = {};
jest.mock('hooks', () => ({
  useRequireAuthentication: () => mockRequireAuthentication,
  useScrollRestoration: () => ({current: null}),
  useUser: (id: string) => ({id: Number(id), username: 'bucky'}),
}));
jest.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
  useSelector: (selector: (state: unknown) => unknown) => selector({self: {id: mockSelfId}, userStats: mockUserStats}),
}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let currentAddress = '';
let root: Root;

type Page = PaginatedResponse<FollowerReadSerializer>;

const PROFILE = {bio: 'Keep building.', id: 5, username: 'bucky'};

// A member who follows the profile, as a row of its followers
const makeFollower = (id: number, username: string, row: Partial<FollowerReadSerializer> = {}) =>
  ({
    follower: {avatar: null, bio: `${username} bio`, id, username},
    follower_follows_self: false,
    following: PROFILE,
    following_follows_self: false,
    id: id + 1000,
    self_following: false,
    self_follows_following: false,
    ...row,
  }) as unknown as FollowerReadSerializer;
// A member that the profile follows, as a row of its followed members
const makeFollowing = (id: number, username: string, row: Partial<FollowerReadSerializer> = {}) =>
  ({
    follower: PROFILE,
    follower_follows_self: false,
    following: {avatar: null, bio: '', id, username},
    following_follows_self: false,
    id: id + 2000,
    self_following: false,
    self_follows_following: false,
    ...row,
  }) as unknown as FollowerReadSerializer;
const makePage = (results: FollowerReadSerializer[], page: Partial<Page> = {}): Page => ({
  count: results.length,
  next: null,
  previous: null,
  results,
  ...page,
});

const AddressProbe = () => {
  const location = useLocation();
  currentAddress = `${location.pathname}${location.search}`;
  return null;
};
const button = (label: string) =>
  Array.from(container.querySelectorAll('button')).find(
    (element) => element.getAttribute('aria-label') === label || element.textContent === label,
  )!;
const click = async (element: Element) => {
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
  });
};
const input = () => container.querySelector<HTMLInputElement>('input[type="text"]');
const lastRequest = () => (getFollowers as jest.Mock).mock.calls[(getFollowers as jest.Mock).mock.calls.length - 1];
const render = async (address = '/profile/5/followers') => {
  await act(async () =>
    root.render(
      <MemoryRouter initialEntries={[address]}>
        <AddressProbe />
        <Link to="/profile/5/following">Following tab</Link>
        <Routes>
          <Route element={<Follower type={FollowerType.FOLLOWERS} />} path="/profile/:id/followers" />
          <Route element={<Follower type={FollowerType.FOLLOWING} />} path="/profile/:id/following" />
        </Routes>
      </MemoryRouter>,
    ),
  );
};
// Opens another page in place of the one on display
const reopen = async (address: string) => {
  await act(async () => root.unmount());
  root = createRoot(container);
  await render(address);
};
// What each row says, for example "bob | Follows you | bob bio | Follow back"
const rows = () =>
  Array.from(container.querySelectorAll('li')).map((row) =>
    [
      row.querySelector('a')!.textContent,
      row.querySelector('a')!.nextElementSibling?.textContent,
      row.querySelector('a')!.parentElement!.nextElementSibling?.textContent,
      row.querySelector('button')?.getAttribute('aria-label'),
    ]
      .filter(Boolean)
      .join(' | '),
  );
const summary = () => container.querySelector('[aria-live="polite"]')!.textContent;
const type = async (text: string) => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input(), text);
    input()!.dispatchEvent(new Event('input', {bubbles: true}));
  });
};

beforeEach(() => {
  clearRememberedLists();
  mockRequireAuthentication.mockReturnValue(true);
  mockSelfId = 9;
  mockUserStats = {5: {followers_count: 3, following_count: 2}};
  (createFollower as jest.Mock).mockResolvedValue({});
  (deleteFollower as jest.Mock).mockResolvedValue(undefined);
  (getFollowers as jest.Mock).mockResolvedValue(
    makePage([
      makeFollower(9, 'viewer'),
      makeFollower(11, 'bob', {follower_follows_self: true}),
      makeFollower(12, 'moana', {self_following: true}),
    ]),
  );
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
});

it('lists the followers of the member with what the reader has to do with each of them', async () => {
  await render();

  expect(lastRequest()).toEqual(['', {follower_username: undefined, following: 5, page_size: 30}]);
  expect(summary()).toBe('3 followers');
  expect(rows()).toEqual([
    'viewer | You | viewer bio',
    'bob | Follows you | bob bio | Follow bob',
    'moana | moana bio | Unfollow moana',
  ]);
  expect(button('Follow bob').textContent).toBe('Follow back');
  expect(container.querySelector('li a')!.getAttribute('href')).toBe('/profile/9');
});

it('lists the members that the member follows', async () => {
  (getFollowers as jest.Mock).mockResolvedValue(
    makePage([makeFollowing(11, 'bob', {self_follows_following: true}), makeFollowing(12, 'moana')]),
  );
  await render('/profile/5/following');

  expect(lastRequest()).toEqual(['', {follower: 5, following_username: undefined, page_size: 30}]);
  expect(summary()).toBe('2 following');
  expect(rows()).toEqual(['bob | Unfollow bob', 'moana | Follow moana']);
  expect(input()!.getAttribute('aria-label')).toBe('Search following');
});

it('holds the place of the members until they arrive', async () => {
  (getFollowers as jest.Mock).mockReturnValue(new Promise(() => {}));
  await render();

  expect(container.querySelector('[aria-label="Loading members"]')).not.toBeNull();
  expect(container.querySelectorAll('li a')).toHaveLength(0);
});

it('follows a member from the list and takes it back', async () => {
  await render();

  await click(button('Follow bob'));

  expect(createFollower).toHaveBeenCalledWith({following: 11});
  expect(rows()[1]).toBe('bob | Follows you | bob bio | Unfollow bob');
  // The numbers at the top belong to another member, so they are left alone
  expect(mockDispatch).not.toHaveBeenCalled();

  await click(button('Unfollow bob'));

  expect(deleteFollower).toHaveBeenCalledWith(11);
  expect(rows()[1]).toBe('bob | Follows you | bob bio | Follow bob');
});

it('keeps a member who was unfollowed on the own profile in the list and counts again', async () => {
  mockSelfId = 5;
  mockUserStats = {5: {followers_count: 3, following_count: 2}};
  (getFollowers as jest.Mock).mockResolvedValue(
    makePage([makeFollowing(11, 'bob', {following_follows_self: true, self_follows_following: true})]),
  );
  await render('/profile/5/following');

  await click(button('Unfollow bob'));

  expect(deleteFollower).toHaveBeenCalledWith(11);
  expect(rows()).toEqual(['bob | Follows you | Follow bob']);
  expect(mockDispatch).toHaveBeenCalledWith({id: 5, type: 'getUserStats'});
  // The list itself is not asked for again, which would drop the row
  expect(getFollowers).toHaveBeenCalledTimes(1);
});

it('does not repeat on the own list of followers that each of them follows the member', async () => {
  mockSelfId = 5;
  (getFollowers as jest.Mock).mockResolvedValue(makePage([makeFollower(11, 'bob', {follower_follows_self: true})]));
  await render();

  expect(rows()).toEqual(['bob | bob bio | Follow bob']);
  expect(button('Follow bob').textContent).toBe('Follow back');
});

it('asks a visitor to sign in before following', async () => {
  mockRequireAuthentication.mockReturnValue(false);
  mockSelfId = null;
  await render();

  await click(button('Follow bob'));

  expect(mockRequireAuthentication).toHaveBeenCalledWith('follow bob');
  expect(createFollower).not.toHaveBeenCalled();
});

it('says so when following fails and leaves the row as it was', async () => {
  (createFollower as jest.Mock).mockRejectedValue(new Error('offline'));
  await render();

  await click(button('Follow bob'));

  expect(displayErrorToast).toHaveBeenCalledWith('Error following bob');
  expect(rows()[1]).toBe('bob | Follows you | bob bio | Follow bob');
  expect(button('Follow bob').disabled).toBe(false);
});

it('searches the list by username once the typing stops and keeps the search in the address', async () => {
  jest.useFakeTimers();
  await render();
  (getFollowers as jest.Mock).mockResolvedValue(makePage([makeFollower(12, 'moana')]));

  await type('m');
  await type('mo');
  expect(getFollowers).toHaveBeenCalledTimes(1);

  await act(async () => {
    jest.advanceTimersByTime(300);
  });

  expect(getFollowers).toHaveBeenCalledTimes(2);
  expect(lastRequest()).toEqual(['', {follower_username: 'mo', following: 5, page_size: 30}]);
  expect(currentAddress).toBe('/profile/5/followers?q=mo');
  expect(summary()).toBe('1 result for “mo”');
  expect(rows()).toEqual(['moana | moana bio | Follow moana']);
});

it('starts from the search in the address and clears it', async () => {
  (getFollowers as jest.Mock).mockResolvedValue(makePage([]));
  await render('/profile/5/followers?q=zzz');

  expect(input()!.value).toBe('zzz');
  expect(lastRequest()[1].follower_username).toBe('zzz');
  expect(summary()).toBe('No results for “zzz”');
  expect(container.textContent).toContain('No one matches “zzz”');

  (getFollowers as jest.Mock).mockResolvedValue(makePage([makeFollower(11, 'bob')]));
  await click(button('Clear search'));

  expect(input()!.value).toBe('');
  expect(currentAddress).toBe('/profile/5/followers');
  expect(rows()).toEqual(['bob | bob bio | Follow bob']);
});

it('loads the next members at the end of the list, each of them once', async () => {
  (getFollowers as jest.Mock).mockResolvedValue(
    makePage([makeFollower(11, 'bob'), makeFollower(12, 'moana')], {count: 4, next: '/api/followers?page=2'}),
  );
  await render();
  // Somebody new followed in the meantime, which moved moana to the next page
  (getFollowers as jest.Mock).mockResolvedValue(
    makePage([makeFollower(12, 'moana'), makeFollower(13, 'simon')], {count: 4}),
  );

  await click(button('Scroll to the end'));

  expect(lastRequest()).toEqual(['/api/followers?page=2']);
  expect(rows().map((row) => row.split(' | ')[0])).toEqual(['bob', 'moana', 'simon']);
  expect(summary()).toBe('4 followers');
  expect(button('Scroll to the end')).toBeUndefined();
});

it('offers the next members again when they do not arrive', async () => {
  (getFollowers as jest.Mock).mockResolvedValue(
    makePage([makeFollower(11, 'bob')], {count: 2, next: '/api/followers?page=2'}),
  );
  await render();
  (getFollowers as jest.Mock).mockRejectedValueOnce(new Error('offline'));

  await click(button('Scroll to the end'));

  expect(displayErrorToast).toHaveBeenCalledWith('Error fetching more members');
  expect(button('Scroll to the end')).toBeUndefined();

  (getFollowers as jest.Mock).mockResolvedValue(makePage([makeFollower(12, 'moana')], {count: 2}));
  await click(button('Show more'));

  expect(rows().map((row) => row.split(' | ')[0])).toEqual(['bob', 'moana']);
  expect(button('Show more')).toBeUndefined();
});

it('says whose list is empty and offers no search for it', async () => {
  mockUserStats = {5: {followers_count: 0, following_count: 0}};
  (getFollowers as jest.Mock).mockResolvedValue(makePage([]));
  await render();

  expect(container.textContent).toContain('bucky has no followers yet');
  expect(input()).toBeNull();

  await reopen('/profile/5/following');

  expect(container.textContent).toContain('bucky is not following anyone yet');
});

it('speaks to the member on their own empty lists', async () => {
  mockSelfId = 5;
  mockUserStats = {5: {followers_count: 0, following_count: 0}};
  (getFollowers as jest.Mock).mockResolvedValue(makePage([]));
  await render();

  expect(container.textContent).toContain('You have no followers yet');

  await reopen('/profile/5/following');

  expect(container.textContent).toContain('You are not following anyone yet');
});

it('offers another try when the list does not arrive', async () => {
  (getFollowers as jest.Mock).mockRejectedValueOnce(new Error('offline'));
  await render();

  expect(displayErrorToast).toHaveBeenCalledWith('Error fetching followers');
  expect(container.querySelector('[role="alert"]')!.textContent).toContain('The list could not be loaded');

  await click(button('Try again'));

  expect(rows()).toHaveLength(3);
});

it('brings the list up to date when the member gains a follower while it is open', async () => {
  await render();
  expect(getFollowers).toHaveBeenCalledTimes(1);

  // The reader followed the member with the button at the top of the profile
  mockUserStats = {5: {followers_count: 4, following_count: 2}};
  (getFollowers as jest.Mock).mockResolvedValue(makePage([makeFollower(14, 'newcomer'), makeFollower(11, 'bob')]));
  await render();

  expect(getFollowers).toHaveBeenCalledTimes(2);
  expect(rows().map((row) => row.split(' | ')[0])).toEqual(['newcomer', 'bob']);
});

it('starts over on the other list of the member', async () => {
  jest.useFakeTimers();
  await render();
  await type('mo');
  await act(async () => {
    jest.advanceTimersByTime(300);
  });
  expect(input()!.value).toBe('mo');

  (getFollowers as jest.Mock).mockResolvedValue(makePage([makeFollowing(12, 'moana')]));
  await click(container.querySelector('a[href="/profile/5/following"]')!);

  expect(currentAddress).toBe('/profile/5/following');
  expect(input()!.value).toBe('');
  expect(lastRequest()).toEqual(['', {follower: 5, following_username: undefined, page_size: 30}]);
});
