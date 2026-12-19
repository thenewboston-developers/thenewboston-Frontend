import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {TribesStanding, TribesState} from 'types/tribes';

import {testState} from '../testState';

import History, {Standings} from './index';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let state: TribesState;
const standing = (tribeId: number, name: string, rank: number, values: Partial<TribesStanding> = {}) => ({
  attacks: [],
  blocked: 0,
  defense: 0,
  incoming: 0,
  name,
  outgoing: 0,
  rank,
  raw_incoming: 0,
  score: 0,
  tribe_id: tribeId,
  ...values,
});
const cells = (row: number) =>
  Array.from(container.querySelectorAll(`tbody tr:nth-child(${row}) td`)).map((cell) => cell.textContent);
const panel = () => ({act: jest.fn(), busy: false, canPlay: true, now: Date.parse(state.server_time), state});

beforeEach(() => {
  state = testState();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('shows new claims ahead of production in live standings and on the final podium', async () => {
  state.tribes[0].territory = 43;
  state.tribes[1] = {...state.tribes[1], country_code: 'PS', name: 'Palestine', territory: 3};
  state.standings = [
    standing(2, 'Palestine', 1, {decided_by: 'new_plots', new_plots: 2, production: 0}),
    standing(1, 'United States', 2, {decided_by: 'new_plots', new_plots: 0, production: 310}),
  ];
  await act(async () => root.render(<Standings state={state} />));
  expect(container.querySelector('thead')).toHaveTextContent('New plotsGoods produced');
  expect(cells(1)).toEqual(['#1', 'PalestinePlaced by new plots', '0', '0', '0', '2', '0']);
  expect(cells(2)).toEqual(['#2', 'United StatesPlaced by new plots', '0', '0', '0', '0', '310']);
  expect(container).toHaveTextContent('Starting plots don’t count.');
  expect(container).not.toHaveTextContent('Land held');

  state.tournament.status = 'finished';
  state.battle = {attacks: [], standings: state.standings};
  delete state.standings;
  await act(async () => root.render(<History {...panel()} />));
  expect(container.querySelector('[aria-label="Rank 1"]')).toHaveTextContent('Palestine0 net2 new plots');
  expect(container.querySelector('[aria-label="Rank 2"]')).toHaveTextContent('United States0 net0 new plots');
});

test('keeps land held and its original explanation in results that counted starting land', async () => {
  state.tournament.status = 'finished';
  state.standings = [
    standing(1, 'United States', 1, {decided_by: 'territory', production: 310, territory: 43}),
    standing(2, 'India', 2, {decided_by: 'territory', production: 0, territory: 2}),
  ];
  await act(async () => root.render(<Standings state={state} tribe={state.tribes[0]} />));
  expect(Array.from(container.querySelectorAll('th')).map((cell) => cell.textContent)).toEqual([
    'Rank',
    'Country',
    'Score',
    'Dealt',
    'Received',
    'Land held',
    'Goods produced',
  ]);
  expect(cells(1)).toEqual(['#1', 'United StatesPlaced by land held', '0', '0', '0', '43', '310']);
  expect(cells(2)).toEqual(['#2', 'IndiaPlaced by land held', '0', '0', '0', '2', '0']);
  expect(container).toHaveTextContent(
    'Countries level on score are placed by the land they hold, then by the goods they have produced.',
  );
});

test('keeps the standings of a tournament settled before land and goods were counted as they were', async () => {
  state.tournament.status = 'finished';
  state.standings = [standing(1, 'United States', 1, {score: 40}), standing(2, 'India', 2, {score: -40})];
  await act(async () => root.render(<Standings state={state} tribe={state.tribes[0]} />));
  expect(container.querySelectorAll('th')).toHaveLength(5);
  expect(cells(1)).toEqual(['#1', 'United States', '+40', '0', '0']);
  expect(container).not.toHaveTextContent('Countries level on score');
});

test('names the figure that put a country on its step of the podium, and a capital in the war log', async () => {
  state.tournament.status = 'finished';
  state.standings = [
    standing(1, 'United States', 1, {decided_by: 'production', new_plots: 3, production: 1250}),
    standing(2, 'India', 2, {decided_by: 'production', new_plots: 3, production: 4}),
  ];
  state.attacks = [
    {
      attacker_id: 1,
      forecast: {
        ammunition: {},
        defenses: [],
        distance: 2,
        landed: 80,
        lands_at: '2026-12-10T16:00:00Z',
        score: 80,
        sent: 80,
        stopped: 0,
        target_health: 1000,
        target_id: 70,
        target_item: 'town_hall',
        target_plot_id: 3,
        target_remaining: 920,
        target_tribe_id: 2,
        wasted: 0,
      },
      id: 4,
      lands_at: '2026-12-10T16:00:00Z',
      launched_at: '2026-12-10T12:00:00Z',
      result: null,
      sent: 80,
      status: 'in_flight',
      target_id: 70,
      target_item: 'town_hall',
      target_plot_id: 3,
      target_tribe_id: 2,
      weapons: [{damage: 80, id: 1, item: 'catapult', plot_id: 1}],
    },
  ];
  await act(async () => root.render(<History {...panel()} tribe={state.tribes[0]} />));
  expect(container.querySelector('[aria-label="Rank 1"]')).toHaveTextContent('0 net1,250 goods produced');
  expect(container.querySelector('[aria-label="Rank 2"]')).toHaveTextContent('0 net4 goods produced');
  expect(container).toHaveTextContent('Capital · ');
  expect(container.querySelector('[aria-label="Attack forecast"]')).toHaveTextContent('Capital: 920 health left');
});
