import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {createRoomImage} from 'api/rooms';
import {getAllUserWallets} from 'dispatchers/wallets';
import {MESSAGE_MAX_LENGTH, sendTyping} from 'utils/directMessages';

import Composer from './index';

const mockDispatch = jest.fn();
const mockWallets = {
  4: {balance: 10, currency: {id: 11, logo: 'eye.png', ticker: 'EYE'}, id: 4},
  5: {balance: 50, currency: {id: 22, logo: 'tnb.png', ticker: 'TNB'}, id: 5},
};

jest.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
  useSelector: (selector: (state: object) => unknown) =>
    selector({manager: {activeWallet: mockWallets[5]}, self: {id: 1}, wallets: {wallets: mockWallets}}),
}));
jest.mock('api/postImages', () => ({createPostImage: jest.fn()}));
jest.mock('api/rooms', () => ({createRoomImage: jest.fn()}));
jest.mock('components/EmojiPicker', () => () => null);
jest.mock('dispatchers/wallets', () => ({getAllUserWallets: jest.fn()}));
jest.mock('hooks', () => ({useIsMobile: () => false}));
jest.mock('utils/directMessages', () => ({...jest.requireActual('utils/directMessages'), sendTyping: jest.fn()}));
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn()}));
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

  const pick = async (files: File[]) => {
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', {configurable: true, value: files});
    await act(async () => input.dispatchEvent(new Event('change', {bubbles: true})));
  };
  const renderRoom = () => act(async () => root.render(<Composer onSend={onSend} roomId={7} username="#games" />));

  beforeEach(() => {
    jest.mocked(createRoomImage).mockReset();
    URL.createObjectURL = jest.fn(() => 'blob:1');
    URL.revokeObjectURL = jest.fn();
    sessionStorage.clear();
    onSend = jest.fn();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    delete (window as {matchMedia?: unknown}).matchMedia;
  });

  it('starts a new line with Enter on a phone, where only the button sends', async () => {
    window.matchMedia = jest.fn().mockReturnValue({matches: true});
    await render();
    await write('Hello');
    await press({key: 'Enter'});

    expect(onSend).not.toHaveBeenCalled();
    expect(field().value).toBe('Hello');

    await act(async () => sendButton().click());
    expect(onSend.mock.calls).toEqual([['Hello']]);
  });

  it('takes images for a channel or a group, and none for a direct message', async () => {
    await render();
    expect(container.querySelector('button[aria-label="Add images"]')).toBeNull();
    expect(container.querySelector('input[type="file"]')).toBeNull();

    await renderRoom();
    expect(container.querySelector('button[aria-label="Add images"]')).toBeEnabled();
    expect(container.querySelector('button[aria-label="Send coins"]')).toBeNull();
  });

  it('uploads the picked images to the room, then sends them with what was written', async () => {
    const stored = {height: 4, id: 31, image: '/chat/31.jpg', width: 8};
    jest.mocked(createRoomImage).mockResolvedValueOnce(stored);
    const file = new File(['content'], 'photo.png', {type: 'image/png'});
    await renderRoom();
    await write('Look');
    await pick([file]);
    expect(container.querySelectorAll('img[alt^="Image"]')).toHaveLength(1);

    await act(async () => sendButton().click());

    expect(createRoomImage).toHaveBeenCalledWith(7, file, expect.any(AbortSignal));
    expect(onSend.mock.calls).toEqual([['Look', undefined, [stored]]]);
    expect(container.querySelectorAll('img[alt^="Image"]')).toHaveLength(0);
    expect(field().value).toBe('');
  });

  it('sends images on their own, and nothing when one could not be uploaded', async () => {
    jest.mocked(createRoomImage).mockRejectedValueOnce(new Error('Network Error'));
    jest.mocked(createRoomImage).mockResolvedValueOnce({id: 32, image: '/chat/32.jpg'});
    await renderRoom();
    expect(sendButton()).toBeDisabled();
    await pick([new File(['content'], 'photo.png', {type: 'image/png'})]);
    expect(sendButton()).toBeEnabled();

    await act(async () => sendButton().click());
    expect(onSend).not.toHaveBeenCalled();
    expect(container.querySelectorAll('img[alt^="Image"]')).toHaveLength(1);

    await act(async () => sendButton().click());
    expect(onSend.mock.calls).toEqual([['', undefined, [{id: 32, image: '/chat/32.jpg'}]]]);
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

  describe('sending coins', () => {
    let modal: HTMLDivElement;

    const confirm = () =>
      Array.from(modal.querySelectorAll('button')).find((button) => button.textContent === 'Send coins')!;
    const open = () =>
      act(async () => container.querySelector<HTMLButtonElement>('button[aria-label="Send coins"]')!.click());
    const setAmount = (amount: string) =>
      act(async () => {
        const input = modal.querySelector('input')!;
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, amount);
        input.dispatchEvent(new Event('input', {bubbles: true}));
      });

    beforeEach(() => {
      mockDispatch.mockResolvedValue(Object.values(mockWallets));
      modal = document.createElement('div');
      modal.id = 'modal-root';
      document.body.appendChild(modal);
    });

    afterEach(() => modal.remove());

    it('uses the draft as a note and sends only upon confirmation of the chosen amount, currency and recipient', async () => {
      await render();
      await write('  Thanks!  ');
      expect(getAllUserWallets).not.toHaveBeenCalled();
      await open();
      expect(getAllUserWallets).toHaveBeenCalled();
      expect(modal.querySelector('[role="dialog"]')).toHaveClass('ph-no-capture');
      expect(modal.querySelector('input')!.closest('[data-private]')).not.toBeNull();
      expect(modal.querySelector('textarea')).toHaveValue('  Thanks!  ');
      const picker = modal.querySelector('select')!;
      expect(picker).toHaveValue('5');
      expect(picker).toHaveTextContent('TNB · 50 available');
      await setAmount('10');
      await act(async () => {
        picker.value = '4';
        picker.dispatchEvent(new Event('change', {bubbles: true}));
        modal.querySelector('input')!.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key: 'Enter'}));
      });
      expect(modal).toHaveTextContent('Send 10 EYE to @ada?');
      expect(onSend).not.toHaveBeenCalled();
      await act(async () => confirm().click());
      expect(onSend.mock.calls).toEqual([['Thanks!', {amount: 10, currency: mockWallets[4].currency}]]);
      expect(modal).toBeEmptyDOMElement();
      expect(field()).toHaveValue('');
      expect(sessionStorage.getItem(DRAFT_KEY)).toBeNull();
    });

    it('allows sending coins without a note', async () => {
      await render();
      await open();
      await setAmount('5');
      await act(async () => confirm().click());
      expect(onSend.mock.calls).toEqual([['', {amount: 5, currency: mockWallets[5].currency}]]);
    });

    it('rejects invalid amounts and preserves the draft when cancelled', async () => {
      await render();
      await write('Unfinished');
      await open();
      expect(confirm()).toBeDisabled();
      for (const amount of ['0', '-2', '1.2', '1e1', '9007199254740992', '51']) {
        // eslint-disable-next-line no-await-in-loop
        await setAmount(amount);
        expect(confirm()).toBeDisabled();
      }
      expect(modal).toHaveTextContent('Insufficient funds.');
      await act(async () => modal.querySelector<HTMLButtonElement>('button[aria-label="Close"]')!.click());
      expect(onSend).not.toHaveBeenCalled();
      expect(field()).toHaveValue('Unfinished');
    });

    it('does not offer a transfer if wallet loading fails', async () => {
      mockDispatch.mockRejectedValueOnce(new Error('offline'));
      await render();
      await open();
      expect(modal).toHaveTextContent('Could not load your wallets');
      expect(confirm()).toBeDisabled();
    });

    it('does not use cached balances when the wallet list is empty', async () => {
      mockDispatch.mockResolvedValueOnce([]);
      await render();
      await open();
      expect(modal).toHaveTextContent('You need a wallet with a positive balance');
      expect(confirm()).toBeDisabled();
    });
  });
});
