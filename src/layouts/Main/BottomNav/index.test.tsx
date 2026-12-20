import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import BottomNav from './index';

const mockState = {isAuthenticated: true};

jest.mock('hooks', () => ({useIsAuthenticated: () => mockState.isAuthenticated}));
jest.mock('layouts/Main/icons', () => ({Coins: () => null}));
jest.mock('react-redux', () => ({useSelector: (selector: () => unknown) => selector()}));
jest.mock('selectors/state', () => ({getSelf: () => ({id: 7})}));
jest.mock('./BadgeCount', () => () => null);
jest.mock('./PopupMenu', () => ({isActive, options}: any) => (
  <div data-active={isActive} data-testid="more">
    {options.map(({isActive: isOptionActive, label}: any) => `${label}${isOptionActive ? '*' : ''}`).join(', ')}
  </div>
));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

const links = () =>
  Array.from(container.querySelectorAll('a')).map((link) => `${link.textContent} ${link.getAttribute('href')}`);
const more = () => container.querySelector('[data-testid="more"]') as HTMLElement;
const render = async (path = '/') => {
  await act(async () =>
    root.render(
      <MemoryRouter initialEntries={[path]}>
        <BottomNav />
      </MemoryRouter>,
    ),
  );
};

beforeEach(() => {
  mockState.isAuthenticated = true;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('puts the wallet of a member on the bar, and the profile behind More', async () => {
  await render();

  expect(links()).toEqual(['Chats /messages', 'Games /games', 'Notifications /notifications', 'Wallet /wallets']);
  expect(more().textContent).toBe('Currencies, Profile, Log out');
});

it('marks the wallet on its own pages and on the orders', async () => {
  await render('/wallets/orders');

  const wallet = Array.from(container.querySelectorAll('a')).find((link) => link.textContent === 'Wallet');
  expect(wallet!.getAttribute('aria-current')).toBe('page');
  expect(more().dataset.active).toBe('false');
});

it('marks More on the profile of the member, which is one of its entries', async () => {
  await render('/profile/7');

  expect(more().dataset.active).toBe('true');
  expect(more().textContent).toContain('Profile*');
});

it('shows a visitor the public sections and the way in, without a wallet', async () => {
  mockState.isAuthenticated = false;
  await render('/currencies/home');

  expect(links().map((link) => link.split(' ')[0])).toEqual(['Chats', 'Games', 'Currencies', 'Sign']);
  expect(links()[0]).toBe('Chats /messages');
  expect(more()).toBeNull();
});
