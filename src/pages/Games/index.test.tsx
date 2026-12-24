import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getGamesHub} from 'api/gamesHub';
import {getTribesTournaments} from 'api/tribes';
import {GamesHub, GamesHubMatch} from 'types/gamesHub';
import {TribesTournament} from 'types/tribes';
import {captureAnalyticsEvent} from 'utils/analytics';

import Games from './index';

const mockCreateMatch = jest.fn();
let mockIsAuthenticated = false;
let mockReward: number | null = null;

jest.mock('api/gamesHub', () => ({getGamesHub: jest.fn()}));
jest.mock('api/tribes', () => ({getTribesTournaments: jest.fn()}));
jest.mock('components/GameFund', () => {
  const {useEffect} = jest.requireActual('react');
  return ({onRewardChange}: {onRewardChange(reward: number | null): void}) => {
    useEffect(() => onRewardChange(mockReward), [onRewardChange]);
    return <section>Board-game reward fund</section>;
  };
});
jest.mock('hooks', () => ({useIsAuthenticated: () => mockIsAuthenticated}));
jest.mock('pages/Checkers/useCreateCheckersMatch', () => () => ({
  createError: '',
  createMatch: mockCreateMatch,
  creatingMode: null,
}));
jest.mock('utils/analytics', () => ({captureAnalyticsEvent: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

const MINUTE = 60000;
const DAY = 1440 * MINUTE;
const ago = (milliseconds: number) => new Date(Date.now() - milliseconds).toISOString();
const ada = {avatar: 'https://example.com/ada.png', id: 7, username: 'ada'};
const linus = {avatar: null, id: 8, username: 'linus'};

const match = (fields: Partial<GamesHubMatch>): GamesHubMatch => ({
  game: 'hex',
  id: 1,
  mode: 'human',
  needs_response: false,
  opponent: ada,
  started_at: ago(MINUTE),
  status: 'active',
  your_turn: false,
  ...fields,
});

const emptyHub: GamesHub = {latest_wins: [], open_casino_game: null, plays: {}, top_earners: [], your_matches: []};

const tournament = (fields: Partial<TribesTournament>): TribesTournament => ({
  ends_at: new Date(Date.now() + 5 * DAY).toISOString(),
  id: 1,
  is_participant: false,
  max_players: null,
  player_count: 0,
  starts_at: ago(DAY),
  status: 'active',
  title: 'World Open',
  ...fields,
});

const render = async () => {
  await act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <Games />
      </MemoryRouter>,
    ),
  );
};

const section = (heading: string) => container.querySelector<HTMLElement>(`[aria-labelledby="${heading}"]`)!;
const link = (scope: Element, href: string) => scope.querySelector<HTMLAnchorElement>(`a[href="${href}"]`)!;
const hrefs = (scope: Element) => Array.from(scope.querySelectorAll('a'), (anchor) => anchor.getAttribute('href'));

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  localStorage.clear();
  mockIsAuthenticated = false;
  mockReward = null;
  (getGamesHub as jest.Mock).mockResolvedValue(emptyHub);
  (getTribesTournaments as jest.Mock).mockResolvedValue([]);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.clearAllMocks();
});

it('loads the billboard picture first and reserves space for every cover that loads on demand', async () => {
  await render();
  const picture = container.querySelector('img')!;
  expect(picture).toHaveAttribute('src', 'tribes-hero.webp');
  expect(picture).toHaveAttribute('srcset', 'tribes-hero-mobile.webp 960w, tribes-hero.webp 1672w');
  expect(picture).toHaveAttribute('fetchpriority', 'high');
  expect(picture).not.toHaveAttribute('loading');
  const covers = [section('board-games-heading'), section('casino-games-heading')].flatMap((games) =>
    Array.from(games.querySelectorAll('img')),
  );
  expect(covers).toHaveLength(16);
  for (const cover of covers) {
    expect(cover).toHaveAttribute('loading', 'lazy');
    expect(cover.width / cover.height).toBe(1.5);
    expect(cover.alt).not.toBe('');
  }
});

