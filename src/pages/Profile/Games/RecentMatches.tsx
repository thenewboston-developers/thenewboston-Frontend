import {mdiRobotOutline} from '@mdi/js';
import MdiIcon from '@mdi/react';

import Avatar from 'components/Avatar';
import {getPublicBoardPath} from 'components/GameResultPanel/publicBoard';
import ShareResult from 'components/GameShare/ShareResult';
import {GamingMatch, SFC} from 'types';
import {getTimeAgo, longDate} from 'utils/dates';

import {gameInfo} from './catalog';
import * as S from './Styles';

export interface RecentMatchesProps {
  canShare: boolean;
  matches: GamingMatch[];
}

const OUTCOME = {drawn: 'draw', lost: 'loss', won: 'win'} as const;
const RESULT_TEXT = {drawn: 'Draw', lost: 'Lost', won: 'Won'};

// The matches the member finished last: how each ended, in which game and against whom
const RecentMatches: SFC<RecentMatchesProps> = ({canShare, className, matches}) => {
  const renderOpponent = (match: GamingMatch) => {
    if (!match.opponent) {
      return (
        <S.Opponent>
          vs
          <MdiIcon aria-hidden="true" path={mdiRobotOutline} size="18px" />
          Computer
        </S.Opponent>
      );
    }

    return (
      <S.Opponent>
        vs
        <S.OpponentLink to={`/profile/${match.opponent.id}`}>
          <Avatar size="20px" src={match.opponent.avatar} />
          {match.opponent.username}
        </S.OpponentLink>
      </S.Opponent>
    );
  };

  return (
    <S.Card className={className}>
      <S.Matches>
        {matches.map((match) => (
          <S.Match $canShare={canShare} key={`${match.game}-${match.id}`}>
            <S.Result $result={match.result}>{RESULT_TEXT[match.result]}</S.Result>
            <S.MatchGame>{gameInfo(match.game).name}</S.MatchGame>
            {renderOpponent(match)}
            <S.MatchTime dateTime={match.finished_at} title={longDate(match.finished_at)}>
              {getTimeAgo(match.finished_at)}
            </S.MatchTime>
            {canShare && (
              <S.Share>
                <ShareResult
                  compact
                  detail={match.opponent ? undefined : 'vs. computer'}
                  game={match.game}
                  matchPath={getPublicBoardPath(match.game, match)}
                  outcome={OUTCOME[match.result]}
                />
              </S.Share>
            )}
          </S.Match>
        ))}
      </S.Matches>
    </S.Card>
  );
};

export default RecentMatches;
