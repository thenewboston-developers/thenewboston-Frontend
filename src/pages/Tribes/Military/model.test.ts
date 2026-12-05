import {Tribe, TribesJob, TribesPlot, TribesPlotDetail, TribesUnit} from 'types/tribes';

import {testState} from '../testState';

import {
  aimed,
  countriesInRange,
  defenseGroups,
  exposure,
  homeReach,
  readiness,
  readinessNote,
  sitesUnderWay,
  strength,
  suits,
  threats,
  weaponMarks,
  weaponsOf,
  weaponStatus,
  withoutUnit,
  withUnit,
} from './model';

const plot = (id: number, x: number, y: number, tribeId: number | null, terrain = 'land'): TribesPlot => ({
  buildings: [],
  id,
  price: 0,
  terrain,
  tribe_id: tribeId,
  x,
  y,
});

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

// The country at arms, on three plots in a column: the capital at the world's corner, a field under it and a bay
// under that. India lies two plots east of the capital and Brazil far to the east. A catapult on the capital is
// aimed at India. A galley in the bay could reach India and has no target. A catapult on the field kept a target
// that is out of its range, and a ram there is listed for sale. Four defenses stand on two of the plots.
const atArms = () => {
  const state = testState();
  const brazil: Tribe = {...state.tribes[1], country_code: 'BR', id: 3, leader_id: 4, members: [], name: 'Brazil'};
  state.tribes = [...state.tribes, brazil];
  state.catalog.defenses = {barricade: 30, stone_wall: 100};
  state.catalog.units = {
    battering_ram: {damage: 8, range: 1, sea: false, size: 2},
    catapult: {damage: 80, range: 2, sea: false, size: 3},
    war_galley: {damage: 60, range: 2, sea: true, size: 3},
  };
  state.plots = [
    plot(1, 0, 0, 1),
    plot(2, 1, 0, null, 'sea'),
    plot(3, 2, 0, 2),
    plot(4, 0, 1, 1),
    plot(5, 7, 0, 3),
    plot(6, 0, 2, 1, 'sea'),
  ];
  state.units = [
    unit(9, 'stone_wall', {plot_id: 4}),
    unit(1, 'catapult', {target_id: 2, valid_target_ids: [2]}),
    unit(4, 'battering_ram', {listing_id: 31, plot_id: 4, valid_target_ids: [2]}),
    unit(3, 'catapult', {plot_id: 4, target_id: 2}),
    unit(2, 'war_galley', {plot_id: 6, valid_target_ids: [2]}),
    unit(7, 'stone_wall'),
    unit(8, 'stone_wall'),
    unit(6, 'barricade'),
    // India's catapult reaches all three plots. Its ram reaches none of them, its listed catapult does not fight
    // and its wall is no weapon. Brazil's catapult is too far away.
    unit(20, 'catapult', {plot_id: 3, tribe_id: 2}),
    unit(21, 'battering_ram', {plot_id: 3, tribe_id: 2}),
    unit(22, 'catapult', {listing_id: 32, plot_id: 3, tribe_id: 2}),
    unit(23, 'stone_wall', {plot_id: 3, tribe_id: 2}),
    unit(24, 'catapult', {plot_id: 5, tribe_id: 3}),
  ];
  return state;
};

const job = (values: Partial<TribesJob> = {}): TribesJob => ({
  completed: 0,
  destination: null,
  end_at: '2026-12-10T14:00:00Z',
  id: 1,
  item: 'catapult',
  kind: 'build',
  plot_id: 1,
  quantity: 1,
  source: 'tribe',
  start_at: '2026-12-10T12:00:00Z',
  status: 'working',
  tribe_id: 1,
  user_id: 1,
  ...values,
});

