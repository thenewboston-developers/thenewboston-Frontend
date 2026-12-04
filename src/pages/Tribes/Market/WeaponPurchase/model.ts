// What buying a weapon or defense works out before anything is sent: which of the country's plots opens first, and
// whether the thing already stands where the leader put it. The server stays the authority on all of it.

import {TribesPlot, TribesPlotDetail} from 'types/tribes';

import {Cell} from '../../mapGeometry';
import {suits} from '../../Military/model';
import {capitalOf} from '../../WorldMap/terrain';

// A tile on one of the country's plots: the top-left corner of where the weapon or defense will stand
export interface Spot extends Cell {
  plotId: number;
}

// The plot that is open when the purchase starts: the capital when its ground can hold the thing, or else the
// country's first plot that can. A war galley opens on the sea.
export const firstPlot = (plots: TribesPlot[], tribeId: number, item: string) => {
  const capital = capitalOf(plots, tribeId);
  return plots
    .filter((plot) => plot.tribe_id === tribeId && suits(plot, item))
    .sort((a, b) => Number(b.id === capital?.id) - Number(a.id === capital?.id))[0];
};

// The thing of this kind that stands exactly on a spot, as the plot was last read. Once the server has placed what
// was bought, this is it.
export const standing = (detail: TribesPlotDetail, item: string, spot: Cell) =>
  detail.buildings.find((entry) => entry.item === item && entry.x === spot.x && entry.y === spot.y);
