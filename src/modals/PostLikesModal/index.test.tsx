import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {useDispatch, useSelector} from 'react-redux';
import {MemoryRouter} from 'react-router-dom';

import {createFollower, deleteFollower} from 'api/followers';
import {getPostLikes} from 'api/postLikes';
import {displayErrorToast} from 'utils/toasts';

import PostLikesModal, {PostLikesModalProps} from '.';

const mockRequireAuthentication = jest.fn();

jest.mock('axios', () => ({}));
jest.mock('api/followers', () => ({createFollower: jest.fn(), deleteFollower: jest.fn()}));
jest.mock('api/postLikes', () => ({getPostLikes: jest.fn()}));
jest.mock('dispatchers/userStats', () => ({getUserStats: jest.fn()}));
jest.mock('hooks', () => ({
  ...jest.requireActual('hooks'),
  useRequireAuthentication: () => mockRequireAuthentication,
}));
jest.mock('react-redux', () => ({useDispatch: jest.fn(), useSelector: jest.fn()}));
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn(), displayToast: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const makeLike = (id: number, username: string, selfFollowing = false, bio: string | null = null) => ({
  created_date: '2026-11-24T12:00:00Z',
  id,
  modified_date: '2026-11-24T12:00:00Z',
  self_following: selfFollowing,
  user: {avatar: null, bio, id: id + 100, username},
});

const makePage = (results: ReturnType<typeof makeLike>[], count = results.length, next: string | null = null) => ({
  count,
  next,
  previous: null,
  results,
});

const getLikes = getPostLikes as jest.Mock;

let close: jest.Mock;
let container: HTMLDivElement;
let modalRoot: HTMLDivElement;
let root: Root;

const dialog = () => modalRoot.querySelector('[role="dialog"]') as HTMLElement;

const button = (label: string) => modalRoot.querySelector(`button[aria-label="${label}"]`) as HTMLButtonElement;

const buttonWithText = (text: string) =>
  Array.from(modalRoot.querySelectorAll('button')).find((element) => element.textContent === text) as HTMLElement;

const click = async (element: HTMLElement) => {
  await act(async () => {
    element.click();
  });
};

const render = async (props: Partial<PostLikesModalProps> = {}) => {
  await act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <PostLikesModal close={close} postId={4} {...props} />
      </MemoryRouter>,
    ),
  );
};

const usernames = () => Array.from(modalRoot.querySelectorAll('li a')).map((link) => link.textContent);

beforeEach(() => {
  close = jest.fn();
  container = document.createElement('div');
  modalRoot = document.createElement('div');
  modalRoot.id = 'modal-root';
  document.body.append(container, modalRoot);
  root = createRoot(container);
  mockRequireAuthentication.mockReturnValue(true);
  (createFollower as jest.Mock).mockResolvedValue({});
  (deleteFollower as jest.Mock).mockResolvedValue(undefined);
  (useDispatch as unknown as jest.Mock).mockReturnValue(jest.fn(() => Promise.resolve()));
  (useSelector as unknown as jest.Mock).mockImplementation((selector) => selector({self: {id: 101}}));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  modalRoot.remove();
});