it('opens Tribes from the billboard and says what kind of game it is', async () => {
  await render();
  const billboard = section('tribes-billboard-title');
  expect(container.querySelector('a[href^="/"]')).toBe(link(billboard, '/tribes'));
  expect(billboard).toHaveTextContent('Team strategy tournaments');
  expect(billboard).toHaveTextContent('Defend your country');
  expect(billboard).toHaveTextContent('Scheduled tournaments');
  expect(billboard).toHaveTextContent('Uses your app wallet');
  expect(billboard).not.toHaveTextContent('Free');
  expect(link(billboard, '/tribes')).toHaveAttribute('data-ph-capture-attribute-click_target', 'tribes');
  expect(link(billboard, '/tribes/guide')).toHaveTextContent('How it works');
  act(() => link(billboard, '/tribes').click());
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('game_selected', {game: 'tribes', source: 'games_hub'});
  // Without a schedule the billboard still stands
  expect(billboard).not.toHaveTextContent('Live now');
  expect(billboard).toHaveTextContent('New tournaments are announced here first.');
});

it('puts the tournament being played first and sends a newcomer to pick a country', async () => {
  (getTribesTournaments as jest.Mock).mockResolvedValue([
    tournament({ends_at: ago(20 * DAY), id: 1, status: 'finished', title: 'Founders Cup'}),
    tournament({
      id: 2,
      player_count: 12,
      starts_at: new Date(Date.now() + 3 * DAY).toISOString(),
      status: 'upcoming',
      title: 'Winter Open',
    }),
    tournament({id: 3, is_participant: true, title: 'USA vs Palestine'}),
  ]);
  await render();
  const billboard = section('tribes-billboard-title');
  const schedule = billboard.querySelector('[aria-label="Tribes tournaments"]')!;
  expect(hrefs(schedule)).toEqual(['/tribes/tournaments/3/home', '/tribes/tournaments/2/rosters']);
  expect(schedule.children[0]).toHaveTextContent('Live now · ends in 5 daysUSA vs Palestine');
  expect(schedule.children[1]).toHaveTextContent('Starts in 3 days · 12 playersWinter Open');
  expect(schedule).not.toHaveTextContent('Founders Cup');
  expect(billboard.querySelector('p')).toHaveTextContent('Team strategy tournamentsLive now');
});

it('lists the nine board games as free, in order, with their own links', async () => {
  await render();
  const games = section('board-games-heading');
  expect(container).toHaveTextContent('Play 20 games right in your browser');
  expect(games).toHaveTextContent('Board games 9 games');
  expect(hrefs(games)).toEqual([
    '/connect-five/home',
    '/dots-and-boxes/home',
    '/backgammon/home',
    '/checkers/home',
    '/shoal-survey/home',
    '/reversi/home',
    '/hex/home',
    '/mancala/home',
    '/chess/home',
  ]);
  const tiles = Array.from(games.querySelectorAll('a'));
  expect(tiles.every((tile) => tile.textContent?.includes('Free to play'))).toBe(true);
  expect(tiles.every((tile) => tile.parentElement === tiles[0].parentElement)).toBe(true);
  const chess = link(games, '/chess/home');
  expect(chess).toHaveAttribute('aria-label', 'Chess, play now');
  expect(chess.querySelector('img')).toHaveAttribute('src', 'chess-thumbnail.webp');
  const shoalSurvey = link(games, '/shoal-survey/home');
  expect(shoalSurvey.querySelector('img')).toHaveAttribute('src', 'shoal-survey-thumbnail.webp');
  expect(shoalSurvey).toHaveAttribute('data-ph-capture-attribute-click_target', 'battleship');
  expect(shoalSurvey).toHaveAttribute('aria-label', 'Shoal Survey, play now');
  act(() => shoalSurvey.click());
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('game_selected', {game: 'battleship', source: 'games_hub'});
  expect(container).toHaveTextContent('Board-game reward fund');
});

