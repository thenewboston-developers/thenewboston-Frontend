// What the Military page works out from the snapshot before anything is sent. For the whole country: the attack that
// counts in the final battle, what its defenses block, what could come in, and the one thing most worth doing. For
// each weapon: whether it fights, and what keeps it from fighting. For the map: where the country's weapons stand, and
// which other countries have weapons that could reach it. For a weapon the leader moves: which ground it can stand on,
// which countries it would reach from a plot, and what a plot looks like with the weapon picked up from it or just put
// down on it. For a weapon yet to be built: which countries it could reach from the country's own ground. The server
// stays the authority on all of it.

import {Tribe, TribesJob, TribesPlot, TribesPlotDetail, TribesState, TribesUnit} from 'types/tribes';

import {count, distance, label, plural} from '../common';
import {SEA_ITEMS} from '../IsoMap/placement';
import {Cell} from '../mapGeometry';
import {MapWeapon} from '../WorldMap';

type Catalog = TribesState['catalog'];

// Whether a weapon fights, and what keeps it from fighting: 'idle' has a country in its range but no target,
// 'stranded' has no country in its range, and 'listed' is for sale
export type WeaponStatus = 'aimed' | 'idle' | 'listed' | 'stranded';

// The country's defenses of one kind
export interface DefenseGroup {
  count: number;
  // What one of them blocks
  each: number;
  item: string;
  // The plots they stand on, where the leader can demolish one
  plotIds: number[];
  total: number;
}

// What could come in, set against what the country's defenses block. Other countries' targets stay hidden until the
// battle, so this is the most that could come, not what will.
export interface Exposure {
  // What the defenses would block of it
  blocked: number;
  // The countries with weapons in range, the most damage first
  countries: Tribe[];
  damage: number;
  // What would be left to count against the country if all of it came
  through: number;
  weapons: number;
}

// What the country brings to the final battle, the way the server will count it
export interface Readiness {
  // The damage aimed at each country, the most first
  aims: {country: Tribe; damage: number}[];
  // The damage that counts: weapons aimed at a country in their range
  attack: number;
  // What the defenses block of the damage that comes in, wherever they stand
  defense: number;
  // How many defenses that is
  defenses: number;
  // Weapons that could be aimed and are not, and their damage, which does not count
  idle: TribesUnit[];
  idleDamage: number;
  // Weapons listed for sale, and their damage, which does not count
  listed: TribesUnit[];
  listedDamage: number;
  // Weapons with no country in their range, and their damage, which does not count
  stranded: TribesUnit[];
  strandedDamage: number;
  weapons: number;
}

// The one thing most worth doing before the battle, or that all is done. `aim` and `move` name the weapon the
// leader's button would act on: one to aim, or one to move closer to another country.
export interface ReadinessNote {
  aim?: TribesUnit;
  // What is said first, in bold
  lead: string;
  move?: TribesUnit;
  rest: string;
  tone: 'alert' | 'good' | 'plain';
}

// Another country whose weapons could reach the viewer's country
export interface Threat {
  country: Tribe;
  // What those weapons could deal together
  damage: number;
  // The plots those weapons stand on
  plotIds: number[];
  weapons: number;
}

const OPEN = ['queued', 'working'];

// The order the list of weapons keeps: the ones that wait for the leader first
const STATUS_ORDER: WeaponStatus[] = ['idle', 'stranded', 'listed', 'aimed'];

// Whether a weapon strikes in the final battle: it is aimed at a country the server found in its range. A weapon
// listed for sale has no target.
export const aimed = (unit: TribesUnit) => unit.target_id != null && unit.valid_target_ids.includes(unit.target_id);

// The countries a weapon standing on a plot could be aimed at: every other country with a plot within its range, which
// counts whole plots over land and sea. Defenses aim at nothing.
export const countriesInRange = (state: TribesState, plot: Cell, item: string, ownId: number): Tribe[] => {
  const range = state.catalog.units[item]?.range;
  if (range === undefined) return [];
  return state.tribes.filter(
    (country) =>
      country.id !== ownId &&
      state.plots.some((entry) => entry.tribe_id === country.id && distance(plot, entry) <= range),
  );
};

