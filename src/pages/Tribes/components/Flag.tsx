import {ReactNode, useId} from 'react';

import * as S from './FlagStyles';

// Every flag is drawn on the same 3:2 canvas, so flags line up wherever countries are listed together. Shapes follow
// each country's official construction, simplified only where a detail would be smaller than a pixel on screen.
const WIDTH = 900;
const HEIGHT = 600;

const point = (x: number, y: number, radius: number, degrees: number) => {
  const theta = (degrees * Math.PI) / 180;
  return `${(x + radius * Math.cos(theta)).toFixed(1)} ${(y + radius * Math.sin(theta)).toFixed(1)}`;
};

// A five-pointed star centred on (x, y). `angle` is the direction of one of its points in degrees; −90 points up.
const star = (x: number, y: number, radius: number, angle = -90) =>
  `M${Array.from({length: 10}, (_, index) => point(x, y, index % 2 ? radius * 0.382 : radius, angle + index * 36)).join(
    'L',
  )}Z`;

// Australia's Commonwealth Star and the four large Southern Cross stars have seven points.
const sevenPointStar = (x: number, y: number, radius: number) =>
  `M${Array.from({length: 14}, (_, index) =>
    point(x, y, index % 2 ? (radius * 4) / 9 : radius, -90 + (index * 180) / 7),
  ).join('L')}Z`;

// A star with one point aimed at (toX, toY)
const aimedStar = (x: number, y: number, radius: number, toX: number, toY: number) =>
  star(x, y, radius, (Math.atan2(toY - y, toX - x) * 180) / Math.PI);

// 50 stars in nine alternating rows of six and five, spaced as in the official canton
const US_CANTON = {height: (HEIGHT * 7) / 13, width: WIDTH * 0.4};
const US_STARS = Array.from({length: 9}, (_, row) =>
  Array.from({length: row % 2 ? 5 : 6}, (__, column) =>
    star((US_CANTON.width / 12) * (column * 2 + (row % 2) + 1), (US_CANTON.height / 10) * (row + 1), 15),
  ).join(''),
).join('');

// The Ashoka Chakra: a navy wheel of 24 spokes, three quarters as tall as the white band
const CHAKRA_SPOKES = Array.from({length: 24}, (_, index) => `M450 300L${point(450, 300, 64, index * 15)}`).join('');

// The Philippine sun sits at the centre of the equilateral white triangle. Each of its eight rays is a long ray
// flanked by two shorter ones.
const SUN = {x: (HEIGHT * Math.sqrt(3)) / 6, y: HEIGHT / 2};
const TRIANGLE_TIP = (HEIGHT * Math.sqrt(3)) / 2;
const sunRay = (angle: number, length: number, spread: number) =>
  `M${point(SUN.x, SUN.y, 56, angle - spread)}L${point(SUN.x, SUN.y, length, angle)}L${point(SUN.x, SUN.y, 56, angle + spread)}Z`;
const SUN_RAYS = Array.from({length: 8}, (_, index) =>
  [sunRay(index * 45, 122, 5), sunRay(index * 45 - 11, 98, 2.6), sunRay(index * 45 + 11, 98, 2.6)].join(''),
).join('');

// Venezuela's eight stars stand on an arc in the blue band, each pointing away from the arc's centre
const VENEZUELA_STARS = Array.from({length: 8}, (_, index) => {
  const angle = 200 + index * 20;
  const theta = (angle * Math.PI) / 180;
  return star(450 + 150 * Math.cos(theta), 405 + 150 * Math.sin(theta), 19, angle);
}).join('');

// Brazil's night sky, simplified to its brightest stars: the Southern Cross below the band and Spica above it
const BRAZIL_STARS = [
  [452, 362, 9],
  [452, 430, 10],
  [424, 394, 8],
  [480, 388, 8],
  [466, 408, 5],
  [386, 334, 7],
  [404, 372, 6],
  [512, 344, 7],
  [530, 382, 6],
  [392, 418, 6],
  [512, 424, 7],
  [356, 382, 5],
  [548, 410, 5],
  [470, 226, 8],
]
  .map(([x, y, radius]) => star(x, y, radius))
  .join('');

