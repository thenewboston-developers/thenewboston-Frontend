import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getGameEarnings} from 'api/gameEarnings';
import {GameEarningsEntry, GameEarningsPage} from 'types/gameEarnings';

import Leaderboard from '.';

jest.mock('axios', () => ({isAxiosError: jest.fn(() => false)}));
jest.mock('api/gameEarnings', () => ({getGameEarnings: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const getEarningsMock = getGameEarnings as jest.MockedFunction<typeof getGameEarnings>;

const createEntry = (id: number, overrides: Partial<GameEarningsEntry> = {}): GameEarningsEntry => ({
  rank: id,
  rewarded_wins: 1,
  total_earned: 10,
  user: {avatar: null, id, username: `Player ${id}`},
  ...overrides,
});

const createPage = (results: GameEarningsEntry[], count = results.length): GameEarningsPage => ({
  count,
  next: null,
  previous: null,
  results,
});

const renderLeaderboard = async () => {
  await act(async () => {
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <Leaderboard />
      </MemoryRouter>,
    );
  });
};

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  getEarningsMock.mockReset();
  getEarningsMock.mockResolvedValue(createPage([]));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('asks for the Chess earnings and invites the first winner while there are none', async () => {
  await renderLeaderboard();
  expect(getEarningsMock).toHaveBeenCalledWith('chess', 1, 10, expect.any(AbortSignal));
  expect(container.querySelector('#top-earners')).toHaveAccessibleName('Top earners');
  expect(container).toHaveTextContent('The first spot is up for grabs.');
  expect(container.querySelector('table')).toBeNull();
});

it('lists earners with their rank, wins, earnings and a link to their profile', async () => {
  getEarningsMock.mockResolvedValue(
    createPage([
      createEntry(1, {rewarded_wins: 12, total_earned: 1200}),
      createEntry(2, {rewarded_wins: 1, total_earned: 100}),
      createEntry(4),
    ]),
  );
  await renderLeaderboard();
  const rows = Array.from(container.querySelectorAll('tbody tr'));
  expect(rows).toHaveLength(3);
  expect(rows[0]).toHaveTextContent('#1');
  expect(rows[0]).toHaveTextContent('12 rewarded wins');
  expect(rows[0]).toHaveTextContent('1,200TNB');
  expect(rows[1]).toHaveTextContent('1 rewarded win');
  expect(rows[1]).not.toHaveTextContent('1 rewarded wins');
  expect(rows[2]).toHaveTextContent('#4');
  const links = Array.from(rows[0].querySelectorAll('a'));
  expect(links.map((link) => link.getAttribute('href'))).toEqual(['/profile/1', '/profile/1']);
  // The avatar repeats the username's link, so only the name is announced and reached by keyboard
  expect(links[0]).toHaveAttribute('aria-hidden', 'true');
  expect(links[0]).toHaveAttribute('tabindex', '-1');
  expect(links[1]).toHaveTextContent('Player 1');
});

it('pages through the earners', async () => {
  getEarningsMock.mockResolvedValue(createPage([createEntry(1)], 25));
  await renderLeaderboard();
  await act(async () => {
    Array.from(container.querySelectorAll('button'))
      .find((element) => element.textContent === '2')!
      .click();
  });
  expect(getEarningsMock).toHaveBeenLastCalledWith('chess', 2, 10, expect.any(AbortSignal));
});

it('offers to try again when the earnings cannot be loaded', async () => {
  getEarningsMock.mockRejectedValueOnce(new Error('Offline'));
  await renderLeaderboard();
  expect(container.querySelector('[role="alert"]')).toHaveTextContent('We couldn’t load the leaderboard.');
  getEarningsMock.mockResolvedValue(createPage([createEntry(1)]));
  await act(async () => container.querySelector<HTMLButtonElement>('[role="alert"] button')!.click());
  expect(container.querySelector('[role="alert"]')).toBeNull();
  expect(container.querySelectorAll('tbody tr')).toHaveLength(1);
});
