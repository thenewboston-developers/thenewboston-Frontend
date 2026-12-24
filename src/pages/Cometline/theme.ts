import {CometId} from 'types/cometline';

export const night = {
  amber: '#ffb454',
  canvas: '#070b1a',
  glass: '#0b1226cc',
  green: '#3ddc97',
  greenInk: '#04281a',
  ink: '#f4f6fb',
  line: '#ffffff17',
  lineStrong: '#ffffff2e',
  muted: '#a9b4cc',
  quiet: '#8a96b0',
  red: '#ff8a8a',
  surface: '#101831',
  surfaceRaised: '#1a2546',
};

export interface CometLook {
  // The colors of the tail, from the head to its end
  colors: string[];
  core: string;
  // What the tail sheds along the way
  sheds?: 'bubble' | 'petal' | 'spark';
}

export const COMETS: Record<CometId, CometLook> = {
  aurora: {colors: ['#b6ffe0', '#3ddc97', '#4aa8ff', '#8a5bff'], core: '#eafff7'},
  ember: {colors: ['#ffd0a1', '#ff8a4a', '#ff4d3d', '#7a1f2b'], core: '#fff3e6', sheds: 'spark'},
  first_light: {colors: ['#ffffff', '#a9d8ff', '#5f9dff', '#2c4bb0'], core: '#ffffff'},
  petal: {colors: ['#ffe3ee', '#ff9ec4', '#ff6fa8', '#8a3b8f'], core: '#fff5f9', sheds: 'petal'},
  prism: {colors: ['#ff6b8b', '#ffb86b', '#7dffb0', '#6bc5ff', '#b48bff'], core: '#ffffff', sheds: 'spark'},
  tidewater: {colors: ['#d6fffb', '#4fe3dc', '#1fa3c9', '#1b4f8f'], core: '#f0ffff', sheds: 'bubble'},
};

/** The sky changes color the deeper a flight goes: [top, bottom, first glow, second glow] and where each begins. */
export const ZONES: {colors: [string, string, string, string]; from: number}[] = [
  {colors: ['#0a1030', '#152457', '#2f6bd8', '#5a3fc0'], from: 0},
  {colors: ['#1a0d38', '#3a1a5c', '#b0439a', '#5b46d6'], from: 18},
  {colors: ['#04202c', '#0b4450', '#1fb59a', '#2b6fd0'], from: 40},
  {colors: ['#2a0b1f', '#5a1a30', '#e0553f', '#a03aa8'], from: 65},
  {colors: ['#05070f', '#1b2340', '#9fb6ff', '#5fe0d0'], from: 95},
];

// No star is yellow or orange: a ring turns amber only when its star is about to burn out
export const STAR_COLORS = ['#eef2ff', '#a9dcff', '#ffb9cd', '#cfc0ff', '#b5f5de', '#ffc4dd'];
