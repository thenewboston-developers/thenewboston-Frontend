import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, Route, Routes, useLocation} from 'react-router-dom';

import {getAssetPair} from 'api/assetPairs';

import LegacyExchangeRedirect from './LegacyExchangeRedirect';

jest.mock('api/assetPairs', () => ({getAssetPair: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

const Location = () => <p>{useLocation().pathname}</p>;

const render = async (path: string) => {
  await act(async () =>
    root.render(
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<LegacyExchangeRedirect />} path="/exchange/*" />
          <Route element={<Location />} path="*" />
        </Routes>
      </MemoryRouter>,
    ),
  );
};

beforeEach(() => {
  jest.clearAllMocks();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it.each([
  ['/exchange', '/currencies/home'],
  ['/exchange/home', '/currencies/home'],
  ['/exchange/anything-else', '/currencies/home'],
  ['/exchange/orders', '/wallets/orders'],
  ['/exchange/learn-more', '/currencies/learn-more'],
])('sends %s to %s', async (from, to) => {
  await render(from);

  expect(container.textContent).toBe(to);
  expect(getAssetPair).not.toHaveBeenCalled();
});

it('sends a trading pair to the page of the currency it sells', async () => {
  (getAssetPair as jest.Mock).mockResolvedValue({id: 12, primary_currency: {id: 7}});

  await render('/exchange/trade/12');

  expect(getAssetPair).toHaveBeenCalledWith('12');
  expect(container.textContent).toBe('/currencies/7');
});

it('falls back to the list of currencies when the pair is unknown', async () => {
  (getAssetPair as jest.Mock).mockRejectedValue(new Error('not found'));

  await render('/exchange/trade/999');

  expect(container.textContent).toBe('/currencies/home');
});