it('distinguishes free poker chips from TNB wagers on the casino tiles', async () => {
  await render();
  const casino = section('casino-games-heading');
  expect(casino).toHaveTextContent('Casino 7 games');
  expect(hrefs(casino)).toEqual([
    '/lumen-switchback/home',
    '/lantern-five/home',
    '/blackjack/home',
    '/roulette/home',
    '/slots/home',
    '/video-poker/home',
    '/texas-holdem/home',
  ]);
  const holdem = link(casino, '/texas-holdem/home');
  expect(holdem.querySelector('img')).toHaveAttribute('src', 'texas-holdem-thumbnail.webp');
  expect(holdem).toHaveTextContent('Free chips');
  expect(holdem).toHaveTextContent('Try the computer as a guest');
  expect(holdem).toHaveTextContent('2–6 players');
  expect(holdem).not.toHaveTextContent('TNB');
  expect(holdem).toHaveAttribute('aria-label', "Texas Hold'em, play with free chips");
  expect(holdem).toHaveAttribute('data-ph-capture-attribute-click_target', 'texas_holdem');
  const videoPoker = link(casino, '/video-poker/home');
  expect(videoPoker.querySelector('img')).toHaveAttribute('src', 'video-poker-thumbnail.webp');
  expect(videoPoker).toHaveTextContent('Jacks or better');
  expect(videoPoker).toHaveTextContent('Sign in to play');
  expect(videoPoker).toHaveAttribute('data-ph-capture-attribute-click_target', 'video_poker');
  expect(videoPoker).toHaveAttribute('aria-label', 'Video Poker, play with TNB');
  const lanternFive = link(casino, '/lantern-five/home');
  expect(lanternFive).toHaveTextContent('Hand puzzle');
  expect(lanternFive).toHaveTextContent('Try a puzzle as a guest');
  expect(lanternFive).toHaveAttribute('data-ph-capture-attribute-click_target', 'let_it_ride');
  expect(link(casino, '/blackjack/home')).toHaveTextContent('Blackjack pays 3:2');
  expect(link(casino, '/lumen-switchback/home')).toHaveTextContent('Path puzzle');
  expect(link(casino, '/slots/home')).toHaveTextContent('Returns up to 100×');
  expect(link(casino, '/roulette/home')).toHaveTextContent('Single-zero wheel');
  expect(
    Array.from(casino.querySelectorAll('a')).filter((tile) => tile.textContent?.includes('TNB wagers')),
  ).toHaveLength(6);
});

it('fills the panel beside the billboard before anything loads, so nothing moves when the answer arrives', async () => {
  (getGamesHub as jest.Mock).mockReturnValue(new Promise(() => {}));
  await render();
  const panel = section('jump-back-in-title');
  expect(panel).toHaveTextContent('Start playing');
  expect(hrefs(panel)).toEqual(['/cometline/home', '/dots-and-boxes/home', '/checkers/home', '/reversi/home']);
  expect(panel).not.toHaveTextContent('Your move');
  // The rankings keep their rows open too
  const earners = section('top-earners-title');
  expect(earners.querySelectorAll('ol li')).toHaveLength(0);
  expect(earners.querySelector('[aria-hidden="true"]')!.children).toHaveLength(5);
  expect(earners).toHaveTextContent('Latest wins');
});

it('brings a returning visitor back to the games this browser opened last', async () => {
  localStorage.setItem(
    'tnb-recent-games',
    JSON.stringify([
      {at: Date.now() - 2 * 60 * MINUTE, game: 'plinko'},
      {at: Date.now() - 3 * DAY, game: 'tribes'},
    ]),
  );
  await render();
  const panel = section('jump-back-in-title');
  expect(panel).toHaveTextContent('Jump back in');
  expect(hrefs(panel)).toEqual(['/lumen-switchback/home', '/tribes', '/cometline/home', '/dots-and-boxes/home']);
  expect(link(panel, '/lumen-switchback/home')).toHaveTextContent('Lumen SwitchbackPlayed 2 hours agoPlay');
  act(() => link(panel, '/tribes').click());
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('game_selected', {game: 'tribes', source: 'games_hub_recent'});
});

