import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {Provider} from 'react-redux';
import {MemoryRouter, Route, Routes} from 'react-router-dom';
import {configureStore} from '@reduxjs/toolkit';
import axios from 'axios';

import assetPairs from 'store/assetPairs';
import {displayErrorToast} from 'utils/toasts';

import Trade from './index';

jest.mock('axios', () => ({get: jest.fn()}));
jest.mock('utils/authentication', () => ({authorizationHeaders: () => ({})}));
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn(), displayToast: jest.fn()}));
jest.mock('hooks', () => ({useIsAuthenticated: () => true}));
jest.mock('components/AuthButtons', () => () => null);
jest.mock('components/PageHeader', () => () => null);
jest.mock('components/EmptyPage', () => () => null);
jest.mock('containers/OrderBookWebSocket', () => () => null);
jest.mock('containers/TradeWebSocket', () => () => null);
jest.mock('./Chart', () => () => null);
jest.mock('./OrderBook', () => () => null);

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const get = axios.get as jest.Mock;
const pair = (id: number) => ({
  id,
  primary_currency: {id: id + 1, logo: 'coin.png', ticker: `COIN${id}`},
  secondary_currency: {id: 1, logo: 'tnb.png', ticker: 'TNB'},
});
const listCalls = () => get.mock.calls.filter(([url]) => url.endsWith('/asset-pairs'));
const walletCalls = () => get.mock.calls.filter(([url]) => url.endsWith('/wallets'));

let container: HTMLDivElement;
let modal: HTMLDivElement;
let root: Root;

beforeEach(() => {
  jest.clearAllMocks();
  container = document.createElement('div');
  modal = document.createElement('div');
  modal.id = 'modal-root';
  document.body.append(container, modal);
  root = createRoot(container);
  get.mockImplementation(async (url: string) => {
    if (url.endsWith('/asset-pairs')) return {data: {count: 2, results: [pair(1), pair(2)]}};
    if (url.endsWith('/wallets')) return {data: {results: [{balance: 100}]}};
    if (url.endsWith('/asset-pairs/1')) return {data: pair(1)};
    if (url.endsWith('/asset-pairs/2')) return {data: pair(2)};
    throw new Error('Pair not found');
  });
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  modal.remove();
});

const render = async (id: number) => {
  const store = configureStore({reducer: {assetPairs}});
  await act(async () => {
    root.render(
      <Provider store={store}>
        <MemoryRouter
          future={{v7_relativeSplatPath: true, v7_startTransition: true}}
          initialEntries={[`/exchange/trade/${id}`]}
        >
          <Routes>
            <Route path="/exchange/trade/:assetPairId" element={<Trade />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );
  });
};

it('loads only the selected pair, then fetches fresh choices when the selector opens', async () => {
  await render(1);
  expect(listCalls()).toHaveLength(0);
  expect(walletCalls()).toHaveLength(1);

  const selector = container.querySelector<HTMLButtonElement>('[aria-label="Change asset pair (COIN1)"]')!;
  await act(async () => selector.click());
  expect(listCalls()).toHaveLength(1);
  expect(listCalls()[0][1].params).toMatchObject({page: 1, page_size: 12});
  expect(walletCalls()).toHaveLength(1);

  await act(async () => modal.querySelector<HTMLImageElement>('[alt="COIN2 logo"]')!.click());
  expect(container.textContent).toContain('COIN2 / TNB');
  expect(get).toHaveBeenCalledWith(expect.stringMatching(/\/asset-pairs\/2$/), expect.anything());
  expect(listCalls()).toHaveLength(1);
});

it('still offers other markets when the requested pair is missing', async () => {
  await render(999);
  expect(displayErrorToast).toHaveBeenCalledWith('Error fetching asset pair');
  expect(listCalls()).toHaveLength(1);
  expect(container.querySelector('[aria-label="Select asset pair"]')).not.toBeNull();
  expect(walletCalls()).toHaveLength(0);
});
