import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, Route, Routes} from 'react-router-dom';

import Layout, {ProfileStatus} from './index';

jest.mock('./GamingStrip', () => () => <div>Games line</div>);
jest.mock('./Header', () => () => <div>Header</div>);
jest.mock('./Navigation', () => () => <div>Sections</div>);
jest.mock('./Stats', () => () => <div>Figures</div>);
let mockUser: {id: number; username: string} | null = null;
jest.mock('hooks', () => ({useUser: () => mockUser}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

const onRetry = jest.fn();

const click = async (element: Element) => {
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', {bubbles: true, button: 0, cancelable: true}));
  });
};
const render = async (status: ProfileStatus) => {
  await act(async () =>
    root.render(
      <MemoryRouter initialEntries={['/profile/5']}>
        <Routes>
          <Route element={<Layout onRetry={onRetry} status={status} />} path="/profile/:id">
            <Route element={<div>Posts of the member</div>} index />
          </Route>
          <Route element={<div>Home page</div>} path="/" />
        </Routes>
      </MemoryRouter>,
    ),
  );
};

beforeEach(() => {
  mockUser = {id: 5, username: 'bucky'};
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('shows the member, their figures, the sections and the section that is open', async () => {
  await render('ready');

  expect(container.textContent).toBe('HeaderFiguresGames lineSectionsPosts of the member');
});

it('draws the same page while the member is on their way', async () => {
  mockUser = null;
  await render('loading');

  expect(container.textContent).toBe('HeaderFiguresGames lineSectionsPosts of the member');
});

it('says that the profile does not exist, and leads home', async () => {
  mockUser = null;
  await render('notFound');

  expect(container.textContent).toContain('This profile does not exist');
  expect(container.textContent).not.toContain('Header');
  expect(container.textContent).not.toContain('Posts of the member');

  await click(container.querySelector('a')!);

  expect(container.textContent).toBe('Home page');
});

it('says that the profile could not be loaded, and tries again on request', async () => {
  mockUser = null;
  await render('failed');

  expect(container.querySelector('[role="alert"]')!.textContent).toContain('The profile could not be loaded');
  expect(container.textContent).not.toContain('Header');

  await click(container.querySelector('button')!);

  expect(onRetry).toHaveBeenCalledTimes(1);
});

it('keeps showing a member it already knows when reading them again fails', async () => {
  await render('failed');

  expect(container.textContent).toBe('HeaderFiguresGames lineSectionsPosts of the member');
});
