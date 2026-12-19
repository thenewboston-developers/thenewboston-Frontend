import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {TribesState} from 'types/tribes';

import Guide from './Guide';
import {testState} from './testState';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const catalog = (): TribesState['catalog'] => {
  const rules = testState().catalog;
  return {
    ...rules,
    recipes: {
      ...rules.recipes,
      smoked_fish: {inputs: {fish: 4}, seconds: 180, facility: null},
    },
  };
};
const render = async (rules?: TribesState['catalog'], path = '/tribes/guide') =>
  act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={[path]}>
        <Guide catalog={rules} />
      </MemoryRouter>,
    ),
  );
const changeInput = async (input: HTMLInputElement, value: string) => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', {bubbles: true}));
  });
};

const setCitizens = (value: number) =>
  changeInput(container.querySelector<HTMLInputElement>('input[type="range"]')!, String(value));

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('the guide offers an accessible food example while the live catalog is unavailable', async () => {
  await render();
  const slider = container.querySelector<HTMLInputElement>('input[type="range"]')!;
  const food = slider.closest('article')!;
  expect(slider).toHaveAccessibleName('Citizens to feed');
  expect(slider).toHaveAttribute('min', '1');
  expect(slider).toHaveAttribute('max', '24');
  expect(slider.value).toBe('8');
  expect(container).toHaveTextContent('The warehouse holds 10,000 items for each level');
  expect(container).toHaveTextContent('The food store holds 5,000 for each level');
  expect(food.querySelector('[aria-live="polite"]')).toHaveTextContent('24 meals / day');
  expect(food).toHaveTextContent('96 wheat to make them');
  expect(food).toHaveTextContent('One worker needs 1h 12m to craft that much bread');
  expect(food).toHaveTextContent('not your country’s current food supply');
  expect(container).toHaveTextContent('The live recipe catalog appears here when it finishes loading');
  expect(container.querySelector('table')).toBeNull();
});

test.each([
  [1, 3, 12, '9m'],
  [24, 72, 288, '3h 36m'],
])('feeding %i citizens updates meals, wheat and crafting time', async (citizens, meals, wheat, time) => {
  await render(catalog());
  await setCitizens(Number(citizens));
  const slider = container.querySelector<HTMLInputElement>('input[type="range"]')!;
  const food = slider.closest('article')!;
  expect(slider.value).toBe(String(citizens));
  expect(food.querySelector('[aria-live="polite"]')).toHaveTextContent(`${meals} meals / day`);
  expect(food).toHaveTextContent(`${wheat} wheat to make them`);
  expect(food).toHaveTextContent(`One worker needs ${time} to craft that much bread`);
});

test('arriving catalog rates and recipes recalculate the chosen population without resetting it', async () => {
  await render();
  await setCitizens(12);
  const rules = catalog();
  rules.food_per_member_day = 4;
  rules.recipes.bread = {inputs: {wheat: 6}, seconds: 90, facility: null};
  rules.recipes.smoked_fish = {inputs: {fish: 2}, seconds: 240, facility: null};
  await render(rules);
  const slider = container.querySelector<HTMLInputElement>('input[type="range"]')!;
  const food = slider.closest('article')!;
  expect(slider.value).toBe('12');
  expect(food.querySelector('[aria-live="polite"]')).toHaveTextContent('48 meals / day');
  expect(food).toHaveTextContent('288 wheat to make them');
  expect(food).toHaveTextContent('One worker needs 1h 12m to craft that much bread');
  expect(food).toHaveTextContent('6 wheat');
  expect(food).toHaveTextContent('2 fish → 1 smoked fish in 4m');
});

test('storage controls switch illustrative ownership and capacity with readable committed quantities', async () => {
  await render(catalog());
  const group = container.querySelector('[role="group"][aria-label="Storage example"]')!;
  const [pack, country] = Array.from(group.querySelectorAll('button'));
  const storage = group.closest('article')!.querySelector('[aria-live="polite"]')!;
  expect(pack).toHaveAccessibleName('Personal pack');
  expect(country).toHaveAccessibleName('Warehouse');
  expect(pack).toHaveAttribute('aria-pressed', 'true');
  expect(country).toHaveAttribute('aria-pressed', 'false');
  expect(storage).toHaveTextContent('Your pack');
  expect(storage).toHaveTextContent('Illustrative capacity');
  expect(storage).toHaveTextContent('92 / 100');
  expect(Array.from(storage.querySelectorAll('span')).map((item) => item.textContent?.trim())).toContain(
    'Available 56',
  );
  expect(storage).not.toHaveTextContent('56.00000000000001');

  await act(async () => country.click());
  expect(pack).toHaveAttribute('aria-pressed', 'false');
  expect(country).toHaveAttribute('aria-pressed', 'true');
  expect(storage).toHaveTextContent('Warehouse');
  expect(storage).toHaveTextContent('9,200 / 10,000');
  expect(Array.from(storage.querySelectorAll('span')).map((item) => item.textContent?.trim())).toEqual(
    expect.arrayContaining(['Available 5,600', 'In queued work 2,400', 'Listed for sale 1,200', 'Free 800']),
  );

  await act(async () => pack.click());
  expect(pack).toHaveAttribute('aria-pressed', 'true');
  expect(storage).toHaveTextContent('Your pack');
  expect(storage).toHaveTextContent('92 / 100');
});