describe('weaponStatus', () => {
  it('tells a weapon that fights from one that waits, one out of range and one for sale', () => {
    const state = atArms();
    const status = (id: number) => weaponStatus(state.units.find((entry) => entry.id === id)!);
    expect(status(1)).toBe('aimed');
    expect(status(2)).toBe('idle');
    // A target that is out of range is no target
    expect(status(3)).toBe('stranded');
    expect(status(4)).toBe('listed');
    expect(aimed(state.units.find((entry) => entry.id === 1)!)).toBe(true);
    expect(aimed(state.units.find((entry) => entry.id === 3)!)).toBe(false);
  });
});

describe('weaponsOf', () => {
  it('lists the country’s weapons with the ones that wait for the leader first, and no defenses', () => {
    const state = atArms();
    expect(weaponsOf(state, state.tribes[0]).map((entry) => entry.id)).toEqual([2, 3, 4, 1]);
    expect(weaponsOf(state)).toEqual([]);
  });
});

describe('readiness', () => {
  it('counts the attack the way the battle will: only weapons aimed at a country in range', () => {
    const state = atArms();
    const ready = readiness(state, state.tribes[0]);
    expect(ready.attack).toBe(80);
    expect(ready.aims.map((aim) => [aim.country.name, aim.damage])).toEqual([['India', 80]]);
    expect(ready.idle.map((entry) => entry.id)).toEqual([2]);
    expect(ready.idleDamage).toBe(60);
    expect(ready.stranded.map((entry) => entry.id)).toEqual([3]);
    expect(ready.strandedDamage).toBe(80);
    expect(ready.listed.map((entry) => entry.id)).toEqual([4]);
    expect(ready.listedDamage).toBe(8);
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
    const ready = readiness(state, state.tribes[0]);
    expect(readinessNote(ready)).toEqual({
      aim: state.units.find((entry) => entry.id === 2),
      lead: 'The war galley has no target.',
      rest: 'It does not fight until it is aimed, so its 60 damage does not count.',
      tone: 'alert',
    });
    expect(readinessNote(ready, 'maya').rest).toBe(
      'It does not fight until maya aims it, so its 60 damage does not count.',
    );
    expect(readinessNote(ready, null).rest).toBe(
      'It does not fight until a leader aims it, so its 60 damage does not count.',
    );
  });

  it('counts several weapons without a target together', () => {
    const state = atArms();
    state.units.find((entry) => entry.id === 3)!.valid_target_ids = [3];
    const note = readinessNote(readiness(state, state.tribes[0]));
    expect(note.lead).toBe('2 weapons have no target.');
    expect(note.rest).toBe('They do not fight until they are aimed, so their 140 damage does not count.');
    // The first in the list, which goes plot by plot
    expect(note.aim?.id).toBe(3);
  });

  it('turns to a weapon that reaches no country once every other one is aimed', () => {
    const state = atArms();
    state.units = state.units.filter((entry) => entry.id !== 2);
    const ready = readiness(state, state.tribes[0]);
    expect(readinessNote(ready)).toEqual({
      lead: 'The catapult reaches no country.',
      move: state.units.find((entry) => entry.id === 3),
      rest: 'It must be moved closer to one before it can fight.',
      tone: 'alert',
    });
    expect(readinessNote(ready, 'maya').rest).toBe('maya must move it closer to one before it can fight.');
    expect(readinessNote(ready, null).rest).toBe('A leader must move it closer to one before it can fight.');
  });

  it('says that a listed weapon does not fight, without asking for anything', () => {
    const state = atArms();
    state.units = state.units.filter((entry) => ![2, 3].includes(entry.id));
    expect(readinessNote(readiness(state, state.tribes[0]))).toEqual({
      lead: 'The battering ram is listed for sale.',
      rest: 'It does not fight until it is bought or the listing is cancelled. Every other weapon has a target.',
      tone: 'plain',
    });
  });

  it('says when all of the attack counts, and when there is nothing to count', () => {
    const state = atArms();
    state.units = state.units.filter((entry) => ![2, 3, 4].includes(entry.id));
    expect(readinessNote(readiness(state, state.tribes[0]))).toEqual({
      lead: 'Every weapon has a target.',
      rest: 'All of your attack counts.',
      tone: 'good',
    });
    state.units = state.units.filter((entry) => entry.id !== 1);
    expect(readinessNote(readiness(state, state.tribes[0]))).toEqual({
      lead: 'No weapons yet.',
      rest: '4 defenses block 330 damage.',
      tone: 'plain',
    });
    state.units = [];
    expect(readinessNote(readiness(state, state.tribes[0])).lead).toBe('No weapons or defenses yet.');
  });
});

