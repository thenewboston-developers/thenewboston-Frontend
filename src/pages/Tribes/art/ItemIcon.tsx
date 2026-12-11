// The game's icons for goods, buildings, weapons and land, drawn as inline SVG on a 48 by 48 grid

import {ReactNode} from 'react';

import tnbLogo from 'assets/tnb-logo.svg';

import {art, palette} from '../theme';

// Extra shades used only by the icons
const BARN = palette.ember;
const BARN_DARK = palette.emberDeep;
const CLOTH_SHADE = '#d6cab0';
const COAL_BRIGHT = '#7a838c';
const COAL_MID = '#5a626a';
const COAL_SHADE = '#363b40';
const CRUST = '#b47a30';
const CRUST_DARK = '#93601f';
// The shipping depot's green tiles, in the tones they have on the map
const DEPOT = '#47916c';
const DEPOT_DARK = '#2f6c50';
const DEPOT_LIGHT = '#6bb18b';
const DOOR = '#3d8fb1';
const DOOR_DARK = '#2b6c89';
const FIRE = '#f39a35';
const FIRE_BRIGHT = '#ffd66e';
const FISH = '#5b9dbd';
const FISH_BELLY = '#c3dfe9';
const FISH_DARK = '#3b7697';
const FISH_FIN = '#285774';
const GLASS = '#a8d0de';
const GRASS = '#93c672';
const HOLLOW = '#3a2616';
// The town hall's white limestone, in the light and in the shade
const LIMESTONE = '#eae0c8';
const LIMESTONE_LIGHT = '#faf4e4';
const LIMESTONE_SHADE = '#c2b598';
const ORE_LIGHT = '#e79c5f';
const PLASTER = '#e6d2ac';
const PLASTER_LIGHT = '#f5ead0';
const PLASTER_SHADE = '#c9b388';
// The marketplace's plum canvas, in the tones it has on the map
const PLUM = '#8f4477';
const PLUM_DARK = '#632a58';
const ROCK = '#5f6c74';
const ROCK_DARK = '#48545c';
const ROCK_LIGHT = '#7d8b92';
// Open sea, in the tones it has on the world map
const SEA = '#2f7d93';
const SEA_DEEP = '#24697f';
const SEA_LIGHT = '#4a9ab0';
// The warehouse's blue shingles, in the tones they have on the map
const SHINGLE = '#587d95';
const SHINGLE_DARK = '#3d5c73';
const SHINGLE_LIGHT = '#7399ae';
const SKIN = '#e6b98f';
// The town hall's pale slate, in the tones it has on the map
const SLATE = '#a9a59b';
const SLATE_DARK = '#85817a';
const SMOKED = '#c98a45';
const SMOKED_BELLY = '#ecc98c';
const SMOKED_DARK = '#9a6229';
const SMOKED_FIN = '#6f4420';
const THATCH = '#d2ad63';
const THATCH_DARK = '#a57f3f';
const TILE = '#b65a3a';
const TILE_DARK = '#8f4329';

// The pelt's outline: neck at the top, four legs and a tail. Drawn several times over for the rim, the hide and its fur.
const HIDE_OUTLINE =
  'M24 5.6C25.6 5.6 27.2 4.9 28.4 4.2C28.7 6.8 29.6 9 31.2 10.6C34.2 10 37.4 8 40 5.8C42.2 6.4 44 8.4 44.6 10.8C42 13.8 ' +
  '38.4 16.2 34.6 17.4C32.8 21.4 32.8 26 34.6 30C38.2 31.6 41.4 34 43.8 36.8C43.6 39.2 42.2 41.2 40.2 42.2C37.4 40.2 34 ' +
  '38.6 30.4 37.6C28.6 38.2 27 39.2 26.2 40.6C25.8 42.2 25 43.6 24 44.4C23 43.6 22.2 42.2 21.8 40.6C21 39.2 19.4 38.2 ' +
  '17.6 37.6C14 38.6 10.6 40.2 7.8 42.2C5.8 41.2 4.4 39.2 4.2 36.8C6.6 34 9.8 31.6 13.4 30C15.2 26 15.2 21.4 13.4 17.4C9.6 ' +
  '16.2 6 13.8 3.4 10.8C4 8.4 5.8 6.4 8 5.8C10.6 8 13.8 10 16.8 10.6C18.4 9 19.3 6.8 19.6 4.2C20.8 4.9 22.4 5.6 24 5.6Z';

const crate = (x: number, y: number, size: number) => (
  <g>
    <rect fill={art.woodCut} height={size} rx={size * 0.08} width={size} x={x} y={y} />
    <path
      d={`M${x + size * 0.16} ${y + size * 0.16}L${x + size * 0.84} ${y + size * 0.84}M${x + size * 0.84} ${
        y + size * 0.16
      }L${x + size * 0.16} ${y + size * 0.84}`}
      stroke={art.woodLight}
      strokeWidth={size * 0.12}
    />
    <rect
      fill="none"
      height={size * 0.88}
      rx={size * 0.05}
      stroke={art.wood}
      strokeWidth={size * 0.12}
      width={size * 0.88}
      x={x + size * 0.06}
      y={y + size * 0.06}
    />
    <rect fill={art.woodLight} height={size * 0.07} opacity="0.7" width={size * 0.76} x={x + size * 0.12} y={y} />
  </g>
);

// One fish with its nose to the right. The fresh and the smoked fish share the drawing and differ in their colors and
// in the marks on their sides.
const fish = (tones: {back: string; belly: string; body: string; fin: string}, marks: ReactNode) => (
  <>
    <path d="M13.5 24L2.5 13.8C5.4 20.4 5.4 27.6 2.5 34.2Z" fill={tones.fin} />
    <path d="M21 16.6C22.5 11.5 27 8.6 32.5 8.4C31.6 10.8 32.4 13 34.5 15Z" fill={tones.fin} />
    <path d="M23.5 32.4C23.8 35.8 26 38.2 29.6 38.6C28.6 36.6 28.8 34.8 30 33.2Z" fill={tones.fin} />
    <path d="M16.5 29.6C16 32 17 34 19 35C18.8 33.4 19.4 32.2 20.6 31.4Z" fill={tones.fin} />
    <path
      d="M10.5 24C15 17.6 22.5 14 30 14C37 14 42.5 18.6 45 23.7C42.5 29.2 37 33.8 30 33.8C22.5 33.8 15 30.4 10.5 24Z"
      fill={tones.body}
    />
    <path
      d="M10.5 24C15 17.6 22.5 14 30 14C37 14 42.5 18.6 45 23.7C41.5 20.4 36.5 18.4 30.5 18.4C23.5 18.4 16 20.6 10.5 24Z"
      fill={tones.back}
    />
    <path
      d="M10.5 24C16 27.8 23.5 29.6 30.5 29.6C36.5 29.6 41.5 27.4 45 23.7C42.5 29.2 37 33.8 30 33.8C22.5 33.8 15 30.4 10.5 24Z"
      fill={tones.belly}
    />
    {marks}
    <path
      d="M36.6 16.4C34.2 20.6 34.2 27.4 36.6 31.6"
      fill="none"
      opacity="0.75"
      stroke={tones.fin}
      strokeLinecap="round"
      strokeWidth="1.2"
    />
    <path d="M33.4 25.4C30.6 24.6 27.8 26 26.6 28.8C29.4 29.6 32.2 28.4 33.4 25.4Z" fill={tones.back} />
    <path d="M44.8 23.9l-2.5 1.2" stroke={tones.fin} strokeLinecap="round" />
    <circle cx="40.2" cy="21.4" fill={palette.white} r="2.2" />
    <circle cx="40.7" cy="21.4" fill={tones.fin} r="1.15" />
  </>
);

const ground = (rx = 16, cx = 24, cy = 41.4) => <ellipse cx={cx} cy={cy} fill={art.shadow} rx={rx} ry="2.8" />;

const ingot = (x: number, y: number) => (
  <g>
    <path d={`M${x} ${y + 10}L${x + 2.8} ${y + 2}H${x + 15.2}L${x + 18} ${y + 10}Z`} fill={art.iron} />
    <path d={`M${x + 2.8} ${y + 2}L${x + 7} ${y - 2}H${x + 19.4}L${x + 15.2} ${y + 2}Z`} fill={art.ironLight} />
    <path
      d={`M${x + 15.2} ${y + 2}L${x + 19.4} ${y - 2}L${x + 22.2} ${y + 6}L${x + 18} ${y + 10}Z`}
      fill={art.ironDark}
    />
    <path d={`M${x + 3.6} ${y + 5.2}H${x + 12}`} opacity="0.6" stroke={art.ironLight} strokeLinecap="round" />
  </g>
);

const log = (cx: number, cy: number) => (
  <g>
    <circle cx={cx} cy={cy} fill={art.woodDark} r="7.6" />
    <circle cx={cx} cy={cy} fill={art.woodCut} r="5.8" />
    <circle cx={cx} cy={cy} fill="none" r="3.1" stroke={art.woodLight} strokeWidth="1.3" />
    <circle cx={cx} cy={cy} fill={art.woodLight} r="1" />
  </g>
);

const logBody = (cx: number, cy: number) => (
  <g>
    <path d={`M${cx} ${cy}l-8 -5`} stroke={art.wood} strokeLinecap="round" strokeWidth="15.2" />
    <path
      d={`M${cx - 3.2} ${cy - 6.6}l-7.4 -4.6`}
      opacity="0.55"
      stroke={art.woodLight}
      strokeLinecap="round"
      strokeWidth="2"
    />
  </g>
);

const pine = (x: number, y: number, height: number) => {
  const half = height * 0.4;
  return (
    <g>
      <rect fill={art.woodDark} height={height * 0.22} rx="1" width="3" x={x - 1.5} y={y - height * 0.22} />
      <path
        d={`M${x} ${y - height * 0.66}L${x + half} ${y - height * 0.16}H${x - half}Z`}
        fill={art.foliageDark}
        strokeLinejoin="round"
      />
      <path
        d={`M${x} ${y - height * 0.85}L${x + half * 0.8} ${y - height * 0.4}H${x - half * 0.8}Z`}
        fill={art.foliage}
      />
      <path
        d={`M${x} ${y - height}L${x + half * 0.58} ${y - height * 0.62}H${x - half * 0.58}Z`}
        fill={art.foliageLight}
      />
    </g>
  );
};

const plank = (x: number, y: number) => (
  <g>
    <rect fill={art.woodLight} height="8" rx="1.5" width="34" x={x} y={y} />
    <rect fill={art.wood} height="2.2" opacity="0.5" rx="1" width="28" x={x} y={y + 5.8} />
    <rect fill={art.woodCut} height="2.4" rx="1.2" width="34" x={x} y={y} />
    <rect fill={art.woodCut} height="8" rx="1.5" width="7" x={x + 27} y={y} />
    <path d={`M${x + 29.4} ${y + 2.6}v3M${x + 31.8} ${y + 2.6}v3`} stroke={art.wood} strokeLinecap="round" />
  </g>
);

const stake = (x: number, rotation: number) => (
  <g transform={`translate(${x} 41) rotate(${rotation})`}>
    <rect fill={art.wood} height="24" rx="1" width="5" x="-2.5" y="-24" />
    <rect fill={art.woodLight} height="24" opacity="0.6" rx="0.8" width="1.7" x="-2.5" y="-24" />
    <path d="M-2.5 -23.6L0 -31.5L2.5 -23.6Z" fill={art.woodCut} />
  </g>
);

// A patch of sea for the things that stand or float in it
const water = (rx = 21, cx = 24, cy = 39.4) => (
  <g>
    <ellipse cx={cx} cy={cy} fill={palette.sky} rx={rx} ry="4.2" />
    <path
      d={`M${cx - rx * 0.66} ${cy - 0.4}q1.6 -1.4 3.2 0t3.2 0M${cx + rx * 0.3} ${cy + 0.2}q1.6 -1.4 3.2 0t3.2 0M${
        cx - rx * 0.2
      } ${cy + 2.2}q1.6 -1.4 3.2 0t3.2 0`}
      fill="none"
      opacity="0.85"
      stroke={palette.skyWash}
      strokeLinecap="round"
    />
  </g>
);

const wheatHead = (cx: number, cy: number, rotation: number) => (
  <g transform={`rotate(${rotation} ${cx} ${cy})`}>
    <ellipse cx={cx} cy={cy} fill={art.wheat} rx="3.3" ry="7.2" />
    <path d={`M${cx} ${cy - 6}v12`} stroke={art.wheatDark} strokeLinecap="round" strokeWidth="1.1" />
    <ellipse cx={cx - 1.5} cy={cy - 1.5} fill={art.wheatLight} opacity="0.75" rx="0.9" ry="3.6" />
  </g>
);

