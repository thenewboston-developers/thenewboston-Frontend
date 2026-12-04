import {TribesState, TribesUnit} from 'types/tribes';

import {testState} from '../testState';

import {armyVital, briefing, firstSteps, housesVital, isNewcomer, landVital, mealsVital} from './model';

// The test tournament ends six and a half days after this moment, and its two citizens eat six meals a day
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
const keys = (state: TribesState, now = NOW, canPlay = true) =>
  brief(state, now, canPlay).items.map((item) => item.key);
const line = (state: TribesState, key: string, now = NOW) => brief(state, now).items.find((item) => item.key === key);

describe('houses', () => {
  test('counts the houses left for new citizens, one citizen to a house', () => {
    const [country] = testState().tribes;
    expect(housesVital(country)).toEqual({
      citizens: 2,
      free: 2,
      houses: 4,
      note: {signal: 'good', text: '2 houses free for new citizens.'},
    });
    country.shelter = 3;
    expect(housesVital(country).note).toEqual({signal: 'good', text: '1 house free for a new citizen.'});
  });

  test('says how to make room once every house is taken', () => {
    const [country] = testState().tribes;
    country.shelter = 2;
    expect(housesVital(country).note).toEqual({
      signal: 'warn',
      text: 'Every house is taken. Build another to welcome a new citizen.',
    });
    country.shelter = 1;
    expect(housesVital(country).free).toBe(0);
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
    const vital = meals(3);
    expect(vital.note).toEqual({signal: 'alert', text: 'Under a day left at 6 a day. Craft bread or smoked fish.'});
    expect(vital.fill).toBeCloseTo(0.5 / 6.5);
    expect(vital.mark).toBe(1);
  });

  test('says when the meals run out before the final battle', () => {
    const vital = meals(24);
    expect(vital.note).toEqual({
      signal: 'warn',
      text: 'Lasts 4 days at 6 a day. Craft more before the final battle.',
    });
    expect(vital.fill).toBeCloseTo(4 / 6.5);
    expect(vital.mark).toBe(1);
  });

  test('marks the battle inside the bar once the meals outlast it', () => {
    const vital = meals(42);
    expect(vital.note).toEqual({signal: 'good', text: 'Lasts 7 days at 6 a day, past the final battle.'});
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
    const vital = meals(3, undefined, Date.parse('2026-12-17T00:00:01Z'));
    expect(vital.mark).toBeNull();
    expect(vital.note).toEqual({signal: 'plain', text: 'Lasts under a day at 6 a day.'});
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
  const applicant = (id: number, username: string, values = {}) => ({
    id,
    kind: 'application' as const,
    payer: 'personal' as const,
    status: 'pending',
    tribe_id: 1,
    user_id: id,
    username,
    ...values,
  });

  test('fills its three lines with next moves while nothing is pressing', () => {
    const calm = brief(settled());
    expect(calm.needs).toBe(0);
    expect(calm.items.map((item) => [item.key, item.signal, item.action.section])).toEqual([
      ['queue', 'plain', 'production'],
      ['buildings', 'plain', 'world'],
      ['country', 'plain', 'rosters'],
    ]);
    expect(calm.items[0].detail).toContain('23 more hours fit.');
    expect(calm.items[1].headline).toBe('Raise your first building.');

    const built = settled();
    built.plots[0].buildings = ['farm'];
    expect(line(built, 'buildings')!.headline).toBe('Collect from your buildings.');
  });

  test('offers only next moves to someone who cannot play', () => {
    const state = settled();
    state.tribes[0].hungry = true;
    expect(brief(state, NOW, false).needs).toBe(0);
    expect(keys(state, NOW, false)).toEqual(['buildings', 'country', 'market']);
  });

  test('puts what costs the country now ahead of what can wait', () => {
    const state = settled();
    state.tribes[0].hungry = true;
    state.tribes[0].storage!.materials = {capacity: 100, used: 100};
    expect(brief(state).needs).toBe(2);
    expect(brief(state).items.slice(0, 2)).toMatchObject([
      {action: {section: 'production', text: 'Craft food'}, headline: 'Your citizens are hungry.', signal: 'alert'},
      {action: {section: 'inventory', text: 'Open inventory'}, headline: 'The warehouse is full.', signal: 'warn'},
    ]);
    expect(keys(state)[2]).toBe('queue');
  });

  test('shows a full country store to the leader, and to a citizen only when their own work delivers there', () => {
    const state = settled();
    state.tribes[0].storage!.food = {capacity: 100, used: 140};
    expect(line(state, 'store-country')).toMatchObject({
      detail:
        'Work delivered there goes to the worker’s own pack instead, or is lost if that is full. Use, sell or move goods to make room.',
      headline: 'The silo is full.',
      signal: 'warn',
    });
    state.tribes[0].storage!.materials = {capacity: 100, used: 100};
    expect(line(state, 'store-country')!.headline).toBe('The warehouse and the silo are full.');

    // Somebody else's problem: a citizen whose own work goes elsewhere is not shown it
    state.tribes[0].leader_id = 2;
    expect(brief(state).needs).toBe(0);

    state.jobs.push({...state.jobs[0], id: 2, item: 'timber', kind: 'gather', status: 'queued'});
    expect(brief(state).items[0]).toMatchObject({
      action: {section: 'inventory', text: 'Open inventory'},
      detail: 'Your timber job delivers there. What does not fit goes to your pack instead.',
      headline: 'The warehouse is full.',
      key: 'store-mine',
      signal: 'alert',
    });
    // The pack is the only place left for it: with that full as well, the goods are lost
    state.viewer!.storage = {capacity: 100, used: 100};
    expect(brief(state).items[0].detail).toBe('Your timber job delivers there. What does not fit is lost.');
    state.viewer!.storage = {capacity: 100, used: 5};
    // The leader sees one line for the store their work is headed to and one for the other
    state.tribes[0].leader_id = 1;
    expect(keys(state).slice(0, 2)).toEqual(['store-mine', 'store-country']);
    expect(line(state, 'store-country')!.headline).toBe('The silo is full.');
  });

  test('counts goods crafted back into their own store only when the server expects them to overflow', () => {
    const state = settled();
    state.tribes[0].leader_id = 2;
    state.tribes[0].storage!.food = {capacity: 100, used: 100};
    expect(brief(state).needs).toBe(0);
    state.jobs[0].storage_warning = true;
    expect(brief(state).items[0]).toMatchObject({headline: 'The silo is full.', key: 'store-mine'});
    state.jobs[0] = {...state.jobs[0], source: 'personal', storage_warning: false};
    expect(keys(state)[0]).toBe('store-mine');
  });

  test('mentions a full pack only while work is on its way into it', () => {
    const state = settled();
    state.viewer!.storage = {capacity: 100, used: 100};
    expect(brief(state).needs).toBe(0);
    state.jobs.push(
      {...state.jobs[0], destination: 'personal', id: 2, item: 'timber', kind: 'gather', status: 'queued'},
      {...state.jobs[0], destination: 'personal', id: 3, item: 'wheat', kind: 'gather', status: 'queued'},
    );
    expect(brief(state).items[0]).toMatchObject({
      detail: '2 of your jobs deliver there. What does not fit is lost.',
      headline: 'Your pack is full.',
      signal: 'alert',
    });
  });

  test('warns a day before the meals run out, unless the battle comes first', () => {
    const state = settled();
    state.tribes[0].food = 3;
    expect(brief(state).items[0]).toMatchObject({
      action: {section: 'production', text: 'Craft food'},
      headline: 'Meals run out in under a day.',
      signal: 'warn',
    });
    expect(brief(state, Date.parse(state.tournament.ends_at) - HOUR).needs).toBe(0);
  });

  test('shows the leader a player waiting to join ahead of a full store', () => {
    const state = settled();
    state.tribes[0].storage!.materials = {capacity: 100, used: 100};
    state.applications = [
      applicant(9, 'ana'),
      applicant(8, 'ben', {kind: 'invitation', payer: 'tribe'}),
      applicant(7, 'cy', {tribe_id: 2}),
    ];
    expect(keys(state).slice(0, 2)).toEqual(['applicants', 'store-country']);
    expect(brief(state).items[0]).toMatchObject({
      action: {section: 'rosters', text: 'Review'},
      detail: '1 request waiting.',
      headline: 'ana wants to join.',
      signal: 'alert',
    });

    state.applications.push(applicant(6, 'bo'), applicant(5, 'di'), applicant(4, 'ed'));
    expect(line(state, 'applicants')).toMatchObject({
      detail: 'ana, bo and 2 more.',
      headline: '4 players want to join.',
    });

    // Nobody can be welcomed without a free house, so the request can wait behind the store
    state.tribes[0].shelter = 2;
    expect(keys(state).slice(0, 2)).toEqual(['store-country', 'applicants']);
    expect(line(state, 'applicants')).toMatchObject({
      detail: 'Every house is taken. Build another first.',
      signal: 'warn',
    });

    state.tribes[0].leader_id = 2;
    expect(brief(state).needs).toBe(0);
  });

  test('nudges a player whose queue is empty', () => {
    const state = settled();
    state.jobs[0].status = 'completed';
    expect(brief(state).items[0]).toMatchObject({
      action: {section: 'production', text: 'Queue work'},
      headline: 'You have no work queued.',
      signal: 'warn',
    });
    expect(keys(state)).toEqual(['idle', 'buildings', 'country']);
    state.jobs[0] = {...state.jobs[0], status: 'queued', user_id: 2};
    expect(keys(state)[0]).toBe('idle');
    state.jobs[0].user_id = 1;
    expect(brief(state).needs).toBe(0);
  });

  test('sends the leader to the army in the last day, ahead of everything else', () => {
    const state = settled();
    state.tribes[0].hungry = true;
    state.units = [unit('catapult', {plot_id: null}), unit('catapult'), unit('catapult')];
    const lastDay = Date.parse(state.tournament.ends_at) - HOUR;
    expect(brief(state, lastDay).items[0]).toEqual({
      action: {section: 'military', text: 'Ready the army'},
      detail: '1 catapult still waits in the armory. 2 placed weapons have no target.',
      headline: 'The final battle is hours away.',
      key: 'battle',
      signal: 'alert',
    });
    // Before the last day the army comes after what is losing goods or hours now
    expect(keys(state)).toEqual(['hungry', 'army', 'queue']);
    expect(line(state, 'army')).toMatchObject({
      action: {section: 'military', text: 'Place it'},
      detail: 'Nothing fights until it stands on your land. 2 placed weapons have no target.',
      headline: '1 catapult waits in the armory.',
      signal: 'warn',
    });
    state.tribes[0].leader_id = 2;
    expect(keys(state, lastDay)[0]).toBe('hungry');
    expect(keys(state)).not.toContain('army');
  });

  test('names the one weapon that has no target and where it stands', () => {
    const state = settled();
    state.units = [unit('catapult'), unit('stone_wall')];
    expect(line(state, 'army')).toMatchObject({
      action: {section: 'military', text: 'Aim it'},
      detail: 'Catapult on Capital.',
      headline: '1 weapon has no target.',
    });
    state.units.push(
      unit('catapult'),
      unit('stone_wall', {plot_id: null, quantity: 2}),
      unit('catapult', {plot_id: null}),
    );
    expect(line(state, 'army')!.headline).toBe('3 weapons and defenses wait in the armory.');
    state.units = [unit('catapult'), unit('catapult')];
    expect(line(state, 'army')).toMatchObject({
      action: {section: 'military', text: 'Aim them'},
      detail: 'A weapon only strikes the country it is aimed at.',
      headline: '2 weapons have no target.',
    });
  });

  test('shows the three most pressing things and counts the rest', () => {
    const state = settled();
    state.jobs[0].status = 'completed';
    state.tribes[0].hungry = true;
    state.tribes[0].storage!.materials = {capacity: 100, used: 100};
    state.applications = [applicant(9, 'ana')];
    state.units = [unit('catapult')];
    expect(brief(state).needs).toBe(5);
    expect(keys(state)).toEqual(['hungry', 'applicants', 'store-country']);
  });
});

describe('first steps', () => {
  test('ticks off the work and the message a new citizen has left in the record', () => {
    const state = testState();
    expect(isNewcomer(state)).toBe(true);
    expect(firstSteps(state, false).map((step) => [step.key, step.done, step.action.section])).toEqual([
      ['work', false, 'production'],
      ['hello', false, 'messages'],
      ['guide', false, 'guide'],
    ]);

    const worked = settled();
    worked.jobs[0].status = 'completed';
    expect(isNewcomer(worked)).toBe(false);
    expect(firstSteps(worked, true).map((step) => step.done)).toEqual([true, false, true]);
  });

  test('carry on as next moves once the player is at work, behind anything that needs them', () => {
    const state = settled();
    state.tribes[0].hungry = true;
    const open = firstSteps(state, false).filter((step) => !step.done);
    const {items, needs} = briefing(state, state.tribes[0], NOW, true, open);
    expect(needs).toBe(1);
    expect(items.map((item) => [item.key, item.signal, item.action.section])).toEqual([
      ['hungry', 'alert', 'production'],
      ['hello', 'plain', 'messages'],
      ['guide', 'plain', 'guide'],
    ]);
  });

  test('does not take a read guide or another citizen’s work for the player’s own', () => {
    const state = settled();
    state.jobs[0].user_id = 2;
    expect(isNewcomer(state)).toBe(true);
    expect(firstSteps(state, true).map((step) => step.done)).toEqual([false, false, true]);
  });
});
