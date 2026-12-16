import {art, palette} from '../theme';

// Small scenes for the places that have nothing to show yet. Each one is a round window onto the world, drawn with
// the same shapes and colors as the item icons, so an empty panel still looks like part of the game.
// Extra shades used only by the scenes
const BARN = palette.ember;
const BARN_DARK = palette.emberDeep;
const CLOTH_LIGHT = '#fbf6ea';
const CLOTH_SHADE = '#d6cab0';
const FIRE = '#f39a35';
const FIRE_BRIGHT = '#ffd66e';
const GLASS = '#6fa9c4';
const GRASS = '#93c672';
const INK = '#2d3b36';

const WIDTH = 172;

const banner = (x: number, top: number, fill: string) => (
  <g>
    <path d={`M${x} 93V${top}`} stroke={art.woodDark} strokeLinecap="round" strokeWidth="3" />
    <circle cx={x} cy={top - 1} fill={palette.goldBright} r="2.6" />
    <path d={`M${x - 11} ${top + 5}H${x + 11}`} stroke={art.woodDark} strokeLinecap="round" strokeWidth="2.6" />
    <path
      className="sway"
      d={`M${x - 9} ${top + 6}H${x + 9}V${top + 34}L${x} ${top + 27}L${x - 9} ${top + 34}Z`}
      fill={fill}
    />
    <circle cx={x} cy={top + 16} fill={CLOTH_LIGHT} opacity="0.5" r="4" />
  </g>
);

const cloud = (x: number, y: number, scale = 1) => (
  <g fill={palette.white} opacity="0.92" transform={`translate(${x} ${y}) scale(${scale})`}>
    <rect height="8" rx="4" width="26" x="-13" y="-4" />
    <circle cx="-4" cy="-5" r="5.5" />
    <circle cx="4" cy="-6.5" r="7" />
  </g>
);

const ground = () => (
  <g>
    <ellipse cx="100" cy="103" fill={art.shadow} rx="84" ry="6.5" />
    <path d="M20 98C46 80 154 80 180 98C154 108 46 108 20 98Z" fill={art.foliageLight} />
    <path d="M32 94.5C58 82 142 82 168 94.5C142 98.5 58 98.5 32 94.5Z" fill={GRASS} />
  </g>
);

const pennant = (x: number, y: number, fill: string, length: number) => (
  <path className="sway" d={`M${x} ${y}L${x + length} ${y + 3.6}L${x} ${y + 7.2}Z`} fill={fill} />
);

