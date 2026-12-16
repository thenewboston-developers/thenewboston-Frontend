// The world map's SVG layers, in plot units: one unit is one plot. The ground, countries and borders change only with
// a new snapshot, so they are drawn once and then moved by a single transform while the player pans and zooms.
// Strokes keep the same width on screen at every zoom.

import {memo} from 'react';

import {Tribe, TribesPlot} from 'types/tribes';

import {Cell} from '../mapGeometry';
import {palette} from '../theme';

import {SITE_GROUPS, SiteGroup} from './filters';
import {COAST, Ground, outline, SEA, squares} from './terrain';

export const INK = '#0d1f1a';
const NEUTRAL = '#46634a';
const TARGET = '#e2553f';
// The blue that work on construction has in the queue too
const WORK = '#4a86ad';

export interface BoardMarks {
  // Unclaimed plots next to the viewer's country
  available: Cell[];
  claims: (Cell & {color: string})[];
  // Weapon ranges: every plot within `radius` plots of the weapon's plot, counted like a king moves in chess
  ranges: (Cell & {radius: number})[];
  // Plots of the countries the shown weapons are aimed at, within their range
  targets: Cell[];
}

export interface PatternIds {
  claim: string;
  ripples: string;
  target: string;
}

// What a marked plot holds: weapons of the viewer's country that all fight ('aimed'), weapons of the viewer's country
// of which at least one does not ('idle'), or another country's weapons that could reach the viewer's country
// ('threat')
export type WeaponKind = 'aimed' | 'idle' | 'threat';

// A weapon marker is told apart by its shape and its fill as well as its colour: a full diamond, a hollow diamond and
// a triangle that points down
const WEAPON_PAINT: Record<WeaponKind, {fill: string; stroke: string}> = {
  aimed: {fill: palette.goldBright, stroke: INK},
  idle: {fill: INK, stroke: palette.goldBright},
  threat: {fill: TARGET, stroke: INK},
};

// A capital's star: the viewer's own in the gold of its border, any other in the cream of the houses
const CAPITAL_PAINT = {
  other: {fill: '#fbf6e8', stroke: '#4d3f27'},
  own: {fill: palette.goldBright, stroke: INK},
};

// A marker for each kind of building, told apart by its shape first and its colour second. None of them is gold, which
// on this map belongs to the viewer's own country.
const SITE_PAINT: Record<SiteGroup, string> = {
  crafting: '#8fc7e6',
  defense: '#cfd6dc',
  production: '#9ad6a3',
  town: '#fbf6e8',
  weapons: '#f09a84',
};
const SITE_STROKE = '#24332c';

// How strongly a country's colour washes over its ground. The viewer's own stands out from the rest.
const WASH = {other: 0.34, own: 0.52};

// Where a plot's markers go, by how many kinds of building stand on it: their middles and how far each one reaches,
// in plots
const SITE_SPOTS: Record<number, {at: [number, number][]; reach: number}> = {
  1: {at: [[0.5, 0.5]], reach: 0.23},
  2: {
    at: [
      [0.28, 0.5],
      [0.72, 0.5],
    ],
    reach: 0.18,
  },
  3: {
    at: [
      [0.28, 0.3],
      [0.72, 0.3],
      [0.5, 0.73],
    ],
    reach: 0.17,
  },
  4: {
    at: [
      [0.28, 0.28],
      [0.72, 0.28],
      [0.28, 0.72],
      [0.72, 0.72],
    ],
    reach: 0.17,
  },
  5: {
    at: [
      [0.22, 0.24],
      [0.78, 0.24],
      [0.5, 0.5],
      [0.22, 0.76],
      [0.78, 0.76],
    ],
    reach: 0.14,
  },
};

// Whether a cell is one of the given cells
const among = (cells: Cell[]) => {
  const keys = new Set(cells.map(({x, y}) => `${x}:${y}`));
  return (x: number, y: number) => keys.has(`${x}:${y}`);
};

// A darker shade of a #rrggbb colour
export const darken = (color: string, amount: number) => {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return color;
  const channel = (index: number) =>
    Math.round(parseInt(color.slice(index, index + 2), 16) * (1 - amount))
      .toString(16)
      .padStart(2, '0');
  return `#${channel(1)}${channel(3)}${channel(5)}`;
};

// Items grouped by a key, leaving out those without one
const group = <T,>(items: T[], key: (item: T) => number | string | null) => {
  const groups = new Map<number | string, T[]>();
  items.forEach((item) => {
    const value = key(item);
    if (value === null) return;
    const list = groups.get(value);
    if (list) list.push(item);
    else groups.set(value, [item]);
  });
  return Array.from(groups);
};