test('the room of the warehouse and the food store follows the catalog', async () => {
  await render({
    ...catalog(),
    food_room_per_founder: 20,
    max_building_level: 4,
    store_room: {food_store: 800, warehouse: 2000},
  });
  const group = container.querySelector('[role="group"][aria-label="Storage example"]')!;
  const card = group.closest('article')!;
  await act(async () => group.querySelectorAll('button')[1].click());
  expect(card.querySelector('[aria-live="polite"]')).toHaveTextContent('1,840 / 2,000');
  expect(card).toHaveTextContent('The warehouse holds 2,000 items for each level');
  expect(card).toHaveTextContent('The food store holds 800 for each level');
  expect(card).toHaveTextContent('at least 20 for each citizen the country started with');
  expect(card).toHaveTextContent('grow by upgrading, up to level 4');
});

test('the guide explains food transfers, storage and what happens when a building fills up', async () => {
  await render(catalog());
  const work = container.querySelector('#guide-work')!;
  const space = container.querySelector('#guide-space')!;
  expect(container.querySelector('#guide-start')).toHaveTextContent(
    'open Inventory and move the meals to the food store',
  );
  expect(work).toHaveTextContent('Everything you gather goes into your own pack');
  expect(work).toHaveTextContent('A gather stops when your pack is full');
  expect(work).toHaveTextContent('The finished goods go back to the same owner');
  expect(work).toHaveTextContent('enter a quantity for one resource across all buildings');
  expect(work).toHaveTextContent('Use Collect everything to take all kinds of goods at once');
  expect(work).toHaveTextContent('The fullest buildings empty first');
  expect(work).toHaveTextContent('Anything that does not fit stays in the building');
  expect(work).toHaveTextContent('eaten hourly from the food store. Meals in a pack feed no one');
  expect(work.querySelector('img.harvest-art')).toHaveAttribute(
    'alt',
    'A wheat field, a farm building and a food store with sacks of grain, a barrel of fish and loaves of bread',
  );
  expect(space).toHaveTextContent('warehouse, food store, treasury, shipping depot, marketplace and town hall');
  expect(space).toHaveTextContent('If space is tight, look on other home plots too');
  expect(space).toHaveTextContent('Send goods abroad from the shipping depot');
  expect(space).toHaveTextContent('Goods move between a pack and a store only when a citizen moves them');
  expect(space).toHaveTextContent('Houses, the school or university and all six town buildings are permanent');
  expect(space).toHaveTextContent('Buy orders set aside TNB');
  expect(space).toHaveTextContent('Unpaid rewards return to the original wallet or treasury');
  expect(container).not.toHaveTextContent(/goes to the worker|fits in neither|Deliver meals|demolishing storage|silo/i);
});

test('the map examples match the tournament’s work areas and wagon reach', async () => {
  await render({...catalog(), work_reach: 2, haul_reach: 4});
  expect(container).toHaveTextContent('A 2 × 2 mine can work up to 36 tiles and a 3 × 3 farm up to 49');
  expect(container).toHaveTextContent('within 4 tiles of its walls');
  expect(container).toHaveTextContent('Compare the map’s output estimates before building');
  await render({...catalog(), work_reach: null});
  expect(container).toHaveTextContent('This tournament uses the older map');
  expect(container).not.toHaveTextContent(/Compare the map’s output|Compare the highlighted work areas/);
});

