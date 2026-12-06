import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getTribesMessages} from 'api/tribes';
import {Tribe, TribesAction, TribesMessage, TribesMessageImage, TribesState} from 'types/tribes';

import {NoticeContext} from '../notices';

import {forgetDrafts} from './drafts';
import Messages from './index';

jest.mock('api/tribes', () => ({getTribesMessages: jest.fn()}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const line = (id: number, extra: Partial<TribesMessage> = {}): TribesMessage => ({
  created_at: '2026-11-26T12:00:00Z',
  from_tribe_id: 1,
  id,
  text: `Line ${id}`,
  to_tribe_id: 1,
  user_id: 7,
  username: 'maya',
  ...extra,
});
const pinnedAt = (at: string) => ({at, user_id: 8, username: 'alex'});
const picture = (id: number): TribesMessageImage => ({height: 600, id, image: `/media/${id}.jpg`, width: 800});
const team = (id: number, name: string): Tribe =>
  ({id, name, members: [{id: id === 1 ? 7 : 8, username: id === 1 ? 'maya' : 'alex'}]}) as Tribe;
const makeState = (extra: Partial<TribesState> = {}): TribesState =>
  ({
    catalog: {message_images: 3, pinned_messages: 10, reactions: ['👍']},
    messages: [line(1), line(2, {user_id: 9, username: 'sam'}), line(3)],
    pinned_messages: [],
    tournament: {id: 1, status: 'active', ends_at: '2026-12-01T12:00:00Z'},
    tribes: [team(1, 'Iron Wolves'), team(2, 'Golden Owls')],
    viewer: {id: 7, tribe_id: 1},
    ...extra,
  }) as TribesState;
const file = (name: string, type = 'image/jpeg', size = 1024) => {
  const made = new File(['x'], name, {type});
  Object.defineProperty(made, 'size', {value: size});
  return made;
};

let container: HTMLDivElement;
let modalRoot: HTMLDivElement;
let root: Root;
const alert = jest.fn<void, [string]>();
const upload = jest.fn<Promise<TribesMessageImage>, [File, AbortSignal?]>();

const render = async (state: TribesState, perform: TribesAction = jest.fn().mockResolvedValue(true)) =>
  act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <NoticeContext.Provider value={alert}>
          <Messages
            act={perform}
            busy={false}
            canPlay
            now={new Date('2026-11-26T12:00:00Z').getTime()}
            state={state}
            tribe={state.tribes.find((tribe) => tribe.id === state.viewer?.tribe_id)}
            uploadMessageImage={upload}
          />
        </NoticeContext.Provider>
      </MemoryRouter>,
    ),
  );
const article = (id: number) => container.querySelector<HTMLElement>(`[data-message="${id}"]`)!;
const attachments = () => container.querySelector('[aria-label="Pictures of your message"]');
const bar = () => container.querySelector<HTMLButtonElement>('button[data-pins]');
const button = (scope: Element, name: string) =>
  Array.from(scope.querySelectorAll('button')).find(
    (candidate) => candidate.getAttribute('aria-label') === name || candidate.textContent?.trim() === name,
  );
const composer = () => container.querySelector<HTMLTextAreaElement>('textarea[name="text"]')!;
const list = () => container.querySelector('[aria-label="Pinned messages"]');
const press = async (scope: Element, name: string) => act(async () => button(scope, name)!.click());
const pick = async (...files: File[]) =>
  act(async () => {
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', {configurable: true, value: files});
    input.dispatchEvent(new Event('change', {bubbles: true}));
  });
const send = async () =>
  act(async () => composer().form!.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true})));
const write = async (field: HTMLTextAreaElement, text: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(field, text);
    field.dispatchEvent(new Event('input', {bubbles: true}));
  });

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(getTribesMessages).mockResolvedValue({results: [], next_before: null});
  let made = 0;
  Object.assign(URL, {
    createObjectURL: jest.fn(() => {
      made += 1;
      return `blob:picture-${made}`;
    }),
    revokeObjectURL: jest.fn(),
  });
  container = document.createElement('div');
  modalRoot = document.createElement('div');
  modalRoot.id = 'modal-root';
  document.body.append(container, modalRoot);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  modalRoot.remove();
  forgetDrafts();
});

