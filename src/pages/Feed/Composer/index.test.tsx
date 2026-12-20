import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {useDispatch, useSelector} from 'react-redux';

import {createPostImage} from 'api/postImages';
import {searchUsers} from 'api/userSearch';
import {createPost, sendPost} from 'dispatchers/posts';
import {sendFeedTyping} from 'utils/directMessages';
import {displayErrorToast} from 'utils/toasts';

import Composer from '.';

jest.mock('axios', () => ({}));
jest.mock('api/postImages', () => ({createPostImage: jest.fn()}));
jest.mock('api/userSearch', () => ({searchUsers: jest.fn()}));
jest.mock('dispatchers/posts', () => ({createPost: jest.fn(), sendPost: jest.fn()}));
jest.mock('react-redux', () => ({useDispatch: jest.fn(), useSelector: jest.fn()}));
jest.mock('utils/directMessages', () => ({sendFeedTyping: jest.fn()}));
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let dispatch: jest.Mock;
let onSent: jest.Mock;
let root: Root;

const field = () => container.querySelector('textarea')!;
const sendButton = () => container.querySelector('button[type="submit"]') as HTMLButtonElement;

const pressEnter = async (options: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', {bubbles: true, cancelable: true, key: 'Enter', ...options});
  await act(async () => {
    field().dispatchEvent(event);
  });
  return event;
};

const pasteImage = async () => {
  const paste = Object.assign(new Event('paste', {bubbles: true, cancelable: true}), {
    clipboardData: {files: [new File(['image'], 'photo.png', {type: 'image/png'})]},
  });
  await act(async () => {
    field().dispatchEvent(paste);
  });
  return paste;
};

const type = async (value: string) => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(field(), value);
    field().dispatchEvent(new Event('input', {bubbles: true}));
  });
};

beforeEach(async () => {
  URL.createObjectURL = jest.fn(() => 'blob:preview');
  URL.revokeObjectURL = jest.fn();
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  dispatch = jest.fn().mockResolvedValue(undefined);
  onSent = jest.fn();
  sessionStorage.clear();
  jest.mocked(sendFeedTyping).mockClear();
  (useDispatch as unknown as jest.Mock).mockReturnValue(dispatch);
  (useSelector as unknown as jest.Mock).mockImplementation((selector) => selector({self: {id: 5}}));
  (searchUsers as jest.Mock).mockResolvedValue([]);
  await act(async () => root.render(<Composer onSent={onSent} />));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
});

