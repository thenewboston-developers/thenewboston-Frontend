import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import FollowButton, {FollowButtonProps} from './index';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

const onClick = jest.fn();

const button = () => container.querySelector('button')!;
const render = async (props: Partial<FollowButtonProps> = {}) => {
  await act(async () => root.render(<FollowButton isFollowing={false} onClick={onClick} username="maya" {...props} />));
};

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('offers to follow a member who is not followed', async () => {
  await render();

  expect(button().textContent).toBe('Follow');
  expect(button().getAttribute('aria-label')).toBe('Follow maya');
  expect(button().getAttribute('aria-pressed')).toBe('false');
  expect(button().getAttribute('data-ph-capture-attribute-click_target')).toBe('follow');
});

it('offers to follow back a member who follows the signed-in member', async () => {
  await render({followsViewer: true});

  expect(button().textContent).toBe('Follow back');
  expect(button().getAttribute('aria-label')).toBe('Follow maya');
});

it('says that a member is followed and what a click does about it', async () => {
  await render({followsViewer: true, isFollowing: true});

  // One of the two words is on display, which one is up to the pointer
  expect(Array.from(button().querySelectorAll('span')).map((span) => span.textContent)).toEqual([
    'Following',
    'Unfollow',
  ]);
  expect(button().getAttribute('aria-label')).toBe('Unfollow maya');
  expect(button().getAttribute('aria-pressed')).toBe('true');
  expect(button().getAttribute('data-ph-capture-attribute-click_target')).toBe('unfollow');
});

it('passes a click on and waits while it is told to', async () => {
  await render();

  await act(async () => {
    button().dispatchEvent(new MouseEvent('click', {bubbles: true}));
  });
  expect(onClick).toHaveBeenCalledTimes(1);

  await render({disabled: true});
  expect(button().disabled).toBe(true);
});

it('does not offer to unfollow a member who was just followed until the pointer has left the button', async () => {
  await render();
  await act(async () => {
    button().dispatchEvent(new MouseEvent('click', {bubbles: true}));
  });
  await render({isFollowing: true});
  const lookAfterFollowing = button().className;

  await act(async () => {
    button().dispatchEvent(new MouseEvent('pointerout', {bubbles: true, relatedTarget: document.body}));
  });

  // The look that turns red under the pointer is another one
  expect(button().className).not.toBe(lookAfterFollowing);

  // A member who was followed all along offers it right away
  await act(async () => root.unmount());
  root = createRoot(container);
  await render({isFollowing: true});
  expect(button().className).not.toBe(lookAfterFollowing);
});
