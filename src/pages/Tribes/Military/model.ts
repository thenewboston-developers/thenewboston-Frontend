import {Tribe, TribesHealth, TribesJob, TribesPlot, TribesPlotDetail, TribesState, TribesUnit} from 'types/tribes';

import {count, distance, plural} from '../common';
import {SEA_ITEMS} from '../IsoMap/placement';
import {Cell} from '../mapGeometry';
import {MapWeapon} from '../WorldMap';

type Catalog = TribesState['catalog'];

// Another country whose weapons could reach the viewer's country
interface Threat {
  country: Tribe;
  // What those weapons could deal together
  damage: number;
  // The plots those weapons stand on
  plotIds: number[];
  weapons: number;
}

const OPEN = ['queued', 'working'];

export const countriesInRange = (state: TribesState, plot: Cell, item: string, ownId: number): Tribe[] => {
  const range = state.catalog.units[item]?.range;
  if (range === undefined) return [];
  return state.tribes.filter(
    (country) =>
      country.id !== ownId &&
      state.plots.some(
        (entry) =>
          entry.tribe_id === country.id &&
          (state.catalog.units[item]?.unlimited_range || distance(plot, entry) <= range),
      ),
  );
};

// Show the countries each weapon type could reach from a suitable plot the country owns.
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
      return [
        [
          item,
          state.tribes.filter(
            (country) =>
              country.id !== tribe.id &&
              near.has(country.id) &&
              (weapon.unlimited_range || (near.get(country.id) ?? Infinity) <= weapon.range),
          ),
        ],
      ];
    }),
  );
};

export const isOperational = (unit: TribesUnit) => unit.listing_id == null && unit.health !== 0 && unit.armed !== false;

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
  return weapon
    ? `${count(weapon.damage)} damage, range ${weapon.unlimited_range ? 'anywhere' : plural(weapon.range, 'plot')}`
    : '';
};

export const suits = (plot: {terrain: string}, item: string) => SEA_ITEMS.includes(item) === (plot.terrain === 'sea');

// Countries with active weapons in range of at least one of our plots, ordered by potential damage.
export const threats = (state: TribesState, tribe: Tribe): Threat[] => {
  const {catalog} = state;
  const own = state.plots.filter((plot) => plot.tribe_id === tribe.id);
  const places = new Map(state.plots.map((plot) => [plot.id, plot]));
  const found = new Map<number, Threat>();
  state.units.forEach((unit) => {
    const weapon = catalog.units[unit.item];
    const country = state.tribes.find((entry) => entry.id === unit.tribe_id);
    const origin = places.get(unit.plot_id);
    if (!weapon || !country || !origin || country.id === tribe.id || !isOperational(unit)) return;
    if (!own.some((plot) => weapon.unlimited_range || distance(origin, plot) <= weapon.range)) return;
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
      const fighting = weapons.filter((unit) => unit.plot_id === plotId).every(isOperational);
      return {kind: fighting ? 'aimed' : 'idle', plotId};
    }),
    ...threats(state, tribe).flatMap((threat) => threat.plotIds.map((plotId): MapWeapon => ({kind: 'threat', plotId}))),
  ];
};

// List weapons for sale last. Within each group sort by plot and then by age.
export const weaponsOf = (state: TribesState, tribe?: Tribe): TribesUnit[] =>
  state.units
    .filter((unit) => unit.tribe_id === tribe?.id && !!state.catalog.units[unit.item])
    .sort(
      (a, b) => Number(a.listing_id != null) - Number(b.listing_id != null) || a.plot_id - b.plot_id || a.id - b.id,
    );

// The plot without the weapons the leader picked up from it, so the map shows them in hand and their own tiles as free
export const withoutUnits = (detail: TribesPlotDetail, unitIds: number[]): TribesPlotDetail => ({
  ...detail,
  buildings: detail.buildings.filter((entry) => !unitIds.includes(entry.id)),
});

// The plot with a weapon the server has just accepted on a tile, until the plot's next reading shows it there, so the
// weapon never blinks out between the two
export const withUnit = (
  detail: TribesPlotDetail,
  unit: Pick<TribesUnit, 'id' | 'item' | 'size'> & TribesHealth,
  cell: Cell,
): TribesPlotDetail => ({
  ...detail,
  buildings: [
    ...detail.buildings.filter((entry) => entry.id !== unit.id),
    {
      capacity: 0,
      id: unit.id,
      item: unit.item,
      level: 1,
      rate: 0,
      size: unit.size,
      status: 'ready',
      health: unit.health,
      max_health: unit.max_health,
      armed: unit.armed,
      targeted: unit.targeted,
      recovery_job_id: unit.recovery_job_id,
      ...cell,
    },
  ],
});
