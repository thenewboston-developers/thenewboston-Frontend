import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getTribesMessages} from 'api/tribes';
import {Tribe, TribesAction, TribesMessage, TribesState} from 'types/tribes';

import {forgetDrafts} from './drafts';
import Messages from './index';

jest.mock('api/tribes', () => ({getTribesMessages: jest.fn()}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const letter = (id: number, sender = 2): TribesMessage => ({
  created_at: '2026-11-26T12:00:00Z',
  from_tribe_id: sender,
  id,
  text: `Letter ${id}`,
  to_tribe_id: 1,
  user_id: sender === 1 ? 7 : 8,
  username: sender === 1 ? 'maya' : 'alex',
});
const team = (id: number, name: string): Tribe =>
  ({id, name, members: [{id: id === 1 ? 7 : 8, username: id === 1 ? 'maya' : 'alex'}]}) as Tribe;
const makeState = (): TribesState =>
  ({
    catalog: {reactions: ['👍']},
    diplomacy_unread: [
      {tribe_id: 2, unread_count: 2, latest_message_id: 20},
      {tribe_id: 3, unread_count: 1, latest_message_id: 30},
    ],
    messages: [letter(19), letter(20), letter(30, 3)],
    tournament: {id: 1, status: 'active', ends_at: '2026-12-01T12:00:00Z'},
    tribes: [team(1, 'Iron Wolves'), team(2, 'Golden Owls'), team(3, 'Silver Foxes')],
    viewer: {id: 7, tribe_id: 1},
  }) as TribesState;
const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return {promise, resolve};
};
let container: HTMLDivElement;
let root: Root;
let intersection: IntersectionObserverCallback;
let observed: Element;
let visibility: DocumentVisibilityState;
const markRead = jest.fn<Promise<void>, [number, number]>();
const render = async (state: TribesState, perform: TribesAction = jest.fn().mockResolvedValue(true), address = '/') =>
  act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={[address]}>
        <Messages
          act={perform}
          busy={false}
          canPlay
          markMessagesRead={markRead}
          now={new Date('2026-11-26T12:00:00Z').getTime()}
          state={state}
          tribe={state.tribes.find((tribe) => tribe.id === state.viewer?.tribe_id)}
        />
      </MemoryRouter>,
    ),
  );
const open = async (name: string) =>
  act(async () =>
    Array.from(container.querySelectorAll<HTMLButtonElement>('[aria-label="Conversations"] button'))
      .find((button) => button.querySelector('strong')?.textContent === name)!
      .click(),
  );
const show = async (ratio = 1) =>
  act(async () =>
    intersection(
      [{isIntersecting: ratio > 0, intersectionRatio: ratio, target: observed} as IntersectionObserverEntry],
      {} as IntersectionObserver,
    ),
  );
const setVisibility = async (value: DocumentVisibilityState) =>
  act(async () => {
    visibility = value;
    document.dispatchEvent(new Event('visibilitychange'));
  });
const badge = (name: string) => container.querySelector(`[aria-label$="unread messages from ${name}"]`);

beforeEach(() => {
  jest.clearAllMocks();
  markRead.mockResolvedValue(undefined);
  jest.mocked(getTribesMessages).mockResolvedValue({results: [], next_before: null});
  visibility = 'visible';
  jest.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
  Object.defineProperty(window, 'IntersectionObserver', {
    configurable: true,
    value: jest.fn((callback: IntersectionObserverCallback) => {
      intersection = callback;
      return {
        disconnect: jest.fn(),
        observe: (element: Element) => {
          observed = element;
        },
      };
    }),
  });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.restoreAllMocks();
  Reflect.deleteProperty(window, 'IntersectionObserver');
  forgetDrafts();
});

