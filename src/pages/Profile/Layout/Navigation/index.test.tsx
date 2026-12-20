import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, Route, Routes} from 'react-router-dom';

import Navigation from './index';

jest.mock('react-redux', () => ({
  useSelector: (selector: (state: unknown) => unknown) => selector({self: {id: 5}}),
}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

const click = async (element: Element) => {
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', {bubbles: true, button: 0, cancelable: true}));
  });
};
const current = () => container.querySelector('[aria-current="page"]')?.textContent;
const link = (label: string) => Array.from(container.querySelectorAll('a')).find((a) => a.textContent === label)!;
const render = async (address: string) => {
  await act(async () =>
    root.render(
      <MemoryRouter initialEntries={[address]}>
        <Routes>
          <Route element={<Navigation />} path="/profile/:id/*" />
        </Routes>
      </MemoryRouter>,
    ),
  );
};

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('links to every section of the profile', async () => {
  await render('/profile/5');

  expect(container.querySelector('nav')!.getAttribute('aria-label')).toBe('Profile sections');
  expect(
    Array.from(container.querySelectorAll('a')).map((a) => `${a.textContent} -> ${a.getAttribute('href')}`),
  ).toEqual([
    'Posts -> /profile/5',
    'Photos -> /profile/5/photos',
    'Games -> /profile/5/games',
    'Followers -> /profile/5/followers',
    'Following -> /profile/5/following',
    'Coins -> /profile/5/coins',
  ]);
});

it('marks the section that is open', async () => {
  await render('/profile/5');

  expect(current()).toBe('Posts');
  expect(container.querySelectorAll('[aria-current]')).toHaveLength(1);
});

it('marks the section of the address the page was opened at', async () => {
  await render('/profile/5/followers');

  expect(current()).toBe('Followers');
});

it('moves the mark to the section that is opened', async () => {
  await render('/profile/5');
  await click(link('Coins'));

  expect(current()).toBe('Coins');
});
