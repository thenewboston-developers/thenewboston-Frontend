import {TribesJob} from 'types/tribes';

import {testState} from '../testState';

import {closedReason, enoughFor, weaponPlan, weaponsUnderWay} from './model';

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
