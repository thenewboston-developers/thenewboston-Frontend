import {act, type ComponentProps} from 'react';
import {createRoot} from 'react-dom/client';

import ShareResult from 'components/GameShare/ShareResult';

import GameResultPanel, {
  GameResultActions,
  type GameResultOutcome,
  getGameResultOutcome,
  getGameResultScore,
} from './index';
import {getPublicBoardPath} from './publicBoard';

jest.mock('components/GameShare/ShareResult', () => jest.fn(() => null));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

it.each([
  ['host', 'host', 'win'],
  ['guest', 'host', 'loss'],
  [null, 'host', 'draw'],
  ['host', null, 'complete'],
  [null, undefined, 'complete'],
  [0, 0, 'win'],
])('classifies winner %s for viewer %s as %s', (winner, viewer, outcome) => {
  expect(getGameResultOutcome(winner, viewer)).toBe(outcome);
});

it.each<GameResultOutcome>(['win', 'loss', 'draw', 'complete'])(
  'announces the %s result without changing the original title, reason, or actions',
  (outcome) => {
    const container = document.createElement('div');
    const onReplay = jest.fn();
    const root = createRoot(container);
    act(() =>
      root.render(
        <GameResultPanel description="All five shoals mapped" game="Shoal Survey" outcome={outcome} title="Alice wins">
          <p>20 TNB prize paid to Alice.</p>
          <GameResultActions>
            <button onClick={onReplay} type="button">
              Play again
            </button>
          </GameResultActions>
        </GameResultPanel>,
      ),
    );
    const heading = container.querySelector('h2')!;
    expect(container.querySelector('section')).toHaveAttribute('aria-labelledby', heading.id);
    expect(heading).toHaveTextContent('Alice wins');
    expect(container.querySelector('[role="status"]')).toHaveTextContent('All five shoals mapped');
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(container).toHaveTextContent('20 TNB prize paid to Alice.');
    expect(container.textContent?.includes('Victory')).toBe(outcome === 'win');
    act(() => container.querySelector('button')!.click());
    expect(onReplay).toHaveBeenCalledTimes(1);
    act(() => root.unmount());
  },
);

it('shows named scores and the declared winner, including a win with fewer points after resignation', () => {
  const container = document.createElement('div');
  const root = createRoot(container);
  act(() =>
    root.render(
      <GameResultPanel
        outcome="loss"
        scoreLabel="Boxes claimed"
        scores={[
          {label: 'You', value: 13},
          {label: 'Computer', value: 3, winner: true},
        ]}
        title="Computer wins the match"
      >
        <p>Match ended by resignation.</p>
      </GameResultPanel>,
    ),
  );
  const scoreboard = container.querySelector('[aria-label="Boxes claimed"]')!;
  expect(scoreboard).toHaveTextContent('You13ComputerWinner3');
  expect(scoreboard.querySelector('[aria-hidden="true"]')).toHaveTextContent('');
  expect(container).not.toHaveTextContent('Victory');
  act(() => root.unmount());
});

it('handles a scoreless draw without inventing a winner or an invalid score share', () => {
  const container = document.createElement('div');
  const root = createRoot(container);
  act(() =>
    root.render(
      <GameResultPanel
        outcome="draw"
        scores={[
          {label: 'Blue', value: 0},
          {label: 'Red', value: 0},
        ]}
        title="Draw"
      >
        <p>Stakes refunded.</p>
      </GameResultPanel>,
    ),
  );
  expect(container.querySelector('[aria-label="Final score"]')).toHaveTextContent('Blue0Red0');
  expect(container).not.toHaveTextContent('Winner');
  expect(container.querySelector('[style]')).toHaveStyle({width: '50%'});
  act(() => root.unmount());
});