describe('defenseGroups', () => {
  it('sums the defenses kind by kind, with the plots where the leader can demolish one', () => {
    const state = atArms();
    expect(defenseGroups(state, state.tribes[0])).toEqual([
      {count: 1, each: 30, item: 'barricade', plotIds: [1], total: 30},
      {count: 3, each: 100, item: 'stone_wall', plotIds: [1, 4], total: 300},
    ]);
    expect(defenseGroups(state)).toEqual([]);
  });
});

describe('threats', () => {
  it('finds the countries with finished, unlisted weapons in range of any of the country’s plots', () => {
    const state = atArms();
    const found = threats(state, state.tribes[0]);
    expect(found.map((threat) => [threat.country.name, threat.damage, threat.weapons, threat.plotIds])).toEqual([
      ['India', 80, 1, [3]],
    ]);
  });

  it('adds up what each country could deal, the most first', () => {
    const state = atArms();
    // Brazil brings two catapults next to the bay, and India moves its ram beside the capital
    state.plots.push(plot(7, 2, 2, 3), plot(8, 1, 1, 2));
    state.units.push(unit(25, 'catapult', {plot_id: 7, quantity: 2, tribe_id: 3}));
    state.units.find((entry) => entry.id === 21)!.plot_id = 8;
    const found = threats(state, state.tribes[0]);
    expect(found.map((threat) => [threat.country.name, threat.damage, threat.weapons, threat.plotIds])).toEqual([
      ['Brazil', 160, 2, [7]],
      ['India', 88, 2, [3, 8]],
    ]);
  });
});

describe('exposure', () => {
  it('sets what other countries could send against what the defenses block', () => {
    const state = atArms();
    // India's catapult, against three walls and a barricade
    expect(exposure(state, state.tribes[0])).toEqual({
      blocked: 80,
      countries: [state.tribes[1]],
      damage: 80,
      through: 0,
      weapons: 1,
    });
    // Without the walls, the barricade blocks 30 of it
    state.units = state.units.filter((entry) => entry.item !== 'stone_wall');
    expect(exposure(state, state.tribes[0])).toMatchObject({blocked: 30, damage: 80, through: 50});
  });

  it('is nothing while no other country has a weapon in range', () => {
    const state = atArms();
    state.units = state.units.filter((entry) => entry.tribe_id === 1);
    expect(exposure(state, state.tribes[0])).toEqual({blocked: 0, countries: [], damage: 0, through: 0, weapons: 0});
  });
});

describe('homeReach', () => {
  const names = (found: Record<string, Tribe[]>) =>
    Object.fromEntries(Object.entries(found).map(([item, countries]) => [item, countries.map((entry) => entry.name)]));

  it('names the countries each kind of weapon could be aimed at from the country’s own ground', () => {
    const state = atArms();
    // India lies two plots from the capital and from the bay: in range of a catapult and a galley, not of a ram
    expect(names(homeReach(state, state.tribes[0]))).toEqual({
      battering_ram: [],
      catapult: ['India'],
      war_galley: ['India'],
    });
  });

  it('leaves out a kind the country has no ground for', () => {
    const state = atArms();
    state.plots = state.plots.filter((entry) => entry.id !== 6);
    expect(names(homeReach(state, state.tribes[0]))).toEqual({battering_ram: [], catapult: ['India']});
  });
});

