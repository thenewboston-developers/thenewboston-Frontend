import {useParams} from 'react-router-dom';
import {mdiChevronRight, mdiGamepadVariantOutline, mdiTrophy} from '@mdi/js';
import MdiIcon from '@mdi/react';

import Skeleton from 'components/Skeleton';
import Flag from 'pages/Tribes/components/Flag';
import {SFC, UserGaming} from 'types';

import {countOf, currentTournament, hasPlayed, matchesPlayed, standingText} from '../../Games/catalog';
import useGaming from '../../useGaming';

import * as S from './Styles';

// The line under a member's name that says what they play: the country they are playing for in Tribes right now and
// where it stands, or else how much they have played. It leads to the Games tab, and keeps its height whatever it
// says, so the tabs under it never move.
const GamingStrip: SFC = ({className}) => {
  const {id} = useParams();
  const userId = id ? parseInt(id, 10) : null;
  const {failed, gaming} = useGaming(userId);

  const renderCounts = (record: UserGaming) => {
    const matches = matchesPlayed(record);
    const puzzles = (record.puzzles ?? []).reduce((sum, puzzle) => sum + puzzle.completed_days, 0);
    const tournaments = record.tribes.summary.entered;
    const parts = [];
    if (tournaments) parts.push(countOf(tournaments, 'tournament'));
    if (matches) parts.push(countOf(matches, 'match', 'matches'));
    if (puzzles) parts.push(countOf(puzzles, 'daily puzzle'));
    if (!parts.length) parts.push(countOf(record.casino.length, 'casino game'));
    return parts.join(' · ');
  };

  const renderPlaying = (record: UserGaming) => {
    const tournament = currentTournament(record.tribes.tournaments);

    if (!tournament?.country) {
      return (
        <S.Solo>
          <S.Mark>
            <MdiIcon aria-hidden="true" path={mdiGamepadVariantOutline} size="20px" />
          </S.Mark>
          <S.Lead>
            <strong>{renderCounts(record)}</strong> played
          </S.Lead>
        </S.Solo>
      );
    }

    const {country, standing} = tournament;

    return (
      <S.Line>
        <S.Mark>
          <Flag code={country.country_code} decorative name={country.name} size={30} />
        </S.Mark>
        <S.Lead>
          {tournament.status === 'active' ? 'Playing for ' : 'Joined '}
          <strong>{country.name}</strong>
        </S.Lead>
        <S.Rest>
          <S.Where>
            in <strong>{tournament.title}</strong>
          </S.Where>
          {standing ? (
            <S.Place $isFirst={standing.rank === 1}>
              {standing.rank === 1 ? <MdiIcon aria-hidden="true" path={mdiTrophy} size="14px" /> : null}
              {standingText(standing)}
            </S.Place>
          ) : null}
        </S.Rest>
      </S.Line>
    );
  };

  if (!userId) return null;

  if (!gaming) {
    return (
      <S.Placeholder aria-busy={!failed} className={className}>
        {failed ? 'Games are not available right now' : <Skeleton height={16} width={220} />}
      </S.Placeholder>
    );
  }

  if (!hasPlayed(gaming)) {
    return (
      <S.Placeholder className={className}>
        <MdiIcon aria-hidden="true" path={mdiGamepadVariantOutline} size="20px" />
        No games played yet
      </S.Placeholder>
    );
  }

  return (
    <S.Container className={className} to={`/profile/${userId}/games`}>
      {renderPlaying(gaming)}
      <S.More>
        <span>{currentTournament(gaming.tribes.tournaments)?.country ? renderCounts(gaming) : 'See games'}</span>
        <MdiIcon aria-hidden="true" path={mdiChevronRight} size="18px" />
      </S.More>
    </S.Container>
  );
};

export default GamingStrip;
