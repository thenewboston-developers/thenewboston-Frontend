import {act} from 'react';
import {createRoot} from 'react-dom/client';

import {DirectMessage} from 'types/directMessages';

import Message from './index';

jest.mock('components/DropdownMenu', () => () => <button>Actions</button>);
jest.mock('../MessageEditor', () => () => null);
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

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

const render = (message: DirectMessage, isOwn: boolean) => {
  const container = document.createElement('div');
  const root = createRoot(container);
  act(() =>
    root.render(
      <Message
        canEdit
        isContinuation={false}
        isEditing={false}
        isOwn={isOwn}
        message={message}
        meta={null}
        onDelete={jest.fn()}
        onEdit={jest.fn()}
        onEditClose={jest.fn()}
        onEditSave={jest.fn()}
      />,
    ),
  );
  const copy = container.cloneNode(true);
  act(() => root.unmount());
  return copy;
};

it('shows the receipt with a note and no edit or delete menu', () => {
  const view = render(receipt, true);
  expect(view).toHaveTextContent('Sent 25 TNB');
  expect(view).toHaveTextContent('Thanks!');
  expect(view).not.toHaveTextContent('Actions');
});

it('shows incoming coins even with no note', () => {
  expect(render({...receipt, content: ''}, false)).toHaveTextContent('Received 25 TNB');
});

it('keeps the amount when a currency is deleted and still allows actions on plain messages', () => {
  expect(render({...receipt, price_currency: null}, true)).toHaveTextContent('Sent 25 coins (deleted currency)');
  expect(render({...receipt, price_amount: null, price_currency: null}, true)).toHaveTextContent('Actions');
});
