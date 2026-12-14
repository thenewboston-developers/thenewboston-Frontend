import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getMarketplaceSummary, getMyBounties} from 'api/marketplace';

import {apiError, buttonWithText, click, flush, makeListItem} from '../testFixtures';

import MyBounties from '.';

jest.mock('axios', () => ({}));
jest.mock('api/marketplace', () => ({getMarketplaceSummary: jest.fn(), getMyBounties: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const summary = {
  applications: {},
  created: {counts: {draft: 1, open: 2, submitted: 1}, outstanding_escrow: 750, total_funded: 1000},
  work: {completed: 0, counts: {}, total_earned: 0},
};

const tab = (label: string) =>
  Array.from(container.querySelectorAll('[role="tab"]')).find((element) =>
    element.textContent?.startsWith(label),
  ) as HTMLElement;

const render = async () => {
  await act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <MyBounties />
      </MemoryRouter>,
    ),
  );
  await flush();
};

beforeEach(() => {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  (getMarketplaceSummary as jest.Mock).mockResolvedValue(summary);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.clearAllMocks();
});

it('shows the escrow still held and the open bounties with their applications', async () => {
  (getMyBounties as jest.Mock).mockResolvedValue({count: 1, next: null, previous: null, results: [makeListItem()]});

  await render();

  expect(container).toHaveTextContent('Held in escrow750 TNB');
  expect(container).toHaveTextContent('Total funded1,000 TNB');
  expect(tab('Open')).toHaveTextContent('Open (2)');
  expect(container).toHaveTextContent('2 applications');
  expect(getMyBounties).toHaveBeenCalledWith({page: 1, page_size: 10, status: 'open'}, expect.any(AbortSignal));
});

it('loads the bounties of the chosen tab and says when there are none', async () => {
  (getMyBounties as jest.Mock).mockResolvedValue({count: 0, next: null, previous: null, results: []});

  await render();
  await click(tab('Cancelled'));
  await flush();

  expect(getMyBounties).toHaveBeenLastCalledWith(
    {page: 1, page_size: 10, status: 'cancelled,expired'},
    expect.any(AbortSignal),
  );
  expect(container).toHaveTextContent('Nothing cancelled');
});

it('explains a failure and loads again on request', async () => {
  (getMyBounties as jest.Mock).mockRejectedValueOnce(apiError(500, {message: 'Server error'}));

  await render();
  expect(container).toHaveTextContent('Server error');

  (getMyBounties as jest.Mock).mockResolvedValue({count: 1, next: null, previous: null, results: [makeListItem()]});
  await click(buttonWithText(container, 'Try again'));
  await flush();

  expect(container).toHaveTextContent('Fix the login form');
});