// The 11-point maple leaf of Canada's flag, drawn around its own centre
const MAPLE_LEAF =
  'M-835-120l-94 32 434 381c33 98-11 127-39 178l471-60-12 474 98-3-21-472 472 59c-29-62-55-95-29-194l433-361-76-27c-62-48 27-231 40-270 0 0-252 84-268 39l-65-121-229 251c-25 6-36-4-42-25l106-526-168 94c-14 6-28 1-37-15l-161-325-166 336c-13 12-25 14-36 5l-161-91 97 522c-8 21-26 27-48 15l-219-249c-29 46-48 120-87 137-38 16-167-32-253-50 29 106 121 282 63 340z';

const bands = (colors: string[], vertical = false) =>
  colors.map((color, index) =>
    vertical ? (
      <rect
        fill={color}
        height={HEIGHT}
        key={index}
        width={WIDTH / colors.length}
        x={(WIDTH / colors.length) * index}
      />
    ) : (
      <rect
        fill={color}
        height={HEIGHT / colors.length}
        key={index}
        width={WIDTH}
        y={(HEIGHT / colors.length) * index}
      />
    ),
  );

export interface FlagDrawing {
  name: string;
  // Draws the flag on the 900 by 600 canvas. `id` is unique to this copy of the flag, for clip paths.
  draw: (id: string) => ReactNode;
}