it('shows a game’s own artwork in place of the default crest', () => {
  const container = document.createElement('div');
  const root = createRoot(container);
  act(() =>
    root.render(
      <GameResultPanel artwork={<svg aria-hidden="true" data-testid="naval-crest" />} outcome="win" title="Alice wins">
        <p>Fleet sunk.</p>
      </GameResultPanel>,
    ),
  );
  expect(container.querySelectorAll('svg')).toHaveLength(1);
  expect(container.querySelector('[data-testid="naval-crest"]')).not.toBeNull();
  act(() => root.unmount());
});

describe('sharing a completed board game', () => {
  const match = {id: 27, mode: 'human', status: 'finished'} as const;
  const render = (
    share: NonNullable<ComponentProps<typeof GameResultPanel>['share']>,
    outcome: GameResultOutcome = 'win',
  ) => {
    const root = createRoot(document.createElement('div'));
    act(() =>
      root.render(
        <GameResultPanel outcome={outcome} share={share} title="Alice beat Bob">
          <p>20 TNB prize paid to Alice.</p>
        </GameResultPanel>,
      ),
    );
    act(() => root.unmount());
  };

  it.each([
    ['backgammon', 'backgammon'],
    ['checkers', 'checkers'],
    ['chess', 'chess'],
    ['connect_five', 'connect-five'],
    ['dots_and_boxes', 'dots-and-boxes'],
    ['hex', 'hex'],
    ['mancala', 'mancala'],
    ['reversi', 'reversi'],
  ] as const)('links friends to a public %s board without copying any player or prize data', (game, slug) => {
    const status = game === 'connect_five' ? 'finished_timeout' : 'finished';
    render({detail: 'Time expired', game, match: {...match, status}});
    expect(jest.mocked(ShareResult).mock.calls[0][0]).toEqual({
      detail: 'Time expired',
      game,
      matchPath: `/${slug}/matches/27`,
      outcome: 'win',
    });
  });

  it.each([
    {game: 'battleship', match},
    {game: 'checkers', match: {...match, guest_mode: false, mode: 'computer', quick_play: true}},
    {game: 'connect_five', match: {...match, mode: 'computer', status: 'finished_connect5'}},
    {game: 'chess', match: {...match, guest_mode: true, mode: 'computer'}},
    {game: 'hex', match: {...match, guest_session_id: 'private-session', mode: 'computer'}},
  ] as const)('shares the outcome without linking to a private $game board', (share) => {
    render(share, 'loss');
    expect(jest.mocked(ShareResult).mock.calls[0][0]).toEqual({
      detail: share.match.mode === 'computer' ? 'vs. computer' : undefined,
      game: share.game,
      matchPath: undefined,
      outcome: 'loss',
    });
  });

  it.each(['active', 'between_games', 'cancelled', 'declined', 'expired', 'pending'])(
    'never offers a result while the match is %s',
    (status) => {
      render({game: 'backgammon', match: {...match, status}});
      expect(ShareResult).not.toHaveBeenCalled();
    },
  );

  it('does not offer a personal result to spectators or players of an abandoned game', () => {
    render({game: 'chess', match}, 'complete');
    render({game: 'battleship', match}, 'complete');
    expect(ShareResult).not.toHaveBeenCalled();
  });

  it('reports the player’s own score first, even for a loss or draw', () => {
    expect(getGameResultScore(5, 7, false)).toBe('5–7');
    expect(getGameResultScore(10, 4, true)).toBe('4–10');
    expect(getGameResultScore(0, 0, true)).toBe('0–0');
  });
});

it('resolves profile mode names and refuses unknown games or invalid match IDs', () => {
  expect(getPublicBoardPath('connect_five', {id: 3, mode: 'pvp'})).toBe('/connect-five/matches/3');
  expect(getPublicBoardPath('connect_five', {id: 3, mode: 'ai'})).toBeUndefined();
  expect(getPublicBoardPath('chess', {id: 3, mode: 'ai'})).toBe('/chess/matches/3');
  expect(getPublicBoardPath('unknown', {id: 3, mode: 'pvp'})).toBeUndefined();
  expect(getPublicBoardPath('chess', {id: -1, mode: 'pvp'})).toBeUndefined();
});
