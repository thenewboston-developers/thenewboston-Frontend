// Names for the plots of the viewer's own country that a person can say: "Capital", "East forest", "South waters".
// A plot is named for where it lies from the capital and for what sets its ground apart: the resource it holds the
// most of beyond what the country's home land usually holds. A country that is mostly wheat would otherwise call
// every plot "plains". The capital and the usual ground are both taken from the home land, so claiming more land
// never renames a plot. Other countries' plots and unclaimed ones keep their terrain and coordinates, as only a
// country's own citizens are told what its ground holds.

import {TribesPlot, TribesState} from 'types/tribes';

import {capitalOf} from './WorldMap/terrain';
import {plotName} from './common';

type Place = Pick<TribesPlot, 'id' | 'terrain' | 'x' | 'y'>;

// Eight ways from the capital, counted from east against the clock, as angles are
const DIRECTIONS = ['East', 'Northeast', 'North', 'Northwest', 'West', 'Southwest', 'South', 'Southeast'];

// The ground a plot is named for, by the resource that sets it apart
const LANDSCAPES: Record<string, string> = {
  animal_hide: 'wilds',
  coal: 'coal fields',
  fish: 'waters',
  iron_ore: 'iron hills',
  oil: 'oil fields',
  stone: 'stone hills',
  timber: 'forest',
  wheat: 'plains',
};

const cache = new WeakMap<TribesState, Record<number, string>>();

// What a plot's ground is called, given how many tiles of each resource a plot of the country usually holds. A
// server that does not say what a plot holds leaves only land and sea.
const landscapeOf = (plot: TribesPlot, usual: Record<string, number>) => {
  if (plot.terrain === 'sea') return 'waters';
  const beyond = ([resource, tiles]: [string, number]) => tiles - (usual[resource] ?? 0);
  const [most] = Object.entries(plot.resources ?? {}).sort((a, b) => beyond(b) - beyond(a) || a[0].localeCompare(b[0]));
  return (most && LANDSCAPES[most[0]]) ?? 'land';
};

// How many tiles of each resource a land plot of these holds, taken over all of them
const usualGround = (plots: TribesPlot[]) => {
  const usual: Record<string, number> = {};
  plots.forEach((plot) =>
    Object.entries(plot.resources ?? {}).forEach(([resource, tiles]) => {
      usual[resource] = (usual[resource] ?? 0) + tiles / plots.length;
    }),
  );
  return usual;
};

// The name of every plot of the viewer's country, by plot id. Plots that would share a name are numbered outwards
// from the capital: "East forest", "East forest 2".
export const placeNames = (state: TribesState): Record<number, string> => {
  const known = cache.get(state);
  if (known) return known;
  const names: Record<number, string> = {};
  cache.set(state, names);
  const country = state.tribes.find((entry) => entry.id === state.viewer?.tribe_id);
  const capital = country && capitalOf(state.plots, country.id, country.country_code, country.capital_id);
  if (!country || !capital) return names;
  const owned = state.plots.filter((plot) => plot.tribe_id === country.id);
  const land = owned.filter((plot) => plot.terrain !== 'sea');
  const home = land.filter((plot) => plot.country_code === country.country_code);
  const usual = usualGround(home.length ? home : land);
  const reach = (plot: TribesPlot) => Math.hypot(plot.x - capital.x, plot.y - capital.y);
  const taken: Record<string, number> = {};
  names[capital.id] = 'Capital';
  owned
    .filter((plot) => plot.id !== capital.id)
    .sort((a, b) => reach(a) - reach(b) || a.id - b.id)
    .forEach((plot) => {
      // North is up the map, where rows count down
      const turn = Math.atan2(capital.y - plot.y, plot.x - capital.x) / (Math.PI / 4);
      const name = `${DIRECTIONS[(Math.round(turn) + 8) % 8]} ${landscapeOf(plot, usual)}`;
      taken[name] = (taken[name] ?? 0) + 1;
      names[plot.id] = taken[name] > 1 ? `${name} ${taken[name]}` : name;
    });
  return names;
};

// What a plot is called: its name in the viewer's country, or else its terrain and coordinates
export const placeName = (state: TribesState, plot: Place) => placeNames(state)[plot.id] ?? plotName(plot);

// A plot by its name and by its place on the world map, for whoever finds their way by the grid: "Capital (17, 11)"
export const placeOnGrid = (state: TribesState, plot: Place) => {
  const name = placeNames(state)[plot.id];
  return name ? `${name} (${plotSpot(plot)})` : plotName(plot);
};

// The plot's column and row on the world map, for telling two plots apart exactly
export const plotSpot = (plot: Pick<TribesPlot, 'x' | 'y'>) => `${plot.x + 1}, ${plot.y + 1}`;
