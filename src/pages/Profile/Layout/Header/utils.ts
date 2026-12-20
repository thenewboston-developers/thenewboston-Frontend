import {BannerArtVariant} from 'enums';

// The artworks a member without a banner of their own can get. Each is a dark surface with line art on its right, which
// leaves the left, where the picture of the member overlaps the banner, calm
const COVER_ARTS = [
  BannerArtVariant.ledger,
  BannerArtVariant.ripples,
  BannerArtVariant.chart,
  BannerArtVariant.coins,
  BannerArtVariant.ribbon,
  BannerArtVariant.depth,
];

// A member always gets the same artwork, and members next to each other in a list get different ones
export const getCoverArt = (userId: number): BannerArtVariant => COVER_ARTS[Math.abs(userId) % COVER_ARTS.length];

// "Joined September 2025". The month is the one it was in UTC, so every visitor reads the same
export const getJoinedText = (dateJoined: string): string => {
  const date = new Date(dateJoined);
  if (Number.isNaN(date.getTime())) return 'Member';

  return `Joined ${date.toLocaleDateString('en-US', {month: 'long', timeZone: 'UTC', year: 'numeric'})}`;
};
