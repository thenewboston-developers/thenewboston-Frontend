import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import SoundToggle from './SoundToggle';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const render = async (soundEnabled: boolean, onToggle = jest.fn()) => {
  await act(async () => root.render(<SoundToggle onToggle={onToggle} soundEnabled={soundEnabled} />));
  return onToggle;
};
const toggle = () => container.querySelector<HTMLButtonElement>('button[aria-label="Game sound"]')!;

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('says sound is off and what a press does', async () => {
  const onToggle = await render(false);

  expect(toggle().getAttribute('aria-pressed')).toBe('false');
  expect(toggle().textContent).toBe('Sound off');
  expect(toggle().title).toBe('Turn game sound on');
  await act(async () => toggle().click());
  expect(onToggle).toHaveBeenCalledTimes(1);
});

test('says sound is on', async () => {
  await render(true);

  expect(toggle().getAttribute('aria-pressed')).toBe('true');
  expect(toggle().textContent).toBe('Sound on');
  expect(toggle().title).toBe('Turn game sound off');
});
