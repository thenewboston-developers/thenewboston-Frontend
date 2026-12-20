import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import OutgoingMessage from './index';

jest.mock('components/DropdownMenu', () => () => null);
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

describe('OutgoingMessage', () => {
  let container: HTMLDivElement;
  let onDiscard: jest.Mock;
  let onRetry: jest.Mock;
  let root: Root;

  const button = (name: string) =>
    Array.from(container.querySelectorAll('button')).find((element) => element.textContent === name);
  const render = (error: string | null, isContinuation = false, images?: {id: number; image: string}[]) =>
    act(async () =>
      root.render(
        <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
          <OutgoingMessage
            author={{avatar: '/me.png', avatar_thumbnail: null, id: 1, username: 'alex'}}
            isContinuation={isContinuation}
            message={{clientId: 'a', content: 'On my way', createdDate: '2026-12-18T12:00:00Z', error, images}}
            onDiscard={onDiscard}
            onRetry={onRetry}
          />
        </MemoryRouter>,
      ),
    );

  beforeEach(() => {
    onDiscard = jest.fn();
    onRetry = jest.fn();
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  it('shows the message at once, as one that is on its way', async () => {
    await render(null);

    expect(container).toHaveTextContent('On my way');
    expect(container.querySelector('[role="status"]')).toHaveTextContent('Sending…');
    expect(button('Try again')).toBeUndefined();
  });

  it('heads the message like the ones that have arrived, unless it continues one', async () => {
    await render(null);
    expect(container.querySelector('a[href="/profile/1"] img')).toHaveAttribute('src', '/me.png');
    expect(container).toHaveTextContent('alex');

    await render(null, true);
    expect(container.querySelector('a')).toBeNull();
    expect(container).not.toHaveTextContent('alex');
  });

  it('says why a message was not sent and offers to try again or give up', async () => {
    await render('You cannot send messages to this member.');

    expect(container.querySelector('[role="alert"]')).toHaveTextContent(
      'Not sent. You cannot send messages to this member.',
    );
    await act(async () => button('Try again')!.click());
    await act(async () => button('Discard')!.click());
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onDiscard).toHaveBeenCalledTimes(1);
  });

  it('shows the images it carries while it is on its way', async () => {
    await render(null, false, [{id: 5, image: '/chat/5.jpg'}]);

    expect(container.querySelector('img[src="/chat/5.jpg"]')).not.toBeNull();
  });
});