describe('Feed composer', () => {
  it('sends with Enter, leaving Shift+Enter and input method composition alone', async () => {
    await type('  ');
    await pressEnter();
    expect(sendButton()).toBeDisabled();
    await type('Hi');
    expect((await pressEnter({shiftKey: true})).defaultPrevented).toBe(false);
    expect((await pressEnter({isComposing: true})).defaultPrevented).toBe(false);
    expect(sendPost).not.toHaveBeenCalled();

    await type('Hi\nthere');
    expect((await pressEnter()).defaultPrevented).toBe(true);
    expect(sendPost).toHaveBeenCalledWith('Hi\nthere');
    expect(onSent).toHaveBeenCalledTimes(1);
    expect(field()).toHaveValue('');
    expect(field()).toHaveFocus();
  });

  it('lets Enter choose a mention before it can send the post', async () => {
    jest.useFakeTimers();
    (searchUsers as jest.Mock).mockResolvedValue([{avatar: null, id: 7, username: 'bucky'}]);
    await type('Hello @bu');
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    await pressEnter();
    expect(sendPost).not.toHaveBeenCalled();
    expect(field()).toHaveValue('Hello @bucky ');
    await pressEnter();
    expect(sendPost).toHaveBeenCalledWith('Hello @bucky ');
  });

  it('is ready for the next post while the last one is still on its way', async () => {
    dispatch.mockReturnValue(new Promise(() => {}));
    await type('One');
    await pressEnter();
    await type('Two');
    await pressEnter();
    expect(jest.mocked(sendPost).mock.calls).toEqual([['One'], ['Two']]);
    expect(onSent).toHaveBeenCalledTimes(2);
    expect(field()).toHaveValue('');
  });

  it('remembers an unfinished post for its author until it is sent', async () => {
    const reopen = async (userId: number) => {
      await act(async () => root.render(null));
      (useSelector as unknown as jest.Mock).mockImplementation((selector) => selector({self: {id: userId}}));
      await act(async () => root.render(<Composer onSent={onSent} />));
    };
    await type('Not done yet');
    await reopen(6);
    expect(field()).toHaveValue('');
    await reopen(5);
    expect(field()).toHaveValue('Not done yet');
    await pressEnter();
    await reopen(5);
    expect(field()).toHaveValue('');
  });

  it('blocks duplicate sends while a post with an image is in flight', async () => {
    (createPostImage as jest.Mock).mockResolvedValue({id: 42});
    let finish!: () => void;
    dispatch.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
    );
    await type('One post');
    await pasteImage();
    await pressEnter();
    expect(field()).toHaveAttribute('readonly');
    expect(sendButton()).toBeDisabled();
    await pressEnter();
    expect(createPost).toHaveBeenCalledTimes(1);
    expect(onSent).not.toHaveBeenCalled();
    const anotherField = document.createElement('input');
    container.append(anotherField);
    anotherField.focus();
    await act(async () => finish());
    expect(onSent).toHaveBeenCalledTimes(1);
    expect(anotherField).toHaveFocus();
  });

  it('forgets the draft of a post with an image that is published after its author left', async () => {
    (createPostImage as jest.Mock).mockResolvedValue({id: 42});
    const leaveWhileSending = async (nextDraft: string) => {
      let finish!: () => void;
      dispatch.mockReturnValueOnce(
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
      );
      await act(async () => root.render(<Composer onSent={onSent} />));
      await type('Published');
      await pasteImage();
      await pressEnter();
      await act(async () => root.render(null));
      if (nextDraft) sessionStorage.setItem('feedDraft:5', nextDraft);
      await act(async () => finish());
      return sessionStorage.getItem('feedDraft:5') ?? '';
    };
    expect(await leaveWhileSending('')).toBe('');
    expect(await leaveWhileSending('Something else')).toBe('Something else');
    expect(onSent).not.toHaveBeenCalled();
  });

  it('tells the channel that its member is writing, but not that they cleared the field', async () => {
    await type('Hel');
    expect(sendFeedTyping).toHaveBeenCalledTimes(1);
    await type('  ');
    expect(sendFeedTyping).toHaveBeenCalledTimes(1);
  });

  it('shows where images land while they are held over the field', async () => {
    const drag = (name: string, dataTransfer: object) =>
      act(async () => {
        field().dispatchEvent(Object.assign(new Event(name, {bubbles: true, cancelable: true}), {dataTransfer}));
      });

    await drag('dragover', {types: ['text/plain']});
    expect(container).not.toHaveTextContent('Drop images');
    await drag('dragover', {types: ['Files']});
    expect(container).toHaveTextContent('Drop images to add them to your post');
    await drag('drop', {files: []});
    expect(container).not.toHaveTextContent('Drop images');
  });

  it('keeps a dropped image when its upload fails', async () => {
    (createPostImage as jest.Mock).mockRejectedValueOnce(new Error('Network error'));
    const drop = Object.assign(new Event('drop', {bubbles: true, cancelable: true}), {
      dataTransfer: {files: [new File(['image'], 'photo.png', {type: 'image/png'})]},
    });
    await act(async () => {
      field().dispatchEvent(drop);
    });
    expect(drop.defaultPrevented).toBe(true);
    await act(async () => sendButton().click());
    expect(container.querySelector('[title="This image could not be uploaded"]')).toBeInTheDocument();
    expect(sendButton()).toBeEnabled();
    expect(createPost).not.toHaveBeenCalled();
    expect(onSent).not.toHaveBeenCalled();
  });

  it('keeps a failed draft for retry and reuses a previously uploaded image', async () => {
    (createPostImage as jest.Mock).mockResolvedValue({id: 42});
    dispatch.mockRejectedValueOnce(new Error('Network error'));
    await type('Photo');
    expect((await pasteImage()).defaultPrevented).toBe(true);
    await act(async () => sendButton().click());
    expect(displayErrorToast).toHaveBeenCalledWith('Error creating post');
    expect(onSent).not.toHaveBeenCalled();
    expect(field()).toHaveValue('Photo');
    expect(container.querySelector('[alt="Image 1"]')).toBeInTheDocument();

    await type('');
    await act(async () => sendButton().click());
    expect(createPostImage).toHaveBeenCalledTimes(1);
    expect(createPost).toHaveBeenLastCalledWith({content: '', image_ids: [42]});
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview');
    expect(sendButton()).toBeDisabled();
    expect(onSent).toHaveBeenCalledTimes(1);
  });
});
