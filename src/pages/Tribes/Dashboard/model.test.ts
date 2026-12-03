import {TribesState, TribesUnit} from 'types/tribes';

import {testState} from '../testState';

import {armyVital, briefing, landVital, mealsVital, shelterVital} from './model';

// The test tournament ends six and a half days after this moment, and its two citizens eat ten meals a day
const NOW = Date.parse('2026-12-10T12:00:00Z');
const HOUR = 3600000;

const unit = (item: string, values: Partial<TribesUnit> = {}): TribesUnit => ({
  controller_id: 1,
  id: Math.floor(Math.random() * 1000000),
  item,
  plot_id: 1,
  quantity: 1,
  size: 1,
  target_id: null,
  tribe_id: 1,
  valid_target_ids: [],
  x: 0,
  y: 0,
  ...values,
});

// A country with nothing pressing: fed past the battle and its player at work
const settled = () => {
  const state = testState();
  state.tribes[0].food = 100;
  state.jobs = [
    {
      completed: 0,
      destination: 'tribe',
      end_at: '2026-12-10T13:00:00Z',
      id: 1,
      item: 'bread',
      kind: 'craft',
      plot_id: null,
      quantity: 1,
      source: 'tribe',
      start_at: '2026-12-10T12:00:00Z',
      status: 'working',
      tribe_id: 1,
      user_id: 1,
    },
  ];
  return state;
};

const brief = (state: TribesState, now = NOW, canPlay = true) => briefing(state, state.tribes[0], now, canPlay);

describe('shelter', () => {
  test('counts the beds left for new citizens', () => {
    expect(shelterVital(testState().tribes[0])).toEqual({
      beds: 4,
      citizens: 2,
      free: 2,
      note: {signal: 'good', text: '2 beds free for new citizens.'},
    });
  });

  test('says how to make room once every bed is taken', () => {
    const [country] = testState().tribes;
    country.shelter = 2;
    expect(shelterVital(country).note).toEqual({
      signal: 'warn',
      text: 'Every bed is taken. Build a house to welcome more.',
    });
    country.shelter = 1;
    expect(shelterVital(country).free).toBe(0);
  });
});

describe('meals', () => {
  const meals = (food: number, change: (state: TribesState) => void = () => undefined, now = NOW) => {
    const state = testState();
    state.tribes[0].food = food;
    change(state);
    return mealsVital(state, state.tribes[0], now);
  };

  test('warns when the silo empties within a day', () => {
    const vital = meals(8);
    expect(vital.note).toEqual({signal: 'alert', text: 'Under a day left at 10 a day. Craft bread or smoked fish.'});
    expect(vital.fill).toBeCloseTo(0.8 / 6.5);
    expect(vital.mark).toBe(1);
  });

  test('says when the meals run out before the final battle', () => {
    const vital = meals(40);
    expect(vital.note).toEqual({
      signal: 'warn',
      text: 'Lasts 4 days at 10 a day. Craft more before the final battle.',
    });
    expect(vital.fill).toBeCloseTo(4 / 6.5);
    expect(vital.mark).toBe(1);
  });

  test('marks the battle inside the bar once the meals outlast it', () => {
    const vital = meals(70);
    expect(vital.note).toEqual({signal: 'good', text: 'Lasts 7 days at 10 a day, past the final battle.'});
    expect(vital.fill).toBe(1);
    expect(vital.mark).toBeCloseTo(6.5 / 7);
  });

  test('keeps the battle mark readable however large the surplus', () => {
    const vital = meals(5000);
    expect(vital.fill).toBe(1);
    expect(vital.mark).toBeCloseTo(1 / 1.5);
  });

  test('reports a hungry country', () => {
    const vital = meals(0, (state) => {
      state.tribes[0].hungry = true;
    });
    expect(vital.note).toEqual({
      signal: 'alert',
      text: 'No meals left. Gathering is halved, except wheat and fish.',
    });
    expect(vital.fill).toBe(0);
  });

  test('drops the battle mark once the cutoff has passed', () => {
    const vital = meals(8, undefined, Date.parse('2026-12-17T00:00:01Z'));
    expect(vital.mark).toBeNull();
    expect(vital.note).toEqual({signal: 'plain', text: 'Lasts under a day at 10 a day.'});
  });
});

describe('land', () => {
  test('counts plots and buildings, leaving out the weapons that stand on a plot', () => {
    const state = testState();
    state.plots[0].buildings = ['farm', 'house', 'catapult', 'house', 'stone_wall'];
    expect(landVital(state, state.tribes[0])).toEqual({
      buildings: [
        {item: 'house', quantity: 2},
        {item: 'farm', quantity: 1},
      ],
      note: {signal: 'plain', text: '3 buildings on your land.'},
      plots: 1,
      settling: 0,
      standing: 3,
    });
  });

  test('mentions plots that are being settled and land with nothing on it', () => {
    const state = testState();
    state.plots[1].claim = {end_at: '', id: 1, start_at: '', tribe_id: 1, user_id: 1};
    expect(landVital(state, state.tribes[0]).note.text).toBe(
      'No buildings yet. Place one on the map. 1 plot being settled.',
    );
  });
});

