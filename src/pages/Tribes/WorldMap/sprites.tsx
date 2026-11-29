import {ReactNode} from 'react';

import {art, palette} from '../theme';

// Everything that stands on a plot is described on the ground and projected, so it shares one viewpoint and one
// light (from the left). u runs down-right toward the next column, v down-left toward the next row, z straight up.
type Point = [u: number, v: number, z?: number];

interface Shades {
  left: string;
  right: string;
  top: string;
}

const round = (value: number) => Math.round(value * 10) / 10;
const at = ([u, v, z = 0]: Point) => `${round(u - v)} ${round((u + v) / 2 - z)}`;
const face = (...points: Point[]) => `M${points.map(at).join('L')}Z`;
const line = (...points: Point[]) => `M${points.map(at).join('L')}`;

const BARN: Shades = {left: palette.ember, right: palette.emberDeep, top: '#e8775c'};
const BLOCK: Shades = {left: '#9aa5a6', right: '#7b8789', top: '#d3dbd9'};
const FIRE = '#f39a35';
const FIRE_BRIGHT = '#ffd66e';
const HAY: Shades = {left: art.wheat, right: art.wheatDark, top: art.wheatLight};
const HOLLOW = '#3a2616';
const IRON: Shades = {left: art.iron, right: art.ironDark, top: art.ironLight};
const LOGS: Shades = {left: '#a9703f', right: '#7a4e2c', top: art.woodCut};
const PLANKS: Shades = {left: '#c69058', right: '#96663b', top: art.woodCut};
const SHADOW = 'rgba(13, 31, 26, 0.24)';
const SLATE = {dark: '#3f5766', light: '#6e8c9c', ridge: '#8fa9b6'};
const STONE: Shades = {left: art.stoneLight, right: art.stone, top: art.stoneBright};
const THATCH = {dark: '#5c3a22', light: '#7d5030', ridge: '#9a6a44'};

const Box = ({
  du,
  dv,
  h,
  shades,
  u = 0,
  v = 0,
  z = 0,
}: {
  du: number;
  dv: number;
  h: number;
  shades: Shades;
  u?: number;
  v?: number;
  z?: number;
}) => {
  const [u0, u1, v0, v1, top] = [u - du / 2, u + du / 2, v - dv / 2, v + dv / 2, z + h];
  return (
    <>
      <path d={face([u0, v1, z], [u1, v1, z], [u1, v1, top], [u0, v1, top])} fill={shades.left} />
      <path d={face([u1, v1, z], [u1, v0, z], [u1, v0, top], [u1, v1, top])} fill={shades.right} />
      <path d={face([u0, v0, top], [u1, v0, top], [u1, v1, top], [u0, v1, top])} fill={shades.top} />
    </>
  );
};

// A felled log lying along u: the cut end faces the viewer
const Log = ({from, to, v, z}: {from: number; to: number; v: number; z: number}) => {
  const [x, y] = at([to, v, z]).split(' ');
  return (
    <>
      <path d={line([from, v, z], [to, v, z])} stroke={art.wood} strokeLinecap="round" strokeWidth="5" />
      <path d={line([from, v, z + 1.4], [to - 1, v, z + 1.4])} stroke={art.woodLight} strokeWidth="1" />
      <circle cx={x} cy={y} fill={art.woodCut} r="2.5" />
      <circle cx={x} cy={y} fill="none" r="1.2" stroke={art.woodLight} strokeWidth="0.7" />
    </>
  );
};

const Shadow = ({rx = 24, ry = 9}: {rx?: number; ry?: number}) => (
  <ellipse cx="3" cy="3" fill={SHADOW} rx={rx} ry={ry} />
);