// Keyed by the country_code the server sends. Adding a country to the game only needs its entry here.
export const FLAGS: Record<string, FlagDrawing> = {
  AU: {
    name: 'Australia',
    draw: (id) => (
      <>
        <rect fill="#012169" height={HEIGHT} width={WIDTH} />
        <svg height={300} viewBox="0 0 900 600" width={450}>
          {FLAGS.GB.draw(id)}
        </svg>
        <path
          d={[
            sevenPointStar(225, 450, 90),
            sevenPointStar(675, 100, 43),
            sevenPointStar(562.5, 262.5, 43),
            sevenPointStar(787.5, 225, 43),
            sevenPointStar(675, 500, 43),
            star(731.25, 337.5, 25),
          ].join('')}
          fill="#ffffff"
        />
      </>
    ),
  },
  BR: {
    name: 'Brazil',
    draw: (id) => (
      <>
        <clipPath id={`${id}-globe`}>
          <circle cx={450} cy={300} r={150} />
        </clipPath>
        <rect fill="#009c3b" height={HEIGHT} width={WIDTH} />
        <path d="M76.5 300 450 72.9 823.5 300 450 527.1Z" fill="#ffdf00" />
        <circle cx={450} cy={300} fill="#002776" r={150} />
        <circle
          clipPath={`url(#${id}-globe)`}
          cx={364.3}
          cy={600}
          fill="none"
          r={353.6}
          stroke="#ffffff"
          strokeWidth={21.4}
        />
        <path clipPath={`url(#${id}-globe)`} d={BRAZIL_STARS} fill="#ffffff" />
      </>
    ),
  },
  CA: {
    name: 'Canada',
    draw: () => (
      <>
        <rect fill="#ffffff" height={HEIGHT} width={WIDTH} />
        <rect fill="#d52b1e" height={HEIGHT} width={150} />
        <rect fill="#d52b1e" height={HEIGHT} width={150} x={750} />
        <path d={MAPLE_LEAF} fill="#d52b1e" transform="translate(456 300) scale(0.25)" />
      </>
    ),
  },
  CD: {
    name: 'Democratic Republic of the Congo',
    draw: () => (
      <>
        <rect fill="#007fff" height={HEIGHT} width={WIDTH} />
        <path d="M-90 660 990-60" stroke="#f7d618" strokeWidth={180} />
        <path d="M-90 660 990-60" stroke="#ce1021" strokeWidth={120} />
        <path d={star(150, 135, 90)} fill="#f7d618" />
      </>
    ),
  },
  CL: {
    name: 'Chile',
    draw: () => (
      <>
        {bands(['#ffffff', '#d52b1e'])}
        <rect fill="#0039a6" height={300} width={300} />
        <path d={star(150, 150, 75)} fill="#ffffff" />
      </>
    ),
  },
  CN: {
    name: 'China',
    draw: () => (
      <>
        <rect fill="#ee1c25" height={HEIGHT} width={WIDTH} />
        <path
          d={[
            star(150, 150, 90),
            aimedStar(300, 60, 30, 150, 150),
            aimedStar(360, 120, 30, 150, 150),
            aimedStar(360, 210, 30, 150, 150),
            aimedStar(300, 270, 30, 150, 150),
          ].join('')}
          fill="#ffff00"
        />
      </>
    ),
  },
  DE: {name: 'Germany', draw: () => bands(['#000000', '#dd0000', '#ffce00'])},
  EG: {
    name: 'Egypt',
    draw: () => (
      <>
        {bands(['#ce1126', '#ffffff', '#000000'])}
        {/* The gold Eagle of Saladin, with wing feathers, shield and scroll simplified for small flags. */}
        <g fill="#c09300" stroke="#c09300" strokeLinejoin="round" strokeWidth={4}>
          <path d="M439 253 421 236 392 230 396 337 425 319 438 326 450 344 462 326 475 319 504 337 508 230 479 236 461 253Z" />
          <path d="M441 266 441 236 429 229 430 218 444 221 456 218 465 230 458 244 462 267Z" />
          <path d="M441 326 431 360 450 353 469 360 459 326Z" />
          <path d="M420 363 450 368 480 363 477 380 450 385 423 380Z" />
        </g>
        <path d="M405 246 408 321M416 252 420 312M495 246 492 321M484 252 480 312" stroke="#ffffff" strokeWidth={4} />
        <path d="M435 263H465V302Q465 321 450 332Q435 321 435 302Z" fill="#ffffff" stroke="#c09300" strokeWidth={4} />
        <path d="M442 267V310M458 267V310" stroke="#c09300" strokeWidth={4} />
      </>
    ),
  },
  GB: {
    name: 'United Kingdom',
    draw: (id) => (
      <g transform="scale(15)">
        <clipPath id={`${id}-saltire`}>
          <path d="M30 20h30v20zv20H0zH0V0zV0h30z" />
        </clipPath>
        <rect fill="#012169" height={40} width={60} />
        <path d="M0 0l60 40m0-40L0 40" stroke="#ffffff" strokeWidth={8} />
        <path clipPath={`url(#${id}-saltire)`} d="M0 0l60 40m0-40L0 40" stroke="#c8102e" strokeWidth={5.33} />
        <path d="M30 0v40M0 20h60" stroke="#ffffff" strokeWidth={13.33} />
        <path d="M30 0v40M0 20h60" stroke="#c8102e" strokeWidth={8} />
      </g>
    ),
  },
  GN: {name: 'Guinea', draw: () => bands(['#ce1126', '#fcd116', '#009460'], true)},
  IL: {
    name: 'Israel',
    draw: () => (
      <>
        <rect fill="#ffffff" height={HEIGHT} width={WIDTH} />
        <rect fill="#0038b8" height={93.75} width={WIDTH} y={56.25} />
        <rect fill="#0038b8" height={93.75} width={WIDTH} y={450} />
        <path d="M450 180 554 360H346ZM450 420 346 240H554Z" fill="none" stroke="#0038b8" strokeWidth={20} />
      </>
    ),
  },
  IN: {
    name: 'India',
    draw: () => (
      <>
        {bands(['#ff9933', '#ffffff', '#138808'])}
        <circle cx={450} cy={300} fill="none" r={70} stroke="#000080" strokeWidth={10} />
        <circle cx={450} cy={300} fill="#000080" r={13} />
        <path d={CHAKRA_SPOKES} stroke="#000080" strokeWidth={4} />
      </>
    ),
  },
  KZ: {
    name: 'Kazakhstan',
    draw: () => (
      <>
        <rect fill="#00afca" height={HEIGHT} width={WIDTH} />
        {/* The gold national ornament and steppe eagle are simplified at flag-icon scale. */}
        <g fill="none" stroke="#ffec2d" strokeWidth={6}>
          {Array.from({length: 9}, (_, index) => (
            <path
              d="M0-28V28M0-12C-32-40-36 4-14-2C-6-4-8-16-18-13M0-12C32-40 36 4 14-2C6-4 8-16 18-13M0 12C-32 40-36-4-14 2C-6 4-8 16-18 13M0 12C32 40 36-4 14 2C6 4 8 16 18 13"
              key={index}
              transform={`translate(70 ${60 + index * 60})`}
            />
          ))}
        </g>
        <g fill="#ffec2d">
          <circle cx={475} cy={250} r={65} />
          <path
            d={Array.from(
              {length: 32},
              (_, index) =>
                `M${point(475, 250, 77, index * 11.25 - 3)}L${point(475, 250, 104, index * 11.25)}L${point(475, 250, 77, index * 11.25 + 3)}Z`,
            ).join('')}
          />
          <path d="M303 327C344 360 384 374 435 373L456 365 465 349 478 347 486 353 475 360 487 374C537 376 583 360 625 327L607 359 585 367 594 370 572 388 550 390 557 396 532 408 503 406 507 413 477 429 449 417 430 417 414 408 391 402 373 390 353 378 337 359Z" />
        </g>
      </>
    ),
  },
  NE: {
    name: 'Niger',
    draw: () => (
      <>
        {bands(['#e05206', '#ffffff', '#0db02b'])}
        <circle cx={450} cy={300} fill="#e05206" r={80} />
      </>
    ),
  },
  NG: {name: 'Nigeria', draw: () => bands(['#008751', '#ffffff', '#008751'], true)},
  PH: {
    name: 'Philippines',
    draw: () => (
      <>
        <rect fill="#0038a8" height={HEIGHT / 2} width={WIDTH} />
        <rect fill="#ce1126" height={HEIGHT / 2} width={WIDTH} y={HEIGHT / 2} />
        <path d={`M0 0L${TRIANGLE_TIP.toFixed(1)} 300 0 600Z`} fill="#ffffff" />
        <circle cx={SUN.x} cy={SUN.y} fill="#fcd116" r={50} />
        <path
          d={[
            SUN_RAYS,
            aimedStar(55, 70, 30, 0, 0),
            aimedStar(55, 530, 30, 0, 600),
            aimedStar(446, 300, 30, TRIANGLE_TIP, 300),
          ].join('')}
          fill="#fcd116"
        />
      </>
    ),
  },
  PS: {
    name: 'Palestine',
    draw: () => (
      <>
        {bands(['#000000', '#ffffff', '#009639'])}
        <path d="M0 0 300 300 0 600Z" fill="#ed2e38" />
      </>
    ),
  },
  RU: {name: 'Russia', draw: () => bands(['#ffffff', '#0039a6', '#d52b1e'])},
  UA: {name: 'Ukraine', draw: () => bands(['#0057b7', '#ffd700'])},
  US: {
    name: 'United States',
    draw: () => (
      <>
        <rect fill="#b22234" height={HEIGHT} width={WIDTH} />
        {Array.from({length: 6}, (_, index) => (
          <rect fill="#ffffff" height={HEIGHT / 13} key={index} width={WIDTH} y={(HEIGHT / 13) * (index * 2 + 1)} />
        ))}
        <rect fill="#3c3b6e" height={US_CANTON.height} width={US_CANTON.width} />
        <path d={US_STARS} fill="#ffffff" />
      </>
    ),
  },
  VE: {
    name: 'Venezuela',
    draw: () => (
      <>
        {bands(['#ffcc00', '#00247d', '#cf142b'])}
        <path d={VENEZUELA_STARS} fill="#ffffff" />
      </>
    ),
  },
};

