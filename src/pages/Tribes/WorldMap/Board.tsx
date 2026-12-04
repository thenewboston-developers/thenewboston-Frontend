// The world map's SVG layers, in plot units: one unit is one plot. The ground, countries and borders change only with
// a new snapshot, so they are drawn once and then moved by a single transform while the player pans and zooms.
// Strokes keep the same width on screen at every zoom.

import {memo} from 'react';

import {Tribe, TribesPlot} from 'types/tribes';

import {Cell} from '../mapGeometry';
import {palette} from '../theme';

import {COAST, Ground, outline, SEA, squares} from './terrain';

export const INK = '#0d1f1a';
const NEUTRAL = '#46634a';
const TARGET = '#e2553f';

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
  }: {
    columns: number;
    ground: Ground[];
    owners: Map<number, Tribe>;
    plots: TribesPlot[];
    ripples?: string;
    rows: number;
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
            fillOpacity={0.42}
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

// A small house on every plot with something built on it
export const Houses = memo(({plots}: {plots: TribesPlot[]}) => (
  <path
    d={plots
      .filter((plot) => plot.buildings?.length)
      .map(({x, y}) => `M${x + 0.3} ${y + 0.54}l0.2 -0.2l0.2 0.2v0.22h-0.4z`)
      .join('')}
    fill="#fbf6e8"
    stroke="#4d3f27"
    strokeLinejoin="round"
    strokeWidth={0.9}
    vectorEffect="non-scaling-stroke"
  />
));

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