const pine = (x: number, y: number, height: number) => {
  const half = height * 0.36;
  return (
    <g>
      <rect fill={art.woodDark} height={height * 0.22} rx="1" width="3" x={x - 1.5} y={y - height * 0.22} />
      <path d={`M${x} ${y - height * 0.66}L${x + half} ${y - height * 0.16}H${x - half}Z`} fill={art.foliageDark} />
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

const shadow = (rx: number) => <ellipse cx="100" cy="102" fill={art.shadow} opacity="0.7" rx={rx} ry="4.5" />;

// The twinkle is a transform of its own, so the star's place and size are set on a group around it
const sparkle = (x: number, y: number, scale: number) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path className="twinkle" d="M0 -5L1.3 -1.3L5 0L1.3 1.3L0 5L-1.3 1.3L-5 0L-1.3 -1.3Z" fill={palette.goldBright} />
  </g>
);

const tuft = (x: number, y: number) => (
  <path
    d={`M${x - 3} ${y}l1.2 -5M${x} ${y}V${y - 6.5}M${x + 3} ${y}l-1.2 -5`}
    stroke={art.foliage}
    strokeLinecap="round"
    strokeWidth="1.5"
  />
);

const SCENES = {
  banners: () => (
    <>
      {cloud(72, 26, 0.8)}
      {ground()}
      {tuft(50, 96)}
      {tuft(152, 96)}
      {banner(70, 46, palette.gold)}
      {banner(130, 46, palette.sky)}
      {banner(100, 30, palette.ember)}
    </>
  ),
  camp: () => (
    <>
      {cloud(126, 26, 0.75)}
      {ground()}
      {pine(50, 95, 32)}
      {pine(63, 96, 21)}
      <path d="M68 94L93 52L118 94Z" fill={art.cloth} />
      <path d="M93 52L118 94H105Z" fill={CLOTH_SHADE} />
      <path d="M93 62L85 94H101Z" fill={art.woodDark} />
      <path d="M93 52V45" stroke={art.woodDark} strokeLinecap="round" strokeWidth="1.8" />
      {pennant(93, 44.5, palette.ember, 10)}
      <path d="M129 95L149 88.5M149 95L129 88.5" stroke={art.woodDark} strokeLinecap="round" strokeWidth="4.2" />
      <g className="flame">
        <path d="M139 67C147 76 149 83 145.5 88.5C143 92.5 135 92.5 132.5 88.5C129 83 133 78 139 67Z" fill={FIRE} />
        <path
          d="M139 77.5C142.6 82 143.2 85.5 141.6 88.2C140.4 90.2 137.6 90.2 136.4 88.2C134.8 85.5 136.4 83 139 77.5Z"
          fill={FIRE_BRIGHT}
        />
      </g>
      <ellipse cx="164" cy="93.5" fill={art.wood} rx="7" ry="4.5" />
      <rect fill={art.wood} height="7" width="14" x="157" y="87" />
      <ellipse cx="164" cy="87" fill={art.woodCut} rx="7" ry="3" />
      <path d="M163 86L171 66" stroke={art.woodLight} strokeLinecap="round" strokeWidth="2.6" />
      <path d="M167 70L170.5 62.5L178 65.5C177.6 70.5 174.6 74 170.5 75Z" fill={art.iron} />
      <path d="M178 65.5C177.6 70.5 174.6 74 170.5 75" fill="none" stroke={art.ironLight} strokeLinecap="round" />
    </>
  ),
  letter: () => (
    <>
      {shadow(52)}
      {sparkle(148, 36, 1)}
      {sparkle(56, 30, 0.7)}
      {sparkle(152, 78, 0.55)}
      <g transform="rotate(-7 100 64)">
        <rect fill={art.cloth} height="50" rx="4" stroke={CLOTH_SHADE} strokeWidth="1.4" width="78" x="61" y="40" />
        <path d="M61.5 88L91 65M138.5 88L109 65" stroke={CLOTH_SHADE} strokeLinecap="round" strokeWidth="1.6" />
        <path
          d="M62 43L100 72L138 43"
          fill={CLOTH_LIGHT}
          stroke={CLOTH_SHADE}
          strokeLinejoin="round"
          strokeWidth="1.6"
        />
        <circle cx="100" cy="70" fill={palette.ember} r="8.5" />
        <circle cx="100" cy="70" fill={palette.emberDeep} opacity="0.55" r="4.8" />
      </g>
    </>
  ),
  range: () => (
    <>
      {cloud(70, 28, 0.85)}
      {ground()}
      {tuft(48, 96)}
      {tuft(100, 94)}
      {tuft(154, 96)}
      <path
        d="M126 60L113 94M126 60L139 94M126 60L128 90"
        stroke={art.woodDark}
        strokeLinecap="round"
        strokeWidth="3"
      />
      <circle cx="126" cy="57" fill={art.cloth} r="17.5" stroke={CLOTH_SHADE} strokeWidth="1.2" />
      <circle cx="126" cy="57" fill={palette.ember} r="12.4" />
      <circle cx="126" cy="57" fill={art.cloth} r="7.6" />
      <circle cx="126" cy="57" fill={palette.ember} r="3.3" />
      <path d="M72 94V52" stroke={art.wood} strokeLinecap="round" strokeWidth="3.6" />
      <path d="M56 63H88" stroke={art.wood} strokeLinecap="round" strokeWidth="3.4" />
      <rect fill={art.wheat} height="25" rx="5.5" width="19" x="62.5" y="57" />
      <path d="M62.5 66H81.5M62.5 73.5H81.5" stroke={art.wheatDark} strokeWidth="1.5" />
      <circle cx="72" cy="48" fill={art.wheatLight} r="8" />
      <path d="M68.4 47H70M74 47H75.6" stroke={art.woodDark} strokeLinecap="round" strokeWidth="1.7" />
      <path d="M69 51.4Q72 53.6 75 51.4" fill="none" stroke={art.woodDark} strokeLinecap="round" strokeWidth="1.2" />
    </>
  ),
  scroll: () => (
    <>
      {shadow(60)}
      <rect fill={art.cloth} height="56" width="66" x="67" y="33" />
      <rect fill="#e2d6b8" height="11" rx="5.5" width="80" x="60" y="26" />
      <rect fill={CLOTH_LIGHT} height="3.6" opacity="0.8" rx="1.8" width="72" x="64" y="27.6" />
      <ellipse cx="61.5" cy="31.5" fill={CLOTH_SHADE} rx="2.6" ry="5.5" />
      <rect fill="#e2d6b8" height="11" rx="5.5" width="80" x="60" y="85" />
      <rect fill={CLOTH_LIGHT} height="3.6" opacity="0.8" rx="1.8" width="72" x="64" y="86.6" />
      <ellipse cx="61.5" cy="90.5" fill={CLOTH_SHADE} rx="2.6" ry="5.5" />
      <path d="M76 48H103" stroke={INK} strokeLinecap="round" strokeWidth="2.2" />
      <path d="M76 57H124M76 65.5H124M76 74H110" stroke={CLOTH_SHADE} strokeLinecap="round" strokeWidth="2.2" />
      <path d="M113 55C123 46 140 31 151 14C152 32 141 51 122 60Z" fill={CLOTH_LIGHT} />
      <path d="M151 14C152 32 141 51 122 60L118 56Z" fill="#ebe2cc" />
      <path d="M109 61L151 14" stroke={CLOTH_SHADE} strokeLinecap="round" strokeWidth="1.5" />
      <path d="M106 64L111.4 56.4L114.6 59.6Z" fill={INK} />
      <path d="M148 99V89Q148 86 151 86H161Q164 86 164 89V99Z" fill={GLASS} />
      <path d="M148 99V92.5H164V99Z" fill={INK} />
      <rect fill={art.ironDark} height="4.6" rx="1.6" width="12" x="150" y="81.6" />
      <path d="M151.4 88.6V96.4" opacity="0.6" stroke={palette.white} strokeLinecap="round" strokeWidth="1.4" />
    </>
  ),
  stall: () => (
    <>
      {ground()}
      {tuft(46, 96)}
      {tuft(156, 96)}
      <path d="M66 94V44M134 94V44" stroke={art.woodDark} strokeLinecap="round" strokeWidth="4" />
      <rect fill={art.wood} height="17" width="74" x="63" y="77" />
      <path d="M81.5 77V94M100 77V94M118.5 77V94" opacity="0.55" stroke={art.woodDark} strokeWidth="1.4" />
      <rect fill={art.woodLight} height="8" rx="2" width="82" x="59" y="70" />
      <rect fill={art.woodCut} height="2.4" opacity="0.7" rx="1.2" width="76" x="62" y="70.6" />
      <rect fill={art.woodCut} height="12" rx="1.5" stroke={art.wood} strokeWidth="1.6" width="22" x="89" y="58" />
      <path d="M96.3 58V70M103.7 58V70" opacity="0.6" stroke={art.wood} strokeWidth="1.4" />
      <path d="M56 33H144L150 49H50Z" fill={art.cloth} />
      <path
        d="M56 33H68.6L64.3 49H50ZM81.1 33H93.7L92.9 49H78.6ZM106.3 33H118.9L121.4 49H107.1ZM131.4 33H144L150 49H135.7Z"
        fill={BARN}
      />
      <path
        d="M50 49A7.15 7.15 0 0 0 64.3 49ZM78.6 49A7.15 7.15 0 0 0 92.9 49ZM107.1 49A7.15 7.15 0 0 0 121.4 49ZM135.7 49A7.15 7.15 0 0 0 150 49Z"
        fill={BARN_DARK}
      />
      <path
        d="M64.3 49A7.15 7.15 0 0 0 78.6 49ZM92.9 49A7.15 7.15 0 0 0 107.1 49ZM121.4 49A7.15 7.15 0 0 0 135.7 49Z"
        fill={CLOTH_SHADE}
      />
      <rect fill={art.woodDark} height="4.4" rx="2.2" width="94" x="53" y="30" />
    </>
  ),
  truce: () => (
    <>
      <circle cx="73" cy="36" fill={palette.goldBright} r="9.5" />
      {cloud(138, 27, 0.8)}
      {ground()}
      {tuft(50, 96)}
      {tuft(152, 95)}
      <circle cx="70" cy="83" fill={palette.sky} r="10.5" />
      <circle cx="70" cy="83" fill="none" r="10.5" stroke={art.ironDark} strokeWidth="2.6" />
      <circle cx="70" cy="83" fill={art.ironLight} r="3.2" />
      <path d="M134 92V71" stroke={art.iron} strokeLinecap="round" strokeWidth="3.2" />
      <path d="M128.5 71H139.5" stroke={art.woodDark} strokeLinecap="round" strokeWidth="3" />
      <path d="M134 70V64.5" stroke={art.wood} strokeLinecap="round" strokeWidth="3" />
      <path d="M99 92V34" stroke={art.woodDark} strokeLinecap="round" strokeWidth="3.4" />
      <path
        className="sway"
        d="M100 36C109 31 117 41 129 36V59C117 64 109 54 100 59Z"
        fill={palette.white}
        stroke={CLOTH_SHADE}
        strokeWidth="1.2"
      />
    </>
  ),
};

export type EmptySceneName = keyof typeof SCENES;

const EmptyScene = ({scene}: {scene: EmptySceneName}) => (
  <svg
    aria-hidden="true"
    data-scene={scene}
    height={WIDTH * 0.6}
    style={{display: 'block', flexShrink: 0, maxWidth: '100%', overflow: 'visible'}}
    viewBox="0 0 200 120"
    width={WIDTH}
    xmlns="http://www.w3.org/2000/svg"
  >
    <circle cx="100" cy="55" fill="#e2efe4" r="47" />
    {SCENES[scene]()}
  </svg>
);

export default EmptyScene;
