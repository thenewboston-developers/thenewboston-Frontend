import {testState} from '../testState';

import {Catalog, craftingTree, guideItems, recipeInputs} from './crafting';

test('the guide combines item sources alphabetically and excludes town buildings and their recipes', () => {
  const {catalog} = testState();
  catalog.items = ['bread', 'fish', 'warehouse'];
  catalog.land.wilderness = {resource: 'animal_hide', price: 100};
  catalog.recipes.warehouse = catalog.recipes.house;
  catalog.units.scorpion = catalog.units.catapult;
  expect(guideItems(catalog)).toEqual([
    'animal_hide',
    'bread',
    'catapult',
    'farm',
    'fish',
    'house',
    'lumber',
    'scorpion',
    'stone',
    'stone_wall',
    'timber',
    'wheat',
  ]);
  expect(recipeInputs(catalog, 'warehouse')).toEqual({});
});

test('partial public catalogs without items or land still list ingredients and buildings', () => {
  const {buildings, defenses, recipes, units} = testState().catalog;
  expect(guideItems({buildings, defenses, recipes, units} as Catalog)).toEqual(
    expect.arrayContaining(['wheat', 'farm', 'lumber', 'catapult', 'stone_wall']),
  );
});

test('each branch scales to its parent and shared ingredients contribute to the raw totals every time', () => {
  const {catalog} = testState();
  catalog.recipes.siege_tower = {inputs: {lumber: 30, wheel: 4}, seconds: 14400, facility: 'workshop'};
  catalog.recipes.wheel = {inputs: {lumber: 4, iron_ingot: 1}, seconds: 300, facility: 'workshop'};
  catalog.recipes.iron_ingot = {inputs: {iron_ore: 2, coal: 1}, seconds: 180, facility: 'furnace'};
  catalog.recipes.lumber = {inputs: {timber: 2}, seconds: 120, facility: null};
  catalog.recipes.furnace = catalog.recipes.house;

  const {facilities, root, totals} = craftingTree(catalog, 'siege_tower');
  expect(root).toMatchObject({
    item: 'siege_tower',
    quantity: 1,
    children: [
      {item: 'lumber', quantity: 30, children: [{item: 'timber', quantity: 60}]},
      {
        item: 'wheel',
        quantity: 4,
        children: [
          {item: 'lumber', quantity: 16, children: [{item: 'timber', quantity: 32}]},
          {item: 'iron_ingot', quantity: 4},
        ],
      },
    ],
  });
  expect(Object.fromEntries(totals)).toEqual({timber: 92, iron_ore: 8, coal: 4});
  expect(facilities).toEqual(['workshop', 'furnace']);
});

test('school construction uses the tournament cost and a factory needs an existing workshop', () => {
  const {catalog} = testState();
  catalog.balance = {school_costs: {'1': {timber: 37, stone: 42}}};
  catalog.recipes.school = catalog.recipes.house;
  catalog.buildings.factory = {resource: null, size: 3, upgrades_from: 'workshop'};
  catalog.recipes.factory = catalog.recipes.house;
  catalog.recipes.workshop = catalog.recipes.house;
  expect(Object.fromEntries(craftingTree(catalog, 'school').totals)).toEqual({timber: 37, stone: 42});
  const {facilities, totals} = craftingTree(catalog, 'factory');
  expect(facilities).toEqual(['workshop']);
  expect(Object.fromEntries(totals)).toEqual({timber: 20, stone: 20});
});

test('a resource without a recipe is its own leaf', () => {
  const {catalog} = testState();
  const {root, totals} = craftingTree(catalog, 'wheat');
  expect(root).toEqual({item: 'wheat', quantity: 1, children: [], cycle: false});
  expect(Object.fromEntries(totals)).toEqual({wheat: 1});
});

test('a cycle stops at the repeated item without counting it or losing the other ingredients', () => {
  const {catalog} = testState();
  catalog.recipes.wheat = {inputs: {bread: 2, timber: 1}, seconds: 60, facility: null};
  const {root, totals} = craftingTree(catalog, 'bread');
  expect(root.children[0].children[0]).toEqual({item: 'bread', quantity: 8, children: [], cycle: true});
  expect(Object.fromEntries(totals)).toEqual({timber: 4});
});
