import {Trophy} from 'lucide-react';

import Avatar from 'components/Avatar';
import {SFC} from 'types';
import {GamesHub} from 'types/gamesHub';
import {analyticsArea} from 'utils/analyticsAttributes';
import {getTimeAgo} from 'utils/dates';

import {findGame} from '../catalog';

import * as S from './Styles';

export interface PlayersProps {
  failed: boolean;
  hub: GamesHub | null;
}

// The rows are counted before the answer arrives, so the panel keeps its height
const EARNERS = 5;
const WINS = 3;

/** "4m", "3h", "2d": short enough to leave the line to the win itself. */
const getShortTimeAgo = (date: string): string => {
  const minutes = Math.floor((Date.now() - Date.parse(date)) / 60000);
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h`;
  return `${Math.floor(minutes / 1440)}d`;
};

const Players: SFC<PlayersProps> = ({className, failed, hub}) => {
  const renderEarners = () => {
    if (!hub) {
      if (failed) return <S.Empty>The rankings could not be loaded. They will be back shortly.</S.Empty>;
      return (
        <S.Earners aria-hidden="true" as="div">
          {Array.from({length: EARNERS}, (_, index) => (
            <S.EarnerPlaceholder key={index} />
          ))}
        </S.Earners>
      );
    }
    if (!hub.top_earners.length) {
      return <S.Empty>Nobody has won a reward yet. Beat the computer and take first place.</S.Empty>;
    }
    return (
      <S.Earners>
        {hub.top_earners.slice(0, EARNERS).map(({rank, rewarded_wins: wins, total_earned: total, user}) => (
          <S.Earner key={user.id}>
            {/* First place is green with a trophy: gold would read as a warning */}
            <S.Rank $first={rank === 1} aria-label={`Place ${rank}`}>
              {rank === 1 ? <Trophy aria-hidden="true" size={14} strokeWidth={2.5} /> : rank}
            </S.Rank>
            <S.Member to={`/profile/${user.id}`}>
              <Avatar fallbackName={user.username} loading="lazy" size="36px" src={user.avatar} />
              <S.MemberText>
                <S.Username>{user.username}</S.Username>
                <S.EarnerNote>
                  {wins.toLocaleString()} rewarded {wins === 1 ? 'win' : 'wins'}
                </S.EarnerNote>
              </S.MemberText>
            </S.Member>
            <S.Total>
              {total.toLocaleString()} <span>TNB</span>
            </S.Total>
          </S.Earner>
        ))}
      </S.Earners>
    );
  };

  const renderWins = () => {
    if (!hub) return Array.from({length: WINS}, (_, index) => <S.WinPlaceholder aria-hidden="true" key={index} />);
    return hub.latest_wins.slice(0, WINS).map((win) => (
      <S.Win key={`${win.user.id}:${win.created_date}`}>
        <Avatar fallbackName={win.user.username} loading="lazy" size="22px" src={win.user.avatar} />
        <S.WinName>{win.user.username}</S.WinName>
        <S.WinText>
          won {win.amount.toLocaleString()} TNB at {findGame(win.game)?.name ?? 'a board game'}
        </S.WinText>
        <S.WinTime dateTime={win.created_date} title={getTimeAgo(win.created_date)}>
          {getShortTimeAgo(win.created_date)}
        </S.WinTime>
      </S.Win>
    ));
  };

  return (
    <S.Panel {...analyticsArea('games_top_earners')} aria-labelledby="top-earners-title" className={className}>
      <S.Eyebrow>Paid from the reward pool</S.Eyebrow>
      <S.Title id="top-earners-title">Top earners</S.Title>
      {renderEarners()}
      {(hub ? !!hub.latest_wins.length : !failed) && (
        <S.Latest>
          <S.LatestTitle id="latest-wins-title">Latest wins</S.LatestTitle>
          <S.LatestList aria-labelledby="latest-wins-title">{renderWins()}</S.LatestList>
        </S.Latest>
      )}
    </S.Panel>
  );
};

export default Players;