describe('pinned messages', () => {
  it('offers a pin on every message, and none where the server keeps no pins', async () => {
    await render(makeState());
    expect(container.querySelectorAll('button[aria-label="Pin message"]')).toHaveLength(3);
    expect(bar()).toBeNull();
    expect(container).toHaveTextContent('to react or pin it');

    await render(makeState({catalog: {reactions: ['👍']} as TribesState['catalog']}));
    expect(container.querySelectorAll('button[aria-label="Pin message"]')).toHaveLength(0);
    expect(container).not.toHaveTextContent('or pin it');
  });

  it('pins a message of anyone in the conversation and takes the pin off again', async () => {
    const perform = jest.fn().mockResolvedValue(true);
    await render(makeState(), perform);
    await press(article(2), 'Pin message');
    expect(perform).toHaveBeenCalledWith('pin_message', {message_id: 2});

    const pinned = line(2, {pinned: pinnedAt('2026-11-26T13:00:00Z'), user_id: 9, username: 'sam'});
    await render(makeState({messages: [line(1), pinned, line(3)], pinned_messages: [pinned]}), perform);
    expect(article(2).querySelector('header')).toHaveTextContent('Pinned');
    expect(article(2).querySelector('[title="Pinned by alex"]')).not.toBeNull();
    expect(article(1).querySelector('header')).not.toHaveTextContent('Pinned');
    expect(button(article(2), 'Pin message')).toBeUndefined();
    await press(article(2), 'Unpin message');
    expect(perform).toHaveBeenLastCalledWith('unpin_message', {message_id: 2});
  });

  it('keeps the pins of the open conversation at its top, the latest pin first, and leads to each', async () => {
    const first = line(1, {pinned: pinnedAt('2026-11-26T13:00:00Z')});
    const second = line(2, {pinned: pinnedAt('2026-11-26T14:00:00Z'), text: '', images: [picture(5), picture(6)]});
    const letter = line(4, {from_tribe_id: 2, pinned: pinnedAt('2026-11-26T15:00:00Z'), text: 'A truce', user_id: 8});
    await render(makeState({messages: [first, second, line(3), letter], pinned_messages: [first, second, letter]}));

    expect(bar()).toHaveTextContent('2 pinned');
    expect(bar()).toHaveTextContent('maya: 2 pictures');
    expect(bar()).toHaveAttribute('aria-expanded', 'false');
    expect(list()).toBeNull();

    await act(async () => bar()!.click());
    expect(bar()).toHaveAttribute('aria-expanded', 'true');
    const items = Array.from(list()!.querySelectorAll('li'));
    expect(items.map((item) => item.querySelector('span')!.textContent)).toEqual(['2 pictures', 'Line 1']);
    expect(items[0]).toHaveTextContent('Pinned by alex');
    expect(items[0].querySelector('img')).toHaveAttribute('src', '/media/5.jpg');
    expect(list()).not.toHaveTextContent('A truce');

    await act(async () => items[1].querySelector('button')!.click());
    expect(list()).toBeNull();
    expect(article(1)).toHaveAttribute('data-highlighted', 'true');
    expect(article(2)).not.toHaveAttribute('data-highlighted');

    await press(container.querySelector('[aria-label="Conversations"]')!, 'Golden Owls');
    expect(bar()).toHaveTextContent('Pinned');
    expect(bar()).toHaveTextContent('maya: A truce');
  });

  it('takes a pin off from the list, and closes the list with Escape or a click elsewhere', async () => {
    const perform = jest.fn().mockResolvedValue(true);
    const pinned = line(2, {pinned: pinnedAt('2026-11-26T13:00:00Z')});
    await render(makeState({messages: [line(1), pinned], pinned_messages: [pinned]}), perform);
    await act(async () => bar()!.click());
    await press(list()!, 'Unpin the message from maya');
    expect(perform).toHaveBeenCalledWith('unpin_message', {message_id: 2});

    await act(async () =>
      list()!.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, cancelable: true, key: 'Escape'})),
    );
    expect(list()).toBeNull();
    expect(document.activeElement).toBe(bar());

    await act(async () => bar()!.click());
    await act(async () => article(1).dispatchEvent(new Event('pointerdown', {bubbles: true})));
    expect(list()).toBeNull();
  });

  it('pages back to a pinned message from before the pages read so far, and shows it as pinned', async () => {
    const messages = Array.from({length: 200}, (_, index) => line(301 + index));
    const old = line(42, {text: 'The founding pact'});
    jest
      .mocked(getTribesMessages)
      .mockResolvedValueOnce({results: [line(300), line(299)], next_before: 250})
      // This page was written before the pin, so it does not mention it
      .mockResolvedValueOnce({results: [old], next_before: null});
    await render(makeState({messages, pinned_messages: [{...old, pinned: pinnedAt('2026-11-26T13:00:00Z')}]}));
    expect(container.querySelector('[data-message="42"]')).toBeNull();
    expect(bar()).toHaveTextContent('maya: The founding pact');

    await act(async () => bar()!.click());
    await act(async () => list()!.querySelector('button')!.click());
    expect(jest.mocked(getTribesMessages).mock.calls.map(([, before]) => before)).toEqual([301, 250]);
    expect(article(42)).toHaveAttribute('data-highlighted', 'true');
    expect(article(42).querySelector('header')).toHaveTextContent('Pinned');
    expect(alert).not.toHaveBeenCalled();
  });

  it('takes the mark off an earlier message whose pin was taken off since its page was read', async () => {
    const messages = Array.from({length: 200}, (_, index) => line(301 + index));
    jest.mocked(getTribesMessages).mockResolvedValueOnce({
      results: [line(300, {pinned: pinnedAt('2026-11-26T13:00:00Z')})],
      next_before: null,
    });
    await render(makeState({messages}));
    await press(container, 'Load earlier correspondence');
    expect(article(300).querySelector('header')).not.toHaveTextContent('Pinned');
    expect(bar()).toBeNull();
  });

  it('leaves the pins of a finished tournament in place, with no way to change them', async () => {
    const pinned = line(2, {pinned: pinnedAt('2026-11-26T13:00:00Z')});
    const state = makeState({messages: [line(1), pinned], pinned_messages: [pinned]});
    state.tournament.status = 'finished';
    await render(state);
    expect(container.querySelectorAll('button[aria-label$="message"]')).toHaveLength(0);
    await act(async () => bar()!.click());
    expect(list()!.querySelectorAll('li')).toHaveLength(1);
    expect(list()!.querySelectorAll('button')).toHaveLength(1);
  });
});

