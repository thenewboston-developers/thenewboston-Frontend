// The poker room: a dark card room around green felt. Green means go and winning, red means all in or giving up,
// amber is kept for a clock that is running out, and nothing is gold just to say it is yours.
export const room = {
  amber: '#f5b94a',
  blue: '#5aa9ff',
  blueDeep: '#2f6fd0',
  cardBack: '#243f8f',
  cardBackDeep: '#162a66',
  cardFace: '#fdfcf7',
  felt: '#117a56',
  feltBright: '#1b9a6d',
  feltDeep: '#0a5a40',
  feltEdge: '#063a2a',
  green: '#3ddc97',
  greenDeep: '#1fa56c',
  ink: '#06261a',
  ivory: '#f4f1e6',
  line: 'rgba(214, 235, 228, 0.14)',
  lineStrong: 'rgba(214, 235, 228, 0.3)',
  mint: '#9be8c7',
  mist: '#a9c1bd',
  night: '#07151a',
  nightRaised: '#122a31',
  nightSoft: '#0c2026',
  rail: '#2a211c',
  railDeep: '#17110e',
  railTrim: '#7d6a4f',
  red: '#ef5d64',
  redDeep: '#8f2a35',
  slate: '#24424a',
};

export const STORAGE = {
  fast: 'thenewboston.texasHoldem.fastPlay',
  opponents: 'thenewboston.texasHoldem.opponents',
  sound: 'thenewboston.texasHoldem.soundEnabled',
};

// Browsers without the media query API (and tests) get every result at once
export const prefersReducedMotion = (): boolean =>
  typeof window === 'undefined' ||
  typeof window.matchMedia !== 'function' ||
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const readFlag = (key: string): boolean => {
  try {
    return window.localStorage.getItem(key) === 'true';
  } catch {
    return false;
  }
};

export const writeFlag = (key: string, value: string) => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // The preference simply lasts for this visit
  }
};
