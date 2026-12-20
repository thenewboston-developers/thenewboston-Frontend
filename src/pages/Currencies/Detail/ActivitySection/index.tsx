import {ReactNode, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  mdiAlertCircleOutline,
  mdiCreation,
  mdiHandCoinOutline,
  mdiPulse,
  mdiSendOutline,
  mdiSwapHorizontal,
} from '@mdi/js';
import MdiIcon from '@mdi/react';

import {getCurrencyActivity} from 'api/currencyActivity';
import Avatar from 'components/Avatar';
import Skeleton from 'components/Skeleton';
import {POST_DETAIL_COMMENT_PARAM} from 'constants/paths';
import {CurrencyActivity, CurrencyActivityKind, CurrencyActivityUser, SFC} from 'types';
import {longDate} from 'utils/dates';
import {displayErrorToast} from 'utils/toasts';

import {groupActivityByDay, mergeActivity} from '../utils';

import * as S from './Styles';

export interface ActivitySectionProps {
  currencyId: number;
  // Changes when something may have happened with the currency while the page is open: the newest activity is then
  // read again, and what is on the page stays on display meanwhile
  refreshKey: number | string;
  ticker: string;
}

type ActivityFilter = CurrencyActivityKind | 'all';

type ActivityTone = 'buy' | 'mint' | 'sell' | 'transfer';

// What a row says about one thing that happened
interface RowContent {
  // The member who did it, whose picture leads the row
  actor: CurrencyActivityUser;
  icon: string;
  // Where the post or the comment that carried the coins can be read
  link?: {label: string; path: string};
  // What the member wrote with the coins
  message?: string | null;
  // Small print after the time
  notes: string[];
  title: ReactNode;
  tone: ActivityTone;
}

const EMPTY_MESSAGES: Record<ActivityFilter, {getText(ticker: string): string; title: string}> = {
  all: {
    getText: (ticker) => `Trades, transfers and newly minted ${ticker} will show up here.`,
    title: 'Nothing has happened yet',
  },
  mint: {
    getText: (ticker) => `New ${ticker} that its owner mints will show up here.`,
    title: 'No coins minted yet',
  },
  trade: {
    getText: (ticker) => `Every time ${ticker} is bought or sold, it will show up here.`,
    title: 'No trades yet',
  },
  transfer: {
    getText: (ticker) => `${ticker} that members send each other with a post, or tip on one, will show up here.`,
    title: 'No transfers yet',
  },
};

const FILTERS: {label: string; value: ActivityFilter}[] = [
  {label: 'All', value: 'all'},
  {label: 'Trades', value: 'trade'},
  {label: 'Transfers', value: 'transfer'},
  {label: 'Mints', value: 'mint'},
];

const SKELETON_ROW_COUNT = 5;

const formatTime = (timestamp: string): string =>
  new Date(timestamp).toLocaleTimeString(undefined, {hour: 'numeric', minute: '2-digit'});

/**
 * What happens with the currency, for everybody to see and newest first: who bought and sold it, who sent it to whom
 * with a post or as a tip, and the coins its owner minted. It is what tells a currency that is used from one that
 * only exists.
 */