// Whether a cell belongs to a set. Off the edge of the world counts as inside for coasts and borders, so no line runs
// along the edge, and as outside for marks, which are outlined all round.
const membership = (cells: Cell[], columns: number, rows: number, edge = true) => {
  const keys = new Set(cells.map(({x, y}) => y * columns + x));
  return (x: number, y: number) => (x < 0 || y < 0 || x >= columns || y >= rows ? edge : keys.has(y * columns + x));
};

// Numbers in a path need no more than this, and a shorter path draws the same
const round = (value: number) => Math.round(value * 1000) / 1000;

// A kind of building's marker around a middle: a house, a drop, a hexagon, a shield or an arrowhead
const sitePath = (kind: SiteGroup, x: number, y: number, reach: number) => {
  const at = (dx: number, dy: number) => `${round(x + dx * reach)} ${round(y + dy * reach)}`;
  switch (kind) {
    case 'crafting':
      return `M${[0, 1, 2, 3, 4, 5]
        .map((side) => at(Math.cos((Math.PI / 3) * side), Math.sin((Math.PI / 3) * side)))
        .join('L')}z`;
    case 'defense':
      return `M${at(-0.85, -0.85)}L${at(0.85, -0.85)}L${at(0.85, 0.1)}Q${at(0.8, 0.7)} ${at(0, 1)}Q${at(-0.8, 0.7)} ${at(-0.85, 0.1)}z`;
    case 'production':
      return `M${at(0, -1.05)}C${at(0.55, -0.35)} ${at(0.85, 0)} ${at(0.8, 0.4)}C${at(0.75, 1.15)} ${at(-0.75, 1.15)} ${at(-0.8, 0.4)}C${at(-0.85, 0)} ${at(-0.55, -0.35)} ${at(0, -1.05)}z`;
    case 'weapons':
      return `M${at(0, -1)}L${at(0.9, 0.9)}L${at(0, 0.4)}L${at(-0.9, 0.9)}z`;
    default:
      return `M${at(-1, 0.05)}L${at(0, -0.95)}L${at(1, 0.05)}L${at(0.75, 0.05)}L${at(0.75, 0.9)}L${at(-0.75, 0.9)}L${at(-0.75, 0.05)}z`;
  }
};

// A five-pointed star that reaches `reach` plots from its middle, one point straight up. It is drawn a little low, as
// its lower points stop short of its reach, so it looks centred on the middle it is given.
const starPath = (x: number, y: number, reach: number) => {
  const points = Array.from({length: 10}, (_, index) => {
    const turn = (Math.PI / 5) * index - Math.PI / 2;
    const length = index % 2 ? reach * 0.46 : reach;
    return `${round(x + length * Math.cos(turn))} ${round(y + reach * 0.09 + length * Math.sin(turn))}`;
  });
  return `M${points.join('L')}z`;
};

// How far a capital's star reaches from the middle of its plot, in plots: most of the way to the plot's edge, and never
// less than a few pixels on screen, so it still reads as a star with the whole world in view. The viewer's own keeps a
// little more, to be found first.
export const starReach = (zoom: number, own: boolean) => Math.max(0.32, (own ? 7.5 : 6.5) / zoom);

// A #rrggbb colour at the given opacity, for CSS. Other colours are returned as they are.
export const tint = (color: string, opacity: number) => {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return color;
  const channel = (index: number) => parseInt(color.slice(index, index + 2), 16);
  return `rgba(${channel(1)}, ${channel(3)}, ${channel(5)}, ${opacity})`;
};

// A weapon marker's outline inside the plot whose top left corner is given
const weaponPath = (kind: WeaponKind, x = 0, y = 0) =>
  kind === 'threat'
    ? `M${x + 0.16} ${y + 0.2}h0.68l-0.34 0.64z`
    : `M${x + 0.5} ${y + 0.14}l0.36 0.36l-0.36 0.36l-0.36 -0.36z`;

// Sea ripples, the stripes of a claim in progress and the hatching on targets, all in plot units
export const Patterns = ({ids}: {ids: PatternIds}) => (
  <defs>
    <pattern height={2} id={ids.ripples} patternUnits="userSpaceOnUse" width={3}>
      <path
        d="M0.35 0.7q0.18 -0.14 0.36 0t0.36 0M1.8 1.62q0.18 -0.14 0.36 0t0.36 0"
        fill="none"
        stroke="#e8f4f4"
        strokeLinecap="round"
        strokeOpacity={0.24}
        strokeWidth={0.06}
      />
    </pattern>
    <pattern height={0.5} id={ids.claim} patternTransform="rotate(45)" patternUnits="userSpaceOnUse" width={0.5}>
      <rect fill={palette.goldBright} fillOpacity={0.85} height={0.5} width={0.2} />
    </pattern>
    <pattern height={0.4} id={ids.target} patternTransform="rotate(-45)" patternUnits="userSpaceOnUse" width={0.4}>
      <rect fill={TARGET} fillOpacity={0.9} height={0.4} width={0.12} />
    </pattern>
  </defs>
);

