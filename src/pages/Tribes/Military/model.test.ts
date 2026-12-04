import {TribesJob, TribesUnit} from 'types/tribes';

import {testState} from '../testState';

import {
  aimed,
  closedReason,
  enoughFor,
  forceGroups,
  readiness,
  readinessNote,
  weaponPlan,
  weaponsUnderWay,
} from './model';

// The test tournament's server time. Its work queue is 24 hours long and it ends a week after it began.
const NOW = Date.parse('2026-12-10T12:00:00Z');

const job = (values: Partial<TribesJob> = {}): TribesJob => ({
  completed: 0,
  destination: null,
  end_at: '2026-12-10T14:00:00Z',
  id: 1,
  item: 'catapult',
  kind: 'craft',
  plot_id: null,
  quantity: 1,
  source: 'tribe',
  start_at: '2026-12-10T12:00:00Z',
  status: 'working',
  tribe_id: 1,
  user_id: 1,
  ...values,
});

// A country that can make the test catalog's catapult (20 lumber, two hours, in a workshop) from its storage, and a
// battering ram (6 lumber and an iron ingot, ten minutes, no facility)
const armed = () => {
  const state = testState();
  state.catalog.recipes.battering_ram = {facility: null, inputs: {iron_ingot: 1, lumber: 6}, seconds: 600};
  state.catalog.units.battering_ram = {damage: 8, range: 1, sea: false, size: 2};
  state.plots[0].buildings = ['workshop'];
  state.tribes[0].inventory = {iron_ingot: 2, lumber: 45};
  return state;
};

describe('weaponPlan', () => {
  it('schedules a weapon that can be made now', () => {
    const state = armed();
    const plan = weaponPlan(state, state.tribes[0], 'catapult', 'tribe', NOW);
    expect(plan.blocker).toBeNull();
    expect(plan.parts).toEqual([{each: 20, have: 45, item: 'lumber', need: 20, short: false}]);
    expect(plan.startsAt).toBe(NOW);
    expect(plan.readyAt).toBe(NOW + 7200000);
  });

  it('starts it after the work the player already has queued', () => {
    const state = armed();
    state.jobs = [job({end_at: '2026-12-10T15:00:00Z', item: 'bread'})];
    const plan = weaponPlan(state, state.tribes[0], 'catapult', 'tribe', NOW);
    expect(plan.blocker).toBeNull();
    expect(plan.startsAt).toBe(Date.parse('2026-12-10T15:00:00Z'));
    expect(plan.readyAt).toBe(Date.parse('2026-12-10T17:00:00Z'));
  });

  it('names a facility the country lacks, and says when one being built is ready', () => {
    const state = armed();
    state.plots[0].buildings = [];
    expect(weaponPlan(state, state.tribes[0], 'catapult', 'tribe', NOW).blocker).toEqual({
      facility: 'workshop',
      kind: 'facility',
      readyAt: null,
    });
    // A workshop under construction is on the plot already, with the job that builds it
    state.plots[0].buildings = ['workshop'];
    state.jobs = [job({end_at: '2026-12-10T12:30:00Z', item: 'workshop', kind: 'build', user_id: 2})];
    expect(weaponPlan(state, state.tribes[0], 'catapult', 'tribe', NOW).blocker).toEqual({
      facility: 'workshop',
      kind: 'facility',
      readyAt: Date.parse('2026-12-10T12:30:00Z'),
    });
    // A weapon that needs no facility is not held up by it
    expect(weaponPlan(state, state.tribes[0], 'battering_ram', 'tribe', NOW).blocker).toBeNull();
  });

  it('offers the other store when it holds what the chosen one lacks', () => {
    const state = armed();
    const plan = weaponPlan(state, state.tribes[0], 'battering_ram', 'personal', NOW);
    expect(plan.blocker).toEqual({fix: 'switch', kind: 'materials', other: 'tribe', short: ['iron_ingot', 'lumber']});
    expect(plan.parts.map((entry) => [entry.item, entry.have, entry.need])).toEqual([
      ['iron_ingot', 0, 1],
      ['lumber', 0, 6],
    ]);
    // The other way round, the pack is offered
    state.viewer!.inventory = {iron_ingot: 1, lumber: 6};
    state.tribes[0].inventory = {iron_ingot: 1};
    expect(weaponPlan(state, state.tribes[0], 'battering_ram', 'tribe', NOW).blocker).toEqual({
      fix: 'switch',
      kind: 'materials',
      other: 'personal',
      short: ['lumber'],
    });
  });

  it('tells apart materials split between the two stores from materials the country does not have', () => {
    const state = armed();
    state.viewer!.inventory = {lumber: 4};
    state.tribes[0].inventory = {iron_ingot: 1, lumber: 2};
    expect(weaponPlan(state, state.tribes[0], 'battering_ram', 'personal', NOW).blocker).toMatchObject({
      fix: 'combine',
      short: ['iron_ingot', 'lumber'],
    });
    state.tribes[0].inventory = {iron_ingot: 1, lumber: 1};
    expect(weaponPlan(state, state.tribes[0], 'battering_ram', 'tribe', NOW).blocker).toMatchObject({
      fix: 'none',
      short: ['lumber'],
    });
  });

  it('says whether a full queue or the end of the tournament leaves no room', () => {
    const state = armed();
    // Twenty-three hours are booked, so two more do not fit in a day's queue
    state.jobs = [job({end_at: '2026-12-11T11:00:00Z', item: 'bread'})];
    expect(weaponPlan(state, state.tribes[0], 'catapult', 'tribe', NOW).blocker).toEqual({
      kind: 'queue',
      reason: 'full',
    });
    expect(weaponPlan(state, state.tribes[0], 'battering_ram', 'tribe', NOW).blocker).toBeNull();
    // The queue is empty, but the tournament ends in an hour
    state.jobs = [];
    state.tournament.ends_at = '2026-12-10T13:00:00Z';
    expect(weaponPlan(state, state.tribes[0], 'catapult', 'tribe', NOW).blocker).toEqual({
      kind: 'queue',
      reason: 'ends',
    });
    // Work that ends with the tournament still counts, as it does on the server
    state.tournament.ends_at = '2026-12-10T14:00:00Z';
    expect(weaponPlan(state, state.tribes[0], 'catapult', 'tribe', NOW).blocker).toBeNull();
  });
});

