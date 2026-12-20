import {ReactNode} from 'react';
import {useSelector} from 'react-redux';
import {useParams} from 'react-router-dom';

import logo from 'assets/logo192.png';
import Skeleton from 'components/Skeleton';
import {getUserStats} from 'selectors/state';
import {SFC} from 'types';
import {analyticsTarget} from 'utils/analyticsAttributes';
import {formatNumber} from 'utils/numbers';

import * as S from './Styles';

const COMPACT_BALANCE_THRESHOLD = 1_000_000;

// Written out up to a million and rounded from there ("3.96M"), which fits the row on a phone
const formatBalance = (value: number): string => {
  if (value < COMPACT_BALANCE_THRESHOLD) return formatNumber(value);
  return new Intl.NumberFormat('en-US', {maximumFractionDigits: 2, notation: 'compact'}).format(value);
};

// The member in four numbers, each of which leads to what it counts. The row is as tall before the numbers arrive as
// after, so nothing under it moves
const Stats: SFC = ({className}) => {
  const {id} = useParams();
  const userStats = useSelector(getUserStats);
  const stats = id ? userStats[id] : undefined;

  const renderStat = (name: string, label: ReactNode, to: string, value: ReactNode, title?: string) => (
    <S.Stat {...analyticsTarget(`profile_stat_${name}`)} title={title} to={to}>
      <S.Value>{value ?? <Skeleton height={18} width={44} />}</S.Value>
      <S.Label>{label}</S.Label>
    </S.Stat>
  );

  const renderBalance = () => {
    if (stats?.default_wallet_balance === undefined) return null;

    return (
      <>
        <S.CurrencyLogo alt="" src={logo} />
        {formatBalance(stats.default_wallet_balance)}
      </>
    );
  };

  const renderCount = (count: number | undefined) => (count === undefined ? null : formatNumber(count));

  if (!id) return null;

  return (
    <S.Container aria-label="Profile figures" className={className}>
      {renderStat(
        'posts',
        stats?.posts_count === 1 ? 'Post' : 'Posts',
        `/profile/${id}`,
        renderCount(stats?.posts_count),
      )}
      {renderStat(
        'followers',
        stats?.followers_count === 1 ? 'Follower' : 'Followers',
        `/profile/${id}/followers`,
        renderCount(stats?.followers_count),
      )}
      {renderStat('following', 'Following', `/profile/${id}/following`, renderCount(stats?.following_count))}
      {renderStat(
        'balance',
        <>
          TNB<S.LabelRest> balance</S.LabelRest>
        </>,
        `/profile/${id}/coins`,
        renderBalance(),
        stats?.default_wallet_balance === undefined ? undefined : `${formatNumber(stats.default_wallet_balance)} TNB`,
      )}
    </S.Container>
  );
};

export default Stats;