// The country's defenses kind by kind, in the catalog's order. Where one stands changes nothing about what it blocks.
export const defenseGroups = (state: TribesState, tribe?: Tribe): DefenseGroup[] =>
  Object.entries(state.catalog.defenses).flatMap(([item, each]) => {
    const alike = state.units.filter((unit) => unit.tribe_id === tribe?.id && unit.item === item);
    if (!alike.length) return [];
    const pieces = alike.reduce((total, unit) => total + unit.quantity, 0);
    const plotIds = Array.from(new Set(alike.map((unit) => unit.plot_id))).sort((a, b) => a - b);
    return [{count: pieces, each, item, plotIds, total: each * pieces}];
  });

// What other countries' weapons could deal to the country at most, and how much of that its defenses would block
export const exposure = (state: TribesState, tribe: Tribe): Exposure => {
  const found = threats(state, tribe);
  const damage = found.reduce((total, threat) => total + threat.damage, 0);
  const defense = defenseGroups(state, tribe).reduce((total, group) => total + group.total, 0);
  const blocked = Math.min(damage, defense);
  return {
    blocked,
    countries: found.map((threat) => threat.country),
    damage,
    through: damage - blocked,
    weapons: found.reduce((total, threat) => total + threat.weapons, 0),
  };
};

// The countries each kind of weapon could be aimed at from the country's own ground, kind by kind: from its land for
// every weapon but the war galley, which stands on its sea. It answers what is worth building before anything is
// built. A kind the country has no ground for is left out.
export const homeReach = (state: TribesState, tribe: Tribe): Record<string, Tribe[]> => {
  const own = state.plots.filter((plot) => plot.tribe_id === tribe.id);
  // How many plots lie between each other country and the nearest of these plots
  const gaps = (ground: TribesPlot[]) => {
    const found = new Map<number, number>();
    state.plots.forEach((plot) => {
      if (plot.tribe_id === null || plot.tribe_id === tribe.id) return;
      const gap = ground.reduce((least, entry) => Math.min(least, distance(entry, plot)), Infinity);
      if (gap < (found.get(plot.tribe_id) ?? Infinity)) found.set(plot.tribe_id, gap);
    });
    return found;
  };
  const land = own.filter((plot) => plot.terrain !== 'sea');
  const sea = own.filter((plot) => plot.terrain === 'sea');
  const fromLand = gaps(land);
  const fromSea = gaps(sea);
  return Object.fromEntries(
    Object.entries(state.catalog.units).flatMap(([item, weapon]) => {
      const afloat = SEA_ITEMS.includes(item);
      if (!(afloat ? sea : land).length) return [];
      const near = afloat ? fromSea : fromLand;
      return [[item, state.tribes.filter((country) => (near.get(country.id) ?? Infinity) <= weapon.range)]];
    }),
  );
};

// How ready the country is for the final battle. The server adds up every defense, and only the weapons aimed at a
// country in their range.
export const readiness = (state: TribesState, tribe: Tribe): Readiness => {
  const {catalog} = state;
  const weapons = weaponsOf(state, tribe);
  const damage = (list: TribesUnit[]) =>
    list.reduce((total, unit) => total + catalog.units[unit.item].damage * unit.quantity, 0);
  const having = (status: WeaponStatus) => weapons.filter((unit) => weaponStatus(unit) === status);
  const guards = defenseGroups(state, tribe);
  const striking = having('aimed');
  const aims = state.tribes
    .map((country) => ({country, damage: damage(striking.filter((unit) => unit.target_id === country.id))}))
    .filter((entry) => entry.damage > 0)
    .sort((a, b) => b.damage - a.damage || a.country.id - b.country.id);
  return {
    aims,
    attack: damage(striking),
    defense: guards.reduce((total, group) => total + group.total, 0),
    defenses: guards.reduce((total, group) => total + group.count, 0),
    idle: having('idle'),
    idleDamage: damage(having('idle')),
    listed: having('listed'),
    listedDamage: damage(having('listed')),
    stranded: having('stranded'),
    strandedDamage: damage(having('stranded')),
    weapons: weapons.reduce((total, unit) => total + unit.quantity, 0),
  };
};