describe('pictures', () => {
  it('shows the pictures of a message with their room kept, and opens them at full size', async () => {
    const images = [1, 2, 3, 4, 5].map(picture);
    await render(makeState({messages: [line(1, {images}), line(2, {images: [picture(9)], text: ''})]}));
    const tiles = Array.from(article(1).querySelectorAll<HTMLButtonElement>('button[aria-label^="View picture"]'));
    expect(tiles).toHaveLength(4);
    expect(tiles[1]).toHaveAttribute('aria-label', 'View picture 2 of 5 from maya');
    expect(tiles[3]).toHaveTextContent('+1');
    expect(tiles[0].querySelector('img')).toHaveAttribute('src', '/media/1.jpg');

    // A message of pictures alone has no empty line of words, and its preview says what was sent
    expect(article(2).querySelector('p')).toBeNull();
    expect(container.querySelector('[aria-label="Conversations"]')).toHaveTextContent('maya sent a picture');

    await act(async () => tiles[3].click());
    expect(modalRoot.querySelector('img')).toHaveAttribute('src', '/media/4.jpg');
    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}));
    });
    expect(modalRoot.querySelector('img')).toBeNull();
  });

  it('leaves the pictures out of a deleted message', async () => {
    await render(
      makeState({messages: [line(1, {deleted_at: '2026-11-26T13:00:00Z', images: [picture(1)], text: ''})]}),
    );
    expect(article(1).querySelector('button[aria-label^="View picture"]')).toBeNull();
    expect(article(1)).toHaveTextContent('You deleted this message.');
  });

  it('uploads the pictures of a message one at a time and sends their ids in the order shown', async () => {
    const perform = jest.fn().mockResolvedValue(true);
    upload.mockResolvedValueOnce(picture(11)).mockResolvedValueOnce(picture(12));
    await render(makeState(), perform);
    expect(attachments()).toBeNull();
    const [first, second] = [file('camp.jpg'), file('map.png', 'image/png')];
    await pick(first, second);
    expect(attachments()!.querySelectorAll('img')).toHaveLength(2);
    expect(attachments()).toHaveTextContent('2 of 3 pictures');
    // A message of pictures alone needs no words
    expect(composer()).not.toBeRequired();

    await send();
    expect(upload.mock.calls.map(([sent]) => sent)).toEqual([first, second]);
    expect(perform).toHaveBeenCalledWith('message', {image_ids: [11, 12], text: '', to_tribe_id: 1});
    expect(attachments()).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2);
    expect(composer()).toBeRequired();
  });

  it('keeps the message when a picture is refused, and does not upload a stored picture twice', async () => {
    const perform = jest.fn().mockResolvedValue(true);
    upload.mockResolvedValueOnce(picture(11)).mockRejectedValueOnce(new Error('Choose a JPEG, PNG, or WebP image.'));
    await render(makeState(), perform);
    await write(composer(), 'Our camp');
    await pick(file('camp.jpg'), file('broken.jpg'));
    await send();
    expect(alert).toHaveBeenCalledWith('Picture 2 was not sent. Choose a JPEG, PNG, or WebP image.');
    expect(perform).not.toHaveBeenCalled();
    expect(composer()).toHaveValue('Our camp');
    expect(attachments()!.querySelectorAll('img')).toHaveLength(2);

    upload.mockResolvedValueOnce(picture(12));
    await send();
    expect(upload).toHaveBeenCalledTimes(3);
    expect(perform).toHaveBeenCalledWith('message', {image_ids: [11, 12], text: 'Our camp', to_tribe_id: 1});
    expect(composer()).toHaveValue('');
    expect(attachments()).toBeNull();
  });

  it('keeps the words and the pictures when the message itself is refused', async () => {
    const perform = jest.fn().mockResolvedValue(false);
    upload.mockResolvedValueOnce(picture(11));
    await render(makeState(), perform);
    await write(composer(), 'Our camp');
    await pick(file('camp.jpg'));
    await send();
    expect(perform).toHaveBeenCalledTimes(1);
    expect(composer()).toHaveValue('Our camp');
    expect(attachments()!.querySelectorAll('img')).toHaveLength(1);
  });

  it('turns away what is not a picture, what is too large and what is over the limit', async () => {
    await render(makeState());
    await pick(file('notes.txt', 'text/plain'));
    expect(alert).toHaveBeenLastCalledWith('Pictures can be JPEG, PNG or WebP files.');
    await pick(file('huge.jpg', 'image/jpeg', 11 * 1024 * 1024));
    expect(alert).toHaveBeenLastCalledWith('A picture can be up to 10 MB.');
    expect(attachments()).toBeNull();

    await pick(file('a.jpg'), file('b.jpg'), file('c.webp', 'image/webp'), file('d.jpg'));
    expect(alert).toHaveBeenLastCalledWith('A message can show up to 3 pictures.');
    expect(attachments()!.querySelectorAll('img')).toHaveLength(3);
    expect(button(container, 'Add pictures')).toBeDisabled();

    await press(attachments()!, 'Remove picture 2');
    expect(attachments()!.querySelectorAll('img')).toHaveLength(2);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:picture-2');
    expect(button(container, 'Add pictures')).toBeEnabled();
  });

  it('takes a pasted picture and a dropped one into the message', async () => {
    await render(makeState());
    const pasted = file('pasted.png', 'image/png');
    await act(async () => {
      const event = new Event('paste', {bubbles: true, cancelable: true});
      Object.assign(event, {clipboardData: {files: [pasted]}});
      composer().dispatchEvent(event);
    });
    expect(attachments()!.querySelectorAll('img')).toHaveLength(1);

    const drag = (type: string) => {
      const event = new Event(type, {bubbles: true, cancelable: true});
      Object.assign(event, {dataTransfer: {dropEffect: 'none', files: [file('dropped.jpg')], types: ['Files']}});
      return event;
    };
    await act(async () => article(1).dispatchEvent(drag('dragenter')));
    expect(container).toHaveTextContent('Drop pictures to add them to your message');
    await act(async () => article(1).dispatchEvent(drag('drop')));
    expect(container).not.toHaveTextContent('Drop pictures to add them to your message');
    expect(attachments()!.querySelectorAll('img')).toHaveLength(2);
  });

  it('keeps the pictures picked for one conversation out of another', async () => {
    const conversations = () => container.querySelector('[aria-label="Conversations"]')!;
    await render(makeState());
    await pick(file('camp.jpg'));
    await press(conversations(), 'Golden Owls');
    expect(attachments()).toBeNull();
    await pick(file('owl.jpg'), file('nest.jpg'));
    expect(attachments()!.querySelectorAll('img')).toHaveLength(2);

    await press(conversations(), 'Iron Wolves');
    expect(Array.from(attachments()!.querySelectorAll('img')).map((image) => image.alt)).toEqual(['camp.jpg']);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
  });

  it('offers emoji everywhere, and pictures only where the server takes them', async () => {
    await render(makeState());
    expect(button(container, 'Add pictures')).toBeEnabled();
    expect(button(container, 'Add an emoji')).toBeEnabled();
    expect(container).toHaveTextContent('Pictures can also be pasted');

    await render(makeState({catalog: {reactions: ['👍']} as TribesState['catalog']}));
    expect(button(container, 'Add pictures')).toBeUndefined();
    expect(container.querySelector('input[type="file"]')).toBeNull();
    expect(button(container, 'Add an emoji')).toBeEnabled();
    expect(container).not.toHaveTextContent('Pictures can also be pasted');
  });

  it('lets the words of a message with pictures be taken out, and not those of one without', async () => {
    const perform = jest.fn().mockResolvedValue(true);
    await render(makeState({messages: [line(1, {images: [picture(1)], text: 'Look'}), line(3)]}), perform);
    await press(article(1), 'Edit message');
    await write(article(1).querySelector('textarea')!, '');
    expect(button(article(1), 'Save')).toBeEnabled();
    await press(article(1), 'Save');
    expect(perform).toHaveBeenCalledWith('edit_message', {message_id: 1, text: ''});

    await press(article(3), 'Edit message');
    await write(article(3).querySelector('textarea')!, ' ');
    expect(button(article(3), 'Save')).toBeDisabled();
  });
});
