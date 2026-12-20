import {getRecentGames, recordRecentGame} from './recentGames';

beforeEach(() => localStorage.clear());

it('keeps the games opened last, newest first and each one once', () => {
  expect(getRecentGames()).toEqual([]);
  recordRecentGame('hex', 1);
  recordRecentGame('checkers', 2);
  recordRecentGame('hex', 3);
  recordRecentGame('chess', 4);
  expect(getRecentGames()).toEqual([
    {at: 4, game: 'chess'},
    {at: 3, game: 'hex'},
    {at: 2, game: 'checkers'},
  ]);
});

it('remembers no more than six games', () => {
  (['hex', 'checkers', 'reversi', 'mancala', 'slots', 'roulette', 'blackjack', 'tribes'] as const).forEach(
    (game, index) => recordRecentGame(game, index),
  );
  expect(getRecentGames().map((entry) => entry.game)).toEqual([
    'tribes',
    'blackjack',
    'roulette',
    'slots',
    'mancala',
    'reversi',
  ]);
});

it('ignores anything in storage that is not a game it knows', () => {
  localStorage.setItem('tnb-recent-games', JSON.stringify([{at: 1, game: 'unknown'}, {at: 'x', game: 'hex'}, null]));
  expect(getRecentGames()).toEqual([]);
  localStorage.setItem('tnb-recent-games', 'not json');
  expect(getRecentGames()).toEqual([]);
  localStorage.setItem('tnb-recent-games', '{"game":"hex"}');
  expect(getRecentGames()).toEqual([]);
});

it('carries on when storage cannot be written', () => {
  const setItem = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('QuotaExceededError');
  });
  expect(() => recordRecentGame('hex')).not.toThrow();
  setItem.mockRestore();
});