// What the readiness strip says under the sums. Only the most pressing thing is said, so the strip keeps its height
// as the country's state changes: weapons that only wait for a target first, as one step settles them, then weapons
// that reach no country. `leader` is the name of the one who can act, when the viewer cannot.
export const readinessNote = (ready: Readiness, leader?: string | null): ReadinessNote => {
  const who = leader ?? 'a leader';
  const name = (unit: TribesUnit) => label(unit.item).toLowerCase();
  if (ready.idle.length) {
    const one = ready.idle.length === 1;
    const [first] = ready.idle;
    const until = leader === undefined ? `${one ? 'it is' : 'they are'} aimed` : `${who} aims ${one ? 'it' : 'them'}`;
    return {
      aim: first,
      lead: one ? `The ${name(first)} has no target.` : `${count(ready.idle.length)} weapons have no target.`,
      rest: `${one ? 'It does' : 'They do'} not fight until ${until}, so ${one ? 'its' : 'their'} ${count(
        ready.idleDamage,
      )} damage does not count.`,
      tone: 'alert',
    };
  }
  if (ready.stranded.length) {
    const one = ready.stranded.length === 1;
    const [first] = ready.stranded;
    const fight = `closer to one before ${one ? 'it' : 'they'} can fight.`;
    const mover = `${who.replace(/^a /, 'A ')} must move ${one ? 'it' : 'them'}`;
    return {
      lead: one
        ? `The ${name(first)} reaches no country.`
        : `${count(ready.stranded.length)} weapons reach no country.`,
      move: first,
      rest: `${leader === undefined ? `${one ? 'It' : 'They'} must be moved` : mover} ${fight}`,
      tone: 'alert',
    };
  }
  if (ready.listed.length) {
    const one = ready.listed.length === 1;
    const others = ready.weapons > ready.listed.length ? ' Every other weapon has a target.' : '';
    return {
      lead: one
        ? `The ${name(ready.listed[0])} is listed for sale.`
        : `${count(ready.listed.length)} weapons are listed for sale.`,
      rest: `${one ? 'It does' : 'They do'} not fight until ${
        one ? 'it is' : 'they are'
      } bought or the listing is cancelled.${others}`,
      tone: 'plain',
    };
  }
  if (ready.weapons) return {lead: 'Every weapon has a target.', rest: 'All of your attack counts.', tone: 'good'};
  if (ready.defenses) {
    const blocked = `${plural(ready.defenses, 'defense')} ${ready.defenses === 1 ? 'blocks' : 'block'}`;
    return {lead: 'No weapons yet.', rest: `${blocked} ${count(ready.defense)} damage.`, tone: 'plain'};
  }
  return {
    lead: 'No weapons or defenses yet.',
    rest: 'Both are built on your land, from the build menu in World.',
    tone: 'plain',
  };
};

// The country's weapons and defenses that are still being built, the first to be finished first. Each is a
// construction site on the tile it will stand on.
export const sitesUnderWay = (state: TribesState, tribe?: Tribe): TribesJob[] =>
  state.jobs
    .filter(
      (job) =>
        job.tribe_id === tribe?.id &&
        job.kind === 'build' &&
        (!!state.catalog.units[job.item] || state.catalog.defenses[job.item] !== undefined) &&
        OPEN.includes(job.status),
    )
    .sort((a, b) => Date.parse(a.end_at) - Date.parse(b.end_at) || a.id - b.id);

// What a weapon does, in the few words a card or a market listing has room for
export const strength = (catalog: Catalog, item: string) => {
  const weapon = catalog.units[item];
  return weapon ? `${count(weapon.damage)} damage, range ${plural(weapon.range, 'plot')}` : '';
};

