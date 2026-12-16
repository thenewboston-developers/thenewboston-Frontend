// Where a player left the maps of a tournament: the plot they had open, how far in they had zoomed and where they had
// moved to, on the world map and on every plot they looked at, and what the world map was set to light up. The World
// page goes away whenever another section opens, so this outlives it, and coming back picks up where the player was.
// It lasts as long as the tab: a reload starts the maps afresh, on the plot the address names.

import {PlotViews} from '../IsoMap/projection';
import {MapFilter} from '../WorldMap/filters';
import {WorldView} from '../WorldMap/view';

export interface WorldMemory {
  filter: MapFilter | null;
  plotId: number | null;
  // How each plot was last looked at
  plots: PlotViews;
  world: {current: WorldView | null};
}

const memories = new Map<string, WorldMemory>();

export const forgetWorld = () => memories.clear();

// A player who moves to another country starts over on its capital, so the country is part of what is remembered
export const worldMemory = (tournamentId: number, viewerId?: number, tribeId?: number): WorldMemory => {
  const key = [tournamentId, viewerId, tribeId].join(':');
  const known = memories.get(key);
  if (known) return known;
  const fresh: WorldMemory = {filter: null, plotId: null, plots: new Map(), world: {current: null}};
  memories.set(key, fresh);
  return fresh;
};