describe('army', () => {
  const army = (units: TribesUnit[]) => {
    const state = testState();
    state.units = units;
    return armyVital(state, state.tribes[0]);
  };

  test('says so when there is nothing to field', () => {
    expect(army([unit('catapult', {tribe_id: 2})])).toMatchObject({
      defenses: 0,
      lineup: [],
      note: {signal: 'plain', text: 'No weapons or defenses yet.'},
      weapons: 0,
    });
  });

  test('is content once every weapon is placed and aimed', () => {
    expect(army([unit('catapult', {target_id: 2}), unit('stone_wall'), unit('stone_wall')])).toMatchObject({
      defenses: 2,
      lineup: [
        {item: 'catapult', quantity: 1},
        {item: 'stone_wall', quantity: 2},
      ],
      note: {signal: 'good', text: 'Every weapon is placed and aimed. 2 defenses stand guard.'},
      weapons: 1,
    });
  });

  test('points out weapons without a target', () => {
    expect(army([unit('catapult'), unit('catapult', {target_id: 2}), unit('stone_wall')]).note).toEqual({
      signal: 'warn',
      text: '1 weapon has no target. 1 defense stands guard.',
    });
  });

  test('points out what still waits in the armory before anything else', () => {
    const vital = army([unit('catapult', {plot_id: null}), unit('stone_wall', {plot_id: null}), unit('catapult')]);
    expect(vital.note).toEqual({signal: 'warn', text: '2 wait in the armory to be placed.'});
    expect(vital).toMatchObject({unaimed: 1, waiting: 2});
  });

  test('notes a country that has only defenses', () => {
    expect(army([unit('stone_wall')]).note).toEqual({
      signal: 'plain',
      text: 'No weapons yet. 1 defense stands guard.',
    });
  });
});

describe('briefing', () => {
  test('keeps the standing advice while nothing is pressing', () => {
    expect(brief(settled())).toMatchObject({
      action: {section: 'world', text: 'Manage buildings'},
      headline: 'Feed your citizens. Build your country.',
      signal: 'plain',
    });
  });

  test('keeps the standing advice for someone who cannot play', () => {
    const state = settled();
    state.tribes[0].hungry = true;
    expect(brief(state, NOW, false).signal).toBe('plain');
  });

  test('puts hunger first', () => {
    const state = settled();
    state.tribes[0].hungry = true;
    state.tribes[0].storage!.materials = {capacity: 100, used: 100};
    expect(brief(state)).toMatchObject({
      action: {section: 'production', text: 'Craft food'},
      headline: 'Your citizens are hungry.',
      signal: 'alert',
    });
  });

  test('names the storage place that is full', () => {
    const state = settled();
    state.tribes[0].storage!.food = {capacity: 100, used: 140};
    expect(brief(state)).toMatchObject({
      action: {section: 'inventory', text: 'Open inventory'},
      headline: 'The silo is full.',
      signal: 'alert',
    });
    state.tribes[0].storage!.materials = {capacity: 100, used: 100};
    expect(brief(state).headline).toBe('The warehouse is full.');
    state.tribes[0].storage = {food: {capacity: 100, used: 8}, materials: {capacity: 100, used: 20}};
    state.viewer!.storage = {capacity: 100, used: 100};
    expect(brief(state).headline).toBe('Your pack is full.');
  });

  test('warns a day before the meals run out, unless the battle comes first', () => {
    const state = settled();
    state.tribes[0].food = 8;
    expect(brief(state)).toMatchObject({
      action: {section: 'production', text: 'Craft food'},
      headline: 'Meals run out in under a day.',
      signal: 'warn',
    });
    expect(brief(state, Date.parse(state.tournament.ends_at) - HOUR).signal).toBe('plain');
  });

  test('tells the leader about players waiting to join', () => {
    const state = settled();
    state.applications = [
      {id: 1, kind: 'application', payer: 'personal', status: 'pending', tribe_id: 1, user_id: 9, username: 'ana'},
      {id: 2, kind: 'invitation', payer: 'tribe', status: 'pending', tribe_id: 1, user_id: 8, username: 'ben'},
      {id: 3, kind: 'application', payer: 'personal', status: 'pending', tribe_id: 2, user_id: 7, username: 'cy'},
    ];
    expect(brief(state)).toMatchObject({
      action: {section: 'rosters', text: 'Review application'},
      headline: '1 player wants to join United States.',
      signal: 'warn',
    });
    state.tribes[0].shelter = 2;
    expect(brief(state).text).toBe('Every bed is taken, so nobody can be welcomed yet. Build a house first.');
    state.tribes[0].leader_id = 2;
    expect(brief(state).signal).toBe('plain');
  });

  test('nudges a player whose queue is empty', () => {
    const state = settled();
    state.jobs[0].status = 'completed';
    expect(brief(state)).toMatchObject({
      action: {section: 'production', text: 'Queue work'},
      headline: 'You have no work queued.',
      signal: 'warn',
    });
    state.jobs[0] = {...state.jobs[0], status: 'queued', user_id: 2};
    expect(brief(state).headline).toBe('You have no work queued.');
    state.jobs[0].user_id = 1;
    expect(brief(state).signal).toBe('plain');
  });

  test('sends the leader to the army in the last day, ahead of everything else', () => {
    const state = settled();
    state.tribes[0].hungry = true;
    state.units = [unit('catapult', {plot_id: null}), unit('catapult'), unit('catapult')];
    const lastDay = Date.parse(state.tournament.ends_at) - HOUR;
    expect(brief(state, lastDay)).toEqual({
      action: {section: 'military', text: 'Ready the army'},
      headline: 'The final battle is hours away.',
      signal: 'alert',
      text: '1 of your weapons and defenses still waits in the armory and will not fight until placed. 2 placed weapons have no target.',
    });
    expect(brief(state).headline).toBe('Your citizens are hungry.');
    state.tribes[0].leader_id = 2;
    expect(brief(state, lastDay).headline).toBe('Your citizens are hungry.');
  });
});
