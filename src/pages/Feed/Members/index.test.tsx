import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {useSelector} from 'react-redux';
import {MemoryRouter} from 'react-router-dom';

import {getOnlineMembers, OnlineMember} from 'api/userSearch';

import useOnlineMembers from '../useOnlineMembers';

import Members from '.';

jest.mock('api/userSearch', () => ({getOnlineMembers: jest.fn()}));
jest.mock('react-redux', () => ({useSelector: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const alex = {avatar: null, id: 4, username: 'Alex'} as OnlineMember;
const jo = {avatar: '/avatar.jpg', avatar_thumbnail: '/thumbnail.webp', id: 7, username: 'Jo'} as OnlineMember;
const directory = jest.mocked(getOnlineMembers);
const page = (results: OnlineMember[], count = results.length) => ({count, next: null, previous: null, results});

let container: HTMLDivElement;
let root: Root;
const button = () => container.querySelector('button');
const links = () => Array.from(container.querySelectorAll('a[href^="/profile/"]'));
const messageLinks = () => Array.from(container.querySelectorAll('a[href^="/messages/"]'));
const refresh = async () => act(async () => jest.advanceTimersByTime(45000));

const OnlineList = () => <Members {...useOnlineMembers(true)} />;

const render = async (selfId: number | null = null) => {
  (useSelector as unknown as jest.Mock).mockImplementation((selector) => selector({self: {id: selfId}}));
  await act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <OnlineList />
      </MemoryRouter>,
    ),
  );
};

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

it('lists who is online with links to their profiles, yourself first', async () => {
  directory.mockResolvedValue(page([alex, jo]));
  await render(jo.id);

  expect(directory).toHaveBeenCalledWith(100, expect.any(AbortSignal));
  expect(container.querySelector('h2')).toHaveTextContent('Online2');
  expect(container).not.toHaveTextContent('Offline');
  expect(links().map((link) => link.textContent)).toEqual(['JoYou', expect.stringContaining('Alex')]);
  expect(links()[0]).toHaveAttribute('href', '/profile/7');
  expect(links()[0].querySelector('img')).toHaveAttribute('src', '/thumbnail.webp');
});

it('offers a member a way to message everyone who is online but themselves', async () => {
  directory.mockResolvedValue(page([alex, jo]));
  await render(jo.id);
  expect(messageLinks().map((link) => [link.getAttribute('href'), link.getAttribute('aria-label')])).toEqual([
    ['/messages/4', 'Message Alex'],
  ]);

  await render();
  expect(messageLinks()).toEqual([]);
});

it('keeps a long list short until it is opened, and counts whoever does not fit', async () => {
  const members = Array.from({length: 100}, (_, id) => ({...alex, id, username: `user_${id}`}));
  directory.mockResolvedValue(page(members, 1234));
  await render();

  expect(links()).toHaveLength(12);
  expect(button()).toHaveTextContent('Show all 1,234');
  await act(async () => button()!.click());
  expect(links()).toHaveLength(100);
  expect(container).toHaveTextContent('and 1,134 more');
});

it('says so when nobody, or nobody else, is online', async () => {
  directory.mockResolvedValueOnce(page([])).mockResolvedValueOnce(page([jo]));
  await render(jo.id);
  expect(container).toHaveTextContent('Nobody is online right now.');
  await refresh();
  expect(container).toHaveTextContent('You’re the only one here right now.');
});

it('refreshes only while visible and keeps the last list on a transient failure', async () => {
  directory
    .mockResolvedValueOnce(page([jo]))
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce(page([alex]));
  await render();

  const hidden = jest.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  await refresh();
  expect(directory).toHaveBeenCalledTimes(1);

  hidden.mockReturnValue(false);
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(directory).toHaveBeenCalledTimes(2);
  expect(links()[0]).toHaveTextContent('Jo');
  expect(container.querySelector('[role="alert"]')).toBeNull();

  await refresh();
  expect(links()[0]).toHaveTextContent('Alex');
});

it('offers to try again when it cannot be loaded, and cancels the request when leaving', async () => {
  directory.mockRejectedValueOnce(new Error()).mockReturnValueOnce(new Promise(() => {}));
  await render();
  expect(container.querySelector('[role="alert"]')).toHaveTextContent('Couldn’t load who is online.');
  await act(async () => button()!.click());
  expect(container.querySelector('[role="status"]')).toHaveAccessibleName('Loading who is online');
  act(() => root.render(null));
  expect(directory.mock.calls[1][1].aborted).toBe(true);
});