const ART: Record<string, ReactNode> = {
  animal_hide: (
    <>
      <path
        d={HIDE_OUTLINE}
        fill={art.shadow}
        stroke={art.shadow}
        strokeLinejoin="round"
        strokeWidth="2.2"
        transform="translate(0 1.4)"
      />
      <path d={HIDE_OUTLINE} fill={art.hideDark} stroke={art.hideDark} strokeLinejoin="round" strokeWidth="2.2" />
      <path d={HIDE_OUTLINE} fill={art.hide} />
      <path
        d={HIDE_OUTLINE}
        fill={art.hideLight}
        opacity="0.9"
        transform="translate(24 23.6) scale(0.56 0.6) translate(-24 -24)"
      />
      <path
        d="M22 16.5l1 2M26.2 19.5l1 2M21.6 24l1 2M26 27.5l1 2"
        stroke={art.hide}
        strokeLinecap="round"
        strokeWidth="1.2"
      />
    </>
  ),
  axe: (
    <>
      {ground(13, 22)}
      <path d="M14.5 40.5L30.5 9.5" stroke={art.wood} strokeLinecap="round" strokeWidth="4.2" />
      <path d="M13.8 38.5L20 26.5" opacity="0.5" stroke={art.woodDark} strokeLinecap="round" strokeWidth="4.2" />
      <path d="M24.8 15.8L27.6 7.8L38.8 4.5C44.8 10 45.2 19.8 40.6 26.5Z" fill={art.iron} />
      <path d="M24.8 15.8L27.6 7.8L31.8 6.6L29.6 17.8Z" fill={art.ironDark} />
      <path
        d="M38.8 4.5C44.8 10 45.2 19.8 40.6 26.5"
        fill="none"
        stroke={art.ironLight}
        strokeLinecap="round"
        strokeWidth="2.4"
      />
    </>
  ),
  barricade: (
    <>
      {ground(19)}
      <path d="M5 31.5H43" stroke={art.woodDark} strokeLinecap="round" strokeWidth="4.4" />
      {stake(9, 24)}
      {stake(21, -24)}
      {stake(27, 24)}
      {stake(39, -24)}
      <path d="M12.6 29.5l4.8 2.2M30.6 29.5l4.8 2.2" stroke={art.cloth} strokeLinecap="round" strokeWidth="2" />
    </>
  ),
  bread: (
    <>
      {ground(18)}
      <path d="M5 31c0-9.5 8.5-15.5 19-15.5S43 21.5 43 31c0 5.6-4.5 8.5-19 8.5S5 36.6 5 31z" fill={CRUST_DARK} />
      <path d="M5.5 28.5c1-8 9-13 18.5-13s17.5 5 18.5 13c-1.5 4.5-7 6.5-18.5 6.5S7 33 5.5 28.5z" fill={CRUST} />
      <path
        d="M13.5 20.5l5.5 9M21.8 18.5l5.5 9M30.2 19.5l5.3 8.5"
        stroke={art.bread}
        strokeLinecap="round"
        strokeWidth="3.2"
      />
      <path
        d="M9.5 26c1.2-3.8 4-6.6 8-8"
        fill="none"
        opacity="0.5"
        stroke={art.bread}
        strokeLinecap="round"
        strokeWidth="1.6"
      />
    </>
  ),
  catapult: (
    <>
      {ground(19)}
      <path d="M19 32.5L25 15.5L31 32.5" fill="none" stroke={art.woodDark} strokeLinejoin="round" strokeWidth="3.6" />
      <rect fill={art.wood} height="4.8" rx="2" width="36" x="5" y="30.5" />
      <path d="M9 27.5l2.2 4" stroke={art.cloth} strokeLinecap="round" strokeWidth="1.6" />
      <path d="M8 27.5L39 9.5" stroke={art.woodLight} strokeLinecap="round" strokeWidth="3.8" />
      <circle cx="40" cy="7" fill={art.stoneLight} r="3.8" />
      <path d="M38.2 5.2a2.6 2.6 0 012.6-.8" fill="none" stroke={art.stoneBright} strokeLinecap="round" />
      <path d="M34 9.5c1.6 4.8 8.2 5.4 11 .6z" fill={art.woodDark} />
      <circle cx="25" cy="17" fill={art.ironDark} r="2.6" />
      <circle cx="12" cy="36.5" fill={art.woodDark} r="5.4" />
      <circle cx="12" cy="36.5" fill={art.woodCut} r="2" />
      <circle cx="34" cy="36.5" fill={art.woodDark} r="5.4" />
      <circle cx="34" cy="36.5" fill={art.woodCut} r="2" />
    </>
  ),
  coal: (
    <>
      {ground(18)}
      <path d="M9 39L6.5 27.5L15 17L27.5 13.5L37.5 21L41.5 32.5L38 39Z" fill={art.coal} />
      <path d="M27.5 13.5L37.5 21L41.5 32.5L38 39H26L30 26Z" fill={COAL_SHADE} />
      <path d="M15 17L27.5 13.5L30 26L19.5 24Z" fill={COAL_BRIGHT} />
      <path d="M6.5 27.5L15 17L19.5 24L12 30.5Z" fill={COAL_MID} />
      <path d="M30 26L37.5 21L41.5 32.5Z" fill={art.coal} />
      <path d="M4 41L6 33.5L13.5 32L18 37L16 41Z" fill={COAL_SHADE} />
      <path d="M6 33.5L13.5 32L11.5 36.5Z" fill={COAL_BRIGHT} />
      <path d="M20.5 18.2l5.5-1.6" opacity="0.8" stroke={art.stoneBright} strokeLinecap="round" strokeWidth="1.3" />
    </>
  ),
  coal_deposit: (
    <>
      {ground(22)}
      <path d="M2.5 40L19 11.5L36 40Z" fill={ROCK} />
      <path d="M19 11.5L36 40H21.5L23.5 26Z" fill={ROCK_DARK} />
      <path d="M21 40L33 21L45.5 40Z" fill={ROCK_LIGHT} />
      <path d="M33 21L45.5 40H36.5L36 29.5Z" fill={ROCK} />
      <path d="M11.5 26.5l6-3 3 5-6 3z" fill={COAL_SHADE} />
      <path d="M11.5 26.5l6-3 .5 2.8z" fill={COAL_BRIGHT} />
      <path d="M26.5 33l5.5-3 3 4.5-5.5 3z" fill={COAL_SHADE} />
      <path d="M26.5 33l5.5-3 .6 2.6z" fill={COAL_BRIGHT} />
      <path d="M36.5 30.5l3.5-1.5 1.5 3-3.5 1.5z" fill={COAL_SHADE} />
      <path d="M6 42l2-6 6.5-1.5 5 4L18.5 42Z" fill={art.coal} />
      <path d="M8 36l6.5-1.5-2 4z" fill={COAL_BRIGHT} />
      <path d="M17 42l1.5-4 5-1 3.5 2.5V42Z" fill={COAL_SHADE} />
      <path d="M18.5 38l5-1-1.5 2.6z" fill={COAL_MID} />
    </>
  ),
  crates: (
    <>
      {ground(21)}
      {crate(4.5, 23.5, 17.5)}
      {crate(24.5, 22, 19)}
      {crate(13.5, 6.5, 17)}
    </>
  ),
  farm: (
    <>
      {ground(22)}
      <ellipse cx="24" cy="38.5" fill={GRASS} rx="21.5" ry="4" />
      <path d="M26 40.5L30.5 29.5H46V40.5Z" fill={art.wheat} />
      <path d="M34.5 29.5L32 40.5M39 29.5L38.5 40.5M43.5 29.5L45 40.5" stroke={art.wheatDark} strokeWidth="1.6" />
      <path d="M5 39.5V24L15.5 13L26 24V39.5Z" fill={BARN} />
      <path d="M15.5 13L26 24V39.5H21V20Z" fill={BARN_DARK} opacity="0.45" />
      <rect fill={art.cloth} height="11.5" rx="1" width="9" x="11" y="28" />
      <path d="M11.5 28.5L19.5 39M19.5 28.5L11.5 39" stroke={BARN_DARK} strokeWidth="1.3" />
      <circle cx="15.5" cy="21" fill={art.cloth} r="2.1" />
      <path
        d="M3.5 25.5L15.5 12L27.5 25.5"
        fill="none"
        stroke={BARN_DARK}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="3.4"
      />
    </>
  ),
  forest: (
    <>
      <ellipse cx="24" cy="38.5" fill={GRASS} rx="21" ry="5" />
      {pine(12, 37.5, 22)}
      {pine(36, 37.5, 24)}
      {pine(24, 41, 32)}
    </>
  ),
  furnace: (
    <>
      {ground(19)}
      <circle cx="26.5" cy="3" fill={art.stoneBright} opacity="0.8" r="2.3" />
      <rect fill={art.stoneDark} height="11" rx="1" width="9" x="19.5" y="6.5" />
      <rect fill={art.stone} height="3.4" rx="1.2" width="12" x="18" y="5.5" />
      <path d="M8 40.5L11 22.5c.5-7.5 25.5-7.5 26 0l3 18z" fill={art.stoneLight} />
      <path d="M29 17c4.5 1 7.8 3 8 5.5l3 18h-8z" fill={art.stone} />
      <path
        d="M10 28.5H38.5M9 34.5H15M33 34.5H39.5M18 22.5v6M30 22.5v6M12.5 28.5v6M36 28.5v6"
        stroke={art.stone}
        strokeWidth="1.1"
      />
      <path d="M15 40.5V32c0-8 18-8 18 0v8.5z" fill={art.stoneDark} />
      <path d="M17.5 40.5V32.5c0-6 13-6 13 0v8z" fill={art.coalDark} />
      <path d="M19.5 40.5c-1-5 2.5-6 3.5-10.5 2 2.5 3 3 3.5 1.5 2.5 3 3 6 2 9z" fill={FIRE} />
      <path d="M22 40.5c-.5-3 1.5-4 2-6.5 1.5 2 2.5 4 2 6.5z" fill={FIRE_BRIGHT} />
    </>
  ),
  iron_deposit: (
    <>
      {ground(22)}
      <path d="M12 40L29 10.5L45.5 40Z" fill={ROCK} />
      <path d="M29 10.5L45.5 40H31L33 26Z" fill={ROCK_DARK} />
      <path d="M29 10.5l4.2 7.5-3.2-1.5-2.5 2.8-2.3-2z" fill={art.stoneBright} />
      <path d="M2.5 40L15 20L27 40Z" fill={ROCK_LIGHT} />
      <path d="M15 20L27 40H18.5L18 28.5Z" fill={ROCK} />
      <path d="M24.5 25l4-2.5 2 4.5-4 2.5z" fill={art.ore} />
      <path d="M24.5 25l4-2.5.5 2.3z" fill={ORE_LIGHT} />
      <path d="M8.5 33.5l4.5-2 1.5 4-4.5 2z" fill={art.ore} />
      <path d="M8.5 33.5l4.5-2 .2 2z" fill={ORE_LIGHT} />
      <path d="M34.5 32.5l4-2 2 4-4 2z" fill={art.ore} />
      <path d="M34.5 32.5l4-2 .4 2z" fill={ORE_LIGHT} />
    </>
  ),
  iron_ingot: (
    <>
      {ground(20)}
      {ingot(2.5, 30)}
      {ingot(23.3, 30)}
      {ingot(12.9, 17)}
    </>
  ),
  iron_ore: (
    <>
      {ground(18)}
      <path d="M7 39L9 26L18 16L30 13.5L39.5 22L42.5 34.5L39 39Z" fill={ROCK} />
      <path d="M9 26L18 16L22.5 24L14 30.5Z" fill={ROCK_LIGHT} />
      <path d="M30 13.5L39.5 22L42.5 34.5L39 39H29L27 26Z" fill={ROCK_DARK} />
      <path d="M18.5 20.5L25.5 17L29 22.5L23 27Z" fill={art.ore} />
      <path d="M18.5 20.5L25.5 17L24 21.5Z" fill={ORE_LIGHT} />
      <path d="M12 33L18.5 30.5L21 35.5L14.5 38Z" fill={art.ore} />
      <path d="M12 33L18.5 30.5L17.5 33.5Z" fill={ORE_LIGHT} />
      <path d="M30 28.5L36.5 26L38.5 32L32 34.5Z" fill={art.ore} />
      <path d="M30 28.5L36.5 26L35.5 29.5Z" fill={ORE_LIGHT} />
    </>
  ),
  leather: (
    <>
      {ground(20)}
      <path d="M11.5 41.5H43v-1.8H11.5z" fill={art.hideDark} />
      <path d="M5.5 29.5H37L43 40H11.5Z" fill={art.hideLight} />
      <path d="M14 37.2H39.5" stroke={art.hideDark} strokeDasharray="2.4 2.2" strokeLinecap="round" strokeWidth="1.2" />
      <rect fill={art.hideDark} height="15.5" rx="7.7" width="32" x="5.5" y="16.2" />
      <rect fill={art.hide} height="15" rx="7.5" width="32" x="5.5" y="15" />
      <rect fill={art.hideLight} height="3.6" opacity="0.7" rx="1.8" width="20" x="9.5" y="17" />
      <ellipse cx="35" cy="22.5" fill={art.hideDark} rx="6.5" ry="7.5" />
      <ellipse cx="35" cy="22.5" fill={art.hideLight} rx="4.8" ry="5.8" />
      <path
        d="M35 19c-2 0-3 1.5-3 3.5s1.2 3.3 3 3.3 2.4-1.2 2.4-2.6"
        fill="none"
        stroke={art.hideDark}
        strokeLinecap="round"
        strokeWidth="1.4"
      />
      <rect fill={art.woodDark} height="16.2" rx="1.5" width="3.4" x="16.5" y="15" />
    </>
  ),
  lumber: (
    <>
      {ground(19)}
      {plank(7, 30.5)}
      {plank(4, 21.5)}
      {plank(9, 12.5)}
    </>
  ),
  lumber_camp: (
    <>
      {ground(22)}
      {pine(10, 39.5, 30)}
      <rect fill={art.woodLight} height="15" rx="1" width="24" x="19" y="25" />
      <path d="M19 30H43M19 35H43" stroke={art.wood} strokeWidth="1.2" />
      <rect fill={HOLLOW} height="10" rx="1" width="6.5" x="28" y="30" />
      <path d="M15.5 27L31 11.5L46.5 27Z" fill={art.woodDark} />
      <path d="M15.5 27L31 11.5L34 14.5L21.5 27Z" fill={art.wood} />
      <circle cx="6.5" cy="38" fill={art.woodDark} r="3.5" />
      <circle cx="6.5" cy="38" fill={art.woodCut} r="2.3" />
      <circle cx="13.8" cy="38" fill={art.woodDark} r="3.5" />
      <circle cx="13.8" cy="38" fill={art.woodCut} r="2.3" />
    </>
  ),
  iron_mine: (
    <>
      {ground(22)}
      <path d="M3 40.5C5 25 13 12 24 12s19 13 21 28.5z" fill={ROCK} />
      <path d="M24 12c11 0 19 13 21 28.5H34c1-12-3-22-10-28.5z" fill={ROCK_DARK} />
      <path d="M8 31c2-8 6.5-14 13-16.5-4 5-6.5 10.5-7 17z" fill={ROCK_LIGHT} />
      <path d="M16 40.5V25H32V40.5Z" fill={palette.ink} />
      <circle cx="24" cy="28.4" fill={palette.goldBright} r="1.7" />
      <path d="M19.5 32.2l2.5-2 3 1 2.5-1.2 1.5 2.2z" fill={art.ore} />
      <path d="M18.5 32h11l-1.5 5.5h-8z" fill={art.ironDark} />
      <path d="M18.5 32h11l-.4 1.6H18.9z" fill={art.iron} />
      <circle cx="21.2" cy="38.6" fill={art.coalLight} r="1.9" />
      <circle cx="26.8" cy="38.6" fill={art.coalLight} r="1.9" />
      <rect fill={art.wood} height="16.5" width="3.8" x="13.8" y="24" />
      <rect fill={art.wood} height="16.5" width="3.8" x="30.4" y="24" />
      <rect fill={art.woodLight} height="4.6" rx="1.2" width="25" x="11.5" y="20.8" />
      <path d="M37 31l3-1.5 1.5 3-3 1.5z" fill={art.ore} />
      <path d="M7.5 35.5l2.5-1 1 2.5-2.5 1z" fill={art.ore} />
    </>
  ),
  marketplace: (
    <>
      {ground(21)}
      <rect fill={PLUM_DARK} height="8.4" width="33" x="7.5" y="27" />
      <path d="M7.4 28V41M40.6 28V41" stroke={art.woodDark} strokeWidth="2.4" />
      <path d="M11.2 35.2c-2-1.5-2-4.9.5-6.1v-1.3h3.6v1.3c2.5 1.2 2.5 4.6.5 6.1Z" fill={art.ore} />
      <rect fill={art.hideDark} height="1.4" rx="0.7" width="5" x="11" y="27.4" />
      <circle cx="31.2" cy="32.8" fill={palette.gold} r="2.4" />
      <circle cx="36" cy="32.8" fill={palette.sky} r="2.4" />
      <circle cx="33.6" cy="29.2" fill={BARN} r="2.4" />
      <path d="M31.2 32.8h0M36 32.8h0M33.6 29.2h0" stroke={art.cloth} strokeLinecap="round" strokeWidth="1.6" />
      <rect fill={art.wood} height="5.6" width="31" x="8.5" y="35.4" />
      <rect fill={art.woodDark} height="5.6" opacity="0.45" width="7" x="32.5" y="35.4" />
      <rect fill={art.woodLight} height="2" rx="0.6" width="33" x="7.5" y="34.4" />
      <path d="M8 19.5H40L44 28.2H4Z" fill={art.cloth} />
      <path d="M8 19.5H14.4L12 28.2H4ZM20.8 19.5H27.2L28 28.2H20ZM33.6 19.5H40L44 28.2H36Z" fill={PLUM} />
      <path d="M27.2 19.5H33.6L36 28.2H28Z" fill={CLOTH_SHADE} opacity="0.7" />
      <path d="M33.6 19.5H40L44 28.2H36Z" fill={PLUM_DARK} opacity="0.45" />
      <path d="M12 27.8h8v1.2a4 2.4 0 01-8 0ZM28 27.8h8v1.2a4 2.4 0 01-8 0Z" fill={art.cloth} />
      <path d="M4 27.8h8v1.2a4 2.4 0 01-8 0ZM20 27.8h8v1.2a4 2.4 0 01-8 0ZM36 27.8h8v1.2a4 2.4 0 01-8 0Z" fill={PLUM} />
      <rect fill={art.woodDark} height="1.7" rx="0.8" width="34" x="7" y="18.7" />
      <rect fill={art.stoneLight} height="3" rx="1" width="10" x="19" y="38.2" />
      <rect fill={art.stoneBright} height="1.3" rx="0.6" width="10" x="19" y="38.2" />
      <rect fill={palette.gold} height="33" width="3.4" x="22.3" y="5.6" />
      <rect fill={palette.goldDeep} height="33" opacity="0.5" width="1.2" x="24.5" y="5.6" />
      <path
        d="M8 9.8L2.8 15.8M8 9.8L13.2 15.8M40 7.6L34.8 13.4M40 7.6L45.2 13.4"
        stroke={palette.goldDeep}
        strokeWidth="1.1"
      />
      <path d="M8 9.8L40 7.6" stroke={palette.gold} strokeLinecap="round" strokeWidth="3" />
      <path d="M1.8 15.8h12.4c0 3.3-2.8 5.2-6.2 5.2s-6.2-1.9-6.2-5.2Z" fill={palette.gold} />
      <path d="M9.6 15.8h4.6c0 3.3-2.8 5.2-6.2 5.2c1.5-1.3 1.9-3 1.6-5.2Z" fill={palette.goldDeep} opacity="0.45" />
      <rect fill={palette.goldBright} height="1.6" rx="0.8" width="13.4" x="1.3" y="15" />
      <path d="M33.8 13.4h12.4c0 3.3-2.8 5.2-6.2 5.2s-6.2-1.9-6.2-5.2Z" fill={palette.gold} />
      <path d="M41.6 13.4h4.6c0 3.3-2.8 5.2-6.2 5.2c1.5-1.3 1.9-3 1.6-5.2Z" fill={palette.goldDeep} opacity="0.45" />
      <rect fill={palette.goldBright} height="1.6" rx="0.8" width="13.4" x="33.3" y="12.6" />
      <circle cx="24" cy="5.2" fill={palette.goldBright} r="2.7" />
    </>
  ),
  pack: (
    <>
      {ground(16)}
      <path d="M18.5 12.5V9.5c0-6.5 11-6.5 11 0v3" fill="none" stroke={art.hideDark} strokeWidth="2.8" />
      <rect fill={art.hideDark} height="13" rx="3" width="6" x="5" y="23.5" />
      <rect fill={art.hideDark} height="13" rx="3" width="6" x="37" y="23.5" />
      <rect fill={art.hide} height="31" rx="9.5" width="29" x="9.5" y="10.5" />
      <path
        d="M29 10.5c5.2 0 9.5 4.3 9.5 9.5v12c0 5.2-4.3 9.5-9.5 9.5h-3.5c4.5-9 4.5-22 0-31z"
        fill={art.hideDark}
        opacity="0.32"
      />
      <rect fill={art.hideLight} height="9.5" rx="3" width="19" x="14.5" y="29.5" />
      <path d="M17 32.8H31" stroke={art.hide} strokeDasharray="2 1.6" strokeLinecap="round" strokeWidth="1.1" />
      <path
        d="M9.5 21.5v-1.5c0-5.2 4.3-9.5 9.5-9.5h10c5.2 0 9.5 4.3 9.5 9.5v1.5c0 3-2.4 5.5-5.5 5.5h-18c-3.1 0-5.5-2.5-5.5-5.5z"
        fill={art.woodDark}
      />
      <path
        d="M13 21c1 2 2.8 3 5.2 3h11.6c2.4 0 4.2-1 5.2-3"
        fill="none"
        opacity="0.55"
        stroke={art.hideLight}
        strokeDasharray="2 1.8"
        strokeLinecap="round"
        strokeWidth="1.1"
      />
      <rect fill={art.hideDark} height="12.5" rx="1.2" width="3.6" x="22.2" y="18.5" />
      <rect fill={palette.goldBright} height="6.4" rx="1.6" width="8" x="20" y="24.3" />
      <rect fill={palette.goldDeep} height="2.4" rx="0.8" width="3.6" x="22.2" y="26.3" />
    </>
  ),
  pickaxe: (
    <>
      {ground(13, 20)}
      <g transform="rotate(35 24 26)">
        <rect fill={art.wood} height="35" rx="2.1" width="4.2" x="21.9" y="9" />
        <rect fill={art.woodDark} height="13" opacity="0.45" rx="2.1" width="4.2" x="21.9" y="31" />
        <path d="M4.5 19C12 6.5 36 6.5 43.5 19C35 12 13 12 4.5 19Z" fill={art.iron} />
        <path
          d="M10 13.2C17 8.6 31 8.6 38 13.2"
          fill="none"
          stroke={art.ironLight}
          strokeLinecap="round"
          strokeWidth="1.7"
        />
        <rect fill={art.ironDark} height="6.6" rx="1.5" width="7" x="20.5" y="7.8" />
      </g>
    </>
  ),
  plains: (
    <>
      <path d="M2.5 39c2-8.5 12-13.5 21.5-13.5S43.5 30.5 45.5 39c-6 3.5-37 3.5-43 0z" fill={GRASS} />
      <path d="M5 37.5c7-6.5 31-6.5 38 0-8 2.5-30 2.5-38 0z" fill={art.wheat} />
      <path
        d="M10 36.5c4.5-3 8-4 14-4s9.5 1 14 4"
        fill="none"
        stroke={art.wheatDark}
        strokeLinecap="round"
        strokeWidth="1.3"
      />
      <path d="M14 38L13 24M24 39V19M34 38L35 24" stroke={art.wheatDark} strokeLinecap="round" strokeWidth="1.8" />
      {wheatHead(13, 19.5, -6)}
      {wheatHead(24, 13, 0)}
      {wheatHead(35, 19.5, 6)}
    </>
  ),
  quarry: (
    <>
      {ground(21)}
      <path d="M4 40.5V15.5H17V23.5H28V31.5H38V40.5Z" fill={art.stone} />
      <path d="M4 40.5V15.5H9V40.5Z" fill={art.stoneLight} opacity="0.6" />
      <rect fill={art.stoneBright} height="3" width="13" x="4" y="15.5" />
      <rect fill={art.stoneBright} height="3" width="11" x="17" y="23.5" />
      <rect fill={art.stoneBright} height="3" width="10" x="28" y="31.5" />
      <path d="M4 26.5H17M4 34.5H28M11 18.5v8M22 26.5v8M14 34.5v6M33 34.5v6" stroke={art.stoneDark} strokeWidth="1.1" />
      <path d="M33 41l1.5-5.5 6-1.5 4 3.5V41z" fill={art.stoneLight} />
      <path d="M40.5 34l4 3.5V41h-5z" fill={art.stoneDark} />
    </>
  ),
  quarry_building: (
    <>
      {ground(22)}
      <path d="M3 40.5V21H13V28H21V35H29V40.5Z" fill={art.stone} />
      <rect fill={art.stoneBright} height="2.8" width="10" x="3" y="21" />
      <rect fill={art.stoneBright} height="2.8" width="8" x="13" y="28" />
      <rect fill={art.stoneBright} height="2.8" width="8" x="21" y="35" />
      <path d="M3 31H13M8 23.8v7.2M17 30.8v9.7" stroke={art.stoneDark} strokeWidth="1.1" />
      <rect fill={art.woodDark} height="3.8" rx="1" width="12" x="32.5" y="36.8" />
      <path d="M38.5 22.5L28.5 9.5" stroke={art.wood} strokeLinecap="round" strokeWidth="2.2" />
      <path d="M38.5 38V10" stroke={art.wood} strokeLinecap="round" strokeWidth="3.4" />
      <path d="M38.5 11L20 7" stroke={art.woodLight} strokeLinecap="round" strokeWidth="3.2" />
      <path d="M21 7.5V15" stroke={art.cloth} strokeWidth="1.3" />
      <rect fill={art.stoneLight} height="7.5" rx="1" width="10" x="16" y="14.5" />
      <rect fill={art.stoneBright} height="2.4" rx="1" width="10" x="16" y="14.5" />
    </>
  ),
  // A plot of open sea: three swells, one behind the other, on the footprint the plains have
  sea: (
    <>
      <path
        d="M3 37.5C3.5 27 8 19.5 8 19.5q4-5 8 0t8 0t8 0t8 0C40 19.5 44.5 27 45 37.5 39 42 9 42 3 37.5z"
        fill={SEA_DEEP}
      />
      <path
        d="M4.5 37.5C5 32 7 28.5 8 27.5q4-4.6 8 0t8 0t8 0t8 0C41 28.5 43 32 43.5 37.5 38 41 10 41 4.5 37.5z"
        fill={SEA}
      />
      <path
        d="M7 37.8C7.4 36 8 35.2 8 34.6q4-4 8 0t8 0t8 0t8 0C40 35.2 40.6 36 41 37.8 36 40.3 12 40.3 7 37.8z"
        fill={SEA_LIGHT}
      />
      <path
        d="M8 27.5q4-4.6 8 0t8 0t8 0t8 0M8 34.6q4-4 8 0t8 0t8 0t8 0"
        fill="none"
        opacity="0.8"
        stroke={palette.skyWash}
        strokeLinecap="round"
        strokeWidth="1.4"
      />
    </>
  ),
  shipping_depot: (
    <>
      {ground(20, 22.5)}
      <rect fill={PLASTER} height="20.5" width="27" x="12" y="20" />
      <rect fill={PLASTER_SHADE} height="20.5" opacity="0.6" width="6.5" x="32.5" y="20" />
      <path d="M12.9 20.5V30M38.1 20.5V40.5" stroke={art.woodDark} strokeWidth="1.8" />
      <path d="M29.6 40.5V30.4a3.8 3.8 0 0 1 7.6 0V40.5Z" fill={art.woodDark} />
      <path d="M30.8 40.5V30.5a2.6 2.6 0 0 1 5.2 0V40.5Z" fill={DEPOT} />
      <path d="M33.4 28.2V40.5" opacity="0.7" stroke={DEPOT_DARK} strokeWidth="0.8" />
      <path d="M8 21L25.5 3.5L43 21Z" fill={DEPOT} />
      <path
        d="M22 9.5h7v5.8h-7ZM13.8 15.3H18.5V21H11.5V17.6ZM32.5 15.3H37.2L39.5 17.6V21H32.5Z"
        fill={DEPOT_LIGHT}
        opacity="0.6"
      />
      <path d="M18.5 15.3h7V21h-7Z" fill={DEPOT_DARK} opacity="0.35" />
      <path d="M25.5 3.5L43 21H33.5Z" fill={DEPOT_DARK} opacity="0.55" />
      <path
        d={
          'M19.6 9.5H31.4M13.9 15.3H37.1M25.5 5V9.5M22 9.5V15.3M29 9.5V15.3' +
          'M11.5 17.7V21M18.5 15.3V21M25.5 15.3V21M32.5 15.3V21M39.5 17.7V21'
        }
        opacity="0.8"
        stroke={DEPOT_DARK}
        strokeWidth="0.8"
      />
      <path d="M8.7 20.5L25.5 3.6" stroke={DEPOT_LIGHT} strokeLinecap="round" strokeWidth="1.1" />
      <rect fill={art.woodDark} height="1.9" rx="0.9" width="33" x="9" y="20.2" />
      <path d="M4 30.6V27.4a3.2 3.2 0 0 1 3.2-3.2h6.1a3.2 3.2 0 0 1 3.2 3.2V30.6Z" fill={art.cloth} />
      <path d="M12.3 24.2h1a3.2 3.2 0 0 1 3.2 3.2V30.6H12.3Z" fill={CLOTH_SHADE} />
      <path d="M8.1 24.5V30.6M12.3 24.5V30.6" opacity="0.8" stroke={CLOTH_SHADE} strokeWidth="0.9" />
      {crate(17.8, 23.6, 6.6)}
      <rect fill={DEPOT} height="6" rx="0.8" width="25.5" x="2.5" y="29.8" />
      <rect fill={DEPOT_LIGHT} height="1.6" rx="0.8" width="25.5" x="2.5" y="29.8" />
      <rect fill={DEPOT_DARK} height="1.5" width="25.5" x="2.5" y="34.3" />
      <circle cx="9" cy="36.4" fill={art.woodDark} r="5" />
      <circle cx="9" cy="36.4" fill={art.woodCut} r="3.3" />
      <path d="M9 33.1v6.6M5.7 36.4h6.6" stroke={art.wood} strokeWidth="1" />
      <circle cx="9" cy="36.4" fill={art.woodDark} r="1.3" />
      <circle cx="21.5" cy="36.4" fill={art.woodDark} r="5" />
      <circle cx="21.5" cy="36.4" fill={art.woodCut} r="3.3" />
      <path d="M21.5 33.1v6.6M18.2 36.4h6.6" stroke={art.wood} strokeWidth="1" />
      <circle cx="21.5" cy="36.4" fill={art.woodDark} r="1.3" />
    </>
  ),
  stone: (
    <>
      {ground(19)}
      <path d="M8 39L11 25L20 16L31 17L39 27L40.5 39Z" fill={art.stone} />
      <path d="M11 25L20 16L24 25.5L16 30.5Z" fill={art.stoneLight} />
      <path d="M20 16L31 17L24 25.5Z" fill={art.stoneBright} />
      <path d="M24 25.5L31 17L39 27L40.5 39H28Z" fill={art.stoneDark} />
      <path d="M29.5 41L31.5 34L38 32L43.5 36V41Z" fill={art.stoneLight} />
      <path d="M38 32L43.5 36V41H37Z" fill={art.stone} />
      <path d="M3.5 41L5.5 35.5L11 34.5L13.5 41Z" fill={art.stoneLight} />
    </>
  ),
  stone_block: (
    <>
      {ground(20)}
      <path d="M6 27L10.5 22.5H44.5L40 27Z" fill={art.stoneBright} />
      <rect fill={art.stoneLight} height="13" width="34" x="6" y="27" />
      <path d="M40 27L44.5 22.5V35.5L40 40Z" fill={art.stone} />
      <path d="M23 27V40" stroke={art.stone} strokeWidth="1.3" />
      <rect fill={art.stone} height="2.4" opacity="0.45" width="34" x="6" y="37.6" />
      <path d="M13 15L17.5 10.5H38.5L34 15Z" fill={art.stoneBright} />
      <rect fill={art.stoneLight} height="12" width="21" x="13" y="15" />
      <path d="M34 15L38.5 10.5V22.5L34 27Z" fill={art.stone} />
      <path d="M17 19.5h5M25.5 23h4.5M10 32h5M28.5 33.5h5" stroke={art.stone} strokeLinecap="round" />
    </>
  ),
  stone_wall: (
    <>
      {ground(21)}
      <rect fill={art.stoneLight} height="11" rx="1" width="9.5" x="5" y="10.5" />
      <rect fill={art.stoneLight} height="11" rx="1" width="9.5" x="19.2" y="10.5" />
      <rect fill={art.stoneLight} height="11" rx="1" width="9.5" x="33.5" y="10.5" />
      <rect fill={art.stoneLight} height="21.5" rx="1.5" width="38" x="5" y="19" />
      <rect fill={art.stoneBright} height="2.4" rx="1" width="9.5" x="5" y="10.5" />
      <rect fill={art.stoneBright} height="2.4" rx="1" width="9.5" x="19.2" y="10.5" />
      <rect fill={art.stoneBright} height="2.4" rx="1" width="9.5" x="33.5" y="10.5" />
      <path
        d="M5 26.5H43M5 33.5H43M16.5 19.5v7M31 19.5v7M10.5 26.5v7M24 26.5v7M37.5 26.5v7M16.5 33.5v7M31 33.5v7"
        stroke={art.stone}
        strokeWidth="1.3"
      />
      <rect fill={art.stone} height="3" opacity="0.5" rx="1.5" width="38" x="5" y="37.5" />
    </>
  ),
  timber: (
    <>
      {ground(19, 23)}
      {logBody(16.5, 33)}
      {logBody(33.5, 33)}
      {log(16.5, 33)}
      {log(33.5, 33)}
      {logBody(25.5, 20)}
      {log(25.5, 20)}
    </>
  ),
  tnb: <image height="36" href={tnbLogo} width="36" x="6" y="6" />,
  town_hall: (
    <>
      {ground(21)}
      <rect fill={LIMESTONE} height="12" width="12.8" x="17.6" y="8.6" />
      <rect fill={LIMESTONE_SHADE} height="12" opacity="0.7" width="3.8" x="26.6" y="8.6" />
      <path d="M17.8 7.2a6.2 4.8 0 0 1 12.4 0Z" fill={palette.gold} />
      <path d="M24 2.4a6.2 4.8 0 0 1 6.2 4.8H25.8c0.4-1.9-0.2-3.5-1.8-4.8Z" fill={palette.goldDeep} opacity="0.45" />
      <circle cx="24" cy="2.1" fill={palette.goldBright} r="1.4" />
      <rect fill={LIMESTONE_SHADE} height="2.1" rx="0.8" width="16.4" x="15.8" y="6.8" />
      <circle cx="24" cy="13.3" fill={palette.gold} r="4" />
      <circle cx="24" cy="13.3" fill={LIMESTONE_LIGHT} r="2.9" />
      <path d="M24 13.5V11.3M24 13.3H25.7" stroke={HOLLOW} strokeLinecap="round" strokeWidth="1" />
      <rect fill={HOLLOW} height="7.3" width="33" x="7.5" y="29.9" />
      <path d="M20.9 29.9h6.2v6.6l-3.1-2.2l-3.1 2.2Z" fill={BARN} />
      <path d="M24 29.9h3.1v6.6l-3.1-2.2Z" fill={BARN_DARK} opacity="0.55" />
      <path
        d="M7.5 29.9h4.4v7.3h-4.4ZM15.4 29.9h4.4v7.3h-4.4ZM28.2 29.9h4.4v7.3h-4.4ZM36.1 29.9h4.4v7.3h-4.4Z"
        fill={LIMESTONE}
      />
      <path
        d="M10.4 29.9h1.5v7.3h-1.5ZM18.3 29.9h1.5v7.3h-1.5ZM31.1 29.9h1.5v7.3h-1.5ZM39 29.9h1.5v7.3h-1.5Z"
        fill={LIMESTONE_SHADE}
      />
      <path d="M6 28L24 20.3L42 28Z" fill={LIMESTONE} />
      <path d="M24 20.3L42 28H32Z" fill={LIMESTONE_SHADE} opacity="0.6" />
      <circle cx="24" cy="24.9" fill="none" r="1.5" stroke={palette.gold} strokeWidth="1.1" />
      <path d="M24 17.2L46.3 26.6L45 28.8L24 20L3 28.8L1.7 26.6Z" fill={SLATE} />
      <path d="M24 17.2L46.3 26.6L45 28.8L24 20Z" fill={SLATE_DARK} opacity="0.55" />
      <rect fill={LIMESTONE} height="2.3" width="38" x="5" y="27.6" />
      <rect fill={LIMESTONE_SHADE} height="0.9" width="38" x="5" y="29" />
      <rect fill={LIMESTONE} height="2" width="37" x="5.5" y="37.2" />
      <rect fill={LIMESTONE_SHADE} height="2.3" rx="0.6" width="41" x="3.5" y="39" />
    </>
  ),
  treasury: (
    <>
      {ground(20)}
      <rect fill={art.woodDark} height="16" rx="3" width="33" x="7.5" y="7.5" />
      <rect fill={HOLLOW} height="10" rx="1.5" width="27" x="10.5" y="10.5" />
      <path d="M8.5 26c2.5-8.5 28.5-8.5 31 0z" fill={palette.gold} />
      <circle cx="16.5" cy="21.5" fill={palette.goldBright} r="3" />
      <circle cx="24.5" cy="19.2" fill={palette.goldBright} r="3.3" />
      <circle cx="32" cy="21.8" fill={palette.goldBright} r="2.8" />
      <circle cx="24.5" cy="19.2" fill={palette.gold} r="1.5" />
      <rect fill={art.wood} height="17" rx="2.5" width="37" x="5.5" y="23.5" />
      <rect fill={art.woodLight} height="3" rx="1.5" width="37" x="5.5" y="23.5" />
      <rect fill={art.ironDark} height="17" width="4" x="10.5" y="23.5" />
      <rect fill={art.ironDark} height="17" width="4" x="33.5" y="23.5" />
      <rect fill={palette.goldBright} height="7.5" rx="1.5" width="7" x="20.5" y="26.5" />
      <circle cx="24" cy="29.8" fill={palette.goldDeep} r="1.3" />
    </>
  ),
  trebuchet: (
    <>
      {ground(19)}
      <path d="M11 40L24 13.5L37 40" fill="none" stroke={art.wood} strokeLinejoin="round" strokeWidth="3.6" />
      <path d="M16.8 30.5H31.2" stroke={art.wood} strokeWidth="2.8" />
      <path d="M6.5 40H41.5" stroke={art.woodDark} strokeLinecap="round" strokeWidth="3.8" />
      <path d="M43 4.5c2.4 4.5 1.6 8.5-1.4 11.5" fill="none" stroke={art.cloth} strokeWidth="1.4" />
      <circle cx="40.8" cy="17.5" fill={art.stoneLight} r="3" />
      <path d="M12.5 19.5L43 4.5" stroke={art.woodLight} strokeLinecap="round" strokeWidth="3.4" />
      <path d="M13 19.5V23" stroke={art.ironDark} strokeWidth="1.6" />
      <rect fill={art.stoneDark} height="10.5" rx="2" width="13" x="6.5" y="21.8" />
      <rect fill={art.stone} height="3.2" rx="1.6" width="13" x="6.5" y="21.8" />
      <circle cx="24" cy="13.8" fill={art.ironDark} r="2.5" />
    </>
  ),
  unknown: (
    <>
      {ground(17)}
      {crate(10, 12.5, 28)}
    </>
  ),
  wagon_yard: (
    <>
      {ground(21)}
      <path d="M11.5 15.5V31M36.5 15.5V31" stroke={art.woodDark} strokeWidth="2" />
      <rect fill={HOLLOW} height="13" opacity="0.78" width="23" x="12.5" y="17" />
      <path d="M5.5 16.5L24 3.5L42.5 16.5Z" fill={THATCH} />
      <path d="M24 3.5L42.5 16.5H33.5Z" fill={THATCH_DARK} />
      <path
        d="M18.2 10.4l-2.2 2.8M22.6 7.2l-2 3M14 13.6l-1.8 2M24 10.6l-2 3"
        opacity="0.55"
        stroke={THATCH_DARK}
        strokeLinecap="round"
        strokeWidth="1.1"
      />
      <rect fill={art.woodDark} height="1.8" rx="0.9" width="34" x="7" y="15.7" />
      {crate(8, 21.4, 8.2)}
      {crate(16.9, 23.2, 6.4)}
      <path d="M24.4 29.6V26.3c0-2 1.3-3.3 3.2-3.3s3.2 1.3 3.2 3.3V29.6Z" fill={art.cloth} />
      <path d="M27.6 23c1.9 0 3.2 1.3 3.2 3.3V29.6H28.4V26.3c0-1.4-.3-2.5-.8-3.3Z" fill={CLOTH_SHADE} />
      <path
        d="M26.4 22.9l1.2-1.7 1.2 1.7"
        fill={art.cloth}
        stroke={art.wood}
        strokeLinejoin="round"
        strokeWidth="0.7"
      />
      <path d="M31.4 29.6V27.2c0-1.8 1.2-3 3-3s3 1.2 3 3V29.6Z" fill={art.bread} />
      <path
        d="M33.3 24.1l1.1-1.5 1.1 1.5"
        fill={art.bread}
        stroke={art.wood}
        strokeLinejoin="round"
        strokeWidth="0.7"
      />
      <rect fill={art.woodLight} height="6.4" rx="0.8" width="35" x="5" y="29.5" />
      <rect fill={art.woodCut} height="1.6" rx="0.8" width="35" x="5" y="29.5" />
      <rect fill={art.wood} height="1.5" width="35" x="5" y="34.4" />
      <path d="M11.8 31.1V34.4M19.2 31.1V34.4M26.6 31.1V34.4M34 31.1V34.4" opacity="0.7" stroke={art.wood} />
      <path d="M5.6 27.4V35.6M39.4 27.4V35.6" stroke={art.woodDark} strokeLinecap="round" strokeWidth="1.8" />
      <path d="M40 33.4L46.4 39.8" stroke={art.wood} strokeLinecap="round" strokeWidth="1.9" />
      <circle cx="13.5" cy="36.4" fill={art.woodDark} r="5" />
      <circle cx="13.5" cy="36.4" fill={art.woodCut} r="3.3" />
      <path d="M13.5 33.1v6.6M10.2 36.4h6.6" stroke={art.wood} strokeWidth="1" />
      <circle cx="13.5" cy="36.4" fill={art.woodDark} r="1.3" />
      <circle cx="31.5" cy="36.4" fill={art.woodDark} r="5" />
      <circle cx="31.5" cy="36.4" fill={art.woodCut} r="3.3" />
      <path d="M31.5 33.1v6.6M28.2 36.4h6.6" stroke={art.wood} strokeWidth="1" />
      <circle cx="31.5" cy="36.4" fill={art.woodDark} r="1.3" />
    </>
  ),
  warehouse: (
    <>
      {ground(21)}
      <rect fill={art.woodLight} height="19.5" width="34" x="7" y="21.5" />
      <path d="M12 23v18M36 23v18" opacity="0.6" stroke={art.wood} strokeWidth="1.1" />
      <path d="M7.9 22V41M40.1 22V41" stroke={art.woodDark} strokeWidth="1.8" />
      <rect fill={HOLLOW} height="14.5" width="18" x="15" y="26.5" />
      {crate(25, 33.8, 7.2)}
      <rect fill={DOOR} height="14.5" width="9" x="15" y="26.5" />
      <path d="M18 26.5V41M21 26.5V41" opacity="0.7" stroke={DOOR_DARK} strokeWidth="0.8" />
      <path d="M15 29.8h7.2M15 37.6h7.2" stroke={ROCK_DARK} strokeWidth="1.1" />
      <path d="M33 26.5L38.4 28.7V41H33Z" fill={DOOR_DARK} />
      <rect fill={art.woodDark} height="2.2" rx="1" width="21" x="13.5" y="24.6" />
      <path d="M2.5 23.5L24 6L45.5 23.5Z" fill={SHINGLE} />
      <path d="M12 17.6h6v5.9h-6ZM21 11.8h6v5.8h-6ZM30 17.6h6v5.9h-6Z" fill={SHINGLE_LIGHT} opacity="0.6" />
      <path d="M15 13.3L16.9 11.8H21V17.6H15ZM18 17.6h6v5.9h-6Z" fill={SHINGLE_DARK} opacity="0.35" />
      <path d="M24 6L45.5 23.5H34.5Z" fill={SHINGLE_DARK} opacity="0.55" />
      <path
        d={
          'M16.9 11.8H31.1M9.8 17.6H38.2M24 7.4V11.8M15 13.4V17.6M21 11.8V17.6M27 11.8V17.6M33 13.4V17.6' +
          'M6 20.7V23.5M12 17.6V23.5M18 17.6V23.5M24 17.6V23.5M30 17.6V23.5M36 17.6V23.5M42 20.7V23.5'
        }
        opacity="0.8"
        stroke={SHINGLE_DARK}
        strokeWidth="0.8"
      />
      <path d="M3.2 23L24 6.1" stroke={SHINGLE_LIGHT} strokeLinecap="round" strokeWidth="1.1" />
      <rect fill={art.woodDark} height="1.9" rx="0.9" width="41" x="3.5" y="22.7" />
      {crate(8.6, 34.8, 6.2)}
    </>
  ),
  wheat: (
    <>
      {ground(12)}
      <path
        d="M24 31L11.5 21.5M24 31L16.5 15M24 31V12M24 31L31.5 15M24 31L36.5 21.5"
        stroke={art.wheatDark}
        strokeLinecap="round"
        strokeWidth="1.8"
      />
      <path d="M20 31.5h8l5.5 10.5h-19z" fill={art.wheat} />
      <path d="M22 33.5l-2.5 8.5M26 33.5l2.5 8.5M24 33.5v8.5" stroke={art.wheatDark} strokeLinecap="round" />
      {wheatHead(9.5, 18.5, -52)}
      {wheatHead(38.5, 18.5, 52)}
      {wheatHead(15.5, 11.5, -24)}
      {wheatHead(32.5, 11.5, 24)}
      {wheatHead(24, 9, 0)}
      <rect fill={palette.ember} height="4.4" rx="2.2" width="11" x="18.5" y="29" />
    </>
  ),
  wilderness: (
    <>
      <ellipse cx="24" cy="38.5" fill={art.foliageLight} rx="21" ry="5" />
      <path d="M14.5 28.5L13.5 38M19 29.5V38M26.5 29.5V38M30 28.5L31 38" stroke={art.hideDark} strokeWidth="2.2" />
      <ellipse cx="22" cy="25.5" fill={art.hide} rx="9.5" ry="5.8" />
      <ellipse cx="21.5" cy="27.8" fill={art.hideLight} rx="6" ry="2.6" />
      <path d="M26.5 23.5L31 12.5L35.5 14L32.5 27Z" fill={art.hide} />
      <ellipse cx="35" cy="12.8" fill={art.hide} rx="4.3" ry="3" />
      <path d="M37.5 11.2L42 13.6L37.8 15.5Z" fill={art.hide} />
      <path d="M32.2 10.5L29.8 6.5L34 9Z" fill={art.hideDark} />
      <path
        d="M33.5 10L31.5 2.5M32.5 6L28.5 4M34.5 10L38.5 2.5M36.8 5.8L41 5"
        fill="none"
        stroke={art.woodDark}
        strokeLinecap="round"
        strokeWidth="1.5"
      />
      <circle cx="12.5" cy="22.5" fill={art.cloth} r="2.2" />
      <circle cx="36.2" cy="12.4" fill={palette.ink} r="0.8" />
      <path d="M5 40l2-6 2 4.5 2-5.5 2 7z" fill={art.foliage} />
      <path d="M35 40l2-5.5 2 4 2-6 2.5 7.5z" fill={art.foliage} />
    </>
  ),
  worker: (
    <>
      <path d="M36 41L41.5 12" stroke={art.wood} strokeLinecap="round" strokeWidth="3.2" />
      <path d="M33 11.5c5-4 10.5-2.5 13.5 3.5-4-2.5-8.5-3-13.5-3.5z" fill={art.iron} />
      <path d="M8 43c0-10 6.5-15 16-15s16 5 16 15z" fill={palette.moss} />
      <path d="M24 28c9.5 0 16 5 16 15h-9c0-6-2-11-7-15z" fill={palette.forest} opacity="0.5" />
      <circle cx="24" cy="21" fill={SKIN} r="8" />
      <path d="M14.5 18.5C14.5 7.5 33.5 7.5 33.5 18.5z" fill={palette.gold} />
      <rect fill={palette.goldBright} height="8" rx="1.5" width="3.4" x="22.3" y="9.5" />
      <rect fill={palette.goldDeep} height="3.4" rx="1.7" width="24" x="12" y="17" />
    </>
  ),
  workshop: (
    <>
      {ground(22)}
      <rect fill={art.woodLight} height="17.5" rx="1" width="34" x="7" y="23" />
      <path d="M7 28.5H41M7 34.5H41" opacity="0.7" stroke={art.wood} strokeWidth="1.1" />
      <rect fill={HOLLOW} height="13.5" rx="1" width="20" x="14" y="27" />
      <path d="M17 31.5h14.5v2.3L27.5 35v2l2.8 3.5H18l2.8-3.5v-2L15 33z" fill={art.ironLight} />
      <path d="M3 25.5L24 8L45 25.5Z" fill={TILE} />
      <path d="M24 8L45 25.5H35Z" fill={TILE_DARK} />
      <circle cx="24" cy="18" fill={art.cloth} r="4.6" />
      <path d="M22.2 20.5L25 16.5" stroke={art.woodDark} strokeLinecap="round" strokeWidth="1.5" />
      <path d="M23.2 14.8L27.2 16.8L26.2 18.8L22.2 16.8Z" fill={art.ironDark} />
    </>
  ),
  fish: (
    <>
      {ground(15, 24, 41.6)}
      <g transform="rotate(-9 24 24)">
        {fish(
          {back: FISH_DARK, belly: FISH_BELLY, body: FISH, fin: FISH_FIN},
          <>
            <path
              d="M18.6 21.6q1.9 2.2 0 4.4M23.2 20.4q1.9 2.2 0 4.4M23.2 25.4q1.9 2.2 0 4.4M27.8 21.6q1.9 2.2 0 4.4"
              fill="none"
              opacity="0.6"
              stroke={FISH_DARK}
              strokeLinecap="round"
            />
            <path
              d="M22.5 16.4C25.5 15 29 14.8 32 15.4"
              fill="none"
              opacity="0.5"
              stroke={FISH_BELLY}
              strokeLinecap="round"
            />
          </>,
        )}
      </g>
    </>
  ),
  smoked_fish: (
    <>
      {ground(15, 24, 41.6)}
      <path
        d="M17.5 13.5c-2.6-2.6 2.4-4.6-.2-7.6M27.5 12c-2.6-2.6 2.4-4.8-.2-8"
        fill="none"
        opacity="0.75"
        stroke={art.stone}
        strokeLinecap="round"
        strokeWidth="1.8"
      />
      <g transform="translate(2 6) scale(0.92)">
        {fish(
          {back: SMOKED_DARK, belly: SMOKED_BELLY, body: SMOKED, fin: SMOKED_FIN},
          <path
            d="M18.4 20.4l3 7.6M23.6 19.2l3.2 8.8M29 19.8l2.6 7.4"
            stroke={SMOKED_BELLY}
            strokeLinecap="round"
            strokeWidth="1.7"
          />,
        )}
      </g>
    </>
  ),
  oil: (
    <>
      {ground(18, 24.5)}
      <path d="M9.5 12.5Q7 26.5 9.5 39.5Q19 42.6 28.5 39.5Q31 26.5 28.5 12.5Z" fill={art.wood} />
      <path d="M9.5 12.5Q7 26.5 9.5 39.5Q11.6 40.2 13.8 40.6Q11.6 26.5 13.8 12.5Z" fill={art.woodLight} />
      <path
        d="M24.2 12.5Q26.6 26.5 24.2 40.6Q26.4 40.2 28.5 39.5Q31 26.5 28.5 12.5Z"
        fill={art.woodDark}
        opacity="0.55"
      />
      <path
        d="M17 13Q16.4 26.5 17 41M21 13Q21.6 26.5 21 41"
        fill="none"
        opacity="0.35"
        stroke={art.woodDark}
        strokeWidth="0.8"
      />
      <path d="M8.6 18.2Q19 21 29.4 18.2M8.4 34Q19 36.8 29.6 34" fill="none" stroke={art.ironDark} strokeWidth="2.4" />
      <path
        d="M10 18.5Q13 19.3 16 19.7M9.8 34.3Q12.8 35.1 15.8 35.5"
        fill="none"
        opacity="0.8"
        stroke={art.ironLight}
        strokeLinecap="round"
      />
      <ellipse cx="19" cy="12.5" fill={art.woodDark} rx="9.5" ry="3.3" />
      <ellipse cx="19" cy="12.7" fill={art.coalDark} rx="7.8" ry="2.3" />
      <path d="M14 12.2c1.6-.8 3.6-1 5.6-.9" fill="none" stroke={art.coalLight} strokeLinecap="round" />
      <path d="M21.6 14.4V22.4a1.7 1.7 0 003.4 0V14Z" fill={art.coalDark} />
      <path
        d="M37 24.5C34.6 29.4 31.6 32.6 31.6 36a5.4 5.4 0 0010.8 0C42.4 32.6 39.4 29.4 37 24.5Z"
        fill={art.coalDark}
      />
      <path
        d="M34.2 35.4a2.9 2.9 0 002.4 3.2"
        fill="none"
        stroke={art.coalLight}
        strokeLinecap="round"
        strokeWidth="1.4"
      />
    </>
  ),
  house: (
    <>
      {ground(21)}
      <rect fill={art.stone} height="12" width="5.2" x="31.5" y="8" />
      <rect fill={art.stoneLight} height="2.6" rx="1" width="7.4" x="30.4" y="6.4" />
      <path d="M9 40.5V25L24 11.5L39 25V40.5Z" fill={PLASTER} />
      <path d="M24 11.5L39 25V40.5H33.5V20Z" fill={PLASTER_SHADE} opacity="0.6" />
      <path
        d="M9.8 25.2V40.5M38.2 25.2V40.5M9 25.6H39M24 13V25.6M16.5 25.2L24 19L31.5 25.2"
        fill="none"
        stroke={art.woodDark}
        strokeWidth="1.6"
      />
      <rect fill={art.woodDark} height="12" rx="1" width="8" x="13.5" y="28.5" />
      <rect fill={art.wood} height="10.6" rx="0.6" width="6" x="14.5" y="29.9" />
      <circle cx="19" cy="35.4" fill={palette.goldBright} r="0.8" />
      <rect fill={art.woodDark} height="7.6" rx="0.8" width="9" x="25.8" y="28.6" />
      <rect fill={GLASS} height="5.4" width="6.8" x="26.9" y="29.7" />
      <path d="M30.3 29.7v5.4M26.9 32.4h6.8" stroke={art.woodDark} strokeWidth="0.9" />
      <rect fill={art.wood} height="1.8" rx="0.6" width="10" x="25.3" y="36.2" />
      <circle cx="27.4" cy="35.8" fill={BARN} r="1" />
      <circle cx="30.3" cy="35.5" fill={palette.goldBright} r="1" />
      <circle cx="33.2" cy="35.8" fill={BARN} r="1" />
      <path d="M24 5.5L45.5 25.3L42.3 28.6L24 11.8L5.7 28.6L2.5 25.3Z" fill={TILE} />
      <path d="M24 9.6L43.7 27.2L42.3 28.6L24 11.8L5.7 28.6L4.3 27.2Z" fill={TILE_DARK} />
      <path
        d="M19.4 9.8l2.2 2.4M14.4 14.4l2.2 2.4M9.4 19l2.2 2.4M28.6 9.8l-2.2 2.4M33.6 14.4l-2.2 2.4M38.6 19l-2.2 2.4"
        opacity="0.7"
        stroke={TILE_DARK}
        strokeWidth="0.9"
      />
      <circle cx="41.6" cy="38.2" fill={art.foliage} r="3.2" />
      <circle cx="44" cy="39.6" fill={art.foliageLight} r="2" />
      <circle cx="5.6" cy="39.2" fill={art.foliageDark} r="2.4" />
    </>
  ),
  food_store: (
    <>
      {ground(21)}
      <rect fill={PLASTER} height="21" width="34" x="7" y="20" />
      <rect fill={HOLLOW} height="18" width="29" x="9.5" y="23" />
      <path d="M8.2 20V41M39.8 20V41" stroke={art.woodDark} strokeWidth="2.6" />
      <path d="M2.5 20.5L24 4.5L45.5 20.5Z" fill={THATCH} />
      <path d="M24 4.5L45.5 20.5H35Z" fill={THATCH_DARK} />
      <path
        d="M17.5 12.6l-2.4 3.2M22.4 9.4l-2.2 3.4M12.6 16.2l-2.2 2.6M24 13.4l-2.2 3.4"
        opacity="0.55"
        stroke={THATCH_DARK}
        strokeLinecap="round"
        strokeWidth="1.1"
      />
      <path
        d={
          'M9.75 19.5h4.75v3.4a2.375 2.375 0 01-4.75 0ZM19.25 19.5h4.75v3.4a2.375 2.375 0 01-4.75 0Z' +
          'M28.75 19.5h4.75v3.4a2.375 2.375 0 01-4.75 0ZM38.25 19.5h4.75v3.4a2.375 2.375 0 01-4.75 0Z'
        }
        fill={art.cloth}
      />
      <path
        d={
          'M5 19.5h4.75v3.4a2.375 2.375 0 01-4.75 0ZM14.5 19.5h4.75v3.4a2.375 2.375 0 01-4.75 0Z' +
          'M24 19.5h4.75v3.4a2.375 2.375 0 01-4.75 0ZM33.5 19.5h4.75v3.4a2.375 2.375 0 01-4.75 0Z'
        }
        fill={BARN}
      />
      <rect fill={art.woodDark} height="1.6" rx="0.8" width="40" x="4" y="18.6" />
      <rect fill={art.wood} height="5.4" width="13" x="17.5" y="35.8" />
      <rect fill={art.woodLight} height="1.9" rx="0.6" width="15" x="16.5" y="34.6" />
      <path
        d="M17.6 32.2c0-3.3 2.9-5.2 6.4-5.2s6.4 1.9 6.4 5.2c0 1.8-1.4 2.6-6.4 2.6s-6.4-.8-6.4-2.6Z"
        fill={CRUST_DARK}
      />
      <path d="M17.8 31.4c.4-2.8 3-4.4 6.2-4.4s5.8 1.6 6.2 4.4c-.6 1.4-2.4 2-6.2 2s-5.6-.6-6.2-2Z" fill={CRUST} />
      <path
        d="M20.6 28.8l1.5 2.7M23.6 28.2l1.5 2.7M26.6 28.6l1.4 2.5"
        stroke={art.bread}
        strokeLinecap="round"
        strokeWidth="1.3"
      />
      <path d="M4.4 41.6c-1.8-3.4-1.5-7.4.9-10.2h11.4c2.4 2.8 2.7 6.8.9 10.2Z" fill={art.cloth} />
      <path d="M12.6 31.4h4.1c2.4 2.8 2.7 6.8.9 10.2h-4.6c1.5-3.4 1.4-7-.4-10.2Z" fill={CLOTH_SHADE} />
      <path d="M5.8 30.2c1.6-4 8.8-4 10.4 0Z" fill={art.wheat} />
      <path
        d="M8.6 28.6l1 1.1M11 27.8v1.5M13.4 28.6l-1 1.1"
        stroke={art.wheatLight}
        strokeLinecap="round"
        strokeWidth="1"
      />
      <rect fill={PLASTER_LIGHT} height="2.6" rx="1.3" width="13" x="4.5" y="29.6" />
      <path d="M7.4 35.2h3.2M8.2 37.6h1.6" opacity="0.7" stroke={CLOTH_SHADE} strokeLinecap="round" strokeWidth="1" />
      <g transform="rotate(-16 34.8 31)">
        <path d="M33.2 31c-.7-2.8-.1-5.2 1.6-7.2c1.7 2 2.3 4.4 1.6 7.2Z" fill={FISH} />
        <path d="M34.8 24.8l-2.3-3.6l2.3 1l2.3-1Z" fill={FISH_FIN} />
      </g>
      <g transform="rotate(15 39.2 31)">
        <path d="M37.6 31c-.7-2.8-.1-5.2 1.6-7.2c1.7 2 2.3 4.4 1.6 7.2Z" fill={FISH_DARK} />
        <path d="M39.2 24.8l-2.3-3.6l2.3 1l2.3-1Z" fill={FISH_FIN} />
      </g>
      <path d="M32.2 30h9.6c1.7 3.7 1.7 7.9 0 11.6h-9.6c-1.7-3.7-1.7-7.9 0-11.6Z" fill={art.wood} />
      <path d="M38.6 30h3.2c1.7 3.7 1.7 7.9 0 11.6h-3.2c1.2-3.7 1.2-7.9 0-11.6Z" fill={art.woodDark} />
      <path d="M33.4 30h2.2c-.9 3.7-.9 7.9 0 11.6h-2.2c-1.4-3.7-1.4-7.9 0-11.6Z" fill={art.woodLight} />
      <path d="M31.2 33.2h11.6M31.2 38.4h11.6" stroke={art.ironDark} strokeWidth="1.5" />
      <ellipse cx="37" cy="30.1" fill={FISH_BELLY} rx="4.8" ry="1.3" />
    </>
  ),
  dock: (
    <>
      <rect fill={art.woodDark} height="17.5" rx="1" width="3" x="5.5" y="22" />
      <rect fill={art.woodDark} height="17.5" rx="1" width="3" x="16.5" y="22" />
      <rect fill={art.woodDark} height="17.5" rx="1" width="3" x="27.5" y="22" />
      <path d="M8.5 25L16.5 35M19.5 25L27.5 35" stroke={art.wood} strokeWidth="1.3" />
      {water()}
      <rect fill={art.woodLight} height="3.6" rx="1" width="31" x="2.5" y="20.4" />
      <rect fill={art.woodCut} height="1.3" rx="0.65" width="31" x="2.5" y="20.4" />
      <path d="M8.5 21.8v2.2M14.5 21.8v2.2M20.5 21.8v2.2M26.5 21.8v2.2" stroke={art.wood} strokeWidth="0.8" />
      <rect fill={art.woodDark} height="7" rx="1.2" width="3" x="29" y="14.4" />
      <path d="M29 17.4h3M29 19h3" stroke={THATCH} strokeWidth="1.1" />
      {crate(4.5, 12.4, 8)}
      <rect fill={art.wood} height="8.6" rx="1.8" width="6.6" x="14.5" y="11.8" />
      <rect fill={art.woodLight} height="8.6" opacity="0.7" rx="0.9" width="1.8" x="15.3" y="11.8" />
      <path d="M14.5 14.2h6.6M14.5 18h6.6" stroke={art.ironDark} strokeWidth="1.1" />
      <path d="M30.6 19.4C31.8 24 30.6 28 29.4 31.8" fill="none" stroke={THATCH_DARK} strokeLinecap="round" />
      <path d="M36 31L43.6 24.6" stroke={art.woodCut} strokeLinecap="round" strokeWidth="1.3" />
      <path d="M42.4 25.6l2.6-2.2" stroke={art.woodCut} strokeLinecap="round" strokeWidth="2.6" />
      <path d="M27.5 31.5H46.5C46 35.4 43.6 37.6 40.4 37.6H33.6C30.4 37.6 28 35.4 27.5 31.5Z" fill={art.wood} />
      <path d="M27.5 31.5H46.5L46.2 33.1H27.8Z" fill={art.woodLight} />
      <path d="M33 33.1v1.6h8v-1.6" fill="none" stroke={art.woodDark} strokeWidth="0.9" />
      <path d="M29.6 37.8q1.6-1.4 3.2 0t3.2 0t3.2 0t3.2 0" fill="none" stroke={palette.skyWash} strokeLinecap="round" />
    </>
  ),
  oil_well: (
    <>
      {ground(21)}
      <path
        d="M18.5 8.4C18.8 5.6 17.2 4 14.4 4.8C15.2 2 18.4 1 20 2.8C21.6 1 24.8 2 25.6 4.8C22.8 4 21.2 5.6 21.5 8.4Z"
        fill={art.coalDark}
      />
      <circle cx="13.2" cy="7.6" fill={art.coalDark} r="1.1" />
      <circle cx="26.8" cy="7.6" fill={art.coalDark} r="1.1" />
      <circle cx="15.4" cy="10.4" fill={art.coalDark} r="0.8" />
      <circle cx="24.6" cy="10.4" fill={art.coalDark} r="0.8" />
      <path d="M20 10V40" stroke={art.ironDark} strokeWidth="1.5" />
      <path
        d="M16.5 15.5L25.6 24M23.5 15.5L14.4 24M14.4 24L27.6 32.5M25.6 24L12.4 32.5M12.4 32.5L29.6 40.5M27.6 32.5L10.4 40.5"
        stroke={art.woodLight}
        strokeWidth="1.2"
      />
      <path d="M16.5 15.5H23.5M14.4 24H25.6M12.4 32.5H27.6" stroke={art.woodLight} strokeWidth="1.6" />
      <path d="M10.4 40.5L18 9.5" stroke={art.wood} strokeLinecap="round" strokeWidth="2.6" />
      <path d="M29.6 40.5L22 9.5" stroke={art.woodDark} strokeLinecap="round" strokeWidth="2.6" />
      <rect fill={art.woodDark} height="3" rx="1" width="8.4" x="15.8" y="7.6" />
      <ellipse cx="20" cy="40.5" fill={art.coalDark} rx="7.4" ry="1.8" />
      <path
        d="M15.6 40.2c1.4-.6 3-.8 4.6-.7"
        fill="none"
        stroke={art.coalLight}
        strokeLinecap="round"
        strokeWidth="0.8"
      />
      <path d="M33.4 28.6Q32.2 34.6 33.4 40Q37.4 41.4 41.4 40Q42.6 34.6 41.4 28.6Z" fill={art.wood} />
      <path d="M33.4 28.6Q32.2 34.6 33.4 40Q34.4 40.4 35.4 40.6Q34.4 34.6 35.4 28.6Z" fill={art.woodLight} />
      <path
        d="M32.9 31.6Q37.4 32.8 41.9 31.6M32.9 37Q37.4 38.2 41.9 37"
        fill="none"
        stroke={art.ironDark}
        strokeWidth="1.3"
      />
      <ellipse cx="37.4" cy="28.6" fill={art.woodDark} rx="4" ry="1.5" />
      <ellipse cx="37.4" cy="28.7" fill={art.coalDark} rx="3" ry="1" />
    </>
  ),
  battering_ram: (
    <>
      {ground(20, 23)}
      <rect fill={art.wood} height="3.4" rx="1.4" width="34" x="4" y="30" />
      <rect fill={art.wood} height="6" rx="1.4" width="37" x="3" y="23" />
      <rect fill={art.woodLight} height="1.8" opacity="0.8" rx="0.9" width="35" x="4" y="23.6" />
      <ellipse cx="3.6" cy="26" fill={art.woodCut} rx="1.5" ry="3" />
      <path d="M14 20.5V29M29 20.5V29" stroke={art.cloth} strokeWidth="1.5" />
      <path d="M38 22.2h4.4c2.6 0 4.4 1.6 4.4 3.8s-1.8 3.8-4.4 3.8H38Z" fill={art.ironDark} />
      <path d="M38 22.2h2.4v7.6H38Z" fill={art.iron} />
      <path d="M41.6 23.7h1.2c1.2 0 2.2.5 2.8 1.3" fill="none" stroke={art.ironLight} strokeLinecap="round" />
      <rect fill={art.woodDark} height="12" rx="0.8" width="2.6" x="7" y="19.5" />
      <rect fill={art.woodDark} height="12" rx="0.8" width="2.6" x="33.4" y="19.5" />
      <path d="M10.5 7.5H32.5L39 20.5H4Z" fill={art.hide} />
      <path d="M17.5 7.5H25.5L27.5 20.5H15.5Z" fill={art.hideLight} opacity="0.75" />
      <path d="M17.5 7.5L15.5 20.5M25.5 7.5L27.5 20.5" stroke={art.hideDark} strokeWidth="0.9" />
      <path d="M6.6 17.6H36.4" opacity="0.85" stroke={art.cloth} strokeDasharray="1.8 1.8" strokeLinecap="round" />
      <rect fill={art.woodDark} height="2.6" rx="1.3" width="25" x="9" y="6" />
      <rect fill={art.woodDark} height="2.2" rx="1" width="37" x="3" y="19.4" />
      <circle cx="11.5" cy="36.3" fill={art.woodDark} r="5.2" />
      <circle cx="11.5" cy="36.3" fill={art.woodCut} r="1.9" />
      <circle cx="31.5" cy="36.3" fill={art.woodDark} r="5.2" />
      <circle cx="31.5" cy="36.3" fill={art.woodCut} r="1.9" />
    </>
  ),
  scorpion: (
    <>
      {ground(17)}
      <path
        d="M24 25L14.5 40.5M24 25L33.5 40.5M24 25V40.5"
        stroke={art.woodDark}
        strokeLinecap="round"
        strokeWidth="2.6"
      />
      <path d="M17.8 35.5H30.2" stroke={art.wood} strokeLinecap="round" strokeWidth="1.8" />
      <g transform="rotate(48 24 23)">
        <path
          d="M17.4 15.2L5.5 19.6M30.6 15.2L42.5 19.6"
          stroke={art.woodLight}
          strokeLinecap="round"
          strokeWidth="2.8"
        />
        <path d="M5.8 20L24 33.5L42.2 20" fill="none" stroke={THATCH_DARK} strokeLinejoin="round" strokeWidth="1.1" />
        <rect fill={art.wood} height="33" rx="1.4" width="4.4" x="21.8" y="8" />
        <rect fill={art.woodLight} height="33" opacity="0.7" rx="0.7" width="1.4" x="21.8" y="8" />
        <rect fill={art.woodDark} height="6.4" rx="1.2" width="19" x="14.5" y="11.8" />
        <rect fill={art.cloth} height="6.4" rx="1" width="2.8" x="16" y="11.8" />
        <rect fill={art.cloth} height="6.4" rx="1" width="2.8" x="29.2" y="11.8" />
        <path d="M16 13.6l2.8 1M16 15.6l2.8 1M29.2 13.6l2.8 1M29.2 15.6l2.8 1" stroke={CLOTH_SHADE} strokeWidth="0.8" />
        <path d="M24 33.5V6.5" stroke={art.woodCut} strokeLinecap="round" strokeWidth="1.5" />
        <path d="M24 1.5L26.6 7.2H21.4Z" fill={art.ironDark} />
        <path d="M24 1.5L26.6 7.2H24Z" fill={art.iron} />
        <path d="M22.4 29.6l1.6 2 1.6-2M22.4 31.8l1.6 2 1.6-2" fill="none" stroke={BARN} strokeLinecap="round" />
        <rect fill={art.woodDark} height="4.4" rx="1" width="7.4" x="20.3" y="36.8" />
        <path d="M18.5 39H29.5" stroke={art.ironDark} strokeLinecap="round" strokeWidth="1.2" />
      </g>
    </>
  ),
  fire_thrower: (
    <>
      {ground(18, 19.5)}
      <rect fill={art.wood} height="9.4" rx="0.8" width="2.4" x="28.4" y="20.4" />
      <rect fill={art.wood} height="3.6" rx="1.4" width="30.5" x="2" y="29.2" />
      <rect fill={art.woodLight} height="1.2" opacity="0.7" rx="0.6" width="30.5" x="2" y="29.2" />
      <path d="M6.5 29.4l1.2-3.6h3.2l1.2 3.6ZM18.5 29.4l1.2-3.6h3.2l1.2 3.6Z" fill={art.woodDark} />
      <path d="M25.5 20.4L35.4 17.2" stroke={art.ironDark} strokeWidth="3.2" />
      <path d="M25.5 20.4l2.3-.75M33.6 17.8l2.6-.85" stroke={art.iron} strokeWidth="5.4" />
      <path d="M4 14.4Q15 10 26 14.4V25.6Q15 30 4 25.6Z" fill={art.woodLight} />
      <path d="M4 14.4Q15 10 26 14.4V16.6Q15 12.4 4 16.6Z" fill={art.woodCut} />
      <path d="M4 22.6Q15 26.6 26 22.6V25.6Q15 30 4 25.6Z" fill={art.wood} opacity="0.7" />
      <path d="M4 19.4h22" opacity="0.5" stroke={art.wood} strokeWidth="0.9" />
      <rect fill={art.ironDark} height="13.6" rx="1" width="2.6" x="6.2" y="13.2" />
      <rect fill={art.ironDark} height="15.8" rx="1" width="2.6" x="13.7" y="12.1" />
      <rect fill={art.ironDark} height="13.6" rx="1" width="2.6" x="21.2" y="13.2" />
      <path
        d="M7.5 14.4v2.6M15 13.3v2.6M22.5 14.4v2.6"
        stroke={art.ironLight}
        strokeLinecap="round"
        strokeWidth="1.2"
      />
      <rect fill={art.ironDark} height="2.8" rx="0.8" width="3.6" x="9.4" y="10" />
      <path
        d="M36.4 14.6C39.6 13.6 43.4 10 44.6 4.6C46.8 8 47 11.4 45.6 14.2C46.4 14 47 13.4 47.4 12.4C47.6 17.6 44.8 22 39.6 22.2C37.6 22.2 36.4 21 36.4 19.4Z"
        fill={FIRE}
      />
      <path
        d="M37 16C39.4 15.4 41.8 13.6 43.2 10.8C44 13.4 43.6 15.6 42.2 17.4C43 17.4 43.6 17.2 44.2 16.6C43.8 19.2 41.8 20.8 39.2 20.8C37.8 20.8 37 20 37 18.8Z"
        fill={FIRE_BRIGHT}
      />
      <circle cx="9" cy="36.3" fill={art.woodDark} r="5.2" />
      <circle cx="9" cy="36.3" fill={art.woodCut} r="1.9" />
      <circle cx="23" cy="36.3" fill={art.woodDark} r="5.2" />
      <circle cx="23" cy="36.3" fill={art.woodCut} r="1.9" />
    </>
  ),
  bombard: (
    <>
      {ground(21)}
      <rect fill={art.wood} height="9.5" rx="1" width="4.6" x="2.5" y="27.5" />
      <rect fill={art.woodDark} height="4.6" rx="1.2" width="35" x="2.5" y="36" />
      <rect fill={art.wood} height="1.5" rx="0.75" width="35" x="2.5" y="36" />
      <path d="M19.5 36.4L34.5 36.4L34.5 29.6Z" fill={art.wood} />
      <path d="M19.5 36.4L34.5 29.6" stroke={art.woodLight} strokeLinecap="round" strokeWidth="1.2" />
      <g transform="rotate(-18 22 28)">
        <circle cx="4.4" cy="26" fill={COAL_SHADE} r="2.3" />
        <rect fill={art.coal} height="9.6" rx="2" width="12" x="5" y="21.2" />
        <rect fill={art.coal} height="15" rx="2" width="27.5" x="13.5" y="18.5" />
        <rect fill={COAL_BRIGHT} height="2.6" opacity="0.7" rx="1.3" width="33" x="7" y="20" />
        <rect fill={art.coalDark} height="3.6" opacity="0.55" rx="1.6" width="27.5" x="13.5" y="29.9" />
        <rect fill={art.ironDark} height="17" rx="1.1" width="2.6" x="15.4" y="17.5" />
        <rect fill={art.ironDark} height="17" rx="1.1" width="2.6" x="22" y="17.5" />
        <rect fill={art.ironDark} height="17" rx="1.1" width="2.6" x="28.6" y="17.5" />
        <rect fill={art.ironDark} height="18.4" rx="1.4" width="4.4" x="36.2" y="16.8" />
        <path
          d="M16.7 19v3M23.3 19v3M29.9 19v3M38.4 18.4v3.2"
          stroke={art.ironLight}
          strokeLinecap="round"
          strokeWidth="1.3"
        />
        <ellipse cx="41" cy="26" fill={art.ironDark} rx="2.6" ry="9.2" />
        <ellipse cx="41.3" cy="26" fill={art.coalDark} rx="1.8" ry="6.6" />
      </g>
      <circle cx="38" cy="38.3" fill={art.stoneLight} r="3.2" />
      <circle cx="44.2" cy="38.3" fill={art.stone} r="3.2" />
      <circle cx="41.1" cy="33" fill={art.stoneLight} r="3.2" />
      <path
        d="M36.2 36.9a2.4 2.4 0 012-1.3M39.3 31.6a2.4 2.4 0 012-1.3"
        fill="none"
        stroke={art.stoneBright}
        strokeLinecap="round"
      />
    </>
  ),
  war_galley: (
    <>
      <path d="M25 27.5V3.5" stroke={art.woodDark} strokeLinecap="round" strokeWidth="1.8" />
      <path d="M24.4 3.4L17 5.2L24.4 7Z" fill={BARN} />
      <path d="M14.5 9H35.5C36.9 13.5 36.9 18.5 35.5 23H14.5C13.1 18.5 13.1 13.5 14.5 9Z" fill={art.cloth} />
      <path d="M32.5 9h3c1.4 4.5 1.4 9.5 0 14h-3c1.4-4.5 1.4-9.5 0-14Z" fill={CLOTH_SHADE} />
      <path
        d="M18.2 9h3c-1 4.5-1 9.5 0 14h-3c-1-4.5-1-9.5 0-14ZM28.8 9h3c1 4.5 1 9.5 0 14h-3c1-4.5 1-9.5 0-14Z"
        fill={BARN}
      />
      <path d="M13 9H37" stroke={art.woodDark} strokeLinecap="round" strokeWidth="1.8" />
      <rect fill={art.woodLight} height="5.5" rx="0.8" width="7" x="6.5" y="22.5" />
      <path d="M6.5 22.9h7" stroke={art.woodDark} strokeWidth="1.2" />
      <path
        d="M3.6 19.6C6.6 20.4 8.2 23.4 8.6 27.4H41.4C43.2 26 44.6 24 45.4 21.4C46.6 27.4 44.4 32.4 40.4 35.2C38.6 36.4 36.4 37 34 37H14C7.8 37 3.9 29.6 3.6 19.6Z"
        fill={art.wood}
      />
      <path
        d="M5.6 30.6H44.2C43.2 32.4 42 34 40.4 35.2C38.6 36.4 36.4 37 34 37H14C10.2 37 7.2 34.4 5.6 30.6Z"
        fill={art.woodDark}
      />
      <path d="M9 28H41" stroke={art.woodLight} strokeLinecap="round" strokeWidth="1.2" />
      <path d="M42.6 32.6L47.6 33.9L41.6 35.6Z" fill={palette.gold} />
      <circle cx="13" cy="30" fill={BARN} r="2" />
      <circle cx="18.5" cy="30" fill={palette.gold} r="2" />
      <circle cx="24" cy="30" fill={BARN} r="2" />
      <circle cx="29.5" cy="30" fill={palette.gold} r="2" />
      <circle cx="35" cy="30" fill={BARN} r="2" />
      <path
        d="M13 30h0M18.5 30h0M24 30h0M29.5 30h0M35 30h0"
        stroke={art.cloth}
        strokeLinecap="round"
        strokeWidth="1.3"
      />
      {water(22)}
      <path
        d="M11 32.6L7.6 39.6M16.5 32.6L13.1 39.6M22 32.6L18.6 39.6M27.5 32.6L24.1 39.6M33 32.6L29.6 39.6"
        stroke={art.woodCut}
        strokeLinecap="round"
        strokeWidth="1.2"
      />
    </>
  ),
  fortress: (
    <>
      {ground(21)}
      <path d="M24 20V2.5" stroke={art.woodDark} strokeLinecap="round" strokeWidth="1.4" />
      <path d="M24.7 3L35.2 6.7L24.7 10.4Z" fill={BARN} />
      <path d="M24.7 6.7H35.2L24.7 10.4Z" fill={BARN_DARK} />
      <rect fill={art.stone} height="21.5" width="20" x="14" y="19" />
      <rect fill={art.stone} height="4" width="3.6" x="16.6" y="15.6" />
      <rect fill={art.stone} height="4" width="3.6" x="22.2" y="15.6" />
      <rect fill={art.stone} height="4" width="3.6" x="27.8" y="15.6" />
      <path d="M18 40.5V31.5a6 6 0 0112 0v9Z" fill={art.stoneBright} />
      <path d="M19.8 40.5V31.6a4.2 4.2 0 018.4 0v8.9Z" fill={palette.ink} />
      <path
        d="M22 28v12.5M24 27.4v13.1M26 28v12.5M19.8 32.6h8.4M19.8 36.6h8.4"
        stroke={art.ironDark}
        strokeWidth="0.9"
      />
      <rect fill={art.stoneLight} height="27" width="11" x="4" y="13.5" />
      <rect fill={art.stone} height="27" opacity="0.55" width="3.2" x="11.8" y="13.5" />
      <rect fill={art.stoneLight} height="27" width="11" x="33" y="13.5" />
      <rect fill={art.stone} height="27" opacity="0.55" width="3.2" x="40.8" y="13.5" />
      <rect fill={art.stoneBright} height="3.6" rx="0.8" width="13" x="3" y="11.6" />
      <rect fill={art.stoneBright} height="3.6" rx="0.8" width="13" x="32" y="11.6" />
      <path
        d="M3 12V7.6h3.2V12M7.9 12V7.6h3.2V12M12.8 12V7.6H16V12M32 12V7.6h3.2V12M36.9 12V7.6h3.2V12M41.8 12V7.6H45V12"
        fill={art.stoneLight}
      />
      <rect fill={palette.ink} height="6" opacity="0.8" rx="0.8" width="1.7" x="8.4" y="19.5" />
      <rect fill={palette.ink} height="6" opacity="0.8" rx="0.8" width="1.7" x="37.4" y="19.5" />
      <path
        d="M4 30h4.5M8.5 34.5h4M5 38h4M33 30h4.5M37.5 34.5h4M34 38h4M15 24.5h4M27 23.5h4.5"
        stroke={art.stone}
        strokeLinecap="round"
      />
      <rect fill={art.stoneDark} height="2.6" opacity="0.4" width="40" x="4" y="37.9" />
    </>
  ),
  hunting_lodge: (
    <>
      {ground(21)}
      <rect fill={art.stone} height="13" width="5.4" x="35" y="11.5" />
      <rect fill={art.stoneLight} height="2.8" rx="1" width="7.6" x="33.9" y="10" />
      <rect fill={art.wood} height="14.5" width="33" x="7.5" y="26" />
      <path d="M7.5 27.4H40.5M7.5 32.2H40.5M7.5 37H40.5" opacity="0.75" stroke={art.woodLight} strokeWidth="1.3" />
      <path d="M7.5 30.8H40.5M7.5 35.6H40.5" stroke={art.woodDark} strokeWidth="1.1" />
      <path d="M8.5 27L24 14L39.5 27Z" fill={art.woodLight} />
      <path
        d="M14.5 27V22M19.2 27V18M24 27V14M28.8 27V18M33.5 27V22"
        opacity="0.6"
        stroke={art.wood}
        strokeWidth="0.9"
      />
      <rect fill={HOLLOW} height="11" rx="1" width="8" x="20" y="29.5" />
      <rect fill={art.woodDark} height="6.6" rx="0.8" width="6.6" x="30.6" y="29.6" />
      <rect fill={FIRE_BRIGHT} height="4.4" width="4.4" x="31.7" y="30.7" />
      <path d="M33.9 30.7v4.4M31.7 32.9h4.4" stroke={art.woodDark} strokeWidth="0.9" />
      <circle cx="7.5" cy="30.8" fill={art.woodDark} r="2.3" />
      <circle cx="7.5" cy="30.8" fill={art.woodCut} r="1.3" />
      <circle cx="7.5" cy="35.6" fill={art.woodDark} r="2.3" />
      <circle cx="7.5" cy="35.6" fill={art.woodCut} r="1.3" />
      <circle cx="40.5" cy="30.8" fill={art.woodDark} r="2.3" />
      <circle cx="40.5" cy="30.8" fill={art.woodCut} r="1.3" />
      <circle cx="40.5" cy="35.6" fill={art.woodDark} r="2.3" />
      <circle cx="40.5" cy="35.6" fill={art.woodCut} r="1.3" />
      <path d="M24 8.4L46.2 26.8L42.8 30.2L24 14.6L5.2 30.2L1.8 26.8Z" fill={THATCH} />
      <path d="M24 12.4L44.2 29L42.8 30.2L24 14.6L5.2 30.2L3.8 29Z" fill={THATCH_DARK} />
      <path
        d="M23 11C18.5 10.5 15 7.5 14.5 2.5M20.2 10.1L19.4 5.2M16.9 7.6L12.6 6.4M25 11C29.5 10.5 33 7.5 33.5 2.5M27.8 10.1L28.6 5.2M31.1 7.6L35.4 6.4"
        fill="none"
        stroke={art.wood}
        strokeLinecap="round"
        strokeWidth="1.7"
      />
      <path d="M21.6 9.8h4.8l-.7 3.8L24 15.4l-1.7-1.8Z" fill={art.cloth} />
    </>
  ),
};

