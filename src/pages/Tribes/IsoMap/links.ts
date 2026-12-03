// Stone walls on neighbouring tiles are drawn as one wall, and barricades as one barricade. A piece's links name the
// sides on which it carries on into the next tile, as on the plot's compass: north is the row above and east the next
// column. They are written as the sides' letters in the order n, e, s, w, so a wall between two others in its row has
// the links "ew".

import {Cell} from '../mapGeometry';

export type LinkSide = 'e' | 'n' | 's' | 'w';

const SIDES: {dx: number; dy: number; side: LinkSide}[] = [
  {dx: 0, dy: -1, side: 'n'},
  {dx: 1, dy: 0, side: 'e'},
  {dx: 0, dy: 1, side: 's'},
  {dx: -1, dy: 0, side: 'w'},
];

// What joins its own kind on the next tile. A barricade does not join a stone wall.
const JOINING = ['barricade', 'stone_wall'];

export interface Piece extends Cell {
  item: string;
  size: number;
}

export const joins = ({item, size}: {item: string; size: number}) => size === 1 && JOINING.includes(item);

// The sides of `piece` that have another piece of its kind on the very next tile. Tiles that only touch at a corner
// do not join.
export const linksOf = (piece: Piece, others: Piece[]) => {
  if (!joins(piece)) return '';
  return SIDES.filter(({dx, dy}) =>
    others.some(
      (other) => other.item === piece.item && joins(other) && other.x === piece.x + dx && other.y === piece.y + dy,
    ),
  )
    .map(({side}) => side)
    .join('');
};

const ACROSS: Record<LinkSide, LinkSide> = {e: 'w', n: 's', s: 'n', w: 'e'};

// How a wall with these links is laid out on its tile. It runs to the tile's edge on the sides it is `joined` on and
// stops short, closed by a pier, on its `open` sides: a wall alone is a short stretch from west to east, and a wall
// joined on one side only ends opposite that side. Where it turns or meets a third wall, a `tower` stands in the
// middle. A barricade is laid out the same way, with a wicker gabion where a wall has a pier or a tower.
export const wallShape = (links: string) => {
  const joined = SIDES.map(({side}) => side).filter((side) => links.includes(side));
  let open: LinkSide[] = [];
  if (!joined.length) open = ['w', 'e'];
  else if (joined.length === 1) open = [ACROSS[joined[0]]];
  const straight = joined.length === 2 && ACROSS[joined[0]] === joined[1];
  return {joined, open, tower: joined.length > 1 && !straight};
};