describe('enoughFor', () => {
  it('counts how many a store’s materials would make', () => {
    const state = armed();
    expect(enoughFor(state, state.tribes[0], 'catapult', 'tribe')).toBe(2);
    expect(enoughFor(state, state.tribes[0], 'battering_ram', 'tribe')).toBe(2);
    expect(enoughFor(state, state.tribes[0], 'battering_ram', 'personal')).toBe(0);
  });
});

describe('weaponsUnderWay', () => {
  it('lists the country’s unfinished weapons, the first to be ready first', () => {
    const state = armed();
    state.jobs = [
      job({end_at: '2026-12-10T18:00:00Z', id: 1, start_at: '2026-12-10T16:00:00Z', status: 'queued'}),
      job({end_at: '2026-12-10T12:10:00Z', id: 2, item: 'battering_ram', user_id: 2}),
      // Goods, finished weapons and another country's weapons are left out
      job({id: 3, item: 'bread'}),
      job({id: 4, status: 'completed'}),
      job({id: 5, status: 'cancelled'}),
      job({id: 6, tribe_id: 2, user_id: 3}),
    ];
    expect(weaponsUnderWay(state, state.tribes[0]).map((entry) => entry.id)).toEqual([2, 1]);
    expect(weaponsUnderWay(state)).toEqual([]);
  });
});

describe('closedReason', () => {
  it('says why weapons cannot be made', () => {
    const state = armed();
    const [tribe] = state.tribes;
    expect(closedReason(state, tribe, true, NOW)).toBeNull();
    expect(closedReason({...state, viewer: null}, tribe, false, NOW)).toBe('Sign in to make weapons.');
    expect(closedReason({...state, tournament: {...state.tournament, status: 'finished'}}, tribe, false, NOW)).toMatch(
      /tournament is over/,
    );
    expect(closedReason({...state, tournament: {...state.tournament, status: 'upcoming'}}, tribe, false, NOW)).toMatch(
      /once the tournament begins/,
    );
    expect(closedReason(state, tribe, false, Date.parse(state.tournament.ends_at))).toMatch(/final battle cutoff/);
    expect(closedReason(state, undefined, false, NOW)).toBe('Join a country to make weapons.');
  });
});

// The country at arms: a catapult aimed at India, a galley that stands on a plot without a target, a catapult whose
// target has moved out of range, a ram in the armory and three walls, on two plots of which the second is the capital
const atArms = () => {
  const state = testState();
  state.catalog.defenses = {barricade: 30, stone_wall: 100};
  state.catalog.units = {
    battering_ram: {damage: 8, range: 1, sea: false, size: 2},
    catapult: {damage: 80, range: 2, sea: false, size: 3},
    war_galley: {damage: 60, range: 2, sea: true, size: 3},
  };
  const unit = (id: number, item: string, values: Partial<TribesUnit> = {}): TribesUnit => ({
    controller_id: 1,
    id,
    item,
    plot_id: 1,
    quantity: 1,
    size: 1,
    target_id: null,
    tribe_id: 1,
    valid_target_ids: [],
    x: id,
    y: 0,
    ...values,
  });
  state.units = [
    unit(9, 'stone_wall', {plot_id: 4}),
    unit(1, 'catapult', {target_id: 2, valid_target_ids: [2]}),
    unit(2, 'war_galley', {valid_target_ids: [2]}),
    unit(3, 'catapult', {target_id: 2}),
    unit(4, 'battering_ram', {plot_id: null, x: null, y: null}),
    unit(7, 'stone_wall'),
    unit(8, 'stone_wall'),
    unit(6, 'barricade'),
    // Another country's weapon is none of this
    unit(20, 'catapult', {target_id: 1, tribe_id: 2, valid_target_ids: [1]}),
  ];
  return state;
};