describe('PostLikesModal', () => {
  it('lists who liked the post, with the count and whether the viewer follows them', async () => {
    getLikes.mockResolvedValue(
      makePage([makeLike(1, 'bucky'), makeLike(2, 'maya', true, 'Builds things'), makeLike(3, 'omar')]),
    );
    await render({likeCount: 3});

    expect(getLikes).toHaveBeenCalledWith({page: 1, post: 4});
    expect(dialog()).toHaveTextContent('Likes3');
    expect(usernames()).toEqual(['buckyYou', 'mayaBuilds things', 'omar']);
    // Nobody follows themselves
    expect(button('Follow bucky')).toBeNull();
    expect(button('Unfollow maya')).toHaveAttribute('aria-pressed', 'true');
    expect(button('Follow omar')).toHaveAttribute('aria-pressed', 'false');
  });

  it('closes when a profile is opened', async () => {
    getLikes.mockResolvedValue(makePage([makeLike(2, 'maya')]));
    await render();

    const link = modalRoot.querySelector('li a') as HTMLAnchorElement;
    expect(link).toHaveAttribute('href', '/profile/102');
    await click(link);

    expect(close).toHaveBeenCalledTimes(1);
  });

  it('follows and unfollows from the list', async () => {
    getLikes.mockResolvedValue(makePage([makeLike(2, 'maya', true), makeLike(3, 'omar')]));
    await render();

    await click(button('Follow omar'));
    expect(createFollower).toHaveBeenCalledWith({following: 103});
    expect(button('Unfollow omar')).toHaveAttribute('aria-pressed', 'true');

    await click(button('Unfollow maya'));
    expect(deleteFollower).toHaveBeenCalledWith(102);
    expect(button('Follow maya')).toHaveAttribute('aria-pressed', 'false');
  });

  it('takes a follow back when it fails', async () => {
    (createFollower as jest.Mock).mockRejectedValue(new Error('Network Error'));
    getLikes.mockResolvedValue(makePage([makeLike(3, 'omar')]));
    await render();

    await click(button('Follow omar'));

    expect(button('Follow omar')).toHaveAttribute('aria-pressed', 'false');
    expect(displayErrorToast).toHaveBeenCalledWith('Error following omar');
  });

  it('asks a visitor to sign in instead of following', async () => {
    mockRequireAuthentication.mockReturnValue(false);
    (useSelector as unknown as jest.Mock).mockImplementation((selector) => selector({self: {id: null}}));
    getLikes.mockResolvedValue(makePage([makeLike(3, 'omar')]));
    await render();

    await click(button('Follow omar'));

    expect(mockRequireAuthentication).toHaveBeenCalledWith('follow omar');
    expect(createFollower).not.toHaveBeenCalled();
    expect(button('Follow omar')).toHaveAttribute('aria-pressed', 'false');
  });

  it('offers to be the first to like a post nobody liked', async () => {
    getLikes.mockResolvedValueOnce(makePage([])).mockResolvedValueOnce(makePage([makeLike(1, 'bucky')]));
    const onLike = jest.fn();
    await render({likeCount: 0, onLike});

    expect(dialog()).toHaveTextContent('No likes yet');
    await click(buttonWithText('Like this post'));

    expect(onLike).toHaveBeenCalledTimes(1);
    expect(usernames()).toEqual(['buckyYou']);
  });

  it('only says that nobody liked the post when the viewer cannot like it here', async () => {
    getLikes.mockResolvedValue(makePage([]));
    await render();

    expect(dialog()).toHaveTextContent('Nobody has liked this post so far.');
    expect(buttonWithText('Like this post')).toBeUndefined();
  });

  it('says when the likes could not be loaded and tries again', async () => {
    getLikes.mockRejectedValueOnce(new Error('Network Error')).mockResolvedValueOnce(makePage([makeLike(3, 'omar')]));
    await render({likeCount: 1});

    expect(dialog()).toHaveTextContent('The likes could not be loaded');
    expect(dialog()).not.toHaveTextContent('No likes yet');
    await click(buttonWithText('Try again'));

    expect(usernames()).toEqual(['omar']);
  });

  it('loads the next page and shows nobody twice', async () => {
    getLikes
      .mockResolvedValueOnce(makePage([makeLike(5, 'ada'), makeLike(2, 'maya')], 3, 'next'))
      .mockResolvedValueOnce(makePage([makeLike(2, 'maya'), makeLike(3, 'omar')], 3));
    await render();

    await click(buttonWithText('Show more'));

    expect(getLikes).toHaveBeenLastCalledWith({page: 2, post: 4});
    expect(usernames()).toEqual(['ada', 'maya', 'omar']);
    expect(buttonWithText('Show more')).toBeUndefined();
  });
});
