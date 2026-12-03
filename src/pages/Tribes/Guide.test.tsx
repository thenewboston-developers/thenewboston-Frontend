import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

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
const render = async (rules?: TribesState['catalog']) => act(async () => root.render(<Guide catalog={rules} />));
const setCitizens = async (value: number) => {
  const slider = container.querySelector<HTMLInputElement>('input[type="range"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(slider, String(value));
    slider.dispatchEvent(new Event('input', {bubbles: true}));
  });
};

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
  expect(country).toHaveAccessibleName('Country stores');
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
  expect(storage).toHaveTextContent('Country warehouse');
  expect(storage).toHaveTextContent('920 / 1,000');
  expect(Array.from(storage.querySelectorAll('span')).map((item) => item.textContent?.trim())).toEqual(
    expect.arrayContaining(['Available 560', 'In queued work 240', 'Listed for sale 120', 'Free 80']),
  );

  await act(async () => pack.click());
  expect(pack).toHaveAttribute('aria-pressed', 'true');
  expect(storage).toHaveTextContent('Your pack');
  expect(storage).toHaveTextContent('92 / 100');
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
  rules.defenses.fortress = 400;
  rules.defense_sizes = {fortress: 2, stone_wall: 1};
  await render(rules);
  const shelf = container.querySelector('#guide-reference')!;
  const [recipes, weapons] = Array.from(shelf.querySelectorAll('details'));
  const recipeSummary = recipes.querySelector('summary')!;
  const weaponSummary = weapons.querySelector('summary')!;
  expect(recipeSummary).toHaveTextContent(`Recipes · ${Object.keys(rules.recipes).length} things to make`);
  expect(weaponSummary).toHaveTextContent('Weapons & defenses');
  expect(recipes).not.toHaveAttribute('open');
  expect(weapons).not.toHaveAttribute('open');

  await act(async () => recipeSummary.click());
  expect(recipes).toHaveAttribute('open');
  const bread = Array.from(recipes.querySelectorAll('tbody tr')).find((row) => row.textContent?.includes('Bread'))!;
  expect(Array.from(bread.querySelectorAll('td')).map((cell) => cell.textContent)).toEqual([
    'Bread',
    '4 wheat',
    '3m',
    'None',
  ]);
  await act(async () => weaponSummary.click());
  expect(weapons).toHaveAttribute('open');
  expect(weapons).toHaveTextContent('Catapult');
  expect(weapons).toHaveTextContent('2 plots');
  expect(weapons).toHaveTextContent('3 × 3');
  expect(weapons).toHaveTextContent('Stone wall');
  expect(weapons).toHaveTextContent('100 defense');
  // Each defense says how much ground it covers: a stone wall a single tile, a fortress four
  const defenses = Array.from(weapons.querySelectorAll('.defense-list > div')).map((entry) => entry.textContent);
  expect(defenses).toEqual(['Stone wall100 defense1 tile', 'Fortress400 defense2 × 2 tiles']);
  await act(async () => recipeSummary.click());
  expect(recipes).not.toHaveAttribute('open');
});