// Each building is drawn around the middle of its footprint, which fits a quarter of a plot
export const BUILDINGS: Record<string, ReactNode> = {
  farm: (
    <>
      <Shadow />
      {/* A red barn whose gable faces the light, with its doors in it */}
      <path d={face([9, 9, 0], [9, -13, 0], [9, -13, 10], [9, 9, 10])} fill={BARN.right} />
      <path d={face([9.6, 9, 9.4], [9.6, -13, 9.4], [5, -13, 16], [5, 9, 16])} fill={THATCH.dark} />
      <path d={face([5, 9, 16], [5, -13, 16], [0, -13, 19.5], [0, 9, 19.5])} fill={THATCH.light} />
      <path
        d={face([-9, 9, 0], [9, 9, 0], [9, 9, 10], [5, 9, 16], [0, 9, 19.5], [-5, 9, 16], [-9, 9, 10])}
        fill={BARN.left}
      />
      <path d={face([-4.5, 9, 0], [4.5, 9, 0], [4.5, 9, 9], [-4.5, 9, 9])} fill={art.cloth} />
      <path
        d={`${line([-4.5, 9, 0], [4.5, 9, 9])}${line([4.5, 9, 0], [-4.5, 9, 9])}${line([0, 9, 0], [0, 9, 9])}`}
        fill="none"
        stroke={BARN.right}
        strokeWidth="0.9"
      />
      <path d={face([-1.8, 9, 12], [1.8, 9, 12], [1.8, 9, 15], [-1.8, 9, 15])} fill={HOLLOW} />
      <path
        d={line([-9.6, 9, 9.4], [-5, 9, 16], [0, 9, 19.5], [5, 9, 16], [9.6, 9, 9.4])}
        fill="none"
        stroke={art.cloth}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
      <Box du={6} dv={5} h={4} shades={HAY} u={13.5} v={4} />
      <Box du={5} dv={5} h={3.4} shades={HAY} u={13} v={10} />
    </>
  ),
  furnace: (
    <>
      <Shadow rx={22} ry={8} />
      <Box du={18} dv={18} h={8} shades={STONE} />
      {/* The body narrows toward the chimney */}
      <path d={face([-9, 9, 8], [9, 9, 8], [5, 5, 17], [-5, 5, 17])} fill={STONE.left} />
      <path d={face([9, 9, 8], [9, -9, 8], [5, -5, 17], [5, 5, 17])} fill={STONE.right} />
      <path
        d={`${line([-9, 9, 8], [9, 9, 8], [9, -9, 8])}${line([-7.2, 7.2, 12], [7.2, 7.2, 12], [7.2, -7.2, 12])}`}
        fill="none"
        opacity="0.5"
        stroke={art.stoneDark}
        strokeWidth="0.7"
      />
      <Box du={7} dv={7} h={9} shades={{left: '#a7b1b2', right: art.stoneDark, top: art.coalDark}} z={17} />
      <path d={face([-9.4, 9.4, 7.4], [9.4, 9.4, 7.4], [9.4, 9.4, 8.8], [-9.4, 9.4, 8.8])} fill={art.stoneBright} />
      <path
        d={face([-4.5, 9, 0], [4.5, 9, 0], [4.5, 9, 4], [2.6, 9, 6.4], [-2.6, 9, 6.4], [-4.5, 9, 4])}
        fill={art.coalDark}
      />
      <path
        d={face([-3.2, 9, 0], [3.2, 9, 0], [2.6, 9, 2.6], [1.2, 9, 3.4], [0, 9, 5.4], [-1.4, 9, 3.2], [-2.6, 9, 2.8])}
        fill={FIRE}
      />
      <path d={face([-1.6, 9, 0], [1.6, 9, 0], [0.9, 9, 2], [0, 9, 3.4], [-1, 9, 1.8])} fill={FIRE_BRIGHT} />
      <circle className="smoke" cx="0" cy="-28" fill="#e8efe9" r="4" />
      <circle className="smoke" cx="0" cy="-28" fill="#e8efe9" r="3" style={{animationDelay: '1.8s'}} />
    </>
  ),
  lumber_camp: (
    <>
      <Shadow />
      {/* A log cabin with the day's timber stacked beside it */}
      <path d={face([-11, 4, 0], [7, 4, 0], [7, 4, 9], [-11, 4, 9])} fill={LOGS.left} />
      <path
        d={`${line([-11, 4, 2.3], [7, 4, 2.3])}${line([-11, 4, 4.6], [7, 4, 4.6])}${line([-11, 4, 6.9], [7, 4, 6.9])}`}
        fill="none"
        opacity="0.55"
        stroke={art.woodDark}
        strokeWidth="0.7"
      />
      <path d={face([7, 4, 0], [7, -12, 0], [7, -12, 9], [7, -4, 17], [7, 4, 9])} fill={LOGS.right} />
      <path d={face([-5, 4, 0], [-0.5, 4, 0], [-0.5, 4, 6.6], [-5, 4, 6.6])} fill={HOLLOW} />
      <path d={face([7, -1.4, 4.2], [7, -6.6, 4.2], [7, -6.6, 7.8], [7, -1.4, 7.8])} fill={palette.goldBright} />
      <path d={face([-12, 6, 7], [8, 6, 7], [8, -4, 17], [-12, -4, 17])} fill={THATCH.light} />
      <path
        d={line([8, 6, 7], [8, -4, 17], [8, -14, 7])}
        fill="none"
        stroke={THATCH.dark}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
      <path d={line([-12, -4, 17], [8, -4, 17])} stroke={THATCH.ridge} strokeLinecap="round" strokeWidth="1.1" />
      <Log from={-3} to={10} v={8.5} z={2.5} />
      <Log from={-3} to={10} v={13} z={2.5} />
      <Log from={-3} to={10} v={10.75} z={6.6} />
    </>
  ),
  mine: (
    <>
      <Shadow />
      {/* A timbered adit driven into a rocky hill, with a loaded cart on the rails */}
      <path d={face([-12, 7, 0], [12, 7, 0], [9, 3, 9], [-3, -3, 20], [-10, 2, 10])} fill="#a3adaf" />
      <path
        d={face([12, 7, 0], [12, -12, 0], [8, -7, 15.5], [3, -5, 11], [-3, -3, 20], [9, 3, 9])}
        fill={art.stoneDark}
      />
      <path d={face([-10, 2, 10], [-3, -3, 20], [-2, 4, 9])} fill="#c7cfd0" />
      <path d={face([12, -12, 0], [8, -7, 15.5], [10, -3, 7])} fill="#7d888a" />
      <Box du={9} dv={3.5} h={10} shades={{left: palette.ink, right: art.woodDark, top: art.woodLight}} v={8.75} />
      <path d={face([-4.5, 10.5, 0], [-3, 10.5, 0], [-3, 10.5, 10], [-4.5, 10.5, 10])} fill={art.woodLight} />
      <path d={face([3, 10.5, 0], [4.5, 10.5, 0], [4.5, 10.5, 10], [3, 10.5, 10])} fill={art.woodLight} />
      <path d={face([-5, 10.5, 8.2], [5, 10.5, 8.2], [5, 10.5, 10.4], [-5, 10.5, 10.4])} fill={art.woodCut} />
      <path
        d={`${line([-1.5, 10.5, 0], [-1.5, 15.5, 0])}${line([1.5, 10.5, 0], [1.5, 15.5, 0])}`}
        fill="none"
        stroke={art.ironDark}
        strokeWidth="0.9"
      />
      <Box du={5.5} dv={4.5} h={3.4} shades={IRON} v={13} z={1} />
      <path
        className="load"
        d={face([-2.4, 11.1, 4.4], [2.4, 11.1, 4.4], [2.4, 14.9, 4.4], [0, 13.4, 6.6], [-2.4, 14.9, 4.4])}
        fill={art.ore}
      />
    </>
  ),
  quarry_building: (
    <>
      <Shadow />
      {/* Cut blocks stacked under a wooden hoist */}
      <Box du={11} dv={11} h={5} shades={BLOCK} u={-5} v={-3} />
      <Box du={8} dv={8} h={4.4} shades={BLOCK} u={-5.5} v={-3.5} z={5} />
      <path
        d={`${line([10, -8, 0], [10, -8, 25])}${line([10, -8, 24], [1, 6, 21])}${line([10, -8, 13], [5.5, -1, 22.4])}`}
        fill="none"
        stroke={art.wood}
        strokeLinecap="round"
        strokeWidth="2.2"
      />
      <path
        d={line([10, -8, 1], [10, -8, 25])}
        fill="none"
        opacity="0.6"
        stroke={art.woodLight}
        strokeLinecap="round"
        strokeWidth="0.8"
      />
      <path d={line([1, 6, 21], [1, 6, 9])} fill="none" stroke={art.cloth} strokeWidth="0.8" />
      <Box du={6.5} dv={6.5} h={4.4} shades={STONE} u={1} v={6} z={4.6} />
      <Box du={8} dv={7} h={4} shades={BLOCK} u={10} v={9} />
      <Box du={4} dv={4} h={2} shades={PLANKS} u={10} v={-8} />
    </>
  ),
  workshop: (
    <>
      <Shadow />
      {/* An open-fronted smithy under a slate roof */}
      <path d={face([-11, 9, 0], [11, 9, 0], [11, 9, 10.5], [-11, 9, 10.5])} fill={PLANKS.left} />
      <path
        d={`${line([-11, 9, 3.5], [11, 9, 3.5])}${line([-11, 9, 7], [11, 9, 7])}`}
        fill="none"
        opacity="0.5"
        stroke={art.wood}
        strokeWidth="0.7"
      />
      <path d={face([11, 9, 0], [11, -9, 0], [11, -9, 10.5], [11, 0, 20], [11, 9, 10.5])} fill={PLANKS.right} />
      <path d={face([-8, 9, 0], [4.5, 9, 0], [4.5, 9, 8.4], [-8, 9, 8.4])} fill={HOLLOW} />
      <path
        d={face(
          [-4.6, 9, 0],
          [0.6, 9, 0],
          [-0.2, 9, 1.8],
          [-0.2, 9, 3.2],
          [2.4, 9, 3.2],
          [2.4, 9, 5.2],
          [-5.4, 9, 5.2],
          [-6.8, 9, 4.2],
          [-3.8, 9, 3.2],
          [-3.8, 9, 1.8],
        )}
        fill={art.ironLight}
      />
      <path d={face([11, 3, 4], [11, -3, 4], [11, -3, 8.4], [11, 3, 8.4])} fill={palette.goldBright} />
      <path d={`${line([11, 0, 4], [11, 0, 8.4])}`} fill="none" stroke={PLANKS.right} strokeWidth="0.7" />
      <path d={face([-12, 11.4, 8], [12, 11.4, 8], [12, 0, 20], [-12, 0, 20])} fill={SLATE.light} />
      <path
        d={`${line([-12, 7.6, 12], [12, 7.6, 12])}${line([-12, 3.8, 16], [12, 3.8, 16])}`}
        fill="none"
        opacity="0.45"
        stroke={SLATE.dark}
        strokeWidth="0.7"
      />
      <path
        d={line([12, 11.4, 8], [12, 0, 20], [12, -11.4, 8])}
        fill="none"
        stroke={SLATE.dark}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
      <path d={line([-12, 0, 20], [12, 0, 20])} stroke={SLATE.ridge} strokeLinecap="round" strokeWidth="1.1" />
    </>
  ),
};

