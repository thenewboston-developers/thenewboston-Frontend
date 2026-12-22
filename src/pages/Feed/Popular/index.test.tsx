import {act, ComponentProps} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {useSelector} from 'react-redux';
import {MemoryRouter, useLocation} from 'react-router-dom';

import {getPopularPosts} from 'api/posts';
import {getRoomPopularPosts} from 'api/rooms';
import {useIsAuthenticated} from 'hooks';
import {colors} from 'styles';
import {PopularPost} from 'types';

import Popular from '.';

jest.mock('api/posts', () => ({getPopularPosts: jest.fn()}));
jest.mock('api/rooms', () => ({getRoomPopularPosts: jest.fn()}));
jest.mock('hooks', () => ({useIsAuthenticated: jest.fn()}));
jest.mock('react-redux', () => ({useSelector: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const post = (id: number, changes: Partial<PopularPost> = {}): PopularPost => ({
  comment_count: 1,
  content: `Popular post ${id}`,
  cover_image: null,
  created_date: new Date('2026-12-21T14:12:00Z'),
  id,
  is_liked: false,
  like_count: 2,
  owner: {avatar: null, avatar_thumbnail: null, id: 9, username: 'maya'},
  ...changes,
});

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return {promise, resolve};
};

let container: HTMLDivElement;
let location: ReturnType<typeof useLocation>;
let root: Root;
let viewerId: number | null;
const onSelect = jest.fn();

const LocationCapture = () => {
  location = useLocation();
  return null;
};

const links = () => Array.from(container.querySelectorAll<HTMLAnchorElement>('section a'));
const heart = (index = 0) => links()[index]?.querySelector<SVGElement>('.lucide-heart');
const response = (label: string) => container.querySelector(`[aria-label="${label}"]`);

const render = async (props: Partial<ComponentProps<typeof Popular>> = {}) => {
  await act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <LocationCapture />
        <Popular membersReady onSelect={onSelect} {...props} />
      </MemoryRouter>,
    ),
  );
};

