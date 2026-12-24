import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, Route, Routes} from 'react-router-dom';

import {getUserGaming} from 'api/gaming';
import {colors} from 'styles';
import {UserGaming} from 'types';

import GamingStrip from '../Layout/GamingStrip';
import {clearGamingCache} from '../useGaming';

import Games from './index';

jest.mock('api/gaming', () => ({getUserGaming: jest.fn()}));
let mockSelfId: number | null = null;
jest.mock('hooks', () => ({
  useIsAuthenticated: () => !!mockSelfId,
  useScrollRestoration: () => ({current: null}),
  useUser: (id: string) => ({id: Number(id), username: 'ada'}),
}));
jest.mock('react-redux', () => ({
  useSelector: (selector: (state: unknown) => unknown) => selector({self: {id: mockSelfId}}),
}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

const EMPTY: UserGaming = {
  casino: [],
  games: [],
  recent: [],
  tribes: {summary: {awards: 0, best: null, entered: 0, finished: 0}, tournaments: []},
};

const makeTournament = (id: number, title: string, tournament: object = {}) => ({
  awards: [],
  country: null,
  cover_image: null,
  ends_at: '2026-12-14T12:00:00Z',
  id,
  standing: null,
  starts_at: '2026-12-07T12:00:00Z',
  status: 'active',
  title,
  ...tournament,
});
const makeCountry = (name: string, code: string, isLeader = false) => ({
  citizens: 3,
  country_code: code,
  emblem_image: null,
  id: 1,
  is_leader: isLeader,
  name,
});

const RECORD = {
  casino: [{game: 'slots', last_played_at: null, rounds: 42}],
  games: [
    {
      drawn: 0,
      earned: 200,
      game: 'connect_five',
      last_played_at: null,
      lost: 8,
      played: 19,
      rating: 1584,
      rating_rank: 2,
      won: 11,
    },
    {
      drawn: 1,
      earned: 0,
      game: 'mancala',
      last_played_at: null,
      lost: 0,
      played: 2,
      rating: null,
      rating_rank: null,
      won: 1,
    },
  ],
  recent: [
    {
      finished_at: '2026-12-10T10:00:00Z',
      game: 'connect_five',
      id: 31,
      mode: 'pvp',
      opponent: {avatar: null, id: 2, username: 'boris'},
      result: 'lost',
    },
    {finished_at: '2026-12-08T10:00:00Z', game: 'mancala', id: 4, mode: 'ai', opponent: null, result: 'won'},
    {
      finished_at: '2026-12-07T10:00:00Z',
      game: 'mancala',
      id: 3,
      mode: 'pvp',
      opponent: {avatar: null, id: 7, username: 'gus'},
      result: 'drawn',
    },
  ],
  tribes: {
    summary: {awards: 2, best: {rank: 1, tied: false}, entered: 3, finished: 1},
    tournaments: [
      makeTournament(4, 'Winter Classic', {country: makeCountry('Germany', 'DE'), status: 'upcoming'}),
      makeTournament(3, 'Worlds Collide', {
        country: makeCountry('United States', 'US', true),
        standing: {countries: 4, rank: 2, score: 5, tied: true},
      }),
      makeTournament(1, 'Autumn Cup', {
        awards: ['gatherer', 'trader'],
        country: makeCountry('Germany', 'DE'),
        standing: {countries: 4, rank: 1, score: 12, tied: false},
        status: 'finished',
      }),
    ],
  },
} as unknown as UserGaming;

const button = (label: string) =>
  Array.from(container.querySelectorAll('button')).find((element) => element.textContent === label)!;
const click = async (element: Element) => {
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
  });
};
const headings = () => Array.from(container.querySelectorAll('h2')).map((heading) => heading.textContent);
const link = (text: string) =>
  Array.from(container.querySelectorAll('a')).find((element) => element.textContent === text)!;
