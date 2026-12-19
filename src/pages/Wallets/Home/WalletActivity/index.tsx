import {ReactNode, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  mdiAlertCircleOutline,
  mdiArrowBottomLeft,
  mdiArrowDownCircleOutline,
  mdiArrowTopRight,
  mdiArrowUpCircleOutline,
  mdiCreation,
  mdiSwapHorizontal,
} from '@mdi/js';
import MdiIcon from '@mdi/react';

import {getWalletActivity} from 'api/walletActivity';
import Avatar from 'components/Avatar';
import Skeleton from 'components/Skeleton';
import Tab from 'components/Tab';
import Tabs from 'components/Tabs';
import {POST_DETAIL_COMMENT_PARAM} from 'constants/paths';
import {SFC, Wallet, WalletActivity as TWalletActivity, WalletActivityDirection} from 'types';
import {getMessagesPath} from 'utils/directMessages';
import {displayErrorToast} from 'utils/toasts';

import {groupActivityByDay, mergeActivity} from '../utils';

import * as S from './Styles';

export interface WalletActivityProps {
  // Changes when coins were just sent from this page, which the list then picks up
  refreshKey: number;
  wallet: Wallet;
}

type DirectionFilter = WalletActivityDirection | 'all';

// What a row says about one thing that happened
interface RowContent {
  // Stands where the picture of the other member would be
  icon?: string;
  // What the member wrote with the coins
  message?: string | null;
  // Small print after the time
  notes: string[];
  // Where the row leads to
  path: string | null;
  title: ReactNode;
}

const DIRECTION_FILTERS: {label: string; value: DirectionFilter}[] = [
  {label: 'All', value: 'all'},
  {label: 'In', value: 'in'},
  {label: 'Out', value: 'out'},
];

const EMPTY_MESSAGES: Record<DirectionFilter, {text: string; title: string}> = {
  all: {
    text: 'Coins you receive, send, buy, sell or mint will show up here.',
    title: 'No activity yet',
  },
  in: {
    text: 'Coins that come into this wallet will show up here.',
    title: 'Nothing came in yet',
  },
  out: {
    text: 'Coins that leave this wallet will show up here.',
    title: 'Nothing went out yet',
  },
};

const SKELETON_ROW_COUNT = 5;

/**
 * Everything that changed what the member has of a currency, newest first: coins sent and received, trades, minting,
 * deposits and withdrawals. One list, so a balance that moved can always be traced to what moved it.
 */
