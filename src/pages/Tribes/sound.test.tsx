import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getArcadeSoundStorageKey} from 'hooks/useArcadeSounds';
import {TribesJob, TribesState} from 'types/tribes';

import Tribes from './index';
import {testState} from './testState';
import {useTribes} from './useTribes';

const mockPlaySound = jest.fn();
const mockToggleSound = jest.fn();
let mockSoundEnabled = false;

jest.mock('react-redux', () => ({useSelector: () => ({id: 1})}));
jest.mock('selectors/state', () => ({getSelf: jest.fn()}));
jest.mock('store', () => ({store: {getState: () => ({authentication: {accessToken: null}})}}));
jest.mock('api/tribes', () => ({getTribesActivity: jest.fn(), getTribesMessages: jest.fn(), getTribesPlot: jest.fn()}));
jest.mock('./useTribes', () => ({useTribes: jest.fn(), errorMessage: () => 'Could not load.'}));
jest.mock('./art/HeroScene', () => () => null);
jest.mock('hooks/useArcadeSounds', () => ({
  __esModule: true,
  default: (game: string) => ({
    game,
    playSound: mockPlaySound,
    soundEnabled: mockSoundEnabled,
    toggleSound: mockToggleSound,
  }),
  getArcadeSoundStorageKey: (game: string) => `thenewboston.${game}.soundEnabled`,
}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let state: TribesState;
const action = jest.fn();

const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent?.trim() === text)!;
const render = async (section = 'home') =>
  act(async () =>
    root.render(
      <MemoryRouter
        future={{v7_relativeSplatPath: true, v7_startTransition: true}}
        initialEntries={[`/tribes/tournaments/1/${section}`]}
      >
        <Tribes />
      </MemoryRouter>,
    ),
  );
const toggle = () => container.querySelector<HTMLButtonElement>('button[aria-label="Game sound"]');
// Casts the viewer's vote for the second candidate in an open election
const vote = async () => {
  await act(async () => container.querySelector<HTMLInputElement>('[name="candidate_id"][value="2"]')!.click());
  await act(async () =>
    button('Cast vote for alex')
      .closest('form')!
      .dispatchEvent(new Event('submit', {bubbles: true, cancelable: true})),
  );
};
const work: TribesJob = {
  completed: 0,
  destination: 'tribe',
  end_at: '2026-12-10T13:00:00Z',
  id: 9,
  item: 'timber',
  kind: 'gather',
  plot_id: 1,
  quantity: 10,
  source: 'tribe',
  start_at: '2026-12-10T12:00:00Z',
  status: 'working',
  tribe_id: 1,
  user_id: 1,
};

beforeEach(() => {
  jest.clearAllMocks();
  mockSoundEnabled = false;
  state = testState();
  state.tribes[0].elections = [
    {id: 1, closed: false, opens_at: '2026-12-10T00:00:00Z', closes_at: '2026-12-11T00:00:00Z', my_vote: null},
  ];
  action.mockResolvedValue(true);
  jest.mocked(useTribes).mockImplementation(() => ({
    act: action,
    busy: false,
    error: '',
    loading: false,
    markMessagesRead: jest.fn(),
    now: Date.parse(state.server_time),
    pending: null,
    readFailed: false,
    refresh: jest.fn(),
    retry: jest.fn(),
    retrying: false,
    state,
    takeNotice: () => null,
    unconfirmed: false,
    uploadEmblem: jest.fn(),
    uploadMessageImage: jest.fn(),
  }));
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('offers the sound switch beside the sections, off until the player turns it on', async () => {
  await render();

  expect(getArcadeSoundStorageKey('tribes')).toBe('thenewboston.tribes.soundEnabled');
  expect(toggle()!.closest('nav')).toBe(button('World').closest('nav'));
  expect(toggle()!.getAttribute('aria-pressed')).toBe('false');
  expect(toggle()!.textContent).toBe('Sound off');
  await act(async () => toggle()!.click());
  expect(mockToggleSound).toHaveBeenCalledTimes(1);

  mockSoundEnabled = true;
  await render();

  expect(toggle()!.getAttribute('aria-pressed')).toBe('true');
  expect(toggle()!.textContent).toBe('Sound on');
});

test('keeps the switch in reach from every section', async () => {
  await render('inventory');
  expect(toggle()).not.toBeNull();

  await render('messages');
  expect(toggle()).not.toBeNull();
});

test('has no switch for a visitor, who takes no part in the game', async () => {
  state.viewer = null;
  await render();

  expect(toggle()).toBeNull();
  expect(mockPlaySound).not.toHaveBeenCalled();
});

test('plays the sound of an action the server confirmed', async () => {
  await render('rosters');
  expect(mockPlaySound).not.toHaveBeenCalled();

  await vote();

  expect(action).toHaveBeenCalledWith('vote', {candidate_id: 2});
  expect(mockPlaySound).toHaveBeenCalledTimes(1);
  expect(mockPlaySound).toHaveBeenCalledWith('vote');
});

test('plays a dull sound when the action was refused', async () => {
  action.mockResolvedValue(false);
  await render('rosters');

  await vote();

  expect(mockPlaySound).toHaveBeenCalledTimes(1);
  expect(mockPlaySound).toHaveBeenCalledWith('refuse');
});

test('plays the player’s own work finishing and a message arriving, and never a backlog', async () => {
  state.jobs = [work];
  await render();
  // What the game already held when it was opened is not news
  expect(mockPlaySound).not.toHaveBeenCalled();

  state = {
    ...state,
    jobs: [{...work, completed: 10, status: 'completed'}],
    messages: [
      {
        created_at: '2026-12-10T12:30:00Z',
        from_tribe_id: 1,
        id: 3,
        text: 'Timber is in.',
        to_tribe_id: 1,
        user_id: 2,
        username: 'alex',
      },
    ],
  };
  await render();

  // News follows a moment behind the sound of whatever the player just did, one after the other
  expect(mockPlaySound.mock.calls).toEqual([
    ['done', 220],
    ['notify', 380],
  ]);

  // The same reading again is not heard twice
  await render();
  expect(mockPlaySound).toHaveBeenCalledTimes(2);
});