ART.coal_mine = ART.iron_mine;

const PROGRESSION_ICONS: Record<string, string[]> = {
  iron_ore: [
    'copper',
    'tin',
    'saltpeter',
    'sulfur',
    'bauxite',
    'rare_earths',
    'tantalum',
    'beryllium',
    'uranium_ore',
    'flint',
    'clay',
    'yellowcake',
  ],
  iron_ingot: ['bronze', 'steel', 'aluminum', 'enriched_uranium'],
  oil: ['latex', 'pitch', 'fuel', 'plastic', 'rubber', 'rocket_fuel'],
  stone_block: ['brick', 'cement', 'concrete', 'neutron_reflector'],
  coal: ['charcoal', 'gunpowder', 'explosive'],
  crates: [
    'rope',
    'clay_pot',
    'wheel',
    'iron_shot',
    'cannon_barrel',
    'copper_wire',
    'shell',
    'bomb',
    'barbed_wire',
    'engine',
    'electronics',
    'guidance_system',
    'jet_engine',
    'torpedo',
    'airframe',
    'rocket_body',
    'nuclear_warhead',
  ],
  furnace: ['powder_mill', 'smelter', 'refinery', 'chemical_plant', 'uranium_mill', 'enrichment_plant'],
  workshop: ['factory', 'electronics_plant', 'missile_works', 'airfield'],
  dock: ['shipyard'],
  town_hall: ['school'],
  iron_mine: [
    'flint_quarry',
    'clay_pit',
    'copper_mine',
    'tin_mine',
    'saltpeter_mine',
    'sulfur_mine',
    'bauxite_mine',
    'rare_earths_mine',
    'tantalum_mine',
    'beryllium_mine',
    'uranium_mine',
  ],
  lumber_camp: ['latex_plantation'],
  battering_ram: ['log_ram', 'siege_tower', 'powder_keg_wagon', 'armored_car', 'tank', 'main_battle_tank'],
  catapult: [
    'stone_thrower',
    'fire_pot_sling',
    'rocket_cart',
    'cannon',
    'mortar',
    'howitzer',
    'railway_gun',
    'rocket_artillery',
  ],
  war_galley: ['war_canoe', 'fire_ship', 'galleon', 'ironclad', 'battleship', 'destroyer', 'submarine'],
  barricade: ['stake_fence', 'spike_pit', 'palisade', 'trench_and_barbed_wire', 'tank_traps', 'minefield'],
  stone_wall: ['brick_wall'],
  fortress: [
    'coastal_tower',
    'star_fort',
    'coastal_fort',
    'concrete_bunker',
    'coastal_battery',
    'hardened_bunker',
    'fallout_shelter',
    'anti_aircraft_gun',
    'anti_ship_missile_battery',
    'sam_site',
    'missile_defense',
    'missile_shield',
    'sea_mines',
  ],
};
Object.entries(PROGRESSION_ICONS).forEach(([base, items]) =>
  items.forEach((item) => {
    ART[item] = ART[base] ?? ART.crates;
  }),
);
const aircraft = (
  <>
    <path
      d="M24 3L28 19L44 30V35L28 29L27 39L33 43H15L21 39L20 29L4 35V30L20 19Z"
      fill={art.iron}
      stroke={art.ironDark}
      strokeWidth="1.5"
    />
    <path d="M24 8V36" stroke={art.ironLight} strokeWidth="2" />
  </>
);
['biplane_bomber', 'drone', 'attack_helicopter', 'jet_bomber', 'atomic_bomber'].forEach((item) => {
  ART[item] = aircraft;
});
const missile = (
  <>
    <path d="M10 36L16 24L27 35L15 42Z" fill={FIRE} />
    <path d="M13 30L31 9L42 5L39 17L21 37Z" fill={art.ironLight} stroke={art.ironDark} strokeWidth="1.5" />
    <path d="M24 18L14 18L10 27L18 27M29 28L29 38L20 42L20 34" fill={art.iron} />
    <circle cx="32" cy="15" fill={GLASS} r="3" />
  </>
);
['rocket', 'cruise_missile', 'ballistic_missile', 'nuclear_missile'].forEach((item) => {
  ART[item] = missile;
});

export const ITEM_ICON_KEYS = Object.keys(ART);

const ItemIcon = ({item, size = 24, title}: {item: string; size?: number; title?: string}) => (
  <svg
    aria-hidden={title ? undefined : true}
    aria-label={title}
    height={size}
    role={title ? 'img' : undefined}
    style={{display: 'block', flexShrink: 0}}
    viewBox="0 0 48 48"
    width={size}
    xmlns="http://www.w3.org/2000/svg"
  >
    {ART[item] ?? ART.unknown}
  </svg>
);

export default ItemIcon;