// The chart itself: open sea that runs on past the edge of the world, so the map fills its frame whatever the frame's
// shape, then the ground, ripples on the sea when close enough to see them, each country's wash of colour and the
// coastline
export const Land = memo(
  ({
    columns,
    ground,
    owners,
    plots,
    ripples,
    rows,
    viewerId,
  }: {
    columns: number;
    ground: Ground[];
    owners: Map<number, Tribe>;
    plots: TribesPlot[];
    ripples?: string;
    rows: number;
    viewerId?: number;
  }) => {
    const land = ground.filter((cell) => !cell.sea);
    const coast = outline(land, membership(land, columns, rows));
    return (
      <g>
        <rect fill={SEA[0]} height={rows * 3} width={columns * 3} x={-columns} y={-rows} />
        {ripples && <rect fill={`url(#${ripples})`} height={rows * 3} width={columns * 3} x={-columns} y={-rows} />}
        {group(ground, (cell) => cell.color).map(([color, cells]) => (
          <path d={squares(cells)} fill={String(color)} key={color} shapeRendering="crispEdges" />
        ))}
        {ripples && <path d={squares(ground.filter((cell) => cell.sea))} fill={`url(#${ripples})`} />}
        {group(plots, (plot) => plot.tribe_id).map(([id, cells]) => (
          <path
            d={squares(cells)}
            fill={owners.get(Number(id))?.color ?? NEUTRAL}
            fillOpacity={id === viewerId ? WASH.own : WASH.other}
            key={id}
            shapeRendering="crispEdges"
          />
        ))}
        <path
          d={coast}
          fill="none"
          stroke="#0d2b33"
          strokeLinecap="round"
          strokeOpacity={0.35}
          strokeWidth={3.4}
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={coast}
          fill="none"
          stroke={COAST}
          strokeLinecap="round"
          strokeWidth={1.2}
          vectorEffect="non-scaling-stroke"
        />
      </g>
    );
  },
);