it('leads a member straight back to the matches that wait for them', async () => {
  mockIsAuthenticated = true;
  (getGamesHub as jest.Mock).mockResolvedValue({
    ...emptyHub,
    open_casino_game: 'blackjack',
    plays: {
      checkers: {total: 40, week: 2},
      dots_and_boxes: {total: 1312, week: 9},
      hex: {total: 99, week: 4},
    },
    your_matches: [
      match({game: 'reversi', id: 7, your_turn: true}),
      match({game: 'connect_five', id: 3, needs_response: true, opponent: linus, status: 'pending'}),
      match({game: 'checkers', id: 5, mode: 'computer', opponent: null, your_turn: true}),
      match({game: 'reversi', id: 9}),
      match({game: 'mancala', id: 2, opponent: linus}),
    ],
  });
  await render();

  const panel = section('jump-back-in-title');
  expect(panel).toHaveTextContent('Jump back in');
  expect(hrefs(panel)).toEqual([
    '/reversi/matches/7',
    '/connect-five/challenges/3',
    '/checkers/matches/5',
    '/reversi/matches/9',
  ]);
  expect(link(panel, '/reversi/matches/7')).toHaveTextContent('ReversiYour moveAgainst adaResume');
  expect(link(panel, '/connect-five/challenges/3')).toHaveTextContent(
    'Connect FiveInvitationlinus invited you to playAnswer',
  );
  expect(link(panel, '/checkers/matches/5')).toHaveTextContent('CheckersYour moveAgainst the computerResume');
  expect(link(panel, '/reversi/matches/9')).toHaveTextContent('ReversiTheir moveAgainst adaOpen');
  act(() => link(panel, '/reversi/matches/7').click());
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('game_selected', {game: 'reversi', source: 'games_hub_resume'});

  // A game's own tile goes to the match that needs the member the most
  const games = section('board-games-heading');
  expect(link(games, '/reversi/matches/7')).toHaveTextContent('Your move');
  expect(link(games, '/reversi/matches/7')).toHaveAttribute('aria-label', 'Reversi, resume your game');
  expect(link(games, '/connect-five/challenges/3')).toHaveTextContent('Invitation');
  expect(link(games, '/connect-five/challenges/3')).toHaveTextContent('Answer');
  expect(link(games, '/mancala/matches/2')).toHaveTextContent('In progress');
  expect(link(games, '/hex/home')).toHaveTextContent('Play');
  expect(link(games, '/hex/home')).not.toHaveTextContent('Most played');
  // Only a count large enough to mean something is shown
  expect(link(games, '/dots-and-boxes/home')).toHaveTextContent('Most played');
  expect(link(games, '/dots-and-boxes/home')).toHaveTextContent('1,312 games played');
  expect(link(games, '/hex/home')).toHaveTextContent('1 or 2 players');
  act(() => link(games, '/reversi/matches/7').click());
  expect(captureAnalyticsEvent).toHaveBeenLastCalledWith('game_selected', {
    game: 'reversi',
    source: 'games_hub_resume',
  });

  const blackjack = link(section('casino-games-heading'), '/blackjack/home');
  const casino = section('casino-games-heading');
  expect(blackjack).toHaveTextContent('In progress');
  expect(blackjack).toHaveTextContent('Resume');
  // An open game needs no terms, only the way back
  expect(blackjack).not.toHaveTextContent('TNB wagers');
  expect(link(games, '/reversi/matches/7')).not.toHaveTextContent('Free to play');
  expect(link(casino, '/slots/home')).toHaveTextContent('TNB wagersVerifiable results');
  expect(casino).not.toHaveTextContent('Sign in');
});

it('opens poker invitations and active tables directly from the hub', async () => {
  mockIsAuthenticated = true;
  const invite = '95f00f61-f4da-4477-a52e-51d2ce793716';
  const active = '572ce7db-ce6b-4256-a8e6-cfa6264d2fc8';
  const waiting = 'a85d06f6-3776-4062-a98f-7db23574dd0d';
  (getGamesHub as jest.Mock).mockResolvedValue({
    ...emptyHub,
    your_matches: [
      match({game: 'texas_holdem', id: invite, needs_response: true, status: 'pending'}),
      match({game: 'texas_holdem', id: active, mode: 'computer', opponent: null, your_turn: true}),
      match({game: 'texas_holdem', id: waiting, opponent: null, status: 'pending'}),
    ],
  });
  await render();
  const panel = section('jump-back-in-title');
  expect(link(panel, `/texas-holdem/table/${invite}`)).toHaveTextContent('ada invited you to play');
  expect(link(panel, `/texas-holdem/table/${active}`)).toHaveTextContent('Your moveAgainst the computerResume');
  expect(link(panel, `/texas-holdem/table/${waiting}`)).toHaveTextContent('Waiting for the first hand');
  expect(link(section('casino-games-heading'), `/texas-holdem/table/${invite}`)).toHaveTextContent('Invitation');
});

