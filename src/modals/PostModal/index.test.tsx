import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {useDispatch, useSelector} from 'react-redux';

import {createPostImage} from 'api/postImages';
import {searchUsers} from 'api/userSearch';
import {createPost, updatePost} from 'dispatchers/posts';
import {Post} from 'types';

import PostModal from '.';

jest.mock('axios', () => ({}));
jest.mock('api/postImages', () => ({createPostImage: jest.fn()}));
jest.mock('api/userSearch', () => ({searchUsers: jest.fn()}));
jest.mock('dispatchers/posts', () => ({createPost: jest.fn(), updatePost: jest.fn()}));
jest.mock('react-redux', () => ({useDispatch: jest.fn(), useSelector: jest.fn()}));
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn(), displayToast: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const post = {
  content: 'Old text',
  id: 12,
  images: [{id: 1, image: '/media/1.png'}],
  mentioned_users: [],
} as unknown as Post;

let close: jest.Mock;
let container: HTMLDivElement;
let modalRoot: HTMLDivElement;
let root: Root;

const makeFile = (name: string, type = 'image/png') => new File(['content'], name, {type});

const dialog = () => modalRoot.querySelector('[role="dialog"]') as HTMLElement;

const discardQuestion = () => modalRoot.querySelector('[role="alertdialog"]');

const submitButton = () => modalRoot.querySelector('button[type="submit"]') as HTMLButtonElement;

const textarea = () => modalRoot.querySelector('textarea') as HTMLTextAreaElement;

const buttonWithText = (text: string) =>
  Array.from(modalRoot.querySelectorAll('button')).find((element) => element.textContent === text) as HTMLElement;

const click = async (element: HTMLElement) => {
  await act(async () => {
    element.click();
  });
};

const pickFiles = async (files: File[]) => {
  const input = modalRoot.querySelector('input[type="file"]') as HTMLInputElement;
  Object.defineProperty(input, 'files', {configurable: true, value: files});
  await act(async () => {
    input.dispatchEvent(new Event('change', {bubbles: true}));
  });
};

const pressKey = async (target: EventTarget, init: KeyboardEventInit) => {
  await act(async () => {
    target.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, cancelable: true, ...init}));
  });
};

const render = async (postToEdit?: Post) => {
  await act(async () => root.render(<PostModal close={close} post={postToEdit} />));
};

const type = async (text: string) => {
  const setValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;
  await act(async () => {
    setValue.call(textarea(), text);
    textarea().dispatchEvent(new Event('input', {bubbles: true}));
  });
};

beforeEach(() => {
  let objectUrlCount = 0;
  URL.createObjectURL = jest.fn(() => {
    objectUrlCount += 1;
    return `blob:${objectUrlCount}`;
  });
  URL.revokeObjectURL = jest.fn();
  close = jest.fn();
  container = document.createElement('div');
  modalRoot = document.createElement('div');
  modalRoot.id = 'modal-root';
  document.body.append(container, modalRoot);
  root = createRoot(container);
  (createPost as jest.Mock).mockImplementation((data) => ({data, type: 'createPost'}));
  (updatePost as jest.Mock).mockImplementation((id, data) => ({data, id, type: 'updatePost'}));
  (searchUsers as jest.Mock).mockResolvedValue([]);
  (useDispatch as unknown as jest.Mock).mockReturnValue(jest.fn(async () => undefined));
  (useSelector as unknown as jest.Mock).mockImplementation((selector) =>
    selector({self: {avatar: null, id: 1, username: 'bucky'}}),
  );
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  modalRoot.remove();
});