// A building the map has no drawing for still gets a place to stand
export const UNKNOWN_BUILDING = (
  <>
    <Shadow rx={18} ry={7} />
    <Box du={14} dv={14} h={11} shades={PLANKS} />
  </>
);

const Bush = ({scale = 1, x, y}: {scale?: number; x: number; y: number}) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <ellipse cx="0" cy="0" fill="#4f8f55" rx="9" ry="6.5" />
    <ellipse cx="3" cy="-3" fill="#72b06a" rx="5.5" ry="4" />
  </g>
);

const Deer = ({x, y}: {x: number; y: number}) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx="0.5" cy="3.4" fill="rgba(13, 31, 26, 0.2)" rx="8" ry="2.4" />
    <path d="M-5-3v6M-2-3v6M3-3v6M6-3v6" stroke="#8f5730" strokeWidth="1.5" />
    <ellipse cx="0.5" cy="-5" fill="#b9794a" rx="7" ry="3.7" />
    <path d="M5-7 9-12.5 11.5-10.5 8-5Z" fill="#b9794a" />
    <path d="M9.5-12.5l-1.5-4M10-12.5l2.5-3.5" stroke="#8f5730" strokeLinecap="round" strokeWidth="1.1" />
    <ellipse cx="-6.5" cy="-6" fill="#e9d8bd" rx="1.6" ry="1.4" />
  </g>
);