it('links a Chess invitation from both the board games and the return panel', async () => {
  mockIsAuthenticated = true;
  (getGamesHub as jest.Mock).mockResolvedValue({
    ...emptyHub,
    your_matches: [match({game: 'chess', id: 42, needs_response: true, status: 'pending'})],
  });
  await render();
  expect(link(section('board-games-heading'), '/chess/matches/42')).toHaveTextContent('Invitation');
  expect(link(section('jump-back-in-title'), '/chess/matches/42')).toHaveTextContent(
    'ChessInvitationada invited you to playAnswer',
  );
});

it('does not call a game the most played on a handful of games', async () => {
  (getGamesHub as jest.Mock).mockResolvedValue({...emptyHub, plays: {hex: {total: 12, week: 2}}});
  await render();
  expect(container).not.toHaveTextContent('Most played');
  expect(container).not.toHaveTextContent('games played');
});

it('starts a game against the computer in one click', async () => {
  await render();
  const panel = section('jump-back-in-title');
  const quickGame = panel.querySelector('button')!;
  expect(quickGame).toHaveTextContent('Play a quick gameCheckers against the computer. No account needed.');
  act(() => quickGame.click());
  expect(mockCreateMatch).toHaveBeenCalledTimes(1);
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('game_selected', {
    game: 'checkers',
    source: 'games_hub_quick_game',
  });
});

it('ranks the members the reward pool has paid the most, with first place marked without gold', async () => {
  (getGamesHub as jest.Mock).mockResolvedValue({
    ...emptyHub,
    latest_wins: [
      {amount: 100, created_date: ago(4 * MINUTE), game: 'dots_and_boxes', user: linus},
      {amount: 100, created_date: ago(3 * 60 * MINUTE), game: 'hex', user: ada},
      {amount: 100, created_date: ago(2 * DAY), game: 'battleship', user: ada},
      {amount: 100, created_date: ago(9 * DAY), game: 'hex', user: ada},
    ],
    top_earners: [
      {rank: 1, rewarded_wins: 14, total_earned: 1400, user: ada},
      {rank: 2, rewarded_wins: 1, total_earned: 100, user: linus},
    ],
  });
  await render();
  const earners = section('top-earners-title');
  const rows = Array.from(earners.querySelectorAll('ol li'));
  expect(rows).toHaveLength(2);
  expect(rows[0]).toHaveTextContent('ada14 rewarded wins1,400 TNB');
  expect(rows[0].querySelector('[aria-label="Place 1"] svg')).not.toBeNull();
  expect(rows[0].querySelector('img')).toHaveAttribute('src', 'https://example.com/ada.png');
  expect(link(rows[0], '/profile/7')).toHaveTextContent('ada');
  expect(rows[1]).toHaveTextContent('2linus1 rewarded win100 TNB');
  expect(rows[1].querySelector('[aria-label="Place 2"] svg')).toBeNull();
  // A member without a picture gets their initial
  expect(rows[1].querySelector('[data-initial="L"]')).not.toBeNull();
  const wins = Array.from(earners.querySelectorAll('ul li'), (win) => win.textContent);
  expect(wins).toEqual([
    'linuswon 100 TNB at Dots and Boxes4m',
    'adawon 100 TNB at Hex3h',
    'adawon 100 TNB at Shoal Survey2d',
  ]);
});

it('says so plainly when nobody has been paid or the rankings cannot be read', async () => {
  await render();
  expect(section('top-earners-title')).toHaveTextContent('Nobody has won a reward yet');
  expect(section('top-earners-title')).not.toHaveTextContent('Latest wins');
  act(() => root.unmount());
  root = createRoot(container);
  (getGamesHub as jest.Mock).mockRejectedValue(new Error('Offline'));
  await render();
  expect(section('top-earners-title')).toHaveTextContent('The rankings could not be loaded');
  expect(section('top-earners-title')).not.toHaveTextContent('Latest wins');
  // The rest of the page does not depend on them
  expect(hrefs(section('board-games-heading'))).toHaveLength(9);
  expect(hrefs(section('jump-back-in-title'))).toHaveLength(4);
});

