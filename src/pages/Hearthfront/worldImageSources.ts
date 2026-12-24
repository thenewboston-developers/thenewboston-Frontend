import {worldImageManifest} from './worldImageManifest';

/** Keep these widths in sync with scripts/prepare_hearthfront_world_art.py. */
export const worldImageWidths = [320, 640, 1024, 1536] as const;

/** Static artwork only. Uploaded fort URLs are used directly by the caller. */
export function worldImageSources(filename: string) {
  const original = `/static/hearthfront/images/world/${filename}`;
  const metadata = worldImageManifest[filename];
  if (!metadata) return {original, srcSet: undefined, width: undefined, height: undefined};
  const [version, width, height] = metadata;
  const stem = filename.replace(/\.[^.]+$/, '');
  const base = `/static/hearthfront/images/world/responsive/${stem}-${version}`;
  return {
    original,
    width,
    height,
    srcSet: worldImageWidths.map((candidate) => `${base}-${candidate}.webp ${candidate}w`).join(', '),
  };
}

/** Runtime CSS keeps public artwork on the current origin without a CSS module import. */
export function worldKeepBackground(): string {
  const sources = worldImageSources('woodland-keep-hero.png');
  const url =
    sources.srcSet
      ?.split(', ')
      .find((candidate) => candidate.endsWith(' 1024w'))
      ?.split(' ')[0] ?? sources.original;
  return `url("${url}")`;
}
