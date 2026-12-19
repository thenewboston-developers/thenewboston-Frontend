import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {MESSAGE_MAX_LENGTH, sendTyping} from 'utils/directMessages';

import Composer from './index';

jest.mock('react-redux', () => ({useSelector: (selector: (state: object) => unknown) => selector({self: {id: 1}})}));
jest.mock('components/EmojiPicker', () => () => null);
jest.mock('hooks', () => ({useIsMobile: () => false}));
jest.mock('utils/directMessages', () => ({...jest.requireActual('utils/directMessages'), sendTyping: jest.fn()}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const DRAFT_KEY = 'directMessageDraft:1:2';

describe('Composer', () => {
  let container: HTMLDivElement;
  let onSend: jest.Mock;
  let root: Root;

  const field = () => container.querySelector('textarea')!;
  const press = (init: KeyboardEventInit) =>
    act(async () => field().dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, cancelable: true, ...init})));
  const render = (userId = 2) =>
    act(async () => root.render(<Composer onSend={onSend} userId={userId} username="ada" />));
  const sendButton = () => container.querySelector<HTMLButtonElement>('button[aria-label="Send message"]')!;
  const write = (value: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(field(), value);
      field().dispatchEvent(new Event('input', {bubbles: true}));
    });

  beforeEach(() => {
    sessionStorage.clear();
    onSend = jest.fn();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it('sends what was written with Enter, without the space around it, and empties the field', async () => {
    await render();
    await write('  Hello there  ');
    await press({key: 'Enter'});

    expect(onSend.mock.calls).toEqual([['Hello there']]);
    expect(field().value).toBe('');
    expect(sessionStorage.getItem(DRAFT_KEY)).toBeNull();
  });

  it('starts a new line with Shift+Enter and does not send while a character is being composed', async () => {
    await render();
    await write('Hello');
    await press({key: 'Enter', shiftKey: true});
    await press({isComposing: true, key: 'Enter'});

    expect(onSend).not.toHaveBeenCalled();
    expect(field().value).toBe('Hello');
  });

  it('has nothing to send while only space is written', async () => {
    await render();
    expect(sendButton().disabled).toBe(true);

    await write('   ');
    await press({key: 'Enter'});

    expect(sendButton().disabled).toBe(true);
    expect(onSend).not.toHaveBeenCalled();
  });

  it('sends with the button', async () => {
    await render();
    await write('Hello');
    await act(async () => sendButton().click());

    expect(onSend.mock.calls).toEqual([['Hello']]);
  });

  it('keeps what was written for each conversation until it is sent', async () => {
    sessionStorage.setItem(DRAFT_KEY, 'Half a thought');
    await render();
    expect(field().value).toBe('Half a thought');

    await write('Half a thought, finished');
    expect(sessionStorage.getItem(DRAFT_KEY)).toBe('Half a thought, finished');
    expect(sessionStorage.getItem('directMessageDraft:1:3')).toBeNull();
  });

  it('tells the other member that this one is typing, not that the field was emptied', async () => {
    await render();
    await write('H');
    expect(sendTyping).toHaveBeenCalledTimes(1);
    expect(sendTyping).toHaveBeenCalledWith(2);

    await write('');
    await write('Hi');
    await press({key: 'Enter'});
    expect(sendTyping).toHaveBeenCalledTimes(2);
  });

  it('sends a private note without broadcasting typing or offering transfers', async () => {
    await render(1);
    expect(field()).toHaveAttribute('placeholder', 'Write a note to yourself');
    expect(container.querySelector('[aria-label="Send coins"]')).toBeNull();
    await write('New idea');
    expect(sessionStorage.getItem('directMessageDraft:1:1')).toBe('New idea');
    await press({key: 'Enter'});

    expect(sendTyping).not.toHaveBeenCalled();
    expect(onSend.mock.calls).toEqual([['New idea']]);
    expect(sessionStorage.getItem('directMessageDraft:1:1')).toBeNull();
  });

  it('keeps room drafts separate from direct messages and never broadcasts DM typing to the room id', async () => {
    sessionStorage.setItem(DRAFT_KEY, 'Private');
    await act(async () => root.render(<Composer onSend={onSend} roomId={2} username="#games" />));
    expect(field()).toHaveValue('');
    expect(field()).toHaveAttribute('placeholder', 'Message #games');
    expect(container.querySelector('[aria-label="Send coins"]')).toBeNull();

    await write('Game time');
    expect(sessionStorage.getItem('roomDraft:1:2')).toBe('Game time');
    await press({key: 'Enter'});
    expect(sendTyping).not.toHaveBeenCalled();
    expect(onSend.mock.calls).toEqual([['Game time']]);
    expect(sessionStorage.getItem(DRAFT_KEY)).toBe('Private');
  });

  it('counts down what is left near the limit and never takes more', async () => {
    await render();
    await write('a'.repeat(MESSAGE_MAX_LENGTH - 201));
    expect(container).not.toHaveTextContent('left');

    await write('a'.repeat(MESSAGE_MAX_LENGTH - 12));
    expect(container).toHaveTextContent('12 left');

    await write('a'.repeat(MESSAGE_MAX_LENGTH + 50));
    expect(container).toHaveTextContent('0 left');
    expect(field().value).toHaveLength(MESSAGE_MAX_LENGTH);
  });
});