const Pine = ({scale = 1, x, y}: {scale?: number; x: number; y: number}) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <ellipse cx="1" cy="1" fill="rgba(13, 31, 26, 0.22)" rx="9" ry="3.6" />
    <rect fill="#6b4226" height="8" width="3" x="-1.5" y="-7" />
    <path d="M0-36 9-20H-9ZM0-29 11.5-11h-23ZM0-21 13-3h-26Z" fill="#3f8455" />
    <path d="M0-36 9-20H0ZM0-29 11.5-11H0ZM0-21 13-3H0Z" fill="#2f6b4f" />
    <path d="M0-36-4-29H0ZM0-29l-5 8h5Z" fill="#62a66a" />
  </g>
);

const Slab = ({height = 8, size = 9, x, y}: {height?: number; size?: number; x: number; y: number}) => {
  const half = size / 2;
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="1" cy={half} fill="rgba(13, 31, 26, 0.18)" rx={size * 1.2} ry={size * 0.42} />
      <path d={`M${-size} ${-height}L0 ${half - height}V${half}L${-size} 0Z`} fill={BLOCK.left} />
      <path d={`M${size} ${-height}L0 ${half - height}V${half}L${size} 0Z`} fill={BLOCK.right} />
      <path d={`M0 ${-half - height}L${size} ${-height} 0 ${half - height} ${-size} ${-height}Z`} fill={BLOCK.top} />
    </g>
  );
};