describe('PostModal', () => {
  it('starts in the text with nothing to post yet', async () => {
    await render();

    expect(dialog()).toHaveTextContent('New post');
    expect(dialog()).toHaveTextContent('bucky');
    expect(document.activeElement).toBe(textarea());
    expect(submitButton()).toHaveTextContent('Post');
    expect(submitButton()).toBeDisabled();
  });

  it('posts what was written', async () => {
    await render();
    await type('   ');
    expect(submitButton()).toBeDisabled();

    await type('Hello there');
    expect(submitButton()).toBeEnabled();
    await click(submitButton());

    expect(createPost).toHaveBeenCalledWith({content: 'Hello there', image_ids: []});
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('posts images without any text', async () => {
    (createPostImage as jest.Mock).mockResolvedValueOnce({id: 7, image: '/media/7.png'});
    await render();
    await pickFiles([makeFile('photo.png'), makeFile('notes.txt', 'text/plain')]);

    expect(dialog().querySelectorAll('img[alt^="Image"]')).toHaveLength(1);
    expect(dialog()).toHaveTextContent('1 of 10 images');
    await click(submitButton());

    expect(createPost).toHaveBeenCalledWith({content: '', image_ids: [7]});
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('keeps the form open when an image cannot be uploaded', async () => {
    (createPostImage as jest.Mock).mockRejectedValueOnce(new Error('Network Error'));
    await render();
    await pickFiles([makeFile('photo.png')]);
    await click(submitButton());

    expect(createPost).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
    expect(dialog().querySelectorAll('[title="This image could not be uploaded"]')).toHaveLength(1);
  });

  it('posts with the keyboard, but not an empty post', async () => {
    await render();
    await pressKey(textarea(), {key: 'Enter', metaKey: true});
    expect(createPost).not.toHaveBeenCalled();

    await type('Shortcut');
    await pressKey(textarea(), {ctrlKey: true, key: 'Enter'});

    expect(createPost).toHaveBeenCalledWith({content: 'Shortcut', image_ids: []});
  });

  it('adds pasted images and leaves pasted text alone', async () => {
    await render();
    const pasteText = Object.assign(new Event('paste', {bubbles: true, cancelable: true}), {
      clipboardData: {files: []},
    });
    const pasteImage = Object.assign(new Event('paste', {bubbles: true, cancelable: true}), {
      clipboardData: {files: [makeFile('screenshot.png')]},
    });

    await act(async () => {
      textarea().dispatchEvent(pasteText);
      textarea().dispatchEvent(pasteImage);
    });

    expect(pasteText.defaultPrevented).toBe(false);
    expect(pasteImage.defaultPrevented).toBe(true);
    expect(dialog().querySelectorAll('img[alt^="Image"]')).toHaveLength(1);
  });

  it('adds images dropped anywhere on the page', async () => {
    await render();
    const dragEvent = (name: string, files: File[] = []) =>
      Object.assign(new Event(name, {bubbles: true, cancelable: true}), {dataTransfer: {files, types: ['Files']}});

    await act(async () => {
      window.dispatchEvent(dragEvent('dragenter'));
    });
    expect(dialog()).toHaveTextContent('Drop images to add them');

    const drop = dragEvent('drop', [makeFile('photo.png')]);
    await act(async () => {
      window.dispatchEvent(drop);
    });

    expect(drop.defaultPrevented).toBe(true);
    expect(dialog()).not.toHaveTextContent('Drop images to add them');
    expect(dialog().querySelectorAll('img[alt^="Image"]')).toHaveLength(1);
  });

  it('closes at once when nothing was written', async () => {
    await render();
    await pressKey(document.body, {key: 'Escape'});

    expect(discardQuestion()).toBeNull();
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('asks before it throws a post away', async () => {
    await render();
    await type('A long thought');
    await pressKey(document.body, {key: 'Escape'});

    expect(discardQuestion()).toHaveTextContent('Discard this post?');
    expect(document.activeElement).toHaveTextContent('Keep editing');
    expect(close).not.toHaveBeenCalled();

    // Escape again keeps the post
    await pressKey(document.body, {key: 'Escape'});
    expect(discardQuestion()).toBeNull();
    expect(document.activeElement).toBe(textarea());
    expect(textarea().value).toBe('A long thought');

    await click(modalRoot.querySelector('button[aria-label="Close"]') as HTMLElement);
    await click(buttonWithText('Discard'));
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('closes once when a post is discarded while it is being sent', async () => {
    let finishRequest: () => void = () => undefined;
    (useDispatch as unknown as jest.Mock).mockReturnValue(
      jest.fn(
        () =>
          new Promise<void>((resolve) => {
            finishRequest = resolve;
          }),
      ),
    );
    await render();
    await type('On its way');
    await click(submitButton());
    expect(textarea()).toHaveAttribute('readonly');

    await pressKey(document.body, {key: 'Escape'});
    await click(buttonWithText('Discard'));
    expect(close).toHaveBeenCalledTimes(1);

    await act(async () => finishRequest());
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('opens a post with its text and images, and saves only once something changed', async () => {
    await render(post);

    expect(dialog()).toHaveTextContent('Edit post');
    expect(textarea().value).toBe('Old text');
    expect(dialog().querySelectorAll('img[alt^="Image"]')).toHaveLength(1);
    expect(submitButton()).toHaveTextContent('Save');
    expect(submitButton()).toBeDisabled();

    await type('New text');
    expect(submitButton()).toBeEnabled();
    await click(submitButton());

    // The images were not touched, so they are not sent
    expect(updatePost).toHaveBeenCalledWith(12, {content: 'New text'});
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('saves a post that keeps only its images', async () => {
    await render(post);
    await type('');
    expect(submitButton()).toBeEnabled();

    await click(modalRoot.querySelector('button[aria-label="Remove image 1"]') as HTMLElement);
    expect(submitButton()).toBeDisabled();
  });

  it('asks before it throws the changes to a post away', async () => {
    await render(post);
    await pressKey(document.body, {key: 'Escape'});
    expect(close).toHaveBeenCalledTimes(1);

    await type('Changed');
    await pressKey(document.body, {key: 'Escape'});
    expect(discardQuestion()).toHaveTextContent('Discard your changes?');
    expect(close).toHaveBeenCalledTimes(1);
  });
});
