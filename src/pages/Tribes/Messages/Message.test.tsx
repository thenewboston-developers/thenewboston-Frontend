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

const sent: TribesMessage = {
  id: 5,
  from_tribe_id: 1,
  to_tribe_id: 1,
  user_id: 7,
  username: 'maya',
  text: '',
  created_at: '2026-11-29T13:00:00Z',
};

const show = (message: TribesMessage, onMenu = jest.fn()) =>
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
          viewerId={3}
        />
      </MemoryRouter>,
    ),
  );

test('a web address in a message is a link that opens in a new tab, next to the names it tags', () => {
  const onMenu = jest.fn();
  const text = 'Plan at https://example.com/plan?step=2 for @alex, or see www.thenewboston.net.';
  show({...sent, mentions: [{id: 2, username: 'alex'}], text}, onMenu);
  const words = container.querySelector('article p')!;
  expect(words).toHaveTextContent(text);
  const links = Array.from(words.querySelectorAll('a')).map((link) => [
    link.textContent,
    link.getAttribute('href'),
    link.getAttribute('target'),
    link.getAttribute('rel'),
  ]);
  expect(links).toEqual([
    ['https://example.com/plan?step=2', 'https://example.com/plan?step=2', '_blank', 'noopener noreferrer'],
    // A tagged name still leads to that player, on this site
    ['@alex', '/profile/2', null, null],
    ['www.thenewboston.net', 'http://www.thenewboston.net', '_blank', 'noopener noreferrer'],
  ]);
  // No video is shown for an address that is not a video
  expect(container.querySelector('iframe')).toBeNull();
  // A click on a link follows it, and does not open the message's buttons
  words.querySelector('a')!.addEventListener('click', (event) => event.preventDefault());
  act(() => words.querySelector('a')!.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true})));
  expect(onMenu).not.toHaveBeenCalled();
  act(() => words.dispatchEvent(new MouseEvent('click', {bubbles: true})));
  expect(onMenu).toHaveBeenCalledWith(5, 'actions');
});

test('a message with no web address reads as it was written', () => {
  show({...sent, text: 'Meet at 5.30, bring 2x timber'});
  expect(container.querySelector('article p')).toHaveTextContent('Meet at 5.30, bring 2x timber');
  expect(container.querySelector('article p a')).toBeNull();
});

test.each([
  ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
  ['https://youtu.be/dQw4w9WgXcQ?t=10', 'dQw4w9WgXcQ'],
  ['https://www.youtube.com/shorts/abc123', 'abc123'],
])('a link to the YouTube video %s shows its player under the words', (address, videoId) => {
  show({...sent, text: `Watch this ${address}`});
  const player = container.querySelector('iframe')!;
  expect(player).toHaveAttribute('src', `https://www.youtube.com/embed/${videoId}`);
  expect(player).toHaveAttribute('title', 'YouTube video player');
  expect(player).toHaveAttribute('loading', 'lazy');
  // The address stays a link in the words
  expect(container.querySelector('article p a')).toHaveAttribute('href', address);
  // Only the first video of a message is shown
  show({...sent, text: `${address} and https://youtu.be/second`});
  expect(container.querySelectorAll('iframe')).toHaveLength(1);
});

test('a deleted message shows neither its links nor its video', () => {
  show({...sent, deleted_at: '2026-11-29T13:05:00Z', text: 'https://youtu.be/dQw4w9WgXcQ'});
  expect(container.querySelector('iframe')).toBeNull();
  expect(container.querySelector('article p a')).toBeNull();
  expect(container.querySelector('article')).toHaveTextContent('This message was deleted.');
});