test('the handbook uses tournament research times, school costs and the correct building requirements', async () => {
  const rules = catalog();
  rules.balance = {
    research_seconds: [1800, 5400, 7200, 10800, 14400, 18000],
    school_costs: {'1': {timber: 37, stone: 42}},
  };
  rules.buildings.school = {resource: null, size: 3};
  rules.buildings.factory = {resource: null, size: 3, upgrades_from: 'workshop'};
  rules.buildings.shipyard = {resource: null, size: 3, coast_only: true};
  const building = {inputs: {timber: 20, stone: 20}, seconds: 3600, facility: null};
  rules.recipes.school = building;
  rules.recipes.factory = {...building, research_level: 4};
  rules.recipes.shipyard = {...building, research_level: 3};
  await render();
  expect(container).toHaveTextContent('1h, 2h, 4h for School 1–3');
  await render(rules);
  expect(container).toHaveTextContent('30m, 1h 30m, 2h for School 1–3 and 3h, 4h, 5h for University 1–3');
  const recipes = container.querySelector('[aria-label="Recipe reference"]')!;
  expect(recipes).toHaveTextContent('37 timber + 42 stone');
  expect(recipes).toHaveTextContent('Upgrade the workshop · Research at University 1');
  expect(recipes).toHaveTextContent('On coastal land · Research at School 3');
});

test('membership explains open enrollment and voting, even with an old catalog', async () => {
  await render({...catalog(), immigration_per_member: 30});
  const citizens = container.querySelector('#guide-citizens')!;
  expect(citizens).toHaveTextContent('Every country is open, with no limit on citizens.');
  expect(citizens).toHaveTextContent('When a ballot is open, any citizen can vote');
  expect(citizens).not.toHaveTextContent('150 TNB');
  expect(citizens).toHaveTextContent('Grant access beside your name');
  expect(citizens).toHaveTextContent('If removed, you stay enrolled');
  expect(container).toHaveTextContent('The highest score at the deadline wins');
  expect(container).toHaveTextContent('Unfilled buy orders and unpaid job rewards are refunded first');
});

test('explains how countries rank when their net damage is equal', async () => {
  await render();
  expect(container).toHaveTextContent('Your score is damage dealt minus damage received.');
  expect(container).toHaveTextContent('Starting plots don’t count.');
  const battle = container.querySelector('#guide-battle')!;
  expect(battle).toHaveTextContent('Only finished claims count.');
  expect(battle).toHaveTextContent(
    'If the plot counts also tie, the country that produced more goods since kickoff ranks higher.',
  );
  expect(battle).toHaveTextContent('Countries tied on all three share a rank.');
});

test('weapons and defenses are built where they stand and nothing mentions an armory', async () => {
  await render(catalog());
  const battle = container.querySelector('#guide-battle')!;
  expect(battle).toHaveTextContent('Citizens with shared access can build, repair and re-arm');
  expect(battle).toHaveTextContent('Weapons and defenses are built where they stand');
  expect(battle).toHaveTextContent('pick one from Weapons or Defense and place it on a tile');
  expect(battle).toHaveTextContent('Like a building, it can be finished at once with TNB while it is being built');
  expect(battle).toHaveTextContent('Only the leader launches an attack');
  expect(battle).toHaveTextContent('Attacks take two hours per plot');
  expect(battle).toHaveTextContent('A weapon listed for sale cannot fire');
  expect(battle).toHaveTextContent('A defense never moves and cannot be sold');
  expect(battle).toHaveTextContent('Defenses protect only their own plot');
  const checks = Array.from(battle.querySelectorAll('.battle-checklist span')).map((item) => item.textContent?.trim());
  expect(checks).toEqual(['Weapon finished', 'Armed and above zero health', 'Target in range', 'Not listed for sale']);
  expect(container).not.toHaveTextContent(/armory|deploy|craft (a )?weapons?|unplaced/i);
});

test('each chapter and the introductory shortcut link to an existing section', async () => {
  await render(catalog());
  const navigation = container.querySelector('nav[aria-label="Guide chapters"]')!;
  const chapters = Array.from(navigation.querySelectorAll<HTMLAnchorElement>('a'));
  expect(chapters).toHaveLength(5);
  const ids = chapters.map((link) => link.getAttribute('href')!.slice(1));
  expect(new Set(ids).size).toBe(chapters.length);
  for (const link of chapters) {
    expect(link).toHaveAccessibleName();
    const section = container.querySelector(link.getAttribute('href')!)!;
    expect(section?.tagName).toBe('SECTION');
    expect(section.querySelector('h2')).not.toBeNull();
  }
  const start = container.querySelector<HTMLAnchorElement>('a[href="#guide-start"]')!;
  expect(start).toHaveAccessibleName('Start with four simple moves');
  expect(container.querySelector('#guide-start ol')?.children).toHaveLength(4);
});

