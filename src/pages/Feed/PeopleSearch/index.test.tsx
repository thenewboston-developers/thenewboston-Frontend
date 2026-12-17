import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, useLocation} from 'react-router-dom';

import {ProfileMatch, searchProfiles} from 'api/userSearch';

import PeopleSearch from '.';

jest.mock('api/userSearch', () => ({searchProfiles: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const alex = {avatar: null, bio: 'I build games.', id: 7, username: 'Alex'};
const alexis = {avatar: null, bio: '', id: 52, username: 'Alexis'};
const search = jest.mocked(searchProfiles);
let container: HTMLDivElement;
let input: HTMLInputElement;
let root: Root;

const Location = () => <output>{useLocation().pathname}</output>;
const options = () => Array.from(container.querySelectorAll<HTMLAnchorElement>('[role="option"]'));
const pause = async () => act(async () => jest.advanceTimersByTime(250));
const press = (key: string) =>
  act(() => {
    input.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, cancelable: true, key}));
  });
const type = (value: string) =>
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', {bubbles: true}));
  });

beforeEach(() => {
  jest.useFakeTimers();
  search.mockReset().mockResolvedValue([alex, alexis]);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <PeopleSearch />
        <textarea aria-label="Comment" />
        <Location />
      </MemoryRouter>,
    ),
  );
  input = container.querySelector<HTMLInputElement>('input[role="combobox"]')!;
  act(() => input.focus());
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
});

it('focuses search with the keyboard shortcut without interrupting comment editing or fullscreen photos', () => {
  const shortcut = () =>
    act(() => {
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, ctrlKey: true, key: 'k'}));
    });
  const comment = container.querySelector('textarea')!;
  act(() => comment.focus());
  shortcut();
  expect(comment).toHaveFocus();

  act(() => comment.blur());
  const modal = document.createElement('div');
  modal.id = 'modal-root';
  modal.appendChild(document.createElement('img'));
  container.appendChild(modal);
  shortcut();
  expect(input).not.toHaveFocus();

  modal.remove();
  shortcut();
  expect(input).toHaveFocus();
});

it('waits for two characters and a pause, then links each match to its profile in server order', async () => {
  type(' @a');
  await pause();
  type(' @al');
  type(' @alex ');
  expect(search).not.toHaveBeenCalled();
  await pause();

  expect(search).toHaveBeenCalledTimes(1);
  expect(search).toHaveBeenCalledWith('alex', expect.any(AbortSignal));
  expect(input).toHaveAttribute('aria-expanded', 'true');
  expect(input).toHaveAttribute('aria-controls', container.querySelector('[role="listbox"]')!.id);
  expect(options().map((option) => option.getAttribute('href'))).toEqual(['/profile/7', '/profile/52']);
  expect(options()[0]).toHaveTextContent(alex.username);
  expect(options()[0]).toHaveTextContent(alex.bio);

  act(() => options()[0].click());
  expect(container.querySelector('output')).toHaveTextContent('/profile/7');
});

it('aborts a superseded request and ignores its results even when they arrive last', async () => {
  let finish!: (results: ProfileMatch[]) => void;
  search
    .mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    )
    .mockResolvedValueOnce([alexis]);
  type('al');
  await pause();
  type('alexis');
  expect(search.mock.calls[0][1].aborted).toBe(true);
  await pause();
  await act(async () => finish([alex]));

  expect(options()).toHaveLength(1);
  expect(options()[0]).toHaveAttribute('href', '/profile/52');
});

it('keeps keyboard focus in the field and opens the highlighted profile with Enter', async () => {
  type('alex');
  await pause();
  press('ArrowDown');
  press('ArrowDown');
  expect(input).toHaveFocus();
  expect(input).toHaveAttribute('aria-activedescendant', options()[1].id);
  expect(options()[1]).toHaveAttribute('aria-selected', 'true');
  press('Enter');
  expect(container.querySelector('output')).toHaveTextContent('/profile/52');
});

it('keeps one active profile when switching between the mouse and keyboard', async () => {
  type('al');
  await pause();
  act(() => {
    options()[1].dispatchEvent(new MouseEvent('mousemove', {bubbles: true}));
  });
  expect(input).toHaveAttribute('aria-activedescendant', options()[1].id);

  press('ArrowDown');
  expect(input).toHaveAttribute('aria-activedescendant', options()[0].id);
  expect(options()[1]).toHaveAttribute('aria-selected', 'false');
  press('Enter');
  expect(container.querySelector('output')).toHaveTextContent('/profile/7');
});

it('dismisses with Escape and lets the user clear the search without leaving the feed', async () => {
  type('al');
  await pause();
  press('Escape');
  expect(input).toHaveAttribute('aria-expanded', 'false');
  expect(options()).toHaveLength(0);

  type('alex');
  await pause();
  const clear = container.querySelector<HTMLButtonElement>('button[aria-label="Clear search"]')!;
  act(() => clear.focus());
  act(() => clear.click());
  expect(input).toHaveFocus();
  expect(input).toHaveValue('');
  expect(options()).toHaveLength(0);
  expect(container.querySelector('output')).toHaveTextContent(/^\/$/);
});

it('distinguishes an empty search from a failed request and retries the same query', async () => {
  search.mockResolvedValueOnce([]).mockRejectedValueOnce(new Error('offline'));
  type('zz');
  await pause();
  expect(container).toHaveTextContent('No people found');

  type('alex');
  await pause();
  expect(container).not.toHaveTextContent('No people found');
  const retry = Array.from(container.querySelectorAll('button')).find((button) => button.textContent === 'Try again')!;
  act(() => retry.click());
  await pause();
  expect(search).toHaveBeenCalledTimes(3);
  expect(search).toHaveBeenLastCalledWith('alex', expect.any(AbortSignal));
  expect(options()).toHaveLength(2);
});
