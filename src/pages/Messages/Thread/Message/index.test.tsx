import {act, ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {colors} from 'styles';
import {ConversationUser, DirectMessage} from 'types/directMessages';

import Message from './index';

jest.mock('components/DropdownMenu', () => () => <button>Actions</button>);
jest.mock('components/SaveButton');
jest.mock('../MessageEditor', () => () => null);
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const ada: ConversationUser = {avatar: '/ada.png', avatar_thumbnail: '/ada-small.png', id: 8, username: 'ada'};
const self: ConversationUser = {avatar: '/me.png', avatar_thumbnail: null, id: 1, username: 'alex'};

const receipt: DirectMessage = {
  client_id: 'abc',
  content: 'Thanks!',
  conversation: 1,
  created_date: '2026-12-18T12:00:00Z',
  edited_date: null,
  id: 2,
  price_amount: 25,
  price_currency: {id: 3, logo: '', ticker: 'TNB'},
  sender: 1,
};
const plain: DirectMessage = {...receipt, id: 9, price_amount: null, price_currency: null};

const render = (
  message: DirectMessage,
  isOwn: boolean,
  options: {isContinuation?: boolean; status?: ReactNode} = {},
) => {
  const container = document.createElement('div');
  const root = createRoot(container);
  act(() =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <Message
          author={isOwn ? self : ada}
          canEdit
          isContinuation={options.isContinuation ?? false}
          isEditing={false}
          isOwn={isOwn}
          message={message}
          onDelete={jest.fn()}
          onEdit={jest.fn()}
          onEditClose={jest.fn()}
          onEditSave={jest.fn()}
          status={options.status}
        />
      </MemoryRouter>,
    ),
  );
  const copy = container.cloneNode(true) as HTMLDivElement;
  act(() => root.unmount());
  return copy;
};

it.each([
  [true, self, '/me.png'],
  [false, ada, '/ada-small.png'],
])('heads a message with the avatar, name and time of its author (own: %s)', (isOwn, author, avatar) => {
  const view = render(plain, isOwn);
  const [avatarLink, nameLink] = Array.from(view.querySelectorAll(`a[href="/profile/${author.id}"]`));
  expect(avatarLink.querySelector('img')).toHaveAttribute('src', avatar);
  expect(nameLink).toHaveTextContent(author.username);
  expect(view.querySelector('time')).toHaveAttribute('datetime', plain.created_date);
  expect(view.textContent).toMatch(new RegExp(`^${author.username}.*Thanks!`));
});

it('leaves the heading out of a message that continues another one, but keeps its time', () => {
  const view = render(plain, true, {isContinuation: true});
  expect(view.querySelector('a')).toBeNull();
  expect(view.querySelector('img')).toBeNull();
  expect(view.querySelector('time')).toHaveAttribute('datetime', plain.created_date);
  expect(view).toHaveTextContent('Thanks!');
});

it('says in the heading that a message was edited', () => {
  expect(render(plain, false)).not.toHaveTextContent('(edited)');
  expect(render({...plain, edited_date: '2026-12-18T12:05:00Z'}, false)).toHaveTextContent('(edited)');
});

it('writes what it is told under the message', () => {
  expect(render(plain, true, {status: 'Seen'})).toHaveTextContent('Seen');
  expect(render(plain, true)).not.toHaveTextContent('Seen');
});

it('shows the receipt with a note and no edit or delete menu', () => {
  const view = render(receipt, true);
  expect(view).toHaveTextContent('Sent 25 TNB');
  expect(view).toHaveTextContent('Thanks!');
  expect(view).not.toHaveTextContent('Actions');
  expect(view.querySelector('[data-save]')).toHaveAttribute('data-save', 'direct_message:2');
});

it.each([true, false])('can save a delivered DM regardless of authorship (own: %s)', (isOwn) => {
  const view = render(plain, isOwn);
  expect(view.querySelector('[aria-label="Save for later"]')).toHaveAttribute('data-save', 'direct_message:9');
  expect(view.textContent?.includes('Actions')).toBe(isOwn);
});

it.each([true, false])('keeps the shared link style in messages (own: %s)', (isOwn) => {
  const view = render({...plain, content: 'See https://example.com/notes'}, isOwn);
  const link = view.querySelector('a[href="https://example.com/notes"]')!;
  expect(link).toHaveStyle({color: colors.palette.blue[400], textDecoration: 'none'});
});

it('tells incoming coins from the side of the member who sent them, even with no note', () => {
  const view = render({...receipt, content: ''}, false);
  expect(view).toHaveTextContent('ada');
  expect(view).toHaveTextContent('Sent 25 TNB');
  expect(view).not.toHaveTextContent('Received');
});

it('keeps the amount when a currency is deleted and still allows actions on plain messages', () => {
  expect(render({...receipt, price_currency: null}, true)).toHaveTextContent('Sent 25 coins (deleted currency)');
  expect(render(plain, true)).toHaveTextContent('Actions');
});