// Country borders, each in a deeper shade of its country's colour. The viewer's own is gold on a dark line, so it
// reads against every colour of ground.
export const Borders = memo(
  ({
    columns,
    owners,
    plots,
    rows,
    viewerId,
  }: {
    columns: number;
    owners: Map<number, Tribe>;
    plots: TribesPlot[];
    rows: number;
    viewerId?: number;
  }) => {
    const lines = group(plots, (plot) => plot.tribe_id).map(([id, cells]) => ({
      d: outline(cells, membership(cells, columns, rows)),
      id: Number(id),
    }));
    const own = lines.find((line) => line.id === viewerId);
    return (
      <g fill="none" strokeLinecap="round">
        {lines
          .filter((line) => line !== own)
          .map((line) => (
            <path
              d={line.d}
              key={line.id}
              stroke={darken(owners.get(line.id)?.color ?? NEUTRAL, 0.35)}
              strokeWidth={1.8}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        {own && (
          <>
            <path d={own.d} stroke={INK} strokeOpacity={0.7} strokeWidth={4.6} vectorEffect="non-scaling-stroke" />
            <path d={own.d} stroke={palette.goldBright} strokeWidth={2.2} vectorEffect="non-scaling-stroke" />
          </>
        )}
      </g>
    );
  },
);

// Faint plot lines for counting plots when zoomed in
export const Grid = memo(({columns, rows}: {columns: number; rows: number}) => {
  const lines = [
    ...Array.from({length: columns - 1}, (_, x) => `M${x + 1} 0V${rows}`),
    ...Array.from({length: rows - 1}, (_, y) => `M0 ${y + 1}H${columns}`),
  ].join('');
  return (
    <path d={lines} fill="none" stroke={INK} strokeOpacity={0.13} strokeWidth={0.6} vectorEffect="non-scaling-stroke" />
  );
});

// A star on every country's capital: gold on the viewer's own, so it stands out from the houses on the country's
// other plots, and the houses' cream on the rest. A capital that also holds a weapon marker wears its star as a small
// badge in the plot's top left corner, so both can be read.
export const Capitals = memo(
  ({capitals, crowded, zoom}: {capitals: (Cell & {own: boolean})[]; crowded: Cell[]; zoom: number}) => {
    const shared = among(crowded);
    return (
      <g strokeLinejoin="round">
        {(['other', 'own'] as const).map((kind) => (
          <path
            d={capitals
              .filter(({own}) => own === (kind === 'own'))
              .map(({own, x, y}) => {
                const reach = starReach(zoom, own);
                return shared(x, y) ? starPath(x + 0.24, y + 0.26, reach * 0.62) : starPath(x + 0.5, y + 0.5, reach);
              })
              .join('')}
            data-capital={kind}
            fill={CAPITAL_PAINT[kind].fill}
            key={kind}
            stroke={CAPITAL_PAINT[kind].stroke}
            strokeWidth={1.2}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>
    );
  },
);

// The map key's sample of a capital's star
export const CapitalSample = ({own}: {own: boolean}) => (
  <svg aria-hidden height={16} viewBox="0 0 1 1" width={16}>
    <path
      d={starPath(0.5, 0.5, 0.46)}
      fill={CAPITAL_PAINT[own ? 'own' : 'other'].fill}
      stroke={CAPITAL_PAINT[own ? 'own' : 'other'].stroke}
      strokeLinejoin="round"
      strokeWidth={1.2}
      vectorEffect="non-scaling-stroke"
    />
  </svg>
);

// What the map lights up, over everything else washed pale. Plots that hold a resource are drawn in its colour, darker
// where they hold more, as on the gathering form's map. Plots with a kind of building keep their own look.
export const Spotlight = memo(
  ({
    cells,
    columns,
    rows,
    shades,
  }: {
    cells: (Cell & {shade?: number})[];
    columns: number;
    rows: number;
    shades?: string[];
  }) => (
    <g data-spotlight={cells.length} shapeRendering="crispEdges">
      <path
        d={`M${-columns} ${-rows}H${columns * 2}V${rows * 2}H${-columns}z${squares(cells)}`}
        fill="#f1ecdd"
        fillOpacity={0.74}
        fillRule="evenodd"
      />
      {shades &&
        group(cells, (cell) => cell.shade ?? null).map(([shade, lit]) => (
          <path d={squares(lit)} data-shade={shade} fill={shades[Number(shade) - 1]} fillOpacity={0.94} key={shade} />
        ))}
    </g>
  ),
);

// What stands on each plot, one marker for each kind of building. With `only`, a single larger marker says where that
// kind is, at every zoom. A capital shows its star instead, except where it is one of the plots being looked for.
export const Sites = memo(
  ({
    capitals,
    only,
    plots,
    zoom,
  }: {
    capitals: Cell[];
    only?: SiteGroup;
    plots: (Cell & {groups: SiteGroup[]})[];
    zoom: number;
  }) => {
    const capital = among(capitals);
    const marks: Partial<Record<SiteGroup, string[]>> = {};
    plots.forEach(({groups, x, y}) => {
      if (only) {
        if (groups.includes(only))
          marks[only] = [...(marks[only] ?? []), sitePath(only, x + 0.5, y + 0.5, Math.max(0.28, 5 / zoom))];
        return;
      }
      const spots = SITE_SPOTS[groups.length];
      if (!spots || capital(x, y)) return;
      groups.forEach((kind, index) => {
        const [dx, dy] = spots.at[index];
        marks[kind] = [...(marks[kind] ?? []), sitePath(kind, x + dx, y + dy, spots.reach)];
      });
    });
    return (
      <g strokeLinejoin="round">
        {SITE_GROUPS.filter((kind) => marks[kind]).map((kind) => (
          <path
            d={marks[kind]!.join('')}
            data-sites={kind}
            fill={SITE_PAINT[kind]}
            key={kind}
            stroke={SITE_STROKE}
            strokeWidth={1.1}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>
    );
  },
);

// The sample of a kind of building's marker, for the buttons that light it up
export const SiteSample = ({group: kind, size = 15}: {group: SiteGroup; size?: number}) => (
  <svg aria-hidden height={size} viewBox="0 0 1 1" width={size}>
    <path
      d={sitePath(kind, 0.5, 0.5, 0.42)}
      fill={SITE_PAINT[kind]}
      stroke={SITE_STROKE}
      strokeLinejoin="round"
      strokeWidth={1.2}
      vectorEffect="non-scaling-stroke"
    />
  </svg>
);

// A blue dot in the corner of every plot where the viewer's country has work under way
export const Works = memo(({plots, zoom}: {plots: Cell[]; zoom: number}) => {
  const reach = Math.max(0.13, 3.4 / zoom);
  return (
    <g fill={WORK} stroke="#ffffff" strokeWidth={1.3}>
      {plots.map(({x, y}) => (
        <circle
          cx={x + 1 - reach * 1.15}
          cy={y + reach * 1.15}
          data-work=""
          key={`${x}:${y}`}
          r={reach}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </g>
  );
});

// The map key's sample of that dot
export const WorkSample = () => (
  <svg aria-hidden height={14} viewBox="0 0 14 14" width={14}>
    <circle cx={7} cy={7} fill={WORK} r={5} stroke="#ffffff" strokeWidth={1.5} />
  </svg>
);

// A small house on every plot with something built on it. A capital shows its star instead.
export const Houses = memo(({capitals, plots}: {capitals: Cell[]; plots: TribesPlot[]}) => {
  const capital = among(capitals);
  return (
    <path
      d={plots
        .filter((plot) => plot.buildings?.length && !capital(plot.x, plot.y))
        .map(({x, y}) => `M${x + 0.3} ${y + 0.54}l0.2 -0.2l0.2 0.2v0.22h-0.4z`)
        .join('')}
      fill="#fbf6e8"
      stroke="#4d3f27"
      strokeLinejoin="round"
      strokeWidth={0.9}
      vectorEffect="non-scaling-stroke"
    />
  );
});

// What the page asks to point out: weapon ranges, their targets, claims under way and plots that can be claimed
export const Marks = memo(
  ({columns, ids, marks, rows}: {columns: number; ids: PatternIds; marks: BoardMarks; rows: number}) => (
    <g>
      {marks.ranges.map(({radius, x, y}) => {
        const left = Math.max(0, x - radius);
        const top = Math.max(0, y - radius);
        return (
          <rect
            fill="#fff3c9"
            fillOpacity={0.14}
            height={Math.min(rows, y + radius + 1) - top}
            key={`${x}:${y}:${radius}`}
            stroke="#fff3c9"
            strokeDasharray="6 4"
            strokeWidth={1.8}
            vectorEffect="non-scaling-stroke"
            width={Math.min(columns, x + radius + 1) - left}
            x={left}
            y={top}
          />
        );
      })}
      {marks.targets.length > 0 && (
        <>
          <path d={squares(marks.targets)} fill={`url(#${ids.target})`} />
          <path
            d={outline(marks.targets, membership(marks.targets, columns, rows, false))}
            fill="none"
            stroke={TARGET}
            strokeWidth={1.8}
            vectorEffect="non-scaling-stroke"
          />
        </>
      )}
      {group(marks.claims, (claim) => claim.color).map(([color, cells]) => (
        <g key={color}>
          <path d={squares(cells)} fill={String(color)} fillOpacity={0.4} />
          <path d={squares(cells)} fill={`url(#${ids.claim})`} />
          <path
            d={outline(cells, membership(cells, columns, rows, false))}
            fill="none"
            stroke={palette.goldBright}
            strokeDasharray="3 3"
            strokeWidth={1.4}
            vectorEffect="non-scaling-stroke"
          />
        </g>
      ))}
      {marks.available.length > 0 && (
        <>
          <path d={squares(marks.available)} fill={palette.goldBright} fillOpacity={0.16} />
          <path
            d={outline(marks.available, membership(marks.available, columns, rows, false))}
            fill="none"
            stroke={palette.goldBright}
            strokeDasharray="5 4"
            strokeWidth={1.6}
            vectorEffect="non-scaling-stroke"
          />
        </>
      )}
    </g>
  ),
);

// A marker on every plot that holds weapons the page points out
export const Weapons = memo(({weapons}: {weapons: (Cell & {kind: WeaponKind})[]}) => (
  <g strokeLinejoin="round">
    {group(weapons, (weapon) => weapon.kind).map(([kind, cells]) => (
      <path
        d={cells.map(({x, y}) => weaponPath(kind as WeaponKind, x, y)).join('')}
        fill={WEAPON_PAINT[kind as WeaponKind].fill}
        key={kind}
        stroke={WEAPON_PAINT[kind as WeaponKind].stroke}
        strokeWidth={1.6}
        vectorEffect="non-scaling-stroke"
      />
    ))}
  </g>
));

// The map key's sample of a weapon marker
export const WeaponSample = ({kind}: {kind: WeaponKind}) => (
  <svg aria-hidden height={16} viewBox="0 0 1 1" width={16}>
    <path
      d={weaponPath(kind)}
      fill={WEAPON_PAINT[kind].fill}
      stroke={WEAPON_PAINT[kind].stroke}
      strokeLinejoin="round"
      strokeWidth={1.6}
      vectorEffect="non-scaling-stroke"
    />
  </svg>
);
