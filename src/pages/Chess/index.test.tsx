import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {useSelector} from 'react-redux';
import {MemoryRouter, Route, Routes} from 'react-router-dom';

import {useIsAuthenticated} from 'hooks';

import Chess from '.';

jest.mock('components/AuthButtons', () => () => <button type="button">Sign in</button>);
jest.mock('components/SentryRoutes', () => jest.requireActual('react-router-dom').Routes);
jest.mock('hooks', () => ({useIsAuthenticated: jest.fn()}));
jest.mock('react-redux', () => ({useSelector: jest.fn()}));
jest.mock('./Home', () => () => <div>Chess lobby</div>);
jest.mock('./Match', () => () => null);
jest.mock('./Progress', () => () => <div>Private ratings</div>);
jest.mock('./Puzzles', () => ({guest}: {guest: boolean}) => <div>{guest ? 'Guest practice' : 'Rated training'}</div>);

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const renderChess = async (signedIn: boolean) => {
  (useIsAuthenticated as jest.Mock).mockReturnValue(signedIn);
  (useSelector as unknown as jest.Mock).mockReturnValue({id: signedIn ? 7 : null});
  await act(async () => {
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={['/chess/puzzles']}>
        <Routes>
          <Route element={<Chess />} path="/chess/*" />
        </Routes>
      </MemoryRouter>,
    );
  });
};

beforeEach(() => {
  container = document.createElement('div');
  root = createRoot(container);
});

afterEach(() => act(() => root.unmount()));

it('lets guests train and keeps progress private when the account changes', async () => {
  await renderChess(false);
  expect(container).toHaveTextContent('Guest practice');
  const selected = () => container.querySelector('[aria-current="page"]');
  expect(selected()).toHaveTextContent('Puzzles');
  await renderChess(true);
  expect(container).toHaveTextContent('Rated training');
  await act(async () => container.querySelector<HTMLAnchorElement>('a[href="/chess/progress"]')!.click());
  expect(selected()).toHaveTextContent('Progress');
  expect(container).toHaveTextContent('Private ratings');
  await renderChess(false);
  expect(container).not.toHaveTextContent('Private ratings');
  expect(container).toHaveTextContent('Sign in');
  expect(container.querySelector('a[href="/chess/home"]')).toHaveTextContent('Play');
});