test('shows per-tribe counts and reads only the selected thread while it is visible in an active tab', async () => {
  const state = makeState();
  await render(state);
  expect(badge('Golden Owls')).toHaveTextContent('2');
  expect(badge('Silver Foxes')).toHaveTextContent('1');
  await show();
  expect(markRead).not.toHaveBeenCalled();
  await show(0);
  await open('Golden Owls');
  expect(markRead).not.toHaveBeenCalled();
  await show(0.4);
  expect(markRead).not.toHaveBeenCalled();
  await setVisibility('hidden');
  await show();
  expect(markRead).not.toHaveBeenCalled();
  await setVisibility('visible');
  expect(markRead).toHaveBeenCalledTimes(1);
  expect(markRead).toHaveBeenCalledWith(2, 20);
  await render({...state, diplomacy_unread: [{tribe_id: 3, unread_count: 1, latest_message_id: 30}]});
  expect(badge('Golden Owls')).toBeNull();
  expect(badge('Silver Foxes')).toHaveTextContent('1');
  expect(markRead).toHaveBeenCalledTimes(1);
});

test('loads an incoming letter outside the latest 200 messages before acknowledging it', async () => {
  const state = makeState();
  state.messages = Array.from({length: 200}, (_, index) => letter(index + 101, 1));
  const page = deferred<Awaited<ReturnType<typeof getTribesMessages>>>();
  jest.mocked(getTribesMessages).mockReturnValue(page.promise);
  await render(state);
  await show();
  await open('Golden Owls');
  expect(getTribesMessages).toHaveBeenCalledWith(1, undefined, expect.any(AbortSignal), 2);
  expect(markRead).not.toHaveBeenCalled();
  await act(async () => page.resolve({results: [letter(20), letter(19)], next_before: null}));
  expect(Array.from(container.querySelectorAll('article')).map((entry) => entry.getAttribute('data-message'))).toEqual([
    '19',
    '20',
  ]);
  expect(markRead).toHaveBeenCalledWith(2, 20);
});

test.each(['account', 'tournament', 'tribe'])(
  'discards a conversation response after the %s changes',
  async (change) => {
    const page = deferred<Awaited<ReturnType<typeof getTribesMessages>>>();
    jest.mocked(getTribesMessages).mockReturnValue(page.promise);
    const state = makeState();
    state.messages = [];
    await render(state);
    await open('Golden Owls');
    const signal = jest.mocked(getTribesMessages).mock.calls[0][2]!;
    const fresh = makeState();
    fresh.messages = [];
    fresh.diplomacy_unread = [];
    if (change === 'account') fresh.viewer!.id = 9;
    if (change === 'tournament') fresh.tournament.id = 2;
    if (change === 'tribe') fresh.viewer!.tribe_id = 3;
    await render(fresh);
    expect(signal.aborted).toBe(true);
    await act(async () => page.resolve({results: [{...letter(20), text: 'Private old letter'}], next_before: null}));
    expect(container).not.toHaveTextContent('Private old letter');
    expect(container.querySelector('article')).toBeNull();
    expect(markRead).not.toHaveBeenCalled();
  },
);

test('does not use a previous conversation response after switching to another tribe', async () => {
  const owls = deferred<Awaited<ReturnType<typeof getTribesMessages>>>();
  jest
    .mocked(getTribesMessages)
    .mockReturnValueOnce(owls.promise)
    .mockResolvedValue({results: [letter(30, 3)], next_before: null});
  const state = makeState();
  state.messages = [];
  await render(state);
  await open('Golden Owls');
  await open('Silver Foxes');
  await act(async () => owls.resolve({results: [{...letter(20), text: 'Late owl letter'}], next_before: null}));
  expect(container.querySelector('article')).toHaveTextContent('Letter 30');
  expect(container).not.toHaveTextContent('Late owl letter');
  await show();
  expect(markRead).toHaveBeenCalledWith(3, 30);
  expect(markRead).not.toHaveBeenCalledWith(2, 20);
});

