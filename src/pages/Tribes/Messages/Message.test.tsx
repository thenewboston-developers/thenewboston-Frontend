import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {TribesMessage} from 'types/tribes';

import Message from './Message';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

test.each([
  ['sending', 'Sending…'],
  ['unconfirmed', 'Not confirmed · retry above'],
] as const)('a %s message shows its delivery status and cannot be edited or reacted to', (deliveryStatus, label) => {
  const message: TribesMessage = {
    id: -1,
    from_tribe_id: 1,
    to_tribe_id: 1,
    user_id: 7,
    username: 'maya',
    text: 'Build together',
    created_at: '2026-11-29T13:00:00Z',
    delivery_status: deliveryStatus,
  };
  const onMenu = jest.fn();
  act(() =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <Message
          busy={false}
          canChange
          canPin
          change={jest.fn()}
          editing={false}
          emoji={['👍']}
          menu={null}
          message={message}
          names={new Map()}
          onEdit={jest.fn()}
          onMenu={onMenu}
          onView={jest.fn()}
          taggable={[]}
          tribe={null}
          viewerId={7}
        />
      </MemoryRouter>,
    ),
  );
  expect(container.querySelector('[role="status"]')).toHaveTextContent(label);
  expect(container.querySelector('article')).toHaveTextContent('Build together');
  expect(container.querySelector('[role="toolbar"]')).toBeNull();
  act(() => container.querySelector('article p')!.dispatchEvent(new MouseEvent('click', {bubbles: true})));
  expect(onMenu).not.toHaveBeenCalled();
});
