import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {DirectoryMember, DirectoryPage, getMembers} from 'api/userSearch';

import Members from '.';

jest.mock('api/userSearch', () => ({getMembers: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const alex = {avatar: null, id: 4, is_online: false, username: 'Alex'};
const jo = {avatar: '/avatar.jpg', id: 7, is_online: true, username: 'Jo'};
const lee = {avatar: null, id: 9, is_online: false, username: 'Lee'};
const directory = jest.mocked(getMembers);
const page = (results: DirectoryMember[], count = results.length): DirectoryPage => ({
  count,
  next: count > results.length ? '/next' : null,
  online_count: results.filter(({is_online}) => is_online).length,
  previous: null,
  results,
});

let container: HTMLDivElement;
let root: Root;
const links = () => Array.from(container.querySelectorAll('a'));
const list = () => container.querySelector<HTMLDivElement>('[aria-busy]')!;
const more = async () => act(async () => container.querySelector('button')!.click());
const refresh = async () => act(async () => jest.advanceTimersByTime(45000));
const render = async () =>
  act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <Members />
      </MemoryRouter>,
    ),
  );

beforeEach(() => {
  jest.useFakeTimers();
  directory.mockReset();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.restoreAllMocks();
  jest.useRealTimers();
});

it('places online members first, with group totals and accessible links to profiles', async () => {
  directory.mockResolvedValue(page([jo, alex], 21));
  await render();

  expect(directory).toHaveBeenCalledWith(0, 50, expect.any(AbortSignal));
  expect(container.querySelector('h2')).toHaveTextContent('21');
  expect(container).toHaveTextContent('Online · 1');
  expect(container).toHaveTextContent('Offline · 20');
  expect(links()[0]).toHaveAccessibleName('Jo, online');
  expect(links()[0]).toHaveAttribute('href', '/profile/7');
  expect(links()[0].querySelector('img')).toHaveAttribute('src', '/avatar.jpg');
  expect(links()[0].querySelector('img')).toHaveAttribute('loading', 'lazy');
  expect(links()[1]).toHaveAccessibleName('Alex, offline');
});

it('paginates near the end of the list and deduplicates members that moved between pages', async () => {
  directory
    .mockResolvedValueOnce(page([jo, alex], 3))
    .mockResolvedValueOnce({...page([alex, lee]), count: 3, online_count: 1});
  await render();
  await act(async () => {
    list().dispatchEvent(new Event('scroll'));
  });

  expect(directory).toHaveBeenLastCalledWith(2, 50, expect.any(AbortSignal));
  expect(links().map((link) => link.textContent)).toEqual(['Jo', 'Alex', 'Lee']);
  expect(container.querySelector('button')).toBeNull();
});

it('allows retrying a failed page without losing the rest of the list', async () => {
  directory
    .mockResolvedValueOnce(page([alex], 2))
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce({...page([lee]), count: 2});
  await render();
  await more();
  expect(links()[0]).toHaveTextContent('Alex');
  expect(container.querySelector('button')).toHaveTextContent('Try again');

  await more();
  expect(directory).toHaveBeenLastCalledWith(1, 50, expect.any(AbortSignal));
  expect(links()).toHaveLength(2);
  expect(container.querySelector('[role="alert"]')).toBeNull();
});

it('refreshes presence only while visible and keeps the last good list on a transient failure', async () => {
  directory
    .mockResolvedValueOnce(page([jo, alex]))
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce(
      page([
        {...alex, is_online: true},
        {...jo, is_online: false},
      ]),
    );
  await render();
  await refresh();
  expect(directory).toHaveBeenCalledTimes(1);

  jest.spyOn(list(), 'getClientRects').mockReturnValue({length: 1} as DOMRectList);
  const hidden = jest.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  await refresh();
  expect(directory).toHaveBeenCalledTimes(1);
  hidden.mockReturnValue(false);
  await refresh();
  expect(links()[0]).toHaveAccessibleName('Jo, online');

  await refresh();
  expect(directory).toHaveBeenCalledTimes(3);
  expect(links()[0]).toHaveAccessibleName('Alex, online');
  expect(links()[1]).toHaveAccessibleName('Jo, offline');
});

it('refreshes multi-page presence without repeatedly fetching offline pages or losing loaded profiles', async () => {
  const profiles = Array.from({length: 230}, (_, id) => ({
    avatar: null,
    id,
    is_online: id < 115,
    username: `user_${String(id).padStart(3, '0')}`,
  }));
  directory.mockImplementation(async (offset, limit) => {
    const sorted = profiles.slice().sort((a, b) => Number(b.is_online) - Number(a.is_online));
    return {
      ...page(sorted),
      next: offset + limit < sorted.length ? '/next' : null,
      results: sorted.slice(offset, offset + limit),
    };
  });
  await render();
  jest.spyOn(list(), 'getClientRects').mockReturnValue({length: 1} as DOMRectList);
  // eslint-disable-next-line no-await-in-loop -- each click waits for the preceding page
  for (let i = 0; i < 4; i += 1) await more();
  expect(links()).toHaveLength(230);

  profiles[107].is_online = false;
  profiles[229].is_online = true;
  directory.mockClear();
  await refresh();
  expect(directory).toHaveBeenCalledTimes(2);
  expect(directory).toHaveBeenLastCalledWith(100, 100, expect.any(AbortSignal));
  expect(links()[114]).toHaveAccessibleName('user_229, online');
  expect(links()[115]).toHaveAccessibleName('user_107, offline');
  expect(links()).toHaveLength(230);

  profiles.forEach((profile) => {
    profile.is_online = profile.id === 229;
  });
  directory.mockClear();
  await refresh();
  expect(directory).toHaveBeenCalledTimes(1);
  expect(links()[0]).toHaveAccessibleName('user_229, online');
  expect(links()[1]).toHaveAccessibleName('user_000, offline');
  expect(links()).toHaveLength(230);
});

it('distinguishes an unavailable directory from an empty one', async () => {
  directory.mockRejectedValueOnce(new Error()).mockResolvedValueOnce(page([]));
  await render();
  expect(container.querySelector('[role="alert"]')).toHaveTextContent('Couldn’t load members');
  await more();
  expect(container).toHaveTextContent('No members yet.');
});

it('cancels the pending request when leaving the feed', async () => {
  directory.mockReturnValue(new Promise(() => {}));
  await render();
  expect(container.querySelector('[role="status"]')).toHaveAccessibleName('Loading members');
  act(() => root.render(null));
  expect(directory.mock.calls[0][2].aborted).toBe(true);
});
