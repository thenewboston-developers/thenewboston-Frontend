import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getBounties} from 'api/marketplace';
import {useIsAuthenticated} from 'hooks';

import {apiError, buttonWithText, click, flush, makeListItem} from '../testFixtures';

import Discover, {PAGE_SIZE} from '.';

jest.mock('axios', () => ({}));
jest.mock('api/marketplace', () => ({getBounties: jest.fn()}));
jest.mock('hooks', () => ({useIsAuthenticated: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const page = (results = [makeListItem()], count = results.length) => ({count, next: null, previous: null, results});

const render = async (path = '/marketplace/home') => {
  await act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={[path]}>
        <Discover />
      </MemoryRouter>,
    ),
  );
};

beforeEach(() => {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  (useIsAuthenticated as jest.Mock).mockReturnValue(true);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.clearAllMocks();
});

it('shows each open bounty with its reward, escrow and creator, and the count from the API', async () => {
  (getBounties as jest.Mock).mockResolvedValue(page([makeListItem()], 14));

  await render();

  const card = container.querySelector('article')!;
  expect(container).toHaveTextContent('14 open bounties');
  expect(card).toHaveTextContent('Fix the login form');
  expect(card).toHaveTextContent('250 TNB');
  expect(card).toHaveTextContent('Reward in escrow');
  expect(card).toHaveTextContent('creator_kim');
  expect(card).toHaveTextContent('react');
  expect(card.querySelector('a')).toHaveAttribute('href', '/marketplace/bounties/31');
  expect(getBounties).toHaveBeenCalledWith(
    expect.objectContaining({ordering: '-published_at', page: 1, page_size: PAGE_SIZE}),
    expect.any(AbortSignal),
  );
});

it('shows a loader until the bounties arrive', async () => {
  (getBounties as jest.Mock).mockReturnValue(
    new Promise(() => {
      // Never settles, so the page stays loading
    }),
  );

  await render();

  expect(container.querySelector('[role="status"]')).toHaveAttribute('aria-busy', 'true');
});

it('invites members to post the first bounty when there are none', async () => {
  (getBounties as jest.Mock).mockResolvedValue(page([]));

  await render();

  expect(container).toHaveTextContent('No open bounties yet');
  expect(container).toHaveTextContent('Post the first bounty');
});

it('offers to clear the filters when nothing matches them', async () => {
  (getBounties as jest.Mock).mockResolvedValue(page([]));

  await render('/marketplace/home?category=security&skill=rust');

  expect(getBounties).toHaveBeenCalledWith(
    expect.objectContaining({category: 'security', skill: 'rust'}),
    expect.any(AbortSignal),
  );
  expect(container).toHaveTextContent('No matching bounties');

  (getBounties as jest.Mock).mockResolvedValue(page());
  await click(buttonWithText(container, 'Clear filters'));
  await flush();

  expect(getBounties).toHaveBeenLastCalledWith(
    expect.not.objectContaining({category: 'security'}),
    expect.any(AbortSignal),
  );
  expect(container).toHaveTextContent('Fix the login form');
});

it('explains a failure and loads again on request', async () => {
  (getBounties as jest.Mock).mockRejectedValueOnce(apiError(500, {message: 'Server error'}));

  await render();
  expect(container).toHaveTextContent('Something went wrong');

  (getBounties as jest.Mock).mockResolvedValue(page());
  await click(buttonWithText(container, 'Try again'));
  await flush();

  expect(container).toHaveTextContent('Fix the login form');
});
