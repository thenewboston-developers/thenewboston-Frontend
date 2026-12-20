import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {useDispatch, useSelector} from 'react-redux';
import {MemoryRouter, Route, Routes} from 'react-router-dom';

import {getPostLikes} from 'api/postLikes';
import {getWallets} from 'api/wallets';
import {deletePost, likePost, togglePostReaction, unlikePost} from 'dispatchers/posts';
import {colors} from 'styles';
import {Currency, Post as PostData, UserReadSerializer} from 'types';

jest.mock('axios', () => ({}));
jest.mock('api/postLikes', () => ({getPostLikes: jest.fn()}));
jest.mock('api/wallets', () => ({getWallets: jest.fn()}));
jest.mock('components/SaveButton');
jest.mock('dispatchers/posts', () => ({
  deletePost: jest.fn(),
  likePost: jest.fn(),
  togglePostReaction: jest.fn(),
  unlikePost: jest.fn(),
}));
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
let Message: typeof import('.').default;
let container: HTMLDivElement;
let root: Root;
let state: {[slice: string]: object};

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

const render = async (overrides: Partial<PostData> = {}, isContinuation = false) => {
  await act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <Routes>
          <Route
            element={<Message isContinuation={isContinuation} isHighlighted={false} post={{...post, ...overrides}} />}
            path="/"
          />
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
  ({default: Message} = await import('.'));
});

