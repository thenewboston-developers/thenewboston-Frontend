import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, Route, Routes, useLocation} from 'react-router-dom';

import Unauthenticated from '.';

jest.mock('hooks', () => ({useIsAuthenticated: () => true}));
jest.mock('store', () => ({store: {getState: jest.fn()}}));
jest.mock('./forms/CreateAccountForm', () => () => null);
jest.mock('./forms/SignInForm', () => () => null);

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const Destination = () => {
  const location = useLocation();
  return <output>{location.pathname + location.search + location.hash}</output>;
};

const render = (path: string) => {
  act(() =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={[path]}>
        <Routes>
          <Route element={<Unauthenticated />} path="/create-account" />
          <Route element={<Unauthenticated />} path="/sign-in" />
          <Route element={<Destination />} path="*" />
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

it('takes a new member without a destination straight to games', () => {
  render('/create-account');
  expect(container.querySelector('output')).toHaveTextContent('/games');
});

it('keeps home as the default for returning members', () => {
  render('/sign-in');
  expect(container.querySelector('output')?.textContent).toBe('/');
});

it.each(['/posts/59', '/checkers/matches/123', '/exchange/trade/1?tab=sell#book', '/'])(
  'preserves the explicit safe destination %s after signup',
  (nextPath) => {
    render(`/create-account?${new URLSearchParams({next: nextPath})}`);
    expect(container.querySelector('output')?.textContent).toBe(nextPath);
  },
);

it.each(['https://evil.example/phishing', '//evil.example/phishing', '/\\evil.example/phishing'])(
  'falls back to games when a signup link supplies an unsafe destination %s',
  (nextPath) => {
    render(`/create-account?${new URLSearchParams({next: nextPath})}`);
    expect(container.querySelector('output')).toHaveTextContent('/games');
  },
);