export const countryName = (code: string | null | undefined) =>
  (code && FLAGS[code.toUpperCase()]?.name) || code || 'Unknown country';

// A country's flag, named for assistive technology and in a tooltip. A country without a drawing yet still gets a
// plain flag with its code, so a newly added country never shows a broken image. `decorative` hides it from screen
// readers where the same country is already announced, such as beside a select that names it.
const Flag = ({
  code,
  decorative,
  name,
  size = 32,
}: {
  code: string | null | undefined;
  decorative?: boolean;
  name?: string;
  size?: number;
}) => {
  const id = `flag-${useId().replace(/[^a-z\d]/gi, '')}`;
  const drawing = code ? FLAGS[code.toUpperCase()] : undefined;
  const label = `Flag of ${name || countryName(code)}`;
  return (
    <S.Flag $size={size} {...(decorative ? {'aria-hidden': true} : {'aria-label': label, role: 'img'})} title={label}>
      <svg
        aria-hidden
        focusable="false"
        height={(size * HEIGHT) / WIDTH}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        width={size}
      >
        {drawing ? (
          drawing.draw(id)
        ) : (
          <>
            <rect fill="#e9e1cd" height={HEIGHT} width={WIDTH} />
            <text
              dominantBaseline="central"
              fill="#647069"
              fontFamily="sans-serif"
              fontSize={250}
              fontWeight={800}
              textAnchor="middle"
              x={WIDTH / 2}
              y={HEIGHT / 2}
            >
              {(code || '?').toUpperCase()}
            </text>
          </>
        )}
      </svg>
    </S.Flag>
  );
};

export default Flag;