it('promises a reward only once the fund says a win pays, and tells a guest what it takes', async () => {
  await render();
  const games = section('board-games-heading');
  expect(games).not.toHaveTextContent('TNB');
  act(() => root.unmount());
  root = createRoot(container);
  mockReward = 100;
  await render();
  expect(section('board-games-heading')).toHaveTextContent('Sign in to win 100 TNB a game');
  act(() => root.unmount());
  root = createRoot(container);
  mockIsAuthenticated = true;
  mockReward = 1250;
  await render();
  expect(section('board-games-heading')).toHaveTextContent('Beat the computer, win 1,250 TNB');
});

it('offers a way to every part of the page', async () => {
  await render();
  const jump = container.querySelector('nav[aria-label="Game actions and sections"]')!;
  expect(jump.querySelector('button')).toHaveTextContent('Invite a friend');
  expect(hrefs(jump)).toEqual([
    '#arcade-heading',
    '#daily-puzzle-heading',
    '#board-games-heading',
    '#casino-games-heading',
    '#rewards',
  ]);
  for (const href of hrefs(jump)) expect(container.querySelector(href!)).not.toBeNull();
});

it('discovers Hearthfront and resumes its current battle from both game hub entries', async () => {
  mockIsAuthenticated = true;
  (getGamesHub as jest.Mock).mockResolvedValue({
    ...emptyHub,
    your_matches: [
      match({
        game: 'hearthfront',
        id: 'fa47f641-4ec9-47b7-91ed-074694b98bbf',
        mode: 'computer',
        opponent: null,
        your_turn: true,
      }),
    ],
  });
  await render();
  expect(link(section('adventure-games-heading'), '/hearthfront#battle')).toHaveTextContent('Hearthfront');
  expect(link(section('adventure-games-heading'), '/hearthfront#battle')).toHaveTextContent('Resume');
  expect(link(section('jump-back-in-title'), '/hearthfront#battle')).toHaveTextContent('Your move');
});

it('offers Cometline free to everyone and says what its coins are worth', async () => {
  await render();
  const arcade = section('arcade-heading');
  const play = link(arcade, '/cometline/home');
  expect(play).toHaveAttribute('aria-label', 'Cometline, play now');
  expect(play).toHaveTextContent('Every coin you pick up is 1 TNB, up to 100 a day');
  expect(play).toHaveTextContent('Free to play · No account needed');
  expect(play).not.toHaveTextContent('flights');
  act(() => play.click());
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('game_selected', {game: 'cometline', source: 'games_hub'});
});

it('offers Startrail as a free solo puzzle with conditional daily rewards', async () => {
  await render();
  const puzzle = section('daily-puzzle-heading');
  const play = link(puzzle, '/startrail/home');
  expect(play).toHaveAttribute('aria-label', 'Startrail, play the daily puzzle');
  expect(play).toHaveTextContent('No account needed');
  expect(play).toHaveTextContent('Unlimited practice');
  expect(play).toHaveTextContent('earn TNB when rewards are available');
  expect(play).toHaveTextContent('Sign in to claim once per account per daily puzzle');
  expect(play).not.toHaveTextContent('100 TNB');
  expect(play.querySelector('img')).toHaveAttribute('src', 'startrail-thumbnail.webp');
  act(() => play.click());
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('game_selected', {game: 'startrail', source: 'games_hub'});
});

it('uses the funded reward amount for the daily puzzle without promising a payout', async () => {
  mockReward = 250;
  await render();
  expect(section('daily-puzzle-heading')).toHaveTextContent('earn 250 TNB when rewards are available');
});

it('includes Startrail in recent games so a visitor can return to their saved route', async () => {
  localStorage.setItem('tnb-recent-games', JSON.stringify([{at: Date.now(), game: 'startrail'}]));
  await render();
  expect(hrefs(section('jump-back-in-title'))[0]).toBe('/startrail/home');
});