beforeEach(() => {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  state = {
    authentication: {accessToken: 'token'},
    comments: {3: reply, 4: {...reply, content: 'Unrelated reply', id: 4, post: 99}},
    manager: {activeCommentCurrency: null},
    self: viewer,
  };
  jest.mocked(togglePostReaction).mockClear();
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

describe('Messages in the home feed', () => {
  it('lets a reader bookmark a post and each visible reply independently', async () => {
    await render();
    expect(button('Save for later')).toHaveAttribute('data-save', `post:${post.id}`);
    expect(container.querySelectorAll('[data-save]')).toHaveLength(1);
    await openComments();
    expect(container.querySelector(`[data-save="comment:${reply.id}"]`)).toBeInTheDocument();
    expect(container.querySelectorAll('[data-save]')).toHaveLength(2);
  });

  it('names the author and the time, which a message that continues another one goes without', async () => {
    await render();
    expect(container.querySelector('a[href="/profile/1"]:not([aria-hidden])')).toHaveTextContent('maya');
    expect(container).not.toHaveTextContent('(edited)');
    await render({modified_date: new Date('2026-12-07T15:00:00Z')});
    expect(container).toHaveTextContent('(edited)');

    await render({}, true);
    expect(container.querySelector('a[href="/profile/1"]')).toBeNull();
    expect(container.querySelector('a[href="/posts/12"]')).toBeInTheDocument();
  });

  it('has no counts for a post without likes and comments', async () => {
    await render({id: 13, like_count: 0});
    expect(container).not.toHaveTextContent(/comment|like/i);
    expect(commentToggle()).toBeUndefined();
    await click(button('Comment'));
    expect(container.querySelector('textarea')).toHaveFocus();
  });

  it('shows existing replies and tipping inline, and lets a member collapse and reopen the thread', async () => {
    (getWallets as jest.Mock).mockResolvedValue({count: 0, results: []});
    await render();
    await openComments();
    expect(container).toHaveTextContent(reply.content);
    expect(container).not.toHaveTextContent('Unrelated reply');
    expect(container.querySelector('textarea[placeholder="Add a comment..."]')).toBeInTheDocument();
    expect(button('Post comment')).toBeDisabled();
    expect(container.querySelector('[title="20 TNB in tips"]')).toHaveAttribute('href', '/currencies/8');
    await click(commentToggle());
    expect(commentToggle()).toHaveAttribute('aria-expanded', 'false');
    expect(container.querySelector('textarea')).toBeNull();
    await click(commentToggle());
    expect(container.querySelector('textarea')).toBeInTheDocument();
    await click(button('Tip Currency'));
    expect(modal).toHaveTextContent('Select a Currency');
  });

  it('previews the latest comment of a collapsed thread on one line', async () => {
    state.comments = {3: reply, 5: {...reply, content: `Second\nthought ${'x'.repeat(200)}`, id: 5, owner: viewer}};
    await render();
    expect(commentToggle()).toHaveTextContent(/^2 commentsomar: Second thought x+/);
    expect(commentToggle().textContent!.length).toBeLessThan(200);
    await openComments();
    expect(commentToggle()).toHaveTextContent('Hide comments');
  });

  it('shows who reacted with what, and lets a member add a reaction or take theirs back', async () => {
    const reactions = [
      {count: 2, emoji: '🔥', user_ids: [1, 2], usernames: ['maya', 'omar']},
      {count: 14, emoji: '🎉', user_ids: [1], usernames: ['maya']},
    ];
    await render({reactions});
    expect(button('You and maya reacted with 🔥')).toHaveAttribute('aria-pressed', 'true');
    expect(button('You and maya reacted with 🔥')).toHaveTextContent('🔥2');
    expect(button('maya and 13 others reacted with 🎉')).toHaveAttribute('aria-pressed', 'false');
    await click(button('You and maya reacted with 🔥'));
    expect(togglePostReaction).toHaveBeenLastCalledWith(expect.objectContaining({id: post.id}), '🔥');
    await click(button('React with 👍'));
    expect(togglePostReaction).toHaveBeenLastCalledWith(expect.objectContaining({id: post.id}), '👍');
  });

  it('picks any emoji as a reaction, with the usual ones up front', async () => {
    await render();
    expect(container.querySelector('[aria-label="Reactions"]')).toBeNull();
    await click(button('Add a reaction'));
    const picker = dropdown.querySelector('[role="dialog"]')!;
    expect(picker.querySelector('[aria-label="Often used"]')).toHaveTextContent('👍😂🔥🎉👀🙏💯😮');
    await click(picker.querySelector<HTMLElement>('[title="grinning face"]')!);
    expect(togglePostReaction).toHaveBeenCalledWith(expect.objectContaining({id: post.id}), '😀');
    expect(dropdown.querySelector('[role="dialog"]')).toBeNull();
  });

  it('asks a visitor to sign in before they react', async () => {
    state.authentication = {accessToken: null};
    state.self = {id: null};
    await render({reactions: [{count: 1, emoji: '🔥', user_ids: [1], usernames: ['maya']}]});
    await click(button('maya reacted with 🔥'));
    expect(togglePostReaction).not.toHaveBeenCalled();
  });

  it('opens the currency selector directly from the Tip shortcut on a collapsed thread', async () => {
    (getWallets as jest.Mock).mockResolvedValue({count: 0, results: []});
    await render();
    expect(commentToggle()).toHaveAttribute('aria-expanded', 'false');
    await click(button('Tip'));
    expect(modal).toHaveTextContent('Select a Currency');
    expect(commentToggle()).toHaveAttribute('aria-expanded', 'true');
  });

  it('keeps profile links, mentions, clickable URLs, videos and the full-screen image viewer', async () => {
    await render({
      content: 'Thanks @omar https://youtu.be/abc123',
      images: [{id: 5, image: '/picture.png'}],
      mentioned_users: [viewer],
    });
    expect(container.querySelector('a[href="/profile/1"]:not([aria-hidden])')).toHaveTextContent('maya');
    expect(container.querySelector('a[href="/profile/2"]')).toHaveTextContent('@omar');
    const link = container.querySelector('a[href="https://youtu.be/abc123"]');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveStyle({color: colors.palette.blue[400], textDecoration: 'none'});
    expect(container.querySelector('iframe')).toBeNull();
    await click(button('Play YouTube video'));
    expect(container.querySelector('iframe')).toHaveAttribute('src', 'https://www.youtube.com/embed/abc123?autoplay=1');
    await click(container.querySelector<HTMLElement>('[aria-label="View image full screen"]')!);
    expect(modal.querySelector('img')).toHaveAttribute('src', '/picture.png');
  });

  it('expands and collapses long posts', async () => {
    await render({content: 'Long post '.repeat(45) + 'Last line'});
    expect(container).not.toHaveTextContent('Last line');
    await click(button('See more'));
    expect(container).toHaveTextContent('Last line');
    await click(button('See less'));
    expect(container).not.toHaveTextContent('Last line');
  });

  it('likes and unlikes, and opens the list of people who liked this post', async () => {
    (getPostLikes as jest.Mock).mockResolvedValue({count: 1, results: [{id: 7, user: viewer}]});
    await render();
    await click(button('Like'));
    expect(likePost).toHaveBeenCalledWith(post.id);
    await render({is_liked: true});
    expect(button('Like')).toHaveAttribute('aria-pressed', 'true');
    await click(button('Like'));
    expect(unlikePost).toHaveBeenCalledWith(post.id);
    await click(button('1 like'));
    expect(getPostLikes).toHaveBeenCalledWith({page: 1, post: post.id});
    expect(modal.querySelector('a[href="/profile/2"]')).toHaveTextContent('omar');
  });

  it('opens the post from the menu and keeps editing and deletion private to its author', async () => {
    await render();
    await click(button('Open menu'));
    expect(menuItem('Edit')).toBeUndefined();
    expect(menuItem('Delete')).toBeUndefined();
    const writeText = jest.fn();
    Object.defineProperty(navigator, 'clipboard', {configurable: true, value: {writeText}});
    await click(menuItem('Copy as JSON')!);
    expect(JSON.parse(writeText.mock.calls[0][0])).toMatchObject({comments: [{id: reply.id}], id: post.id});
    await click(button('Open menu'));
    await click(menuItem('Copy text')!);
    expect(writeText).toHaveBeenLastCalledWith(post.content);
    await click(button('Open menu'));
    await click(menuItem('Go to post')!);
    expect(container).toHaveTextContent('Post details');
  });

  it('lets the author edit or delete the post and reply without tipping themselves', async () => {
    await render({owner: viewer});
    expect(button('Tip')).toBeUndefined();
    await openComments();
    expect(container).not.toHaveTextContent('Tip Currency');
    expect(button('Post comment')).toBeInTheDocument();
    await click(button('Open menu'));
    await click(menuItem('Edit')!);
    expect(modal).toHaveTextContent('Edit post');
    expect(modal.querySelector('textarea')).toHaveValue(post.content);
    await click(modal.querySelector<HTMLButtonElement>('[aria-label="Close"]')!);
    await click(button('Open menu'));
    await click(menuItem('Delete')!);
    expect(deletePost).not.toHaveBeenCalled();
    expect(modal).toHaveTextContent('This deletes the post and its comments for everyone.');
    await click(Array.from(modal.querySelectorAll('button')).find((element) => element.textContent === 'Delete')!);
    expect(deletePost).toHaveBeenCalledWith(post.id);
  });
});