const WalletActivity: SFC<WalletActivityProps> = ({className, refreshKey, wallet}) => {
  const [activity, setActivity] = useState<TWalletActivity[]>([]);
  const [direction, setDirection] = useState<DirectionFilter>('all');
  const [hasFailed, setHasFailed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const balanceRef = useRef({balance: wallet.balance, walletId: wallet.id});
  const refreshKeyRef = useRef(refreshKey);
  const requestIdRef = useRef(0);
  const currencyId = wallet.currency.id;
  const groups = useMemo(() => groupActivityByDay(activity), [activity]);
  const {domain, ticker} = wallet.currency;

  const fetchFirstPage = useCallback(
    async (keepLoadedActivity: boolean) => {
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;

      try {
        const response = await getWalletActivity({
          currency: currencyId,
          direction: direction === 'all' ? undefined : direction,
        });
        if (requestIdRef.current !== requestId) return;

        setHasFailed(false);
        setTotalCount(response.count);
        setActivity((current) => (keepLoadedActivity ? mergeActivity(current, response.results) : response.results));
      } catch (error) {
        if (requestIdRef.current !== requestId) return;
        // A refresh behind the scenes keeps what is already on the page, so only a visible load reports its failure
        if (!keepLoadedActivity) setHasFailed(true);
      } finally {
        if (requestIdRef.current === requestId) setIsLoading(false);
      }
    },
    [currencyId, direction],
  );

  const loadFirstPage = useCallback(() => {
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
    fetchFirstPage(true);
  }, [fetchFirstPage, refreshKey]);

  // The balance moves when something happens while the page is open, so the newest activity is fetched again
  useEffect(() => {
    const previous = balanceRef.current;
    balanceRef.current = {balance: wallet.balance, walletId: wallet.id};

    if (previous.walletId === wallet.id && previous.balance !== wallet.balance) fetchFirstPage(true);
  }, [fetchFirstPage, wallet.balance, wallet.id]);

  const formatTime = (timestamp: string): string =>
    new Date(timestamp).toLocaleTimeString(undefined, {hour: 'numeric', minute: '2-digit'});

  const getContent = (item: TWalletActivity): RowContent => {
    const {amount, comment_id, content, counterparty, direct_message_id, kind, post_id, trade} = item;
    const isIncoming = amount > 0;

    if (kind === 'trade' && trade) {
      const {price, primary_currency, quantity, secondary_currency, side} = trade;

      return {
        icon: mdiSwapHorizontal,
        notes: [
          `${price.toLocaleString()} ${secondary_currency.ticker} each`,
          ...(counterparty ? [`${side === 'buy' ? 'From' : 'To'} ${counterparty.username}`] : []),
        ],
        path: `/currencies/${primary_currency.id}`,
        title: (
          <>
            {side === 'buy' ? 'Bought ' : 'Sold '}
            <strong>
              {quantity.toLocaleString()} {primary_currency.ticker}
            </strong>{' '}
            for {(quantity * price).toLocaleString()} {secondary_currency.ticker}
          </>
        ),
      };
    }

    if (kind === 'mint') {
      return {
        icon: mdiCreation,
        notes: ['New coins you created'],
        path: `/currencies/${currencyId}?tab=supply`,
        title: 'Minted',
      };
    }

    if (kind === 'deposit') {
      return {
        icon: mdiArrowDownCircleOutline,
        notes: [domain ? `From ${domain}` : 'From another network'],
        path: null,
        title: 'Deposit',
      };
    }

    if (kind === 'withdrawal') {
      return {
        icon: mdiArrowUpCircleOutline,
        notes: [domain ? `To ${domain}, with the network fee` : 'With the network fee'],
        path: null,
        title: 'Withdrawal',
      };
    }

    let path: string | null = null;
    let source = comment_id === null ? 'In a post' : 'In a comment';
    if (direct_message_id) {
      path = counterparty ? getMessagesPath(counterparty.id) : null;
      source = 'In a direct message';
    } else if (post_id !== null) {
      path = comment_id === null ? `/posts/${post_id}` : `/posts/${post_id}?${POST_DETAIL_COMMENT_PARAM}=${comment_id}`;
    }

    return {
      message: direct_message_id ? null : content,
      notes: [source],
      path,
      title: (
        <>
          {isIncoming ? 'Received from ' : 'Sent to '}
          <strong>{counterparty?.username || 'a member'}</strong>
        </>
      ),
    };
  };

  const handleShowMoreClick = async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setIsLoadingMore(true);

    try {
      const response = await getWalletActivity({
        currency: currencyId,
        direction: direction === 'all' ? undefined : direction,
        page: page + 1,
      });
      if (requestIdRef.current !== requestId) return;

      setPage(page + 1);
      setTotalCount(response.count);
      // What happened since the list was loaded pushes older rows onto this page, where they would appear twice
      setActivity((current) => {
        const currentIds = new Set(current.map(({id}) => id));
        return [...current, ...response.results.filter(({id}) => !currentIds.has(id))];
      });
    } catch (error) {
      if (requestIdRef.current === requestId) displayErrorToast('Error fetching activity');
    } finally {
      setIsLoadingMore(false);
    }
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <S.SkeletonList aria-busy="true" aria-label="Loading activity">
          {Array.from({length: SKELETON_ROW_COUNT}, (_, index) => (
            <S.SkeletonRow key={index}>
              <Skeleton circle height={40} width={40} />
              <S.SkeletonLines>
                <Skeleton height={14} width="40%" />
                <Skeleton height={12} width="70%" />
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
          <S.EmptyTitle>Activity could not be loaded</S.EmptyTitle>
          <S.EmptyText>Your coins are safe. Check your connection and try again.</S.EmptyText>
          <S.RetryButton onClick={loadFirstPage} type="button">
            Try again
          </S.RetryButton>
        </S.Empty>
      );
    }

    if (!activity.length) {
      const {text, title} = EMPTY_MESSAGES[direction];

      return (
        <S.Empty>
          <S.EmptyIcon>
            <MdiIcon aria-hidden="true" path={mdiSwapHorizontal} size="24px" />
          </S.EmptyIcon>
          <S.EmptyTitle>{title}</S.EmptyTitle>
          <S.EmptyText>{text}</S.EmptyText>
        </S.Empty>
      );
    }

    return (
      <>
        {groups.map((group) => (
          <S.Group key={group.label}>
            <S.GroupLabel>{group.label}</S.GroupLabel>
            <S.List>{group.activity.map(renderRow)}</S.List>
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

  const renderRow = (item: TWalletActivity) => {
    const {amount, counterparty, id, timestamp} = item;
    const isIncoming = amount > 0;
    const {icon, message, notes, path, title} = getContent(item);

    const row = (
      <>
        <S.AvatarWrapper>
          {icon ? (
            <S.KindIcon>
              <MdiIcon aria-hidden="true" path={icon} size="20px" />
            </S.KindIcon>
          ) : (
            <Avatar size="40px" src={counterparty?.avatar || null} />
          )}
          <S.DirectionBadge $isReceived={isIncoming}>
            <MdiIcon aria-hidden="true" path={isIncoming ? mdiArrowBottomLeft : mdiArrowTopRight} size="12px" />
          </S.DirectionBadge>
        </S.AvatarWrapper>
        <S.Body>
          <S.Title>{title}</S.Title>
          {message ? <S.Message>{message}</S.Message> : null}
          <S.Meta>{[formatTime(timestamp), ...notes].join(' · ')}</S.Meta>
        </S.Body>
        <S.Amount $isReceived={isIncoming}>
          {isIncoming ? '+' : '−'}
          {Math.abs(amount).toLocaleString()}
          <S.AmountTicker>{ticker}</S.AmountTicker>
        </S.Amount>
      </>
    );

    return (
      <li data-private={!!item.direct_message_id || undefined} key={id}>
        {path ? <S.RowLink to={path}>{row}</S.RowLink> : <S.Row>{row}</S.Row>}
      </li>
    );
  };

  return (
    <S.Container aria-label={`${ticker} activity`} className={className}>
      <S.Header>
        <S.HeaderText>
          <S.Heading>Activity</S.Heading>
          <S.SubHeading>
            Coins sent and received, trades, minting, deposits and withdrawals. Game stakes and prizes are not listed
            yet.
          </S.SubHeading>
        </S.HeaderText>
        <Tabs>
          {DIRECTION_FILTERS.map(({label, value}) => (
            <Tab isActive={direction === value} key={value} onClick={() => setDirection(value)}>
              {label}
            </Tab>
          ))}
        </Tabs>
      </S.Header>
      {renderContent()}
    </S.Container>
  );
};

export default WalletActivity;