const render = async (address = '/profile/1/games') => {
  await act(async () =>
    root.render(
      <MemoryRouter initialEntries={[address]}>
        <Routes>
          <Route
            element={
              <>
                <GamingStrip />
                <Games />
              </>
            }
            path="/profile/:id/games"
          />
        </Routes>
      </MemoryRouter>,
    ),
  );
};
const section = (id: string) => container.querySelector(`[aria-labelledby="${id}"]`)!;
const strip = () => container.firstElementChild!;
const text = (element: Element) => element.textContent!.replace(/\s+/g, ' ').trim();
beforeEach(() => {
  clearGamingCache();
  jest.clearAllMocks();
  mockSelfId = 9;
  (getUserGaming as jest.Mock).mockResolvedValue(RECORD);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

describe('the Games tab of a profile', () => {
  test('one request serves the line under the name and the tab', async () => {
    await render();

    expect(getUserGaming).toHaveBeenCalledTimes(1);
    expect(getUserGaming).toHaveBeenCalledWith(1);
    expect(headings()).toEqual(['Tribes', 'Board games', 'Recent matches', 'Casino']);
    expect(text(container.querySelector('[aria-live="polite"]')!)).toBe('21 matches played · 3 Tribes tournaments');
  });

  test('Tribes shows the tournaments, the country played for in each and where it stands', async () => {
    await render();
    const tribes = section('profile-games-tribes');

    expect(Array.from(tribes.querySelectorAll('dl > div')).map(text)).toEqual([
      'Tournaments3',
      'Best finish1st',
      'Awards2',
    ]);
    expect(Array.from(tribes.querySelectorAll('a')).map((row) => [row.getAttribute('href'), text(row)])).toEqual([
      ['/tribes/tournaments/4/home', expect.stringMatching(/^Winter ClassicUpcomingJoined Germany.*Starts /)],
      [
        '/tribes/tournaments/3/home',
        expect.stringMatching(/^Worlds CollideLivePlaying for United States as its leader.*Tied 2nd of 4Standing now$/),
      ],
      [
        '/tribes/tournaments/1/home',
        expect.stringMatching(/^Autumn CupFinishedPlayed for Germany.*Top gathererTop trader1st of 4Final standing$/),
      ],
    ]);
  });

  test('a tournament the member has no country in yet says so', async () => {
    (getUserGaming as jest.Mock).mockResolvedValue({
      ...RECORD,
      tribes: {...RECORD.tribes, tournaments: [makeTournament(8, 'Spring Open', {status: 'upcoming'})]},
    });
    await render();

    expect(text(section('profile-games-tribes').querySelector('a')!)).toMatch(/^Spring OpenUpcomingNo country yet/);
  });

  test('each board game shows its record, and the rating only where the game is rated', async () => {
    await render();
    const cards = Array.from(section('profile-games-board').querySelectorAll('li'));

    expect(cards[0]).toHaveTextContent('19 matches');
    expect(cards[0]).toHaveTextContent('58% win rate');
    expect(cards[1]).toHaveTextContent('2 matches');
    expect(cards[1]).toHaveTextContent('50% win rate');
    expect(text(cards[0])).toContain('Rating 1,584, 2nd of all players');
    expect(text(cards[0])).toContain('Earned 200 TNB');
    expect(text(cards[1])).not.toContain('Rating');
    expect(text(cards[1])).not.toContain('Earned');
    expect(link('Connect Five').getAttribute('href')).toBe('/connect-five/home');
  });

  test('lets a member share their own recent results', async () => {
    mockSelfId = 1;
    await render();
    expect(section('profile-games-recent').querySelectorAll('button[aria-label="Share result"]')).toHaveLength(3);
  });

  test('challenge links open the right player setup and leave the ordinary game links alone', async () => {
    (getUserGaming as jest.Mock).mockResolvedValue({
      ...RECORD,
      games: [
        'backgammon',
        'battleship',
        'checkers',
        'chess',
        'connect_five',
        'dots_and_boxes',
        'hex',
        'mancala',
        'reversi',
        'go_fish',
        'slots',
      ].map((game) => ({...RECORD.games[0], game})),
    });
    await render('/profile/12/games');
    const challenges = Array.from(container.querySelectorAll('a[aria-label^="Challenge "]'));
    expect(challenges.map((action) => [action.getAttribute('aria-label'), action.getAttribute('href')])).toEqual([
      ['Challenge ada to Backgammon', '/backgammon/home?opponent=12'],
      ['Challenge ada to Shoal Survey', '/shoal-survey/home?opponent=12'],
      ['Challenge ada to Checkers', '/checkers/home?opponent=12'],
      ['Challenge ada to Chess', '/chess/home?opponent=12'],
      ['Challenge ada to Connect Five', '/connect-five/home?opponent=12'],
      ['Challenge ada to Dots and Boxes', '/dots-and-boxes/home?opponent=12'],
      ['Challenge ada to Hex', '/hex/home?opponent=12'],
      ['Challenge ada to Mancala', '/mancala/home?opponent=12'],
      ['Challenge ada to Reversi', '/reversi/home?opponent=12'],
    ]);
    expect(link('Shoal Survey').getAttribute('href')).toBe('/shoal-survey/home');
    expect(challenges[0]).toHaveStyle({minHeight: '44px'});
    expect(challenges[0]).toHaveAccessibleName('Challenge ada to Backgammon');
    expect(section('profile-games-board')).toHaveTextContent('Go fish');
  });

  test.each([null, 1])('does not offer challenges to guests or yourself (viewer %s)', async (viewer) => {
    mockSelfId = viewer;
    await render();
    expect(container).not.toHaveTextContent('Challenge');
    expect(link('Connect Five')).toHaveAttribute('href', '/connect-five/home');
  });

  test.each([
    ['dots_and_boxes', 'Dots and Boxes', 1, 0, 15, '6%'],
    ['battleship', 'Shoal Survey', 1, 0, 16, '6%'],
    ['chess', 'Chess', 1, 2, 1, '25%'],
    ['checkers', 'Checkers', 0, 0, 1, '0%'],
    ['mancala', 'Mancala', 0, 2, 0, '0%'],
    ['hex', 'Hex', 3, 0, 0, '100%'],
  ] as const)(
    '%s shows exact counts in text and sizes the bar from unrounded results',
    async (game, name, won, drawn, lost, rate) => {
      (getUserGaming as jest.Mock).mockResolvedValue({
        ...EMPTY,
        games: [{...RECORD.games[1], drawn, game, lost, played: won + drawn + lost, won}],
      });
      await render();

      const card = link(name).closest('li')!;
      expect(card).toHaveTextContent(`${rate} win rate`);
      const bar = card.querySelector('[aria-hidden="true"]')!;
      expect(Array.from(bar.children, (part) => (part as HTMLElement).style.flexGrow)).toEqual(
        [won, drawn, lost].map(String),
      );
      expect(bar.lastElementChild).toHaveStyle({backgroundColor: colors.borderSubtle});
      const labels = Array.from(card.querySelectorAll('span')).filter((label) =>
        / (won|drawn|lost)$/.test(text(label)),
      );
      expect(labels.map(text)).toEqual([`${won} won`, `${drawn} drawn`, `${lost} lost`]);
      labels.forEach((label) => {
        expect(label).toBeVisible();
        expect(label.closest('[aria-hidden="true"]')).toBeNull();
      });
    },
  );

  test('recent matches name the result, the game and the opponent', async () => {
    await render();
    const matches = Array.from(section('profile-games-recent').querySelectorAll('li'));

    expect(section('profile-games-recent').querySelector('button[aria-label="Share result"]')).toBeNull();
    expect(matches.map((match) => text(match).replace(/\d+ \w+ ago$|Just now$/, ''))).toEqual([
      'LostConnect Fivevsboris',
      'WonMancalavsComputer',
      'DrawMancalavsgus',
    ]);
    expect(link('boris').getAttribute('href')).toBe('/profile/2');
  });

  test('the casino tells the rounds played and nothing of the money', async () => {
    await render();

    expect(text(section('profile-games-casino'))).toBe(
      'CasinoRounds played. Stakes and winnings stay private.Slots42 rounds',
    );
  });

  test('daily puzzles show completed days and earned coins without a match or challenge record', async () => {
    (getUserGaming as jest.Mock).mockResolvedValue({
      ...EMPTY,
      puzzles: [{completed_days: 3, earned: 200, game: 'startrail', last_played_at: null, perfect_days: 2}],
    });
    await render();

    expect(headings()).toEqual(['Daily puzzles']);
    expect(section('profile-games-puzzles')).toHaveTextContent('3 daily puzzles completed');
    expect(section('profile-games-puzzles')).toHaveTextContent('2 eight-star days');
    expect(section('profile-games-puzzles')).toHaveTextContent('Earned 200 TNB');
    expect(link('Startrail')).toHaveAttribute('href', '/startrail/home');
    expect(section('profile-games-puzzles').querySelector('[aria-label^="Challenge"]')).toBeNull();
    expect(strip()).toHaveTextContent('3 daily puzzles played');
    expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent('3 daily puzzles completed');
    expect(container).not.toHaveTextContent('0 matches played');
  });

  test('a member who has played nothing gets a plain note', async () => {
    (getUserGaming as jest.Mock).mockResolvedValue(EMPTY);
    await render();

    expect(headings()).toEqual([]);
    expect(container.textContent).toContain('ada has not played any games yet');
    expect(container.querySelector('a[href="/games"]')).toBeNull();
  });

  test('your own empty tab leads to the games', async () => {
    mockSelfId = 1;
    (getUserGaming as jest.Mock).mockResolvedValue(EMPTY);
    await render();

    expect(container.textContent).toContain('You have not played any games yet');
    expect(link('Browse games').getAttribute('href')).toBe('/games');
  });

  test('a record that cannot be read offers another try', async () => {
    (getUserGaming as jest.Mock).mockRejectedValueOnce(new Error('offline'));
    await render();

    expect(container.textContent).toContain('The games could not be loaded');
    expect(text(strip())).toBe('Games are not available right now');

    await click(button('Try again'));

    expect(getUserGaming).toHaveBeenCalledTimes(2);
    expect(headings()).toEqual(['Tribes', 'Board games', 'Recent matches', 'Casino']);
  });

  test('a profile that is opened again shows what it last showed, without asking twice', async () => {
    await render();
    await act(async () => root.unmount());
    root = createRoot(container);
    (getUserGaming as jest.Mock).mockReturnValue(new Promise(() => {}));
    await render();

    expect(getUserGaming).toHaveBeenCalledTimes(1);
    expect(headings()).toEqual(['Tribes', 'Board games', 'Recent matches', 'Casino']);
  });
});

describe('the line under the name of a profile', () => {
  test('it says who the member is playing for and where the country stands, and leads to the tab', async () => {
    await render();

    expect(strip().getAttribute('href')).toBe('/profile/1/games');
    expect(text(strip())).toBe('Playing for United Statesin Worlds CollideTied 2nd of 43 tournaments · 21 matches');
  });

  test('before the tournament starts it names the country that was joined', async () => {
    (getUserGaming as jest.Mock).mockResolvedValue({
      ...RECORD,
      tribes: {...RECORD.tribes, tournaments: [RECORD.tribes.tournaments[0]]},
    });
    await render();

    expect(text(strip())).toMatch(/^Joined Germanyin Winter Classic/);
  });

  test('with no tournament in play it counts what was played', async () => {
    (getUserGaming as jest.Mock).mockResolvedValue({
      ...RECORD,
      tribes: {...RECORD.tribes, tournaments: [RECORD.tribes.tournaments[2]]},
    });
    await render();

    expect(text(strip())).toBe('3 tournaments · 21 matches playedSee games');
  });

  test('it waits in place while the record loads, and says when there is nothing to show', async () => {
    let resolve: (gaming: UserGaming) => void = () => {};
    (getUserGaming as jest.Mock).mockReturnValue(
      new Promise<UserGaming>((done) => {
        resolve = done;
      }),
    );
    await render();

    expect(strip().getAttribute('aria-busy')).toBe('true');

    await act(async () => resolve(EMPTY));

    expect(text(strip())).toBe('No games played yet');
    expect(strip().tagName).toBe('DIV');
  });
});
