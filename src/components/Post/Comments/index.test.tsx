import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {useDispatch, useSelector} from 'react-redux';
import {MemoryRouter} from 'react-router-dom';

import {createComment} from 'dispatchers/comments';

import Comments, {CommentsProps} from '.';

jest.mock('axios', () => ({}));
jest.mock('dispatchers/comments', () => ({createComment: jest.fn()}));
jest.mock('hooks', () => ({
  ...jest.requireActual('hooks'),
  useRequireAuthentication: () => jest.fn(),
}));
jest.mock('react-redux', () => ({useDispatch: jest.fn(), useSelector: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const POST_ID = 4;
const currency = {id: 2, logo: '/tnb.png', ticker: 'TNB'};
const owner = {avatar: null, id: 3, username: 'demo_maya'};
const comments = Object.fromEntries(
  Array.from({length: 11}, (_, index) => {
    const id = index + 1;
    return [
      id,
      {
        content: `Comment ${id}`,
        created_date: '2026-11-24T12:00:00Z',
        id,
        mentioned_users: [],
        modified_date: '2026-11-24T12:00:00Z',
        owner,
        post: POST_ID,
        price_amount: null,
        price_currency: null,
      },
    ];
  }),
);

let container: HTMLDivElement;
let root: Root;
let scrollIntoView: jest.Mock;

const edit = async (name: string, value: string) => {
  const field = container.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name="${name}"]`)!;
  const prototype = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(field, value);
    field.dispatchEvent(new Event('input', {bubbles: true}));
  });
};

const render = async ({highlightedCommentId, isPostOwner = false, request}: Partial<CommentsProps> = {}) => {
  if (highlightedCommentId) jest.useFakeTimers();
  await act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <Comments
          highlightedCommentId={highlightedCommentId}
          isPostOwner={isPostOwner}
          postId={POST_ID}
          request={request}
        />
      </MemoryRouter>,
    ),
  );
  if (highlightedCommentId) {
    // Images never load here, so the scroll waits for the longest wait for images above the comment
    await act(async () => {
      jest.advanceTimersByTime(1500);
    });
  }
};

const scrolledElements = () => scrollIntoView.mock.instances as unknown as HTMLElement[];

const signIn = (activeCommentCurrency: typeof currency | null) => {
  (useSelector as unknown as jest.Mock).mockImplementation((selector) =>
    selector({authentication: {accessToken: 'token'}, comments, manager: {activeCommentCurrency}, self: {id: 1}}),
  );
};

const submit = async () => {
  await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Post comment"]')!.click());
};

const shownComments = () =>
  Array.from(container.querySelectorAll('a[href="/profile/3"]:not([aria-hidden])')).map(
    (username) => username.nextElementSibling?.textContent,
  );

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  scrollIntoView = jest.fn();
  Element.prototype.scrollIntoView = scrollIntoView;
  (useDispatch as unknown as jest.Mock).mockReturnValue(jest.fn());
  (useSelector as unknown as jest.Mock).mockImplementation((selector) =>
    selector({authentication: {}, comments, manager: {activeCommentCurrency: null}, self: {id: 1}}),
  );
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
});

it("only offers to select a tip currency on other people's posts", async () => {
  signIn(null);
  await render({isPostOwner: true});
  expect(container).not.toHaveTextContent('Tip Currency');

  await render();
  expect(container).toHaveTextContent('Tip Currency');
});

it('lets the author comment without sending a previously entered tip', async () => {
  signIn(currency);
  await render();
  await edit('price_amount', '25');
  await render({isPostOwner: true});
  expect(container.querySelector('[aria-label="Change tip currency"]')).toBeNull();
  expect(container.querySelector('[name="price_amount"]')).toBeNull();

  await edit('content', 'Update');
  await submit();
  expect(createComment).toHaveBeenCalledWith({
    content: 'Update',
    mentioned_user_ids: [],
    post: POST_ID,
    price_amount: null,
    price_currency: null,
  });
});

it("still sends the selected tip on someone else's post", async () => {
  signIn(currency);
  await render();
  await edit('content', 'Thanks');
  await edit('price_amount', '25');
  await submit();
  expect(createComment).toHaveBeenCalledWith({
    content: 'Thanks',
    mentioned_user_ids: [],
    post: POST_ID,
    price_amount: 25,
    price_currency: currency.id,
  });
});

it('shows the latest comments, and the ones before them on request, without scrolling', async () => {
  await render();

  expect(shownComments()).toEqual(['Comment 8', 'Comment 9', 'Comment 10', 'Comment 11']);
  expect(container.querySelector('button')).toHaveTextContent('View 7 earlier comments');
  await act(async () => container.querySelector('button')!.click());
  expect(shownComments()).toHaveLength(8);
  expect(container.querySelector('button')).toHaveTextContent('View 3 earlier comments');
  expect(scrollIntoView).not.toHaveBeenCalled();
});

it('puts the reader in the field when the comments were opened to write one', async () => {
  signIn(null);
  await render();
  expect(document.body).toHaveFocus();
  await render({request: {action: 'comment'}});
  expect(container.querySelector('textarea')).toHaveFocus();
});

it('shows everything from the highlighted comment on and scrolls it into view', async () => {
  await render({highlightedCommentId: 6});

  expect(shownComments()).toEqual([6, 7, 8, 9, 10, 11].map((id) => `Comment ${id}`));
  expect(container).toHaveTextContent('View 5 earlier comments');
  expect(scrollIntoView).toHaveBeenCalledTimes(1);
  expect(scrollIntoView).toHaveBeenCalledWith({behavior: 'smooth', block: 'center'});
  expect(scrolledElements()[0]).toHaveTextContent('Comment 6');
});

it('shows every comment when the highlighted one is the first', async () => {
  await render({highlightedCommentId: 1});

  expect(shownComments()).toHaveLength(11);
  expect(container).not.toHaveTextContent('earlier comments');
  expect(scrollIntoView).toHaveBeenCalledTimes(1);
  expect(scrolledElements()[0]).toHaveTextContent('Comment 1');
});