const Outcrop = ({
  rock,
  scale = 1,
  seam,
  x,
  y,
}: {
  rock: [base: string, dark: string, light: string];
  scale?: number;
  seam: [fill: string, glint: string];
  x: number;
  y: number;
}) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <ellipse cx="1" cy="6" fill="rgba(13, 31, 26, 0.2)" rx="22" ry="7" />
    <path d="M-19 5-12-10-3-17 6-12 14-15 21 3 8 10H-8Z" fill={rock[0]} />
    <path d="M6-12 14-15 21 3 8 10 3-1Z" fill={rock[1]} />
    <path d="M-12-10-3-17-1-7-10-2Z" fill={rock[2]} />
    <path d="M-9 2-4-4 3-2 2 5-5 7ZM7-6l5-2 3 5-5 3ZM-2-12l4-2 3 4-5 2Z" fill={seam[0]} />
    <path d="M-6 0l3-2 2 1ZM9-6l2-1 1 2ZM0-12l2-1 1 2Z" fill={seam[1]} />
  </g>
);

const COAL_ROCK: [string, string, string] = ['#59636a', '#434c52', '#737e85'];
const COAL_SEAM: [string, string] = ['#23272b', '#7d8790'];
const IRON_ROCK: [string, string, string] = ['#8f9a9c', '#6c777a', '#b9c2c3'];
const IRON_SEAM: [string, string] = ['#c7773f', '#e7a56e'];

// What grows or lies on a plot, a quarter at a time: back, left, right and front. A building takes the place of
// the quarter it stands on, so land is cleared as it is built up. `ground` is flat and stays.
export interface Scenery {
  ground?: ReactNode;
  quarters: [back: ReactNode, left: ReactNode, right: ReactNode, front: ReactNode];
}

const deposit = (rock: [string, string, string], seam: [string, string]): Scenery => ({
  quarters: [
    <Outcrop key="back" rock={rock} scale={1.12} seam={seam} x={-2} y={-14} />,
    <Outcrop key="left" rock={rock} scale={0.62} seam={seam} x={-36} y={2} />,
    <Outcrop key="right" rock={rock} scale={0.72} seam={seam} x={33} y={3} />,
    <Outcrop key="front" rock={rock} scale={0.5} seam={seam} x={3} y={19} />,
  ],
});

