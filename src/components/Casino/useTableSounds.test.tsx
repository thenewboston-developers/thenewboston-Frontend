import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import useBlackjackSounds, {BLACKJACK_SOUND_STORAGE_KEY} from 'pages/Blackjack/useSounds';
import useLetItRideSounds, {LET_IT_RIDE_SOUND_STORAGE_KEY} from 'pages/LetItRide/useSounds';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let blackjack: ReturnType<typeof useBlackjackSounds>;
let ride: ReturnType<typeof useLetItRideSounds>;
let root: Root;

const originalContext = Object.getOwnPropertyDescriptor(window, 'AudioContext');
const close = jest.fn();
const connect = (target: unknown) => target;
const param = () => ({exponentialRampToValueAtTime: jest.fn(), setValueAtTime: jest.fn(), value: 0});
const startNote = jest.fn();
const startNoise = jest.fn();
const Context = jest.fn();
const Probe = () => {
  blackjack = useBlackjackSounds();
  ride = useLetItRideSounds();
  return null;
};
const render = () => act(() => root.render(<Probe />));

beforeEach(() => {
  localStorage.clear();
  root = createRoot(document.createElement('div'));
  close.mockResolvedValue(undefined);
  Context.mockImplementation(() => ({
    close,
    createBiquadFilter: () => ({connect, frequency: param(), Q: param()}),
    createBuffer: () => ({getChannelData: () => new Float32Array(16)}),
    createBufferSource: () => ({connect, start: startNoise}),
    createGain: () => ({connect, gain: param()}),
    createOscillator: () => ({connect, frequency: param(), start: startNote, stop: jest.fn()}),
    currentTime: 1,
    sampleRate: 16,
    state: 'running',
  }));
  Object.defineProperty(window, 'AudioContext', {configurable: true, value: Context});
});

afterEach(() => {
  act(() => root.unmount());
  if (originalContext) Object.defineProperty(window, 'AudioContext', originalContext);
  else Reflect.deleteProperty(window, 'AudioContext');
});

it('keeps the games independent and previews a chip only when Lantern Five sound is enabled', () => {
  render();
  ride.sounds.card();
  blackjack.sounds.chip();
  expect(Context).not.toHaveBeenCalled();
  act(() => ride.toggleSound());
  expect(ride.soundEnabled).toBe(true);
  expect(blackjack.soundEnabled).toBe(false);
  expect(localStorage.getItem(LET_IT_RIDE_SOUND_STORAGE_KEY)).toBe('true');
  expect(localStorage.getItem(BLACKJACK_SOUND_STORAGE_KEY)).toBeNull();
  expect(startNoise).toHaveBeenCalled();
  startNoise.mockClear();
  act(() => blackjack.toggleSound());
  expect(startNoise).not.toHaveBeenCalled();
  expect(localStorage.getItem(BLACKJACK_SOUND_STORAGE_KEY)).toBe('true');
});

it('loads a saved setting silently and stops queued and subsequent cues on mute', () => {
  localStorage.setItem(LET_IT_RIDE_SOUND_STORAGE_KEY, 'true');
  render();
  expect(ride.soundEnabled).toBe(true);
  expect(Context).not.toHaveBeenCalled();
  const {sounds} = ride;
  sounds.card();
  sounds.flip();
  sounds.win();
  expect(Context).toHaveBeenCalledTimes(1);
  expect(startNoise).toHaveBeenCalled();
  expect(startNote).toHaveBeenCalled();
  act(() => ride.toggleSound());
  expect(close).toHaveBeenCalledTimes(1);
  expect(localStorage.getItem(LET_IT_RIDE_SOUND_STORAGE_KEY)).toBe('false');
  sounds.lose();
  expect(Context).toHaveBeenCalledTimes(1);
  act(() => ride.toggleSound());
  expect(Context).toHaveBeenCalledTimes(2);
  act(() => root.render(null));
  expect(close).toHaveBeenCalledTimes(2);
});

it('still allows play when the browser refuses an audio context', () => {
  Context.mockImplementation(() => {
    throw new Error('Audio unavailable');
  });
  render();
  act(() => ride.toggleSound());
  expect(() => ride.sounds.chips()).not.toThrow();
});