const ActivitySection: SFC<ActivitySectionProps> = ({className, currencyId, refreshKey, ticker}) => {
  const [activity, setActivity] = useState<CurrencyActivity[]>([]);
  const [filter, setFilter] = useState<ActivityFilter>('all');
  const [hasFailed, setHasFailed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [kindCounts, setKindCounts] = useState<Record<CurrencyActivityKind, number> | null>(null);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  // Whether the list is being loaded where the member can see it, which a refresh then takes over as it is
  const isLoadingRef = useRef(true);
  const refreshKeyRef = useRef(refreshKey);
  const requestIdRef = useRef(0);
  const groups = useMemo(() => groupActivityByDay(activity), [activity]);

  const fetchFirstPage = useCallback(
    async (keepLoadedActivity: boolean) => {
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;

      try {
        const response = await getCurrencyActivity({
          currency: currencyId,
          kind: filter === 'all' ? undefined : filter,
        });
        if (requestIdRef.current !== requestId) return;

        setHasFailed(false);
        setKindCounts(response.kind_counts);
        setTotalCount(response.count);
        setActivity((current) => (keepLoadedActivity ? mergeActivity(current, response.results) : response.results));
      } catch (error) {
        if (requestIdRef.current !== requestId) return;
        // A refresh behind the scenes keeps what is already on the page, so only a visible load reports its failure
        if (!keepLoadedActivity) setHasFailed(true);
      } finally {
        if (requestIdRef.current === requestId) {
          isLoadingRef.current = false;
          setIsLoading(false);
          setIsLoadingMore(false);
        }
      }
    },
    [currencyId, filter],
  );

  const loadFirstPage = useCallback(() => {
    isLoadingRef.current = true;
    setActivity([]);
    setHasFailed(false);
    setIsLoading(true);
    setPage(1);
    setTotalCount(0);
    fetchFirstPage(false);
  }, [fetchFirstPage]);

  useEffect(() => {
    loadFirstPage();
  }, [loadFirstPage]);

  useEffect(() => {
    if (refreshKeyRef.current === refreshKey) return;
    refreshKeyRef.current = refreshKey;
    fetchFirstPage(!isLoadingRef.current);
  }, [fetchFirstPage, refreshKey]);

  const getContent = (item: CurrencyActivity): RowContent => {
    const {amount, comment_id, content, kind, post_id, price, price_currency, recipient, sender, side} = item;

    if (kind === 'mint' || !sender) {
      return {
        actor: recipient,
        icon: mdiCreation,
        notes: ['New coins'],
        title: <>{renderUser(recipient)} minted new coins</>,
        tone: 'mint',
      };
    }

    if (kind === 'trade') {
      // The member who accepted the offer of the other is the one who made the trade happen
      const isBuy = side !== 'sell';
      const notes: string[] = [];

      if (price !== null && price_currency) {
        notes.push(`${price.toLocaleString()} ${price_currency.ticker} each`);
        notes.push(`${(amount * price).toLocaleString()} ${price_currency.ticker} in all`);
      }

      return {
        actor: isBuy ? recipient : sender,
        icon: mdiSwapHorizontal,
        notes,
        title: isBuy ? (
          <>
            {renderUser(recipient)} bought from {renderUser(sender)}
          </>
        ) : (
          <>
            {renderUser(sender)} sold to {renderUser(recipient)}
          </>
        ),
        tone: isBuy ? 'buy' : 'sell',
      };
    }

    const isTip = comment_id !== null;
    let link: RowContent['link'];

    if (post_id !== null) {
      link = isTip
        ? {label: 'View the comment', path: `/posts/${post_id}?${POST_DETAIL_COMMENT_PARAM}=${comment_id}`}
        : {label: 'View the post', path: `/posts/${post_id}`};
    }

    return {
      actor: sender,
      icon: isTip ? mdiHandCoinOutline : mdiSendOutline,
      link,
      message: content,
      notes: [isTip ? 'Tip on a post' : 'Sent with a post'],
      title: (
        <>
          {renderUser(sender)} {isTip ? 'tipped' : 'sent coins to'} {renderUser(recipient)}
        </>
      ),
      tone: 'transfer',
    };
  };

  const getFilterCount = (value: ActivityFilter): number | null => {
    if (!kindCounts) return null;
    if (value === 'all') return Object.values(kindCounts).reduce((total, count) => total + count, 0);
    return kindCounts[value];
  };

  const handleFilterClick = (value: ActivityFilter) => {
    if (value !== filter) setFilter(value);
  };

  const handleShowMoreClick = async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setIsLoadingMore(true);

    try {
      const response = await getCurrencyActivity({
        currency: currencyId,
        kind: filter === 'all' ? undefined : filter,
        page: page + 1,
      });
      if (requestIdRef.current !== requestId) return;

      setKindCounts(response.kind_counts);
      setPage(page + 1);
      setTotalCount(response.count);
      // What happened since the list was loaded pushes older rows onto this page, where they would appear twice
      setActivity((current) => {
        const currentIds = new Set(current.map(({id}) => id));
        return [...current, ...response.results.filter(({id}) => !currentIds.has(id))];
      });
    } catch (error) {
      if (requestIdRef.current === requestId) displayErrorToast('Error loading more activity');
    } finally {
      if (requestIdRef.current === requestId) setIsLoadingMore(false);
    }
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <S.SkeletonList aria-busy="true" aria-label="Loading the activity">
          {Array.from({length: SKELETON_ROW_COUNT}, (_, index) => (
            <S.SkeletonRow key={index}>
              <Skeleton circle height={40} width={40} />
              <S.SkeletonLines>
                <Skeleton height={14} width="45%" />
                <Skeleton height={12} width="65%" />
              </S.SkeletonLines>
              <Skeleton height={16} width={72} />
            </S.SkeletonRow>
          ))}
        </S.SkeletonList>
      );
    }

    if (hasFailed) {
      return (
        <S.Empty role="alert">
          <S.EmptyIcon>
            <MdiIcon aria-hidden="true" path={mdiAlertCircleOutline} size="24px" />
          </S.EmptyIcon>
          <S.EmptyTitle>The activity could not be loaded</S.EmptyTitle>
          <S.EmptyText>Check your connection and try again.</S.EmptyText>
          <S.RetryButton onClick={loadFirstPage} type="button">
            Try again
          </S.RetryButton>
        </S.Empty>
      );
    }

    if (!activity.length) {
      const {getText, title} = EMPTY_MESSAGES[filter];

      return (
        <S.Empty>
          <S.EmptyIcon>
            <MdiIcon aria-hidden="true" path={mdiPulse} size="24px" />
          </S.EmptyIcon>
          <S.EmptyTitle>{title}</S.EmptyTitle>
          <S.EmptyText>{getText(ticker)}</S.EmptyText>
        </S.Empty>
      );
    }

    return (
      <>
        {groups.map((group) => (
          <S.Group key={group.label}>
            <S.GroupLabel>{group.label}</S.GroupLabel>
            <S.List>{group.items.map(renderRow)}</S.List>
          </S.Group>
        ))}
        <S.Footer>
          <S.Count>
            Showing {activity.length.toLocaleString()} of {Math.max(totalCount, activity.length).toLocaleString()}
          </S.Count>
          {activity.length < totalCount ? (
            <S.ShowMoreButton disabled={isLoadingMore} onClick={handleShowMoreClick} type="button">
              {isLoadingMore ? 'Loading...' : 'Show more'}
            </S.ShowMoreButton>
          ) : null}
        </S.Footer>
      </>
    );
  };

  const renderRow = (item: CurrencyActivity) => {
    const {amount, id, kind, timestamp} = item;
    const {actor, icon, link, message, notes, title, tone} = getContent(item);

    return (
      <S.Row key={id}>
        <S.AvatarLink aria-hidden="true" tabIndex={-1} to={`/profile/${actor.id}`}>
          <Avatar size="40px" src={actor.avatar_thumbnail || actor.avatar} />
          <S.KindBadge $tone={tone}>
            <MdiIcon aria-hidden="true" path={icon} size="12px" />
          </S.KindBadge>
        </S.AvatarLink>
        <S.Body>
          <S.Title>{title}</S.Title>
          {message ? <S.Message>{message}</S.Message> : null}
          <S.Meta>
            <S.MetaParts>
              <time dateTime={timestamp} title={longDate(timestamp)}>
                {formatTime(timestamp)}
              </time>
              {notes.map((note) => (
                <span key={note}>{note}</span>
              ))}
              {link ? (
                <span>
                  <S.MetaLink to={link.path}>{link.label}</S.MetaLink>
                </span>
              ) : null}
            </S.MetaParts>
          </S.Meta>
        </S.Body>
        <S.Amount>
          {kind === 'mint' ? '+' : ''}
          {amount.toLocaleString()}
          <S.AmountTicker>{ticker}</S.AmountTicker>
        </S.Amount>
      </S.Row>
    );
  };

  const renderUser = (user: CurrencyActivityUser) => (
    <S.UserLink to={`/profile/${user.id}`}>{user.username}</S.UserLink>
  );

  return (
    <S.Container aria-label={`${ticker} activity`} className={className}>
      <S.Header>
        <S.Filters aria-label="Kind of activity" role="group">
          {FILTERS.map(({label, value}) => {
            const count = getFilterCount(value);

            return (
              <S.Filter
                $active={filter === value}
                aria-pressed={filter === value}
                key={value}
                onClick={() => handleFilterClick(value)}
                type="button"
              >
                {label}
                {count !== null && <S.FilterCount>{count.toLocaleString()}</S.FilterCount>}
              </S.Filter>
            );
          })}
        </S.Filters>
        <S.Note>Public, newest first</S.Note>
      </S.Header>
      {renderContent()}
    </S.Container>
  );
};

export default ActivitySection;
