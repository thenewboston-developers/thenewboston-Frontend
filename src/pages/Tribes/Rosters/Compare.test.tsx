import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {Tribe, TribesState} from 'types/tribes';

import Compare from './Compare';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

const country = (id: number, name: string, members: number, shelter: number, hungry = false) => ({
  country_code: name.slice(0, 2).toUpperCase(),
  hungry,
  id,
  members: Array.from({length: members}, (_, index) => ({id: id * 100 + index, username: `p${id}${index}`})),
  name,
  shelter,
});
const state = {
  battle: null,
  catalog: {
    buildings: {farm: {}, house: {}, quarry: {}},
    defenses: {stone_wall: 20},
    town: [],
    units: {catapult: {damage: 10}},
  },
  plots: [
    {buildings: ['farm', 'quarry', 'house'], id: 1, tribe_id: 1},
    {buildings: [], id: 2, tribe_id: 1},
    {buildings: ['farm'], id: 3, tribe_id: 2},
    {buildings: [], id: 4, tribe_id: 3},
  ],
  tournament: {id: 5, status: 'active'},
  tribes: [country(1, 'Canada', 2, 3), country(2, 'Brazil', 3, 3, true), country(3, 'Kenya', 1, 2)],
  units: [
    {id: 1, item: 'catapult', quantity: 1, tribe_id: 1},
    {id: 2, item: 'catapult', quantity: 1, tribe_id: 2},
    {id: 3, item: 'catapult', quantity: 1, tribe_id: 2},
    {id: 4, item: 'stone_wall', quantity: 1, tribe_id: 1},
  ],
} as unknown as TribesState;
const render = async (snapshot: TribesState, tribe?: Tribe) =>
  act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <Compare state={snapshot} tribe={tribe} />
      </MemoryRouter>,
    ),
  );
const names = () => Array.from(container.querySelectorAll('tbody th strong')).map((cell) => cell.textContent);

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('shows where the player’s country stands and sorts the countries by any measure', async () => {
  await render(state, state.tribes[0]);
  expect(container).toHaveTextContent('Where Canada stands among 3 countries.');
  expect(
    Array.from(container.querySelectorAll('[aria-label="Where Canada stands"] > span')).map((tile) => tile.textContent),
  ).toEqual(['2ndAttack', '1stDefense', '1stLand', '1stBuildings', '2ndCitizens']);
  // Sorted by attack at first, the player's own country marked, and a hungry country flagged
  expect(names()).toEqual(['Brazil', 'Canada', 'Kenya']);
  expect(container.querySelector('tbody tr:nth-child(2)')).toHaveTextContent('Your country');
  expect(container.querySelector('tbody tr:nth-child(1)')).toHaveTextContent('Hungry');
  expect(container.querySelector('tbody tr:nth-child(2) td:last-child')).toHaveTextContent('2');
  // The leader of each column carries a trophy, so first place does not rest on color alone
  const columns = Array.from(container.querySelectorAll('thead th')).map((cell) => cell.textContent);
  const leads = (row: number) =>
    Array.from(container.querySelectorAll(`tbody tr:nth-child(${row}) > td`))
      .map((cell, index) => (cell.querySelector('[aria-label="The most of any country"]') ? columns[index + 1] : null))
      .filter(Boolean);
  expect([leads(1), leads(2), leads(3)]).toEqual([['Attack', 'Citizens'], ['Defense', 'Land', 'Buildings'], []]);
  expect(container.querySelectorAll('[aria-label="Where Canada stands"] svg')).toHaveLength(3);
  const sort = (name: string) =>
    Array.from(container.querySelectorAll('thead button')).find((button) => button.textContent === name)!;
  await act(async () => (sort('Land') as HTMLButtonElement).click());
  expect(sort('Land')).toHaveAttribute('aria-pressed', 'true');
  expect(sort('Land').closest('th')).toHaveAttribute('aria-sort', 'descending');
  expect(names()).toEqual(['Canada', 'Brazil', 'Kenya']);
});

it('says nobody has anything yet rather than giving everyone first place', async () => {
  const empty = {...state, plots: [], units: []} as unknown as TribesState;
  await render(empty, empty.tribes[2]);
  expect(
    Array.from(container.querySelectorAll('[aria-label="Where Kenya stands"] > span')).map((tile) => tile.textContent),
  ).toEqual(['No one yetAttack', 'No one yetDefense', 'No one yetLand', 'No one yetBuildings', '3rdCitizens']);
  // Someone without a country sees the table alone
  await render(empty);
  expect(container.querySelector('[aria-label^="Where"]')).toBeNull();
  expect(container).toHaveTextContent('Compare the strength and size of each country.');
});

it('opens each capital from the country name, including when viewing as a spectator', async () => {
  await render(state);
  expect(container.querySelector('a[aria-label="Visit Brazil’s capital"]')).toHaveAttribute(
    'href',
    '/tribes/tournaments/5/world?plot=3',
  );
  expect(container.querySelector('a[aria-label="Visit Canada’s capital"]')).toHaveAttribute(
    'href',
    '/tribes/tournaments/5/world?plot=1',
  );
});

it('shows the leaders by official rank even when every score is zero and the largest country is last', async () => {
  const standings = state.tribes.map((tribe, index) => ({
    attacks: [],
    blocked: 0,
    defense: 0,
    incoming: 0,
    name: tribe.name,
    new_plots: index === 0 ? 0 : 1,
    outgoing: 0,
    production: 0,
    rank: index === 0 ? 3 : 1,
    raw_incoming: 0,
    score: 0,
    tribe_id: tribe.id,
  }));
  await render({...state, standings}, state.tribes[1]);
  expect(names()).toEqual(['Brazil', 'Kenya', 'Canada']);
  expect(container.querySelector('[aria-label="Where Brazil stands"]')).toHaveTextContent('joint 1stScore');
  expect(container.querySelectorAll('[aria-label="First place in the standings"]')).toHaveLength(2);
  expect(container).toHaveTextContent('Starting plots don’t count.');
});

it('ranks live scores including zero and hides scores during setup', async () => {
  const standings = [0, -10, 10].map((score, index) => ({
    attacks: [],
    blocked: 0,
    defense: 0,
    incoming: Math.max(0, -score),
    name: state.tribes[index].name,
    outgoing: Math.max(0, score),
    rank: [2, 3, 1][index],
    raw_incoming: Math.max(0, -score),
    score,
    tribe_id: state.tribes[index].id,
  }));
  const live = {...state, standings};
  await render(live, state.tribes[0]);
  expect(names()).toEqual(['Kenya', 'Canada', 'Brazil']);
  expect(container.querySelector('[aria-label="Where Canada stands"]')).toHaveTextContent('2ndScore');
  await render({...live, tournament: {...state.tournament, status: 'upcoming'}});
  expect(container.querySelector('thead')).not.toHaveTextContent('Score');
});