describe('readiness', () => {
  it('counts the attack the way the battle will: only weapons placed and aimed at a country in range', () => {
    const state = atArms();
    const ready = readiness(state, state.tribes[0]);
    expect(ready.attack).toBe(228);
    expect(ready.counted).toBe(80);
    expect(ready.aims.map((aim) => [aim.country.name, aim.damage])).toEqual([['India', 80]]);
    expect(ready.unaimed.map((unit) => unit.id)).toEqual([2, 3]);
    expect(ready.unaimedDamage).toBe(140);
    expect(ready.waiting.map((unit) => unit.id)).toEqual([4]);
    expect(ready.waitingDamage).toBe(8);
    expect(ready.weapons).toBe(4);
  });

  it('adds up every defense, wherever it stands', () => {
    const state = atArms();
    const ready = readiness(state, state.tribes[0]);
    expect(ready.defense).toBe(330);
    expect(ready.defenses).toBe(4);
  });
});

describe('readinessNote', () => {
  it('names the weapon without a target first, and who can aim it when the viewer cannot', () => {
    const state = atArms();
    state.units = state.units.filter((unit) => unit.id !== 3);
    const ready = readiness(state, state.tribes[0]);
    expect(readinessNote(state, ready)).toEqual({
      aim: state.units.find((unit) => unit.id === 2),
      lead: 'War galley has no target.',
      rest: 'Its 60 damage will not count.',
      tone: 'alert',
    });
    expect(readinessNote(state, ready, 'maya').rest).toBe('Its 60 damage will not count until maya aims it.');
    expect(readinessNote(state, ready, null).rest).toBe('Its 60 damage will not count until a leader aims it.');
  });

  it('counts several weapons without a target together', () => {
    const state = atArms();
    const note = readinessNote(state, readiness(state, state.tribes[0]));
    expect(note.lead).toBe('2 weapons have no target.');
    expect(note.rest).toBe('Their 140 damage will not count.');
    expect(note.aim?.id).toBe(2);
  });

  it('turns to the armory once every placed weapon is aimed', () => {
    const state = atArms();
    state.units = state.units.filter((unit) => unit.id !== 2 && unit.id !== 3);
    const ready = readiness(state, state.tribes[0]);
    expect(readinessNote(state, ready)).toEqual({
      lead: 'The battering ram waits in the armory.',
      place: true,
      rest: 'Its 8 damage will not count until it is placed and aimed.',
      tone: 'alert',
    });
    expect(readinessNote(state, ready, 'maya').rest).toBe('Its 8 damage will not count until maya places and aims it.');
  });

  it('says when all of the attack counts, and when there is nothing to count', () => {
    const state = atArms();
    state.units = state.units.filter((unit) => ![2, 3, 4].includes(unit.id));
    expect(readinessNote(state, readiness(state, state.tribes[0]))).toEqual({
      lead: 'Every weapon is placed and aimed.',
      rest: 'All of the attack counts.',
      tone: 'good',
    });
    state.units = state.units.filter((unit) => unit.item !== 'catapult');
    expect(readinessNote(state, readiness(state, state.tribes[0]))).toEqual({
      lead: 'No weapons yet.',
      rest: '4 defenses stand guard.',
      tone: 'plain',
    });
    state.units = [];
    expect(readinessNote(state, readiness(state, state.tribes[0])).lead).toBe('No weapons or defenses yet.');
  });
});

describe('forceGroups', () => {
  it('lists what is deployed kind by kind, weapons before defenses, with what each kind adds up to', () => {
    const state = atArms();
    const mine = state.units.filter((unit) => unit.tribe_id === 1);
    expect(
      forceGroups(state, mine).map((group) => [
        group.item,
        group.kind,
        group.strength,
        group.unaimed,
        group.units.map((unit) => unit.id),
      ]),
    ).toEqual([
      ['catapult', 'weapon', 160, 1, [1, 3]],
      ['war_galley', 'weapon', 60, 1, [2]],
      ['barricade', 'defense', 30, 0, [6]],
      // Plot by plot, the oldest first, whatever order the server sent them in
      ['stone_wall', 'defense', 300, 0, [7, 8, 9]],
    ]);
  });

  it('tells a weapon that strikes from one that only stands there', () => {
    const state = atArms();
    const unit = (id: number) => state.units.find((entry) => entry.id === id)!;
    expect(aimed(unit(1))).toBe(true);
    // No target, a target out of range, and a weapon still in the armory
    expect(aimed(unit(2))).toBe(false);
    expect(aimed(unit(3))).toBe(false);
    expect(aimed(unit(4))).toBe(false);
  });
});
