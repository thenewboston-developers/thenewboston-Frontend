import {PATH_GAMES, PATH_HOME, PATH_MESSAGES} from 'constants/paths';

/**
 * Determines whether a navigation item should be shown as active for the current location.
 * The match is path segment aware, so a root path of "/profile/1" is active on "/profile/1" and "/profile/1/photos"
 * but not on "/profile/12".
 */
export const isPathActive = (pathname: string, rootPath: string): boolean => {
  if (rootPath === PATH_HOME) {
    return pathname === PATH_HOME || pathname === PATH_MESSAGES || pathname.startsWith(`${PATH_MESSAGES}/`);
  }
  const sectionPaths =
    rootPath === PATH_GAMES
      ? [
          PATH_GAMES,
          '/connect-five',
          '/backgammon',
          '/shoal-survey',
          '/checkers',
          '/chess',
          '/cometline',
          '/reversi',
          '/mancala',
          '/dots-and-boxes',
          '/hearthfront',
          '/hex',
          '/lantern-five',
          '/lumen-switchback',
          '/slots',
          '/startrail',
          '/roulette',
          '/blackjack',
          '/texas-holdem',
          '/video-poker',
          '/casino',
        ]
      : [rootPath];
  return sectionPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
};
