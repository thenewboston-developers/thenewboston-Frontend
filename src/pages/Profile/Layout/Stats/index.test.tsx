import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, Route, Routes} from 'react-router-dom';

import {UserStatsSerializer} from 'types';

import Stats from './index';

let mockUserStats: Record<string, Partial<UserStatsSerializer>> = {};
jest.mock('react-redux', () => ({
  useSelector: (selector: (state: unknown) => unknown) => selector({userStats: mockUserStats}),
}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

const STATS = {
  default_wallet_balance: 1200,
  followers_count: 3,
  following_count: 2,
  id: 5,
  posts_count: 4,
};

// What each figure says and where it leads, for example "4 Posts -> /profile/5"
const figures = () =>
  Array.from(container.querySelectorAll('a')).map((link) => {
    const [value, label] = Array.from(link.children).map((element) => element.textContent);
    return `${value} ${label} -> ${link.getAttribute('href')}`;
  });
const render = async () => {
  await act(async () =>
    root.render(
      <MemoryRouter initialEntries={['/profile/5']}>
        <Routes>
          <Route element={<Stats />} path="/profile/:id" />
        </Routes>
      </MemoryRouter>,
    ),
  );
};

beforeEach(() => {
  mockUserStats = {5: STATS};
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('shows the member in four figures that each lead to what they count', async () => {
  await render();

  expect(figures()).toEqual([
    '4 Posts -> /profile/5',
    '3 Followers -> /profile/5/followers',
    '2 Following -> /profile/5/following',
    '1,200 TNB balance -> /profile/5/coins',
  ]);
});

it('counts one post and one follower in the singular', async () => {
  mockUserStats = {5: {...STATS, followers_count: 1, posts_count: 1}};
  await render();

  expect(figures().slice(0, 2)).toEqual(['1 Post -> /profile/5', '1 Follower -> /profile/5/followers']);
});

it('rounds a balance of a million or more, and keeps the whole amount a pointer away', async () => {
  mockUserStats = {5: {...STATS, default_wallet_balance: 3_958_412}};
  await render();

  const balance = container.querySelector('a[href="/profile/5/coins"]')!;

  expect(balance.firstElementChild!.textContent).toBe('3.96M');
  expect(balance.getAttribute('title')).toBe('3,958,412 TNB');
});

it('writes out a balance below a million', async () => {
  mockUserStats = {5: {...STATS, default_wallet_balance: 999_999}};
  await render();

  expect(container.querySelector('a[href="/profile/5/coins"]')!.firstElementChild!.textContent).toBe('999,999');
});

it('keeps the links in place while the figures are on their way', async () => {
  mockUserStats = {};
  await render();

  expect(Array.from(container.querySelectorAll('a')).map((link) => link.getAttribute('href'))).toEqual([
    '/profile/5',
    '/profile/5/followers',
    '/profile/5/following',
    '/profile/5/coins',
  ]);
  expect(container.textContent).not.toMatch(/\d/);
});

it('shows the figures that an earlier visit left behind and waits for the new ones', async () => {
  // The posts and the balance were not part of the figures before
  mockUserStats = {5: {followers_count: 3, following_count: 2, id: 5}};
  await render();

  const [posts, followers, following, balance] = Array.from(container.querySelectorAll('a'));

  expect(followers.firstElementChild!.textContent).toBe('3');
  expect(following.firstElementChild!.textContent).toBe('2');
  expect(posts.firstElementChild!.textContent).not.toMatch(/\d/);
  expect(balance.firstElementChild!.textContent).not.toMatch(/\d/);
});