describe('weaponMarks', () => {
  it('marks the plots of the country’s weapons, apart where one does not fight, and the plots that threaten it', () => {
    const state = atArms();
    expect(weaponMarks(state, state.tribes[0])).toEqual([
      {kind: 'idle', plotId: 6},
      {kind: 'idle', plotId: 4},
      {kind: 'aimed', plotId: 1},
      {kind: 'threat', plotId: 3},
    ]);
  });
});

describe('sitesUnderWay', () => {
  it('lists the weapons and defenses the country is building, the first to be finished first', () => {
    const state = atArms();
    state.jobs = [
      job({end_at: '2026-12-10T18:00:00Z', id: 1, start_at: '2026-12-10T16:00:00Z', status: 'queued'}),
      job({end_at: '2026-12-10T12:10:00Z', id: 2, item: 'stone_wall', user_id: 2}),
      // Buildings, goods, finished work and another country's work are left out
      job({id: 3, item: 'farm'}),
      job({id: 4, item: 'bread', kind: 'craft'}),
      job({id: 5, status: 'completed'}),
      job({id: 6, status: 'cancelled'}),
      job({id: 7, tribe_id: 2, user_id: 3}),
    ];
    expect(sitesUnderWay(state, state.tribes[0]).map((entry) => entry.id)).toEqual([2, 1]);
    expect(sitesUnderWay(state)).toEqual([]);
  });
});

describe('countriesInRange', () => {
  it('names every other country with a plot within the weapon’s range of a plot', () => {
    const state = atArms();
    const names = (place: {x: number; y: number}, item: string) =>
      countriesInRange(state, place, item, 1).map((country) => country.name);
    expect(names({x: 0, y: 0}, 'catapult')).toEqual(['India']);
    expect(names({x: 0, y: 0}, 'battering_ram')).toEqual([]);
    expect(names({x: 5, y: 0}, 'catapult')).toEqual(['Brazil']);
    // A defense aims at nothing
    expect(names({x: 0, y: 0}, 'stone_wall')).toEqual([]);
  });
});

describe('strength', () => {
  it('says what a weapon does in a few words', () => {
    const {catalog} = atArms();
    expect(strength(catalog, 'catapult')).toBe('80 damage, range 2 plots');
    expect(strength(catalog, 'battering_ram')).toBe('8 damage, range 1 plot');
  });
});

describe('suits', () => {
  it('puts war galleys on the sea and every other weapon on land', () => {
    expect(suits({terrain: 'sea'}, 'war_galley')).toBe(true);
    expect(suits({terrain: 'land'}, 'war_galley')).toBe(false);
    expect(suits({terrain: 'land'}, 'catapult')).toBe(true);
    expect(suits({terrain: 'sea'}, 'catapult')).toBe(false);
  });
});

describe('withoutUnit and withUnit', () => {
  const detail: TribesPlotDetail = {
    buildings: [
      {capacity: 0, id: 1, item: 'catapult', level: 1, rate: 0, size: 3, status: 'ready', x: 2, y: 2},
      {capacity: 0, id: 5, item: 'house', level: 1, rate: 0, size: 2, status: 'ready', x: 8, y: 8},
    ],
    plot: {id: 1, terrain: 'land', tribe_id: 1, x: 0, y: 0},
    tile_size: 16,
    tiles: [],
  };

  it('takes a weapon the leader picked up off its plot, and nothing else', () => {
    expect(withoutUnit(detail, 1).buildings.map((entry) => entry.id)).toEqual([5]);
  });

  it('stands a weapon on the tile the server accepted, once', () => {
    const moved = withUnit(detail, {id: 1, item: 'catapult', size: 3}, {x: 10, y: 4});
    expect(moved.buildings.map((entry) => [entry.id, entry.x, entry.y])).toEqual([
      [5, 8, 8],
      [1, 10, 4],
    ]);
  });
});