test('keeps an optimistic message last and out of saved history after loading earlier messages', async () => {
  const state = makeState();
  state.messages = Array.from({length: 200}, (_, index) => letter(index + 101, 1));
  state.messages.push({...letter(-1, 1), delivery_status: 'sending', text: 'Sending my plan'});
  jest.mocked(getTribesMessages).mockResolvedValue({results: [letter(100, 1)], next_before: null});
  await render(state);
  expect(Array.from(container.querySelectorAll('article')).at(-1)).toHaveTextContent('Sending my plan');
  await act(async () =>
    Array.from(container.querySelectorAll('button'))
      .find((button) => button.textContent === 'Load earlier correspondence')!
      .click(),
  );
  expect(getTribesMessages).toHaveBeenCalledWith(1, 101, expect.any(AbortSignal), 1);
  await render({...state, messages: state.messages.filter((message) => !message.delivery_status)});
  expect(container).not.toHaveTextContent('Sending my plan');
  expect(container.querySelectorAll('article')).toHaveLength(201);
});

const writeMessage = async (text: string) =>
  act(async () => {
    const field = container.querySelector('textarea[name="text"]') as HTMLTextAreaElement;
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(field, text);
    field.dispatchEvent(new Event('input', {bubbles: true}));
  });

test.each([false, true])('poll confirmation clears only the submitted draft (draft changed: %s)', async (changed) => {
  const state = makeState();
  const pending: TribesMessage = {
    ...letter(-1, 1),
    delivery_status: 'unconfirmed',
    request_id: 'e2b67a66-fc72-44f4-9b62-e00b0be26b21',
    text: 'My original plan',
  };
  state.messages = [pending];
  await render(state);
  await writeMessage(changed ? 'My next plan' : 'My original plan');
  await render({...state, messages: [{...pending, delivery_status: undefined, id: 31}]});
  const field = container.querySelector('textarea[name="text"]') as HTMLTextAreaElement;
  expect(field.value).toBe(changed ? 'My next plan' : '');
});

test('a rejected send leaves the original draft available to correct and resend', async () => {
  const perform = jest.fn().mockResolvedValue(false);
  await render(makeState(), perform);
  await writeMessage('Our next plan');
  const field = container.querySelector('textarea[name="text"]') as HTMLTextAreaElement;
  await act(async () => field.form!.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true})));
  expect(perform).toHaveBeenCalledWith('message', {text: 'Our next plan', to_tribe_id: 1});
  expect(field.value).toBe('Our next plan');
  expect(field).not.toBeDisabled();
});

test('does not acknowledge a conversation while the reader is scrolled away from the latest letter', async () => {
  await render(makeState());
  await open('Golden Owls');
  const thread = observed as HTMLElement;
  Object.defineProperties(thread, {
    clientHeight: {configurable: true, value: 300},
    scrollHeight: {configurable: true, value: 800},
  });
  await act(async () => {
    thread.scrollTop = 0;
    thread.dispatchEvent(new Event('scroll', {bubbles: true}));
  });
  await show();
  expect(markRead).not.toHaveBeenCalled();
  await act(async () => {
    thread.scrollTop = 500;
    thread.dispatchEvent(new Event('scroll', {bubbles: true}));
  });
  expect(markRead).toHaveBeenCalledWith(2, 20);
});

test('keeps new letters unread while a notification highlights an older message', async () => {
  jest.useFakeTimers();
  try {
    await render(makeState(), jest.fn(), '/?message=19');
    expect(container.querySelector('article[data-highlighted]')).toHaveAttribute('data-message', '19');
    await show();
    expect(markRead).not.toHaveBeenCalled();
    const thread = observed as HTMLElement;
    Object.defineProperties(thread, {
      clientHeight: {configurable: true, value: 300},
      scrollHeight: {configurable: true, value: 800},
    });
    await act(async () => {
      thread.scrollTop = 0;
      thread.dispatchEvent(new Event('scroll', {bubbles: true}));
      jest.advanceTimersByTime(3000);
    });
    expect(container.querySelector('article[data-highlighted]')).toBeNull();
    expect(markRead).not.toHaveBeenCalled();
    await act(async () => {
      thread.scrollTop = 500;
      thread.dispatchEvent(new Event('scroll', {bubbles: true}));
    });
    expect(markRead).toHaveBeenCalledWith(2, 20);
  } finally {
    jest.useRealTimers();
  }
});