beforeEach(() => {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  viewerId = 7;
  onSelect.mockReset().mockReturnValue(false);
  jest.mocked(getPopularPosts).mockReset().mockResolvedValue([]);
  jest.mocked(getRoomPopularPosts).mockReset().mockResolvedValue([]);
  jest.mocked(useIsAuthenticated).mockReturnValue(true);
  (useSelector as unknown as jest.Mock).mockImplementation((selector) => selector({self: {id: viewerId}}));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('loads only general posts in #general and preserves their detail links', async () => {
  jest.mocked(getPopularPosts).mockResolvedValue([post(12, {content: 'A general discussion'})]);
  jest.mocked(getRoomPopularPosts).mockResolvedValue([post(12, {content: 'A different channel discussion'})]);

  await render();

  expect(getPopularPosts).toHaveBeenCalledTimes(1);
  expect(getRoomPopularPosts).not.toHaveBeenCalled();
  expect(links()[0]).toHaveAttribute('href', '/posts/12');
  expect(container).toHaveTextContent('A general discussion');
  expect(container).not.toHaveTextContent('A different channel discussion');
});

it('loads only the selected channel and links to its focused message, even with an overlapping general id', async () => {
  jest.mocked(getPopularPosts).mockResolvedValue([post(12, {content: 'A general discussion'})]);
  jest.mocked(getRoomPopularPosts).mockResolvedValue([post(12, {content: 'A bonsai discussion'})]);

  await render({roomId: 44});

  expect(getPopularPosts).not.toHaveBeenCalled();
  expect(getRoomPopularPosts).toHaveBeenCalledWith(44, expect.any(AbortSignal));
  expect(links()[0]).toHaveAttribute('href', '/messages/rooms/44?message=12');
  expect(container).toHaveTextContent('A bonsai discussion');
  expect(container).not.toHaveTextContent('A general discussion');

  await act(async () => links()[0].click());
  expect(location.pathname + location.search).toBe('/messages/rooms/44?message=12');
  expect(location.state?.fromFeed).not.toBe(true);
});

it('removes the previous channel results immediately while the next channel is loading', async () => {
  const next = deferred<PopularPost[]>();
  jest
    .mocked(getRoomPopularPosts)
    .mockResolvedValueOnce([post(12, {content: 'Bonsai'})])
    .mockReturnValueOnce(next.promise);

  await render({roomId: 44});
  expect(container).toHaveTextContent('Bonsai');

  await render({roomId: 55});
  expect(container).not.toHaveTextContent('Bonsai');
  expect(links()).toHaveLength(0);

  await act(async () => next.resolve([post(20, {content: 'Photography'})]));
  expect(container).toHaveTextContent('Photography');
  expect(links()[0]).toHaveAttribute('href', '/messages/rooms/55?message=20');
});

it('ignores a late response from a channel that is no longer selected', async () => {
  const previous = deferred<PopularPost[]>();
  jest
    .mocked(getRoomPopularPosts)
    .mockReturnValueOnce(previous.promise)
    .mockResolvedValueOnce([post(20, {content: 'Photography'})]);

  await render({roomId: 44});
  const previousSignal = jest.mocked(getRoomPopularPosts).mock.calls[0][1];
  await render({roomId: 55});
  expect(previousSignal.aborted).toBe(true);

  await act(async () => previous.resolve([post(12, {content: 'Bonsai'})]));
  expect(container).toHaveTextContent('Photography');
  expect(container).not.toHaveTextContent('Bonsai');
  expect(links()[0]).toHaveAttribute('href', '/messages/rooms/55?message=20');
});

it('keeps the current viewer’s likes separate when switching accounts', async () => {
  const nextViewer = deferred<PopularPost[]>();
  jest
    .mocked(getRoomPopularPosts)
    .mockResolvedValueOnce([post(12, {is_liked: true})])
    .mockReturnValueOnce(nextViewer.promise);

  await render({roomId: 44});
  expect(response('2 likes, liked by you')).toBeInTheDocument();

  viewerId = 8;
  await render({roomId: 44});
  expect(response('2 likes, liked by you')).toBeNull();
  expect(links()).toHaveLength(0);

  await act(async () => nextViewer.resolve([post(12)]));
  expect(getRoomPopularPosts).toHaveBeenCalledTimes(2);
  expect(response('2 likes')).toBeInTheDocument();
  expect(heart()).toHaveAttribute('fill', 'none');
});

it('refreshes liked state after sign-out even before the self id has been cleared', async () => {
  const guest = deferred<PopularPost[]>();
  jest
    .mocked(getPopularPosts)
    .mockResolvedValueOnce([post(12, {is_liked: true})])
    .mockReturnValueOnce(guest.promise);

  await render();
  expect(response('2 likes, liked by you')).toBeInTheDocument();

  jest.mocked(useIsAuthenticated).mockReturnValue(false);
  await render();
  expect(links()).toHaveLength(0);

  await act(async () => guest.resolve([post(12)]));
  expect(getPopularPosts).toHaveBeenCalledTimes(2);
  expect(response('2 likes')).toBeInTheDocument();
  expect(response('2 likes, liked by you')).toBeNull();
});

it('shows a filled red heart and accessible liked state only on posts liked by the viewer', async () => {
  jest.mocked(getPopularPosts).mockResolvedValue([post(12, {is_liked: true}), post(13)]);

  await render();

  expect(response('2 likes, liked by you')).toBeInTheDocument();
  expect(heart()).toHaveAttribute('fill', 'currentColor');
  expect(response('2 likes, liked by you')).toHaveStyle({color: colors.accent});
  expect(heart(1)).toHaveAttribute('fill', 'none');
  expect(response('2 likes')).not.toHaveStyle({color: colors.accent});
});

it('reflects optimistic likes, unlikes, and rollback from loaded posts without reloading the ranking', async () => {
  jest.mocked(getRoomPopularPosts).mockResolvedValue([post(12)]);

  await render({loadedPosts: [{id: 12, is_liked: false, like_count: 2}], roomId: 44});
  expect(response('2 likes')).toBeInTheDocument();

  await render({loadedPosts: [{id: 12, is_liked: true, like_count: 3}], roomId: 44});
  expect(response('3 likes, liked by you')).toBeInTheDocument();
  expect(heart()).toHaveAttribute('fill', 'currentColor');

  await render({loadedPosts: [{id: 12, is_liked: false, like_count: 2}], roomId: 44});
  expect(response('2 likes')).toBeInTheDocument();
  expect(heart()).toHaveAttribute('fill', 'none');

  await render({loadedPosts: [{id: 12, is_liked: true, like_count: 3}], roomId: 44});
  expect(response('3 likes, liked by you')).toBeInTheDocument();
  expect(heart()).toHaveAttribute('fill', 'currentColor');
  expect(getRoomPopularPosts).toHaveBeenCalledTimes(1);
});

it('keeps server reaction data when a loaded message has no reaction fields yet', async () => {
  jest.mocked(getRoomPopularPosts).mockResolvedValue([post(12, {is_liked: true})]);

  await render({loadedPosts: [{id: 12}, {id: 99, is_liked: false, like_count: 0}], roomId: 44});

  expect(response('2 likes, liked by you')).toBeInTheDocument();
  expect(heart()).toHaveAttribute('fill', 'currentColor');
});

it('remembers a successful like after leaving a focused post outside loaded channel history', async () => {
  jest.mocked(getRoomPopularPosts).mockResolvedValue([post(12)]);

  await render({loadedPosts: [], roomId: 44});
  expect(response('2 likes')).toBeInTheDocument();

  await render({loadedPosts: [{id: 12, is_liked: true, like_count: 3}], roomId: 44});
  expect(response('3 likes, liked by you')).toBeInTheDocument();

  await render({loadedPosts: [], roomId: 44});
  expect(response('3 likes, liked by you')).toBeInTheDocument();
  expect(heart()).toHaveAttribute('fill', 'currentColor');
  expect(getRoomPopularPosts).toHaveBeenCalledTimes(1);
});

it('keeps general post reactions synchronized with loaded feed data too', async () => {
  jest.mocked(getPopularPosts).mockResolvedValue([post(12)]);

  await render({loadedPosts: [{id: 12, is_liked: true, like_count: 1}]});
  expect(response('1 like, liked by you')).toBeInTheDocument();

  await render({loadedPosts: [{id: 12, is_liked: false, like_count: 0}]});
  expect(heart()).toBeNull();
  expect(response('1 comment')).toBeInTheDocument();
  expect(getPopularPosts).toHaveBeenCalledTimes(1);
});

it('waits for the member section before showing results without making a second request', async () => {
  jest.mocked(getPopularPosts).mockResolvedValue([post(12)]);

  await render({membersReady: false});
  expect(links()).toHaveLength(0);

  await render({membersReady: true});
  expect(links()).toHaveLength(1);
  expect(getPopularPosts).toHaveBeenCalledTimes(1);
});

it('hides empty and failed channel results without substituting general posts', async () => {
  jest.mocked(getPopularPosts).mockResolvedValue([post(12, {content: 'General fallback'})]);

  await render({roomId: 44});
  expect(container.querySelector('section')).toBeNull();

  jest.mocked(getRoomPopularPosts).mockRejectedValueOnce(new Error('Network unavailable'));
  await render({roomId: 55});
  expect(container.querySelector('section')).toBeNull();
  expect(getPopularPosts).not.toHaveBeenCalled();
});

it('shows a loaded general post in place and otherwise opens its detail page', async () => {
  jest.mocked(getPopularPosts).mockResolvedValue([post(12)]);
  onSelect.mockReturnValueOnce(true).mockReturnValueOnce(false);

  await render();
  await act(async () => links()[0].click());
  expect(onSelect).toHaveBeenCalledWith(12);
  expect(location.pathname).toBe('/');

  await act(async () => links()[0].click());
  expect(location.pathname).toBe('/posts/12');
  expect(location.state).toEqual({fromFeed: true});
});

it.each(['altKey', 'ctrlKey', 'metaKey', 'shiftKey'] as const)(
  'preserves browser link behavior for %s clicks',
  async (modifier) => {
    jest.mocked(getRoomPopularPosts).mockResolvedValue([post(12)]);
    onSelect.mockReturnValue(true);
    await render({roomId: 44});

    let intercepted = false;
    const preventNativeNavigation = (event: MouseEvent) => {
      intercepted = event.defaultPrevented;
      // JSDOM cannot open browser tabs; observe the app's decision before suppressing native navigation.
      event.preventDefault();
    };
    document.addEventListener('click', preventNativeNavigation);
    try {
      await act(async () =>
        links()[0].dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, [modifier]: true})),
      );
    } finally {
      document.removeEventListener('click', preventNativeNavigation);
    }

    expect(onSelect).not.toHaveBeenCalled();
    expect(intercepted).toBe(false);
    expect(location.pathname).toBe('/');
  },
);