export const SCENERY: Record<string, Scenery> = {
  coal_deposit: deposit(COAL_ROCK, COAL_SEAM),
  forest: {
    quarters: [
      <g key="back">
        <Pine scale={0.96} x={-13} y={-13} />
        <Pine scale={1.08} x={10} y={-17} />
      </g>,
      <g key="left">
        <Pine scale={0.9} x={-39} y={-1} />
        <Pine scale={0.78} x={-25} y={7} />
      </g>,
      <g key="right">
        <Pine scale={0.84} x={24} y={-2} />
        <Pine scale={1} x={38} y={4} />
      </g>,
      <g key="front">
        <Pine scale={0.92} x={-5} y={15} />
        <Pine scale={0.72} x={11} y={21} />
      </g>,
    ],
  },
  iron_deposit: deposit(IRON_ROCK, IRON_SEAM),
  plains: {
    ground: (
      <g fill="none" strokeDasharray="1.5 4.6" strokeLinecap="round" strokeWidth="3.4">
        <path d="M-46 1-6 21M-34-6 8 15M-22-12 20 9M-10-18 32 3M2-24 44-3" stroke="#d8ad3a" />
        <path d="M-46-.5-6 19.5M-34-7.5 8 13.5M-22-13.5 20 7.5M-10-19.5 32 1.5M2-25.5 44-4.5" stroke="#f0d06a" />
      </g>
    ),
    quarters: [null, null, null, null],
  },
  quarry: {
    quarters: [
      <g key="back">
        <Slab height={7} size={10} x={-14} y={-15} />
        <Slab height={12} size={11} x={8} y={-17} />
      </g>,
      <Slab height={8} key="left" size={9} x={-35} y={0} />,
      <Slab height={6} key="right" size={9} x={34} y={2} />,
      <g key="front">
        <Slab height={5} size={8} x={-6} y={15} />
        <Slab height={4} size={6} x={11} y={19} />
      </g>,
    ],
  },
  wilderness: {
    quarters: [
      <g key="back">
        <Bush x={-17} y={-16} />
        <Deer x={7} y={-11} />
      </g>,
      <g key="left">
        <Bush scale={1.1} x={-36} y={0} />
        <Bush scale={0.6} x={-24} y={8} />
      </g>,
      <g key="right">
        <Bush scale={0.9} x={34} y={2} />
      </g>,
      <g key="front">
        <Bush scale={0.75} x={-4} y={17} />
        <Bush scale={0.5} x={12} y={21} />
      </g>,
    ],
  },
};

// Where the middle of each quarter lies, measured from the middle of the plot
export const QUARTERS: [number, number][] = [
  [0, -16],
  [-32, -1],
  [32, -1],
  [0, 14],
];

// The tribe's flag marks its home plot. It stands on the back edge, behind whatever is built there, and away from
// the corners where the labels of neighboring plots sit.
export const Flag = ({
  clip,
  color,
  emblem,
  image,
}: {
  clip: string;
  color: string;
  emblem: string;
  image?: string | null;
}) => (
  <g className="banner">
    <ellipse cx="1" cy="0.5" fill={SHADOW} rx="6" ry="2.4" />
    <path d="M0 0V-48" stroke="#5a3a20" strokeLinecap="round" strokeWidth="2.6" />
    <path d="M-.6 0V-48" opacity="0.5" stroke="#8a5a34" strokeLinecap="round" strokeWidth="0.9" />
    <path
      className="flag"
      d="M1.2-44q6.5-3.6 12 0t12 0v14q-6.5 3.6-12 0t-12 0Z"
      fill={color}
      stroke="rgba(255, 253, 246, 0.8)"
      strokeLinejoin="round"
      strokeWidth="1.1"
    />
    <circle cx="0" cy="-59" fill="#fffdf6" r="12.5" stroke={color} strokeWidth="3" />
    {image ? (
      <image
        clipPath={`url(#${clip})`}
        height="23"
        href={image}
        preserveAspectRatio="xMidYMid slice"
        width="23"
        x="-11.5"
        y="-70.5"
      />
    ) : (
      <text fontSize="14" textAnchor="middle" x="0" y="-54">
        {emblem}
      </text>
    )}
  </g>
);

// Where the flag's pole stands on its plot, and the outline its emblem is cut to
export const FLAG_SPOT: [number, number] = [40, -9];
export const FLAG_EMBLEM = {cx: 0, cy: -59, r: 11};
