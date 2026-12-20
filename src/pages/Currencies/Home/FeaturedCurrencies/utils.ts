import {FeaturedCurrency} from 'types';

import bonsaiHero from './artwork/bonsai-hero.webp';
import bonsaiPanorama from './artwork/bonsai-panorama.webp';

export interface Artwork {
  // The color the edges of the artwork fade into, which the panel is filled with
  base: string;
  label: string;
  // A square image for the narrow showcase and a panorama (3:1, subject on the right) for the wide one
  narrow: string;
  wide: string;
}

// What the showcase tells its styles: how many currencies it shows
export interface ShowcaseTheme {
  featuredCurrencyCount?: number;
}

// The room between two panels, and the least a waiting panel (a strip) and the panel on show need
export const STRIP_GAP = 10;
export const STRIP_MIN_WIDTH = 64;
const OPEN_MIN_WIDTH = 640;

// How long a currency stays on show before the next one takes over
export const ROTATION_SECONDS = 8;

// The showcase is not there yet while the currencies are on their way, so its placeholder goes by this many of them
const USUAL_COUNT = 3;

const ACCENT_PATTERN = /^#[0-9a-f]{6}$/i;
const DARK_INK = '#0b0f14';
const DEFAULT_ACCENT = '#ffffff';
// A headline of more characters than this in one of its lines is set in smaller type
const LONG_HEADLINE_LENGTH = 16;

// Currencies with artwork of their own, by ticker. Which currencies are featured and what is said about them comes
// from the API, every currency without artwork gets a scene that is made of its logo
const ARTWORK: Record<string, Artwork> = {
  BNSI: {
    base: '#071d15',
    label: 'Bonsai artwork featuring a sculpted juniper with lush green foliage and a weathered trunk',
    narrow: bonsaiHero,
    wide: bonsaiPanorama,
  },
};

let remembered: {featuredCurrencies: FeaturedCurrency[]; viewer: number} | null = null;

export const clearRememberedFeaturedCurrencies = () => {
  remembered = null;
};

// The color is written into styles, so anything but a plain color is replaced
export const getAccent = (accentColor: string): string => {
  return ACCENT_PATTERN.test(accentColor) ? accentColor.toLowerCase() : DEFAULT_ACCENT;
};

// What is written on top of the accent color: dark on the light colors a dark panel calls for, white on the rest
export const getAccentInk = (accent: string): string => {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = parseInt(accent.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;

  return luminance > 0.36 ? DARK_INK : '#ffffff';
};

// Below this width of the showcase the panels no longer fit side by side, which every further currency makes
// happen sooner: one panel is shown at a time, above a row of buttons for the others
export const getNarrowWidth = (count: number): number => {
  return OPEN_MIN_WIDTH + (Math.max(count, 1) - 1) * (STRIP_MIN_WIDTH + STRIP_GAP) - 1;
};

export const getArtwork = (ticker: string): Artwork | null => ARTWORK[ticker] || null;

// The panel of a currency without artwork is as dark as the others, with a hint of its own color
export const getBase = (accent: string, artwork: Artwork | null): string => {
  return artwork ? artwork.base : `color-mix(in srgb, ${accent} 11%, #05080b)`;
};

// The showcase is on display the moment the page is opened again, with what it showed the last time
export const getRememberedFeaturedCurrencies = (viewer: number): FeaturedCurrency[] | null => {
  return remembered?.viewer === viewer ? remembered.featuredCurrencies : null;
};

// The styles of the narrow showcase. The showcase measures itself, since the room the page has depends on the menu
// next to it
export const NARROW = ({theme}: {theme: ShowcaseTheme}): string => {
  return `@container featured-currencies (max-width: ${getNarrowWidth(theme.featuredCurrencyCount ?? USUAL_COUNT)}px)`;
};

export const isExternalLink = (url: string): boolean => /^https?:\/\//i.test(url);

export const isLongHeadline = (parts: string[]): boolean => parts.some((part) => part.length > LONG_HEADLINE_LENGTH);

export const rememberFeaturedCurrencies = (viewer: number, featuredCurrencies: FeaturedCurrency[]) => {
  remembered = {featuredCurrencies, viewer};
};

// "Your BNSI. A real bonsai." is shown as two lines: the first sentence, and the rest in the accent color
export const splitHeadline = (headline: string): [string, string] => {
  const text = headline.trim();
  const match = text.match(/^(.+?[.!?])\s+(\S.*)$/);

  return match ? [match[1], match[2]] : [text, ''];
};