// Whether a plot's ground can hold a weapon: sea for war galleys, land for every other
export const suits = (plot: {terrain: string}, item: string) => SEA_ITEMS.includes(item) === (plot.terrain === 'sea');

// The other countries with weapons that could reach the viewer's country, the most damage first: finished weapons
// that are not for sale and stand within their range of any of its plots. What they are aimed at stays hidden until
// the battle, so this is what could come, not what will.
export const threats = (state: TribesState, tribe: Tribe): Threat[] => {
  const {catalog} = state;
  const own = state.plots.filter((plot) => plot.tribe_id === tribe.id);
  const places = new Map(state.plots.map((plot) => [plot.id, plot]));
  const found = new Map<number, Threat>();
  state.units.forEach((unit) => {
    const weapon = catalog.units[unit.item];
    const country = state.tribes.find((entry) => entry.id === unit.tribe_id);
    const origin = places.get(unit.plot_id);
    if (!weapon || !country || !origin || country.id === tribe.id || unit.listing_id != null) return;
    if (!own.some((plot) => distance(origin, plot) <= weapon.range)) return;
    const threat = found.get(country.id) ?? {country, damage: 0, plotIds: [], weapons: 0};
    threat.damage += weapon.damage * unit.quantity;
    threat.weapons += unit.quantity;
    if (!threat.plotIds.includes(origin.id)) threat.plotIds.push(origin.id);
    found.set(country.id, threat);
  });
  return Array.from(found.values()).sort((a, b) => b.damage - a.damage || a.country.id - b.country.id);
};

// What the world map marks: every plot one of the country's weapons stands on, set apart when a weapon there does not
// fight, and every plot that holds another country's weapon that could reach the country
export const weaponMarks = (state: TribesState, tribe: Tribe): MapWeapon[] => {
  const weapons = weaponsOf(state, tribe);
  const held = Array.from(new Set(weapons.map((unit) => unit.plot_id)));
  return [
    ...held.map((plotId): MapWeapon => {
      const fighting = weapons.filter((unit) => unit.plot_id === plotId).every(aimed);
      return {kind: fighting ? 'aimed' : 'idle', plotId};
    }),
    ...threats(state, tribe).flatMap((threat) => threat.plotIds.map((plotId): MapWeapon => ({kind: 'threat', plotId}))),
  ];
};

// The country's finished weapons in the order the list keeps: the ones that wait for the leader first, then plot by
// plot, the oldest first. The server lists them in no settled order.
export const weaponsOf = (state: TribesState, tribe?: Tribe): TribesUnit[] =>
  state.units
    .filter((unit) => unit.tribe_id === tribe?.id && !!state.catalog.units[unit.item])
    .sort(
      (a, b) =>
        STATUS_ORDER.indexOf(weaponStatus(a)) - STATUS_ORDER.indexOf(weaponStatus(b)) ||
        a.plot_id - b.plot_id ||
        a.id - b.id,
    );

export const weaponStatus = (unit: TribesUnit): WeaponStatus => {
  if (unit.listing_id != null) return 'listed';
  if (aimed(unit)) return 'aimed';
  return unit.valid_target_ids.length ? 'idle' : 'stranded';
};

// The plot without a weapon the leader picked up from it, so the map shows it in hand and its own tiles as free
export const withoutUnit = (detail: TribesPlotDetail, unitId: number): TribesPlotDetail => ({
  ...detail,
  buildings: detail.buildings.filter((entry) => entry.id !== unitId),
});

// The plot with a weapon the server has just accepted on a tile, until the plot's next reading shows it there, so the
// weapon never blinks out between the two
export const withUnit = (
  detail: TribesPlotDetail,
  unit: Pick<TribesUnit, 'id' | 'item' | 'size'>,
  cell: Cell,
): TribesPlotDetail => ({
  ...detail,
  buildings: [
    ...detail.buildings.filter((entry) => entry.id !== unit.id),
    {capacity: 0, id: unit.id, item: unit.item, level: 1, rate: 0, size: unit.size, status: 'ready', ...cell},
  ],
});
