import {GamingTournament, UserGaming} from 'types';

import {
  countOf,
  currentTournament,
  formatWinRate,
  gameInfo,
  hasPlayed,
  matchesPlayed,
  ordinal,
  standingText,
} from './catalog';

const EMPTY: UserGaming = {
  casino: [],
  games: [],
  recent: [],
  tribes: {summary: {awards: 0, best: null, entered: 0, finished: 0}, tournaments: []},
};

const makeGame = (game: string, played: number) => ({
  drawn: 0,
  earned: 0,
  game,
  last_played_at: null,
  lost: 0,
  played,
  rating: null,
  rating_rank: null,
  won: played,
});
const makeTournament = (id: number, status: GamingTournament['status']) =>
  ({awards: [], country: null, id, standing: null, status, title: `Tournament ${id}`}) as unknown as GamingTournament;

describe('the words of a gaming record', () => {
  test('a count names one thing or many', () => {
    expect(countOf(1, 'match', 'matches')).toBe('1 match');
    expect(countOf(1200, 'match', 'matches')).toBe('1,200 matches');
    expect(countOf(2, 'round')).toBe('2 rounds');
  });

  test('a place is said as an ordinal', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 103].map(ordinal)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '11th',
      '12th',
      '13th',
      '21st',
      '22nd',
      '103rd',
    ]);
  });

  test('a standing says how many countries it is among, and when the place is shared', () => {
    expect(standingText({countries: 4, rank: 1, score: 9, tied: false})).toBe('1st of 4');
    expect(standingText({countries: 3, rank: 2, score: 0, tied: true})).toBe('Tied 2nd of 3');
  });

  test('a game is known by the key the server gives it', () => {
    expect(gameInfo('battleship')).toMatchObject({name: 'Shoal Survey', path: '/shoal-survey/home'});
    expect(gameInfo('let_it_ride')).toMatchObject({name: 'Lantern Five', path: '/lantern-five/home'});
    expect(gameInfo('plinko')).toMatchObject({name: 'Lumen Switchback', path: '/lumen-switchback/home'});
    expect(gameInfo('chess')).toMatchObject({name: 'Chess', path: '/chess/home'});
    expect(gameInfo('connect_five')).toMatchObject({name: 'Connect Five', path: '/connect-five/home'});
    expect(gameInfo('texas_holdem')).toMatchObject({name: "Texas Hold'em", path: '/texas-holdem/home'});
    expect(gameInfo('video_poker')).toMatchObject({name: 'Video Poker', path: '/video-poker/home'});
    expect(gameInfo('startrail')).toMatchObject({name: 'Startrail', path: '/startrail/home'});
    expect(gameInfo('startrail').canChallenge).toBeUndefined();
  });

  test('a game the page does not know yet is still named, without a link', () => {
    expect(gameInfo('go_fish')).toEqual({name: 'Go fish'});
  });

  test('the win rate rounds to a whole percent without rounding away a rare win or loss', () => {
    expect(formatWinRate(11, 19)).toBe('58%');
    expect(formatWinRate(29, 200)).toBe('15%');
    expect(formatWinRate(1, 300)).toBe('<1%');
    expect(formatWinRate(199, 200)).toBe('>99%');
    expect(formatWinRate(0, 0)).toBe('0%');
    expect(formatWinRate(0, 1)).toBe('0%');
    expect(formatWinRate(1, 1)).toBe('100%');
  });
});

describe('what a gaming record holds', () => {
  test('a record is empty until it has a tournament, a finished match or a casino round', () => {
    expect(hasPlayed(EMPTY)).toBe(false);
    expect(hasPlayed({...EMPTY, casino: [{game: 'slots', last_played_at: null, rounds: 1}]})).toBe(true);
    expect(hasPlayed({...EMPTY, games: [makeGame('hex', 1)]})).toBe(true);
    expect(hasPlayed({...EMPTY, tribes: {...EMPTY.tribes, tournaments: [makeTournament(1, 'upcoming')]}})).toBe(true);
  });

  test('the matches of every board game are counted together', () => {
    expect(matchesPlayed({...EMPTY, games: [makeGame('hex', 9), makeGame('checkers', 6)]})).toBe(15);
  });

  test('the tournament in play comes before one that has yet to start', () => {
    const tournaments = [makeTournament(4, 'upcoming'), makeTournament(3, 'active'), makeTournament(1, 'finished')];

    expect(currentTournament(tournaments)?.id).toBe(3);
  });

  test('with none in play, the tournament that starts soonest is the current one', () => {
    // Newest first, so the one that starts soonest is the last upcoming one
    const tournaments = [makeTournament(6, 'upcoming'), makeTournament(5, 'upcoming'), makeTournament(1, 'finished')];

    expect(currentTournament(tournaments)?.id).toBe(5);
    expect(currentTournament([makeTournament(1, 'finished')])).toBeUndefined();
  });
});
