import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useSelector} from 'react-redux';
import {Link} from 'react-router-dom';

import {getOwnExchangeOrders} from 'api/exchangeOrders';
import OrderRow from 'components/OrderRow';
import Skeleton from 'components/Skeleton';
import CancelOrderModal from 'modals/CancelOrderModal';
import TradesModal from 'modals/TradesModal';
import {getWallets} from 'selectors/state';
import {ExchangeOrder, SFC} from 'types';
import {displayErrorToast} from 'utils/toasts';

import * as S from './Styles';

type Status = 'failed' | 'loaded' | 'loading';

// Open orders are few, so they are all read at once
const OPEN_PAGE_SIZE = 100;
const PAST_PAGE_SIZE = 20;
// A trade moves two wallets, which arrive one after the other
const REFRESH_DELAY = 600;
const SKELETON_ROW_COUNT = 3;

/**
 * The orders of the member: the ones that still wait, which hold coins and can be cancelled, and then the ones that
 * were filled or cancelled.
 */
const Orders: SFC = ({className}) => {
  const [hasMorePastOrders, setHasMorePastOrders] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [openOrders, setOpenOrders] = useState<ExchangeOrder[]>([]);
  const [orderToCancel, setOrderToCancel] = useState<ExchangeOrder | null>(null);
  const [orderWithTrades, setOrderWithTrades] = useState<ExchangeOrder | null>(null);
  const [pastOrders, setPastOrders] = useState<ExchangeOrder[]>([]);
  const [pastPage, setPastPage] = useState(1);
  const [status, setStatus] = useState<Status>('loading');
  const balanceSignatureRef = useRef<string | null>(null);
  const requestIdRef = useRef(0);
  const wallets = useSelector(getWallets);
  // An order that is filled or cancelled moves a wallet, and the wallets arrive live
  const balanceSignature = useMemo(
    () =>
      Object.values(wallets)
        .map(({balance, id}) => `${id}:${balance}`)
        .join('|'),
    [wallets],
  );

  const loadOrders = useCallback(async (isRefresh: boolean) => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    try {
      const [open, past] = await Promise.all([
        getOwnExchangeOrders({is_open: true, page_size: OPEN_PAGE_SIZE}),
        getOwnExchangeOrders({is_open: false, page_size: PAST_PAGE_SIZE}),
      ]);
      if (requestIdRef.current !== requestId) return;

      setHasMorePastOrders(!!past.next);
      setOpenOrders(open.results);
      setPastOrders(past.results);
      setPastPage(1);
      setStatus('loaded');
    } catch (error) {
      if (requestIdRef.current !== requestId) return;
      // A refresh behind the scenes keeps what is on the page
      if (!isRefresh) setStatus('failed');
    }
  }, []);

  useEffect(() => {
    loadOrders(false);
  }, [loadOrders]);

  useEffect(() => {
    const previous = balanceSignatureRef.current;
    balanceSignatureRef.current = balanceSignature;
    if (previous === null || previous === balanceSignature) return;

    const timeout = window.setTimeout(() => loadOrders(true), REFRESH_DELAY);
    return () => window.clearTimeout(timeout);
  }, [balanceSignature, loadOrders]);

  const handleRetryClick = () => {
    setStatus('loading');
    loadOrders(false);
  };

  const handleShowMoreClick = async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setIsLoadingMore(true);

    try {
      const response = await getOwnExchangeOrders({is_open: false, page: pastPage + 1, page_size: PAST_PAGE_SIZE});
      if (requestIdRef.current !== requestId) return;

      setHasMorePastOrders(!!response.next);
      setPastPage(pastPage + 1);
      // An order that closed since the list was loaded pushes older ones onto this page, where they would appear twice
      setPastOrders((current) => {
        const currentIds = new Set(current.map(({id}) => id));
        return [...current, ...response.results.filter(({id}) => !currentIds.has(id))];
      });
    } catch (error) {
      if (requestIdRef.current === requestId) displayErrorToast('Error fetching orders');
    } finally {
      setIsLoadingMore(false);
    }
  };

  const renderList = (orders: ExchangeOrder[]) => (
    <S.List>
      {orders.map((order) => (
        <li key={order.id}>
          <OrderRow onCancelClick={setOrderToCancel} onTradesClick={setOrderWithTrades} order={order} />
        </li>
      ))}
    </S.List>
  );

  const renderSkeleton = () => (
    <S.List aria-busy="true" aria-label="Loading orders">
      {Array.from({length: SKELETON_ROW_COUNT}, (_, index) => (
        <S.SkeletonRow key={index}>
          <Skeleton circle height={36} width={36} />
          <S.SkeletonLines>
            <Skeleton height={14} width="45%" />
            <Skeleton height={12} width="65%" />
          </S.SkeletonLines>
          <Skeleton borderRadius={999} height={22} width={72} />
        </S.SkeletonRow>
      ))}
    </S.List>
  );

  const renderOpenOrders = () => {
    if (status === 'loading') return renderSkeleton();

    if (!openOrders.length) {
      return (
        <S.Empty>
          <S.EmptyTitle>No open orders</S.EmptyTitle>
          <S.EmptyText>
            Nothing of yours is set aside. An order shows up here when you offer to buy or sell at your own price on the
            page of a currency.
          </S.EmptyText>
          <S.BrowseLink to="/currencies/home">Browse currencies</S.BrowseLink>
        </S.Empty>
      );
    }

    return renderList(openOrders);
  };

  const renderPastOrders = () => {
    if (status === 'loading') return renderSkeleton();

    if (!pastOrders.length) {
      return (
        <S.Empty>
          <S.EmptyText>Orders that were filled or cancelled show up here.</S.EmptyText>
        </S.Empty>
      );
    }

    return (
      <>
        {renderList(pastOrders)}
        {hasMorePastOrders && (
          <S.Footer>
            <S.ShowMoreButton disabled={isLoadingMore} onClick={handleShowMoreClick} type="button">
              {isLoadingMore ? 'Loading...' : 'Show more'}
            </S.ShowMoreButton>
          </S.Footer>
        )}
      </>
    );
  };

  const renderSections = () => {
    if (status === 'failed') {
      return (
        <S.Section>
          <S.Empty role="alert">
            <S.EmptyTitle>Your orders could not be loaded</S.EmptyTitle>
            <S.EmptyText>Your coins are safe. Check your connection and try again.</S.EmptyText>
            <S.ShowMoreButton onClick={handleRetryClick} type="button">
              Try again
            </S.ShowMoreButton>
          </S.Empty>
        </S.Section>
      );
    }

    return (
      <>
        <S.Section aria-labelledby="open-orders-title">
          <S.SectionHeader>
            <S.SectionTitle id="open-orders-title">
              Open
              {status === 'loaded' && !!openOrders.length && <S.Count>{openOrders.length.toLocaleString()}</S.Count>}
            </S.SectionTitle>
            <S.SectionNote>
              Waiting for somebody to trade with. What they hold comes back when you cancel.
            </S.SectionNote>
          </S.SectionHeader>
          {renderOpenOrders()}
        </S.Section>
        <S.Section aria-labelledby="past-orders-title">
          <S.SectionHeader>
            <S.SectionTitle id="past-orders-title">Filled and cancelled</S.SectionTitle>
            <S.SectionNote>Newest first.</S.SectionNote>
          </S.SectionHeader>
          {renderPastOrders()}
        </S.Section>
      </>
    );
  };

  return (
    <>
      <S.Container className={className}>
        <S.Content>
          <S.Introduction>
            <S.PageTitle>Orders</S.PageTitle>
            <S.Description>
              Your offers to buy or sell at a price. Buying and selling happens on the page of each{' '}
              <Link to="/currencies/home">currency</Link>.
            </S.Description>
          </S.Introduction>
          {renderSections()}
        </S.Content>
      </S.Container>
      {orderToCancel && (
        <CancelOrderModal
          close={() => setOrderToCancel(null)}
          onCancelled={() => loadOrders(true)}
          order={orderToCancel}
        />
      )}
      {orderWithTrades && <TradesModal close={() => setOrderWithTrades(null)} order={orderWithTrades} />}
    </>
  );
};

export default Orders;
