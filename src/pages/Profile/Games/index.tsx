import {useSelector} from 'react-redux';
import {useParams} from 'react-router-dom';
import {mdiAlertCircleOutline, mdiGamepadVariantOutline} from '@mdi/js';

import Skeleton from 'components/Skeleton';
import {useIsAuthenticated, useScrollRestoration, useUser} from 'hooks';
import {getSelf} from 'selectors/state';
import {SFC} from 'types';

import TabMessage from '../TabMessage';
import TabToolbar from '../TabToolbar';
import useGaming from '../useGaming';

import BoardGames from './BoardGames';
import CasinoGames from './CasinoGames';
import {hasPlayed, matchesPlayed} from './catalog';
import PuzzleGames from './PuzzleGames';
import RecentMatches from './RecentMatches';
import * as S from './Styles';
import TribesRecord from './TribesRecord';

// What a member has played: their Tribes tournaments with the country they play for and where it stands, their
// record in each board game, the matches they finished last, and the casino games they have tried
const Games: SFC = ({className}) => {
  const {id} = useParams();
  const isAuthenticated = useIsAuthenticated();
  const self = useSelector(getSelf);
  const user = useUser(id);
  const userId = id ? parseInt(id, 10) : null;
  const {failed, gaming, onRetry} = useGaming(userId);
  const containerRef = useScrollRestoration<HTMLDivElement>(!!gaming);
  const isOwnProfile = !!userId && userId === self.id;
  const opponent = isAuthenticated && !isOwnProfile && user?.id === userId ? user : null;
  const username = user?.username || 'this member';

  const renderContent = () => {
    if (!gaming) {
      if (failed) {
        return (
          <TabMessage
            actionText="Try again"
            description="Check your connection and try again."
            icon={mdiAlertCircleOutline}
            isAlert
            onActionClick={onRetry}
            title="The games could not be loaded"
          />
        );
      }

      return (
        <S.Loading aria-busy="true" aria-label="Loading games">
          <Skeleton borderRadius={16} height={208} />
          <Skeleton borderRadius={16} height={156} />
        </S.Loading>
      );
    }

    if (!hasPlayed(gaming)) {
      if (isOwnProfile) {
        return (
          <TabMessage
            actionText="Browse games"
            description="The tournaments you enter and the matches you finish show up here."
            icon={mdiGamepadVariantOutline}
            title="You have not played any games yet"
            to="/games"
          />
        );
      }

      return (
        <TabMessage
          description="The tournaments they enter and the matches they finish show up here."
          icon={mdiGamepadVariantOutline}
          title={`${username} has not played any games yet`}
        />
      );
    }

    return (
      <>
        {gaming.tribes.tournaments.length ? (
          <S.Section aria-labelledby="profile-games-tribes">
            <S.SectionHead>
              <S.SectionTitle id="profile-games-tribes">Tribes</S.SectionTitle>
              <S.SectionNote>Country and standing in each tournament</S.SectionNote>
            </S.SectionHead>
            <TribesRecord tribes={gaming.tribes} userId={userId} />
          </S.Section>
        ) : null}
        {gaming.games.length ? (
          <S.Section aria-labelledby="profile-games-board">
            <S.SectionHead>
              <S.SectionTitle id="profile-games-board">Board games</S.SectionTitle>
              <S.SectionNote>Finished matches, against members and the computer</S.SectionNote>
            </S.SectionHead>
            <BoardGames games={gaming.games} opponent={opponent} />
          </S.Section>
        ) : null}
        {gaming.recent.length ? (
          <S.Section aria-labelledby="profile-games-recent">
            <S.SectionHead>
              <S.SectionTitle id="profile-games-recent">Recent matches</S.SectionTitle>
            </S.SectionHead>
            <RecentMatches canShare={isOwnProfile} matches={gaming.recent} />
          </S.Section>
        ) : null}
        {gaming.puzzles?.length ? (
          <S.Section aria-labelledby="profile-games-puzzles">
            <S.SectionHead>
              <S.SectionTitle id="profile-games-puzzles">Daily puzzles</S.SectionTitle>
              <S.SectionNote>Completed puzzles, eight-star days, and earned rewards</S.SectionNote>
            </S.SectionHead>
            <PuzzleGames puzzles={gaming.puzzles} />
          </S.Section>
        ) : null}
        {gaming.casino.length ? (
          <S.Section aria-labelledby="profile-games-casino">
            <S.SectionHead>
              <S.SectionTitle id="profile-games-casino">Casino</S.SectionTitle>
              <S.SectionNote>Rounds played. Stakes and winnings stay private.</S.SectionNote>
            </S.SectionHead>
            <CasinoGames games={gaming.casino} />
          </S.Section>
        ) : null}
      </>
    );
  };

  const renderSummary = () => {
    if (!gaming) return failed ? 'Games' : null;
    if (!hasPlayed(gaming)) return 'No games yet';

    const matches = matchesPlayed(gaming);
    const puzzles = (gaming.puzzles ?? []).reduce((sum, puzzle) => sum + puzzle.completed_days, 0);
    const tournaments = gaming.tribes.summary.entered;

    return (
      <>
        {matches > 0 || !puzzles ? (
          <>
            <strong>{matches.toLocaleString()}</strong> {matches === 1 ? 'match' : 'matches'} played
          </>
        ) : null}
        {puzzles ? (
          <>
            {matches > 0 ? ' · ' : ''}
            <strong>{puzzles.toLocaleString()}</strong> daily {puzzles === 1 ? 'puzzle' : 'puzzles'} completed
          </>
        ) : null}
        {tournaments ? (
          <>
            {' · '}
            <strong>{tournaments.toLocaleString()}</strong> Tribes {tournaments === 1 ? 'tournament' : 'tournaments'}
          </>
        ) : null}
      </>
    );
  };

  return (
    <S.Container className={className} ref={containerRef}>
      <TabToolbar summary={renderSummary()} />
      {renderContent()}
    </S.Container>
  );
};

export default Games;
