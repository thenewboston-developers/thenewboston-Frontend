import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import OutgoingMessage from './index';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

describe('OutgoingMessage', () => {
  let container: HTMLDivElement;
  let onDiscard: jest.Mock;
  let onRetry: jest.Mock;
  let root: Root;

  const button = (name: string) =>
    Array.from(container.querySelectorAll('button')).find((element) => element.textContent === name);
  const render = (error: string | null) =>
    act(async () =>
      root.render(
        <OutgoingMessage
          isContinuation={false}
          message={{clientId: 'a', content: 'On my way', createdDate: '2026-12-18T12:00:00Z', error}}
          onDiscard={onDiscard}
          onRetry={onRetry}
        />,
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
    expect(container).toHaveTextContent('Sending…');
    expect(button('Try again')).toBeUndefined();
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
});
