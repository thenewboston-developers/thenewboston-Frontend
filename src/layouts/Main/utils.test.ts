import {isPathActive} from './utils';

describe('isPathActive', () => {
  it.each([
    '/games',
    '/games/',
    '/connect-five',
    '/connect-five/home',
    '/connect-five/matches/12',
    '/backgammon',
    '/backgammon/home',
    '/backgammon/matches/12',
    '/shoal-survey',
    '/shoal-survey/home',
    '/shoal-survey/matches/12',
    '/chess',
    '/chess/home',
    '/chess/matches/12',
    '/reversi',
    '/reversi/home',
    '/reversi/matches/12',
    '/mancala',
    '/mancala/home',
    '/mancala/matches/12',
    '/dots-and-boxes',
    '/dots-and-boxes/home',
    '/dots-and-boxes/matches/12',
    '/hearthfront',
    '/hearthfront/',
    '/hex',
    '/hex/home',
    '/lantern-five',
    '/lantern-five/home',
    '/casino/let-it-ride',
    '/lumen-switchback',
    '/lumen-switchback/home',
    '/slots',
    '/cometline',
    '/cometline/home',
    '/startrail',
    '/startrail/home',
    '/slots/home',
    '/roulette',
    '/roulette/home',
    '/blackjack',
    '/blackjack/home',
    '/texas-holdem',
    '/texas-holdem/home',
    '/texas-holdem/table/95f00f61-f4da-4477-a52e-51d2ce793716',
    '/video-poker',
    '/video-poker/home',
    '/casino/slots',
    '/casino/roulette',
    '/hex/matches/12',
  ])('keeps Games active on %s', (pathname) => {
    expect(isPathActive(pathname, '/games')).toBe(true);
  });

  it.each([
    '/games-extra',
    '/connect-five-extra',
    '/backgammon-extra',
    '/shoal-survey-extra',
    '/chess-extra',
    '/reversi-extra',
    '/mancala-extra',
    '/dots-and-boxes-extra',
    '/hearthfront-extra',
    '/hex-extra',
    '/hexagon',
    '/lantern-five-extra',
    '/let-it',
    '/lumen-switchback-extra',
    '/slots-extra',
    '/roulette-extra',
    '/blackjack-extra',
    '/texas-holdem-extra',
    '/video-poker-extra',
    '/video',
    '/casino-extra',
    '/exchange',
    '/',
  ])('does not activate Games on %s', (pathname) => {
    expect(isPathActive(pathname, '/games')).toBe(false);
  });

  it('preserves segment-aware matching for other sections', () => {
    expect(isPathActive('/profile/1/photos', '/profile/1')).toBe(true);
    expect(isPathActive('/profile/12', '/profile/1')).toBe(false);
    expect(isPathActive('/games', '/')).toBe(false);
    expect(isPathActive('/', '/')).toBe(true);
  });
});

it.each(['/', '/messages', '/messages/4', '/messages/rooms/28'])('keeps Chats active on %s', (path) => {
  expect(isPathActive(path, '/')).toBe(true);
});

it('does not match other top-level routes for Chats', () => {
  expect(isPathActive('/messages-extra', '/')).toBe(false);
  expect(isPathActive('/games', '/')).toBe(false);
});
