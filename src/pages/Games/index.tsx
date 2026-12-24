import {useState} from 'react';
import {Coins, Flame, Gamepad2, MonitorSmartphone, Trophy} from 'lucide-react';

import GameFund from 'components/GameFund';
import GameInvite from 'components/GameInvite';
import {useIsAuthenticated} from 'hooks';
import {SFC} from 'types';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';

import {getOpenGames, JumpRow} from './JumpBackIn/rows';
import Arcade from './Arcade';
import Billboard from './Billboard';
import {ADVENTURE_GAMES, ALL_GAMES, BOARD_GAMES, CASINO_GAMES, CatalogGame} from './catalog';
import DailyPuzzle from './DailyPuzzle';
import GameTile, {GameTileProps} from './GameTile';
import JumpBackIn from './JumpBackIn';
import Players from './Players';
import * as S from './Styles';
import useGamesHub from './useGamesHub';

// A count of plays only helps a visitor choose once it is large enough to mean something
const PLAYS_WORTH_SHOWING = 100;
// Fewer plays than this in a week says nothing about which game members prefer
const POPULAR_FROM = 3;

const Games: SFC = ({className}) => {
  const [reward, setReward] = useState<number | null>(null);
  const {failed, hub} = useGamesHub();
  const isAuthenticated = useIsAuthenticated();
  // The matches that wait for the visitor come first, so the first one found says the most about its game
  const open = new Map<string, JumpRow>();
  getOpenGames(hub).forEach((row) => open.set(row.game.id, open.get(row.game.id) ?? row));
  const playedThisWeek = (game: CatalogGame) => hub?.plays[game.id]?.week ?? 0;
  const [favorite] = [...BOARD_GAMES].sort((a, b) => playedThisWeek(b) - playedThisWeek(a));

  // The one thing worth saying over a game's cover, for this visitor
  const getBadge = (game: CatalogGame): GameTileProps['badge'] => {
    const badge = open.get(game.id)?.badge;
    if (badge) return badge.label === 'Their move' ? {label: 'In progress', tone: 'calm'} : badge;
    if (game.fact) return {label: game.fact, tone: 'calm'};
    if (game === favorite && playedThisWeek(game) >= POPULAR_FROM) {
      return {icon: <Flame aria-hidden="true" size={12} />, label: 'Most played', tone: 'calm'};
    }
    return undefined;
  };

  const getCasinoNote = (game: CatalogGame) => {
    if (game.playChips) return isAuthenticated ? 'No TNB required' : 'Try the computer as a guest';
    if (isAuthenticated) return 'Verifiable results';
    return game.puzzle ? 'Try a puzzle as a guest' : 'Sign in to play';
  };

  const getPlayedNote = (game: CatalogGame) => {
    const played = hub?.plays[game.id]?.total ?? 0;
    return played >= PLAYS_WORTH_SHOWING ? `${played.toLocaleString()} games played` : '1 or 2 players';
  };

  const renderReward = () => {
    if (reward === null) return null;
    return (
      <S.Reward>
        <Coins aria-hidden="true" size={15} />
        {isAuthenticated
          ? `Beat the computer, win ${reward.toLocaleString()} TNB`
          : `Sign in to win ${reward.toLocaleString()} TNB a game`}
      </S.Reward>
    );
  };

  return (
    <S.Container {...analyticsArea('games')} className={className}>
      <S.Content>
        <S.Header>
          <div>
            <S.Eyebrow>The thenewboston arcade</S.Eyebrow>
            <S.Title>Great games. Good company.</S.Title>
            <S.Intro>
              Play {ALL_GAMES.length} games right in your browser. Beat the computer, challenge a member, or build a
              country together.
            </S.Intro>
          </div>
          <S.Jump aria-label="Game actions and sections">
            <GameInvite />
            <S.JumpLink {...analyticsTarget('jump_arcade')} href="#arcade-heading">
              Arcade
            </S.JumpLink>
            <S.JumpLink {...analyticsTarget('jump_daily_puzzle')} href="#daily-puzzle-heading">
              Daily puzzle
            </S.JumpLink>
            <S.JumpLink {...analyticsTarget('jump_board_games')} href="#board-games-heading">
              Board games <span>{BOARD_GAMES.length}</span>
            </S.JumpLink>
            <S.JumpLink {...analyticsTarget('jump_casino')} href="#casino-games-heading">
              Casino <span>{CASINO_GAMES.length}</span>
            </S.JumpLink>
            <S.JumpLink {...analyticsTarget('jump_rewards')} href="#rewards">
              Rewards
            </S.JumpLink>
          </S.Jump>
        </S.Header>
        <S.Spotlight>
          <Billboard />
          <JumpBackIn hub={hub} />
        </S.Spotlight>
        <section aria-labelledby="adventure-games-heading">
          <S.SectionHeader>
            <div>
              <S.SectionTitle id="adventure-games-heading">
                Strategy &amp; adventures <S.Count>{ADVENTURE_GAMES.length} games</S.Count>
              </S.SectionTitle>
              <S.SectionDescription>Build something of your own, then take on the world together.</S.SectionDescription>
            </div>
          </S.SectionHeader>
          <S.GameGrid>
            {ADVENTURE_GAMES.map((game) => (
              <GameTile
                badge={getBadge(game)}
                game={game}
                key={game.id}
                resume={open.get(game.id)}
                terms="Free to start"
                termsNote={
                  game.id === 'hearthfront' ? 'Free starter deck · in-game coins' : 'Team strategy tournaments'
                }
              />
            ))}
          </S.GameGrid>
        </section>
        <Arcade plays={hub?.plays.cometline?.total ?? 0} />
        <DailyPuzzle rewardAmount={reward} />
        <section aria-labelledby="board-games-heading">
          <S.SectionHeader>
            <div>
              <S.SectionTitle id="board-games-heading">
                Board games <S.Count>{BOARD_GAMES.length} games</S.Count>
              </S.SectionTitle>
              <S.SectionDescription>Free to play. Take on the computer or challenge a member.</S.SectionDescription>
            </div>
            <S.RewardSlot aria-live="polite">{renderReward()}</S.RewardSlot>
          </S.SectionHeader>
          <S.GameGrid>
            {BOARD_GAMES.map((game) => (
              <GameTile
                badge={getBadge(game)}
                game={game}
                key={game.id}
                resume={open.get(game.id)}
                terms="Free to play"
                termsNote={getPlayedNote(game)}
              />
            ))}
          </S.GameGrid>
        </section>
        <S.Rewards id="rewards">
          <GameFund onRewardChange={setReward} />
          <Players failed={failed} hub={hub} />
        </S.Rewards>
        <section aria-labelledby="casino-games-heading">
          <S.SectionHeader>
            <div>
              <S.SectionTitle id="casino-games-heading">
                Casino <S.Count>{CASINO_GAMES.length} games</S.Count>
              </S.SectionTitle>
              <S.SectionDescription>
                Texas Hold&apos;em uses free chips. Every accepted TNB wager has its payout covered.
              </S.SectionDescription>
            </div>
          </S.SectionHeader>
          <S.GameGrid>
            {CASINO_GAMES.map((game) => (
              <GameTile
                badge={getBadge(game)}
                game={game}
                key={game.id}
                resume={open.get(game.id)}
                terms={game.playChips ? 'Free chips' : 'TNB wagers'}
                termsNote={getCasinoNote(game)}
              />
            ))}
          </S.GameGrid>
        </section>
        <S.About aria-label="The games experience">
          <S.AboutItem>
            <MonitorSmartphone aria-hidden="true" size={22} />
            <div>
              <S.AboutTitle>No downloads. Just play.</S.AboutTitle>
              <S.AboutText>Every game runs in your browser, on a phone or a desktop.</S.AboutText>
            </div>
          </S.AboutItem>
          <S.AboutItem>
            <Gamepad2 aria-hidden="true" size={22} />
            <div>
              <S.AboutTitle>Try it. Love it. Play again.</S.AboutTitle>
              <S.AboutText>Play the computer with no account required.</S.AboutText>
            </div>
          </S.AboutItem>
          <S.AboutItem>
            <Trophy aria-hidden="true" size={22} />
            <div>
              <S.AboutTitle>Make your wins count.</S.AboutTitle>
              <S.AboutText>Create an account to earn funded rewards and challenge friends.</S.AboutText>
            </div>
          </S.AboutItem>
        </S.About>
      </S.Content>
    </S.Container>
  );
};

export default Games;
