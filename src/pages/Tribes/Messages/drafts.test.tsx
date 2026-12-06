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

const line = (id: number): TribesMessage => ({
  created_at: '2026-11-26T12:00:00Z',
  from_tribe_id: 1,
  id,
  text: `Line ${id}`,
  to_tribe_id: 1,
  user_id: 9,
  username: 'sam',
});
const picture = (id: number): TribesMessageImage => ({height: 600, id, image: `/media/${id}.jpg`, width: 800});
const team = (id: number, name: string): Tribe =>
  ({id, name, members: [{id: id === 1 ? 7 : 8, username: id === 1 ? 'maya' : 'alex'}]}) as Tribe;
const makeState = (tournamentId = 1): TribesState =>
  ({
    catalog: {message_images: 3, pinned_messages: 10, reactions: ['👍']},
    messages: [line(1)],
    pinned_messages: [],
    tournament: {id: tournamentId, status: 'active', ends_at: '2026-12-01T12:00:00Z'},
    tribes: [team(1, 'Iron Wolves'), team(2, 'Golden Owls')],
    viewer: {id: 7, tribe_id: 1},
  }) as unknown as TribesState;
const file = (name: string) => new File(['x'], name, {type: 'image/jpeg'});
const settle = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return {promise, resolve};
};

let container: HTMLDivElement;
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
// What the page shows in place of the conversations while the player is on another tab of the game
const leave = async () => act(async () => root.render(<p>World</p>));
const pictures = () =>
  Array.from(container.querySelectorAll('[aria-label="Pictures of your message"] img')).map(
    (image) => (image as HTMLImageElement).alt,
  );
const composer = () => container.querySelector<HTMLTextAreaElement>('textarea[name="text"]')!;
const open = async (name: string) =>
  act(async () =>
    Array.from(container.querySelectorAll<HTMLButtonElement>('[aria-label="Conversations"] button'))
      .find((button) => button.textContent?.trim() === name)!
      .click(),
  );
const pick = async (...files: File[]) =>
  act(async () => {
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', {configurable: true, value: files});
    input.dispatchEvent(new Event('change', {bubbles: true}));
  });
// What the list of conversations says under a conversation's name
const preview = (name: string) =>
  Array.from(container.querySelectorAll('[aria-label="Conversations"] button'))
    .find((button) => button.textContent?.trim() === name)!
    .parentElement!.querySelector('small');
const send = async () =>
  act(async () => composer().form!.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true})));
const stored = () => Object.keys(sessionStorage).filter((key) => key.startsWith('tribes:tournaments:draft:'));
const write = async (text: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(composer(), text);
    composer().dispatchEvent(new Event('input', {bubbles: true}));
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
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  forgetDrafts();
});

it('keeps the words and pictures of a message while the player is elsewhere in the game', async () => {
  await render(makeState());
  await write('Meet at the river');
  await pick(file('river.jpg'));
  await leave();
  expect(container.querySelector('textarea')).toBeNull();
  expect(URL.revokeObjectURL).not.toHaveBeenCalled();

  await render(makeState());
  expect(composer()).toHaveValue('Meet at the river');
  expect(pictures()).toEqual(['river.jpg']);
});

it('keeps a draft for each conversation', async () => {
  await render(makeState());
  await write('For us');
  await open('Golden Owls');
  expect(composer()).toHaveValue('');
  await write('Dear owls');
  await pick(file('owl.jpg'));

  expect(preview('Iron Wolves')).toHaveTextContent('Draft: For us');
  expect(preview('Golden Owls')).not.toHaveTextContent('Draft');

  await open('Iron Wolves');
  expect(composer()).toHaveValue('For us');
  expect(pictures()).toEqual([]);
  expect(preview('Golden Owls')).toHaveTextContent('Draft: Dear owls');
  await leave();
  await render(makeState());
  expect(preview('Golden Owls')).toHaveTextContent('Draft: Dear owls');
  await open('Golden Owls');
  expect(composer()).toHaveValue('Dear owls');
  expect(pictures()).toEqual(['owl.jpg']);

  await write('');
  await open('Iron Wolves');
  expect(preview('Golden Owls')).toHaveTextContent('Draft: a picture');
});

it('keeps the words through a reload of the page, for that tournament and player only', async () => {
  await render(makeState());
  await write('Before the reload');
  expect(stored()).toHaveLength(1);
  expect(sessionStorage.getItem(stored()[0])).toBe('Before the reload');
  // A draft read back from storage, as after a reload, for a tournament not opened yet in this page
  sessionStorage.setItem(stored()[0].replace(':draft:1:', ':draft:2:'), 'From the last visit');

  await render(makeState(2));
  expect(composer()).toHaveValue('From the last visit');
  await render({...makeState(2), viewer: {id: 8, tribe_id: 1}} as TribesState);
  expect(composer()).toHaveValue('');
});

it('lets the draft go with the message, also when the player left while it was on its way', async () => {
  const sending = settle<boolean>();
  const perform = jest.fn().mockReturnValue(sending.promise);
  upload.mockResolvedValueOnce(picture(11));
  await render(makeState(), perform);
  await write('On its way');
  await pick(file('camp.jpg'));
  await send();
  expect(perform).toHaveBeenCalledWith('message', {image_ids: [11], text: 'On its way', to_tribe_id: 1});
  await leave();

  await act(async () => sending.resolve(true));
  expect(stored()).toEqual([]);
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:picture-1');
  await render(makeState(), perform);
  expect(composer()).toHaveValue('');
  expect(pictures()).toEqual([]);
});

it('keeps the message unsent, with its draft, when the player leaves while a picture is uploading', async () => {
  const uploading = settle<TribesMessageImage>();
  const perform = jest.fn().mockResolvedValue(true);
  upload.mockReturnValueOnce(uploading.promise);
  await render(makeState(), perform);
  await write('With a view');
  await pick(file('view.jpg'));
  await send();
  await leave();
  expect(upload.mock.calls[0][1]?.aborted).toBe(true);
  await act(async () => uploading.resolve(picture(11)));
  expect(perform).not.toHaveBeenCalled();

  await render(makeState(), perform);
  expect(composer()).toHaveValue('With a view');
  expect(pictures()).toEqual(['view.jpg']);
  upload.mockResolvedValueOnce(picture(12));
  await send();
  expect(perform).toHaveBeenCalledWith('message', {image_ids: [12], text: 'With a view', to_tribe_id: 1});
  expect(composer()).toHaveValue('');
});
