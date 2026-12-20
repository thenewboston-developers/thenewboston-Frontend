import {BannerArtVariant} from 'enums';

import {getCoverArt, getJoinedText} from './utils';

describe('getCoverArt', () => {
  it('gives a member the same artwork every time', () => {
    expect(getCoverArt(7)).toBe(getCoverArt(7));
  });

  it('gives members next to each other different artworks', () => {
    const arts = [1, 2, 3, 4, 5, 6].map(getCoverArt);

    expect(new Set(arts).size).toBe(6);
  });

  it('only uses the artworks that are calm where the picture of the member sits', () => {
    const arts = new Set(Array.from({length: 40}, (_, userId) => getCoverArt(userId)));

    expect(Array.from(arts).sort()).toEqual(
      [
        BannerArtVariant.chart,
        BannerArtVariant.coins,
        BannerArtVariant.depth,
        BannerArtVariant.ledger,
        BannerArtVariant.ribbon,
        BannerArtVariant.ripples,
      ].sort(),
    );
  });
});

describe('getJoinedText', () => {
  it('names the month and the year the member joined', () => {
    expect(getJoinedText('2025-09-14T12:30:00Z')).toBe('Joined September 2025');
  });

  it('reads the month in UTC, so every visitor sees the same one', () => {
    expect(getJoinedText('2026-01-01T00:30:00Z')).toBe('Joined January 2026');
    expect(getJoinedText('2025-12-31T23:30:00Z')).toBe('Joined December 2025');
  });

  it('does without the date when it cannot be read', () => {
    expect(getJoinedText('not a date')).toBe('Member');
  });
});