test('native reference disclosures expose recipe, weapon and defense details on demand', async () => {
  const rules = catalog();
  rules.buildings.furnace = {resource: null, size: 2};
  rules.buildings.warehouse = {resource: null, size: 3};
  rules.defenses.fortress = 400;
  rules.defense_sizes = {fortress: 2, stone_wall: 1};
  rules.recipes.iron_ingot = {inputs: {iron_ore: 2, coal: 1}, seconds: 180, facility: 'furnace'};
  rules.recipes.warehouse = {inputs: {timber: 20, stone: 20}, seconds: 3600, facility: null};
  await render(rules);
  const shelf = container.querySelector('#guide-reference')!;
  const [recipes, weapons] = Array.from(shelf.querySelectorAll('details'));
  const recipeSummary = recipes.querySelector('summary')!;
  const weaponSummary = weapons.querySelector('summary')!;
  // The warehouse stands on the capital from kickoff and cannot be built, so it is not a thing to make
  expect(recipeSummary).toHaveTextContent('Recipes · 5 things to make');
  expect(weaponSummary).toHaveTextContent('Weapons & defenses');
  expect(recipes).not.toHaveAttribute('open');
  expect(weapons).not.toHaveAttribute('open');

  await act(async () => recipeSummary.click());
  expect(recipes).toHaveAttribute('open');
  // Goods are made by hand or at the furnace or workshop, and whatever stands on a tile is built there
  const rows = Array.from(recipes.querySelectorAll('tbody tr')).map((row) =>
    Array.from(row.querySelectorAll('td')).map((cell) => cell.textContent),
  );
  expect(rows).toEqual([
    ['House', '20 timber + 20 stone', '1h 0m', 'On its own tiles'],
    ['Bread', '4 wheat', '3m', 'By hand'],
    ['Catapult', '20 lumber', '2h 0m', 'On its own tiles, needs a finished workshop'],
    ['Smoked fish', '4 fish', '3m', 'By hand'],
    ['Iron ingot', '2 iron ore + 1 coal', '3m', 'At the furnace'],
  ]);
  await act(async () => weaponSummary.click());
  expect(weapons).toHaveAttribute('open');
  expect(weapons).toHaveTextContent('Catapult');
  expect(weapons).toHaveTextContent('2 plots');
  expect(weapons).toHaveTextContent('3 × 3');
  expect(weapons).toHaveTextContent('Stone wall');
  expect(weapons).toHaveTextContent('100 health');
  // Each defense says how much ground it covers: a stone wall a single tile, a fortress four
  const defenses = Array.from(weapons.querySelectorAll('.defense-list > div')).map((entry) => entry.textContent);
  expect(defenses).toEqual(['Stone wall100 health1 tile', 'Fortress400 health2 × 2 tiles']);
  expect(weapons).toHaveTextContent('Defenses protect only the plot they stand on');
  await act(async () => recipeSummary.click());
  expect(recipes).not.toHaveAttribute('open');
});

test('a missing item offers the searchable catalog and preserves the search when returning from an item', async () => {
  await render(catalog(), '/tribes/guide?item=constructor');
  const finder = container.querySelector('#guide-items')!;
  expect(finder).toHaveTextContent('This item isn’t in the current catalog');
  const browse = finder.querySelector('button')!;
  await act(async () => browse.click());
  expect(finder.querySelector('a[href="/tribes/guide?item=wheat"]')).toHaveTextContent('Wheat');
  expect(finder.querySelector('a[href="/tribes/guide?item=stone_wall"]')).toHaveTextContent('Stone wall');
  const search = finder.querySelector<HTMLInputElement>('input[type="search"]')!;
  await changeInput(search, 'unlisted');
  expect(finder).toHaveTextContent('No matching items');
  await changeInput(search, 'SMOKED fi');
  expect(finder.querySelectorAll('a')).toHaveLength(1);
  const result = finder.querySelector<HTMLAnchorElement>('a')!;
  expect(result).toHaveTextContent('Smoked fish');
  await act(async () => result.click());
  expect(container.querySelector('[aria-label="Crafting tree"] a')).toHaveAccessibleName('Fish × 4');
  await act(async () => container.querySelector<HTMLAnchorElement>('a[href="/tribes/guide#guide-items"]')!.click());
  expect(container.querySelector('#guide-items input')).toHaveValue('SMOKED fi');
  expect(container.querySelector('#guide-items')).not.toHaveTextContent('isn’t in the current catalog');
});
