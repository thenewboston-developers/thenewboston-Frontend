import {getGamePreview} from './GamePreview';

const {origin} = window.location;

it.each([
  ['/chess/matches/8', 'Chess', 'View match'],
  ['/connect-five/matches/12', 'Connect Five', 'View match'],
  ['/shoal-survey/home', 'Shoal Survey', 'Play now'],
  ['/tribes/tournaments/3/history', 'Tribes', 'See standings'],
  ['/texas-holdem/home', "Texas Hold'em", 'Play now'],
])('previews the canonical destination %s for friends', (path, name, action) => {
  expect(getGamePreview(`Great game!\n${origin}${path}`)).toMatchObject({action, game: {name}, path});
});

it.each([
  'https://another.example/chess/matches/8',
  `${origin}.attacker.example/chess/home`,
  `${origin}/games/invite/123`,
  `${origin}/shoal-survey/matches/1`,
  `${origin}/texas-holdem/table/private`,
  `${origin}/chess/matches/8?private`,
  `${origin}/slots/matches/1`,
  `${origin}/not-a-game/home`,
])('leaves unsupported links as plain post content (%s)', (url) => {
  expect(getGamePreview(url)).toBeNull();
});
