import {cardImageManifest} from './cardImageManifest';

/** Keep these widths in sync with scripts/prepare_card_art.py. */
export const cardImageWidths = [256, 512, 1024] as const;

export function cardImageSources(filename: string, item = false) {
  const directory = item ? 'items' : 'characters';
  const original = `/static/hearthfront/images/${directory}/${filename}`;
  const metadata = cardImageManifest[`${directory}/${filename}`];
  // New or historical artwork can still render before derivatives are built.
  if (!metadata) return {src: original, original, srcSet: undefined};
  const [version, originalWidth] = metadata;
  const stem = filename.replace(/\.[^.]+$/, '');
  const base = `/static/hearthfront/images/cards/${directory}/${stem}-${version}`;
  const sourceAtWidth = (width: number) =>
    filename.endsWith('.webp') && width === originalWidth ? original : `${base}-${width}.webp`;
  return {
    src: sourceAtWidth(512),
    original,
    srcSet: cardImageWidths.map((width) => `${sourceAtWidth(width)} ${width}w`).join(', '),
  };
}
