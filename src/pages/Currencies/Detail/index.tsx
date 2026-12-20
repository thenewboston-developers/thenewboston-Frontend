import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {useLocation, useNavigate, useParams, useSearchParams} from 'react-router-dom';
import {mdiArrowLeft, mdiDotsVertical, mdiLinkVariant} from '@mdi/js';

import {getOwnExchangeOrders} from 'api/exchangeOrders';
import {deleteWhitepaper, getWhitepaper} from 'api/whitepapers';
import LeavesEmptyState from 'assets/leaves-empty-state.png';
import DropdownMenu from 'components/DropdownMenu';
import EmptyPage from 'components/EmptyPage';
import Icon from 'components/Icon';
import Skeleton from 'components/Skeleton';
import Tab from 'components/Tab';
import Tabs from 'components/Tabs';
import {DEFAULT_CURRENCY_TICKER} from 'constants/general';
import OrderBookWebSocket from 'containers/OrderBookWebSocket';
import {deleteCurrency as _deleteCurrency, getCurrency} from 'dispatchers/currencies';
import {getOrderBook} from 'dispatchers/orderBook';
import {createWallet, getAllUserWallets} from 'dispatchers/wallets';
import {ToastType, WalletTab} from 'enums';
import {useIsAuthenticated, useToggle} from 'hooks';
import CancelOrderModal from 'modals/CancelOrderModal';
import ConfirmationModal from 'modals/ConfirmationModal';
import CurrencyModal from 'modals/CurrencyModal';
import MintModal from 'modals/MintModal';
import SendModal from 'modals/SendModal';
import WhitepaperModal from 'modals/WhitepaperModal';
import {getCurrencies, getOrderBookBuyOrders, getOrderBookSellOrders, getSelf, getWallets} from 'selectors/state';
import {updateManager} from 'store/manager';
import {AppDispatch, ExchangeOrder, SFC, Wallet, Whitepaper} from 'types';
import {displayErrorToast, displayToast} from 'utils/toasts';

import ActivitySection from './ActivitySection';
import BalancesSection from './BalancesSection';
import CurrencyInfoSection from './CurrencyInfoSection';
import HoldingPanel from './HoldingPanel';
import OpenOrders from './OpenOrders';
import OrderBook from './OrderBook';
import PriceHistory from './PriceHistory';
import * as S from './Styles';
import SupplySection from './SupplySection';
import TradePanel from './TradePanel';
import useStickyTop from './useStickyTop';
import {CurrencyTab, DEFAULT_TAB, getTab, hasStats, TAB_PARAM} from './utils';
import WhitepaperSection from './WhitepaperSection';

const NO_ORDERS: ExchangeOrder[] = [];
// A trade moves several things at once (the offers, the wallets), which arrive one after the other
const LIVE_REFRESH_DELAY = 600;

const Detail: SFC = ({className}) => {
  const [currencyModalIsOpen, toggleCurrencyModal] = useToggle(false);
  const [deleteCurrencyConfirmationOpen, setDeleteCurrencyConfirmationOpen] = useState(false);
  const [deleteWhitepaperConfirmationOpen, setDeleteWhitepaperConfirmationOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasBookFailed, setHasBookFailed] = useState(false);
  const [isCreatingWallet, setIsCreatingWallet] = useState(false);
  const [isLoadingWhitepaper, setIsLoadingWhitepaper] = useState(true);
  // The pair whose offers are in the store. The store keeps the offers of the currency that was looked at last, which
  // are not shown as those of this one
  const [loadedBookPairId, setLoadedBookPairId] = useState<number | null>(null);
  // Counts up when what the market or the member has may have changed, which the figures of the page then pick up
  const [marketKey, setMarketKey] = useState(0);
  const [mintModalIsOpen, toggleMintModal] = useToggle(false);
  const [openOrders, setOpenOrders] = useState<ExchangeOrder[]>(NO_ORDERS);
  const [orderToCancel, setOrderToCancel] = useState<ExchangeOrder | null>(null);
  const [rail, setRail] = useState<HTMLElement | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [scroller, setScroller] = useState<HTMLElement | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [sendModalIsOpen, toggleSendModal] = useToggle(false);
  const [whitepaper, setWhitepaper] = useState<Whitepaper | null>(null);
  const [whitepaperModalIsOpen, toggleWhitepaperModal] = useToggle(false);
  const {id} = useParams<{id: string}>();
  const activeTab = getTab(searchParams);
  const bookBuyOrders = useSelector(getOrderBookBuyOrders);
  const bookSellOrders = useSelector(getOrderBookSellOrders);
  const currencies = useSelector(getCurrencies);
  const currencyId = id ? parseInt(id, 10) : NaN;
  const currency = currencies[currencyId] || null;
  const dispatch = useDispatch<AppDispatch>();
  const isAuthenticated = useIsAuthenticated();
  const isDeleting = useRef(false);
  const liveSignatureRef = useRef<string | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const railTop = useStickyTop(rail, scroller);
  const self = useSelector(getSelf);
  const stats = currency && hasStats(currency) ? currency : null;
  const wallets = useSelector(getWallets);
  // The currency is traded against the default currency, which itself has nothing to be traded against
  const assetPairId = stats && currency.ticker !== DEFAULT_CURRENCY_TICKER ? stats.asset_pair_id : null;
  const isBookLoaded = assetPairId !== null && loadedBookPairId === assetPairId;
  const buyOrders = isBookLoaded ? bookBuyOrders : NO_ORDERS;
  const sellOrders = isBookLoaded ? bookSellOrders : NO_ORDERS;
  const walletList = useMemo(() => Object.values(wallets), [wallets]);
  const coinWallet = walletList.find((wallet) => wallet.currency.id === currencyId);
  const tnbWallet = walletList.find((wallet) => wallet.currency.ticker === DEFAULT_CURRENCY_TICKER);
  // The wallets follow every change as it happens, the figures of the currency are as old as their last request
  const coinBalance = coinWallet?.balance ?? stats?.user_balance ?? 0;
  const tnbBalance = tnbWallet?.balance ?? 0;

  // The currency is read again on every visit and after every change that moves its figures. A currency the app
  // already knows is on display in the meantime
  useEffect(() => {
    if (Number.isNaN(currencyId) || isDeleting.current) {
      setIsLoading(false);
      return;
    }

    let isCurrent = true;

    (async () => {
      try {
        await dispatch(getCurrency(currencyId));
      } catch (error) {
        if (isCurrent && !isDeleting.current) displayErrorToast('Error loading currency');
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    })();

    return () => {
      isCurrent = false;
    };
  }, [currencyId, dispatch, marketKey, refreshTrigger]);

  // Trading needs to know what the member can pay with, which the wallets say
  useEffect(() => {
    if (!isAuthenticated) return;
    dispatch(getAllUserWallets()).catch(() => undefined);
  }, [dispatch, isAuthenticated]);

  useEffect(() => {
    if (assetPairId === null) return;

    let isCurrent = true;
    setHasBookFailed(false);

    (async () => {
      try {
        await dispatch(getOrderBook(assetPairId));
        if (isCurrent) setLoadedBookPairId(assetPairId);
      } catch (error) {
        if (isCurrent) setHasBookFailed(true);
      }
    })();

    return () => {
      isCurrent = false;
    };
  }, [assetPairId, dispatch]);

  // The orders of the member that still wait. What they hold has left the wallet, so the page says where it is
  useEffect(() => {
    if (!isAuthenticated || assetPairId === null) {
      setOpenOrders(NO_ORDERS);
      return;
    }

    let isCurrent = true;

    (async () => {
      try {
        const response = await getOwnExchangeOrders({is_open: true, page_size: 100, primary_currency: currencyId});
        if (isCurrent) setOpenOrders(response.results);
      } catch (error) {
        // The orders that are on the page stay, the next change brings them up to date
      }
    })();

    return () => {
      isCurrent = false;
    };
  }, [assetPairId, currencyId, isAuthenticated, marketKey]);

  // The offers and the wallets arrive live. When either moves, something was traded, placed or cancelled, and the
  // figures that are not live (the prices, what the member holds in orders) are read again
  const liveSignature = useMemo(() => {
    const orders = [...buyOrders, ...sellOrders].map((order) => `${order.id}:${order.filled_quantity}`);
    return [coinWallet?.balance, tnbWallet?.balance, ...orders].join('|');
  }, [buyOrders, coinWallet?.balance, sellOrders, tnbWallet?.balance]);

  useEffect(() => {
    if (!isBookLoaded) {
      liveSignatureRef.current = null;
      return;
    }

    const previous = liveSignatureRef.current;
    liveSignatureRef.current = liveSignature;
    if (previous === null || previous === liveSignature) return;

    const timeout = window.setTimeout(() => setMarketKey((key) => key + 1), LIVE_REFRESH_DELAY);
    return () => window.clearTimeout(timeout);
  }, [isBookLoaded, liveSignature]);

  useEffect(() => {
    if (Number.isNaN(currencyId)) return;

    let isCurrent = true;

    (async () => {
      try {
        const whitepaperData = await getWhitepaper(currencyId);
        if (isCurrent) setWhitepaper(whitepaperData);
      } catch (error) {
        // The whitepaper tab then reads as empty, which the rest of the page does not depend on
      } finally {
        if (isCurrent) setIsLoadingWhitepaper(false);
      }
    })();

    return () => {
      isCurrent = false;
    };
  }, [currencyId]);

  const isOwner = !!currency && currency.owner.id === self.id;

  // The wallet page and the send modal both start from the active wallet, so the wallet of this currency is made the
  // active one before either of them opens
  const activateWallet = async (): Promise<boolean> => {
    const findWallet = (list: Wallet[]) => list.find((item) => item.currency.id === currencyId);
    let wallet = findWallet(Object.values(wallets));

    try {
      if (!wallet) wallet = findWallet(await dispatch(getAllUserWallets()));
    } catch (error) {
      wallet = undefined;
    }

    if (!wallet) {
      displayErrorToast('Error opening your wallet');
      return false;
    }

    dispatch(updateManager({activeWallet: wallet, activeWalletTab: WalletTab.TRANSFERS}));
    return true;
  };

  // A currency opened from the list goes back in history, which returns the list as it was left (its search, order,
  // page and scroll position). Any other way in has no list to return to and opens a fresh one
  const handleBackClick = () => {
    if (location.state?.fromCurrencyList) {
      navigate(-1);
      return;
    }

    navigate('/currencies/home');
  };

  const handleMarketChange = useCallback(() => {
    setMarketKey((key) => key + 1);
  }, []);

  // A currency of another network arrives through a deposit, and a deposit needs a wallet to arrive in
  const handleCreateWalletClick = async () => {
    if (!currency || self.id === null || isCreatingWallet) return;
    setIsCreatingWallet(true);

    try {
      const wallet = await dispatch(createWallet({currency: currency.id, owner: self.id}));
      dispatch(updateManager({activeWallet: wallet, activeWalletTab: WalletTab.DEPOSIT}));
      navigate('/wallets/home');
    } catch (error) {
      displayErrorToast('Error creating your wallet');
      setIsCreatingWallet(false);
    }
  };

  const handleCopyLinkClick = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/currencies/${currencyId}`);
      displayToast('Link copied.', ToastType.SUCCESS);
    } catch (error) {
      displayErrorToast('Error copying the link');
    }
  };

  const handleConfirmDeleteCurrency = async () => {
    if (!currency) return;

    try {
      isDeleting.current = true;
      await dispatch(_deleteCurrency(currency.id));
      displayToast('Currency deleted!', ToastType.SUCCESS);
      navigate('/currencies/home');
    } catch (error) {
      isDeleting.current = false;
      displayErrorToast('Error deleting currency');
    } finally {
      setDeleteCurrencyConfirmationOpen(false);
    }
  };

  const handleConfirmDeleteWhitepaper = async () => {
    if (!whitepaper) return;

    try {
      await deleteWhitepaper(whitepaper.id);
      setWhitepaper(null);
      setDeleteWhitepaperConfirmationOpen(false);
      displayToast('Whitepaper deleted!', ToastType.SUCCESS);
    } catch (error) {
      displayErrorToast('Error deleting whitepaper');
    }
  };

  const handleDeleteCurrency = () => {
    setDeleteCurrencyConfirmationOpen(true);
  };

  const handleDeleteWhitepaper = () => {
    setDeleteWhitepaperConfirmationOpen(true);
  };

  // New coins change the supply, the holders and what the owner holds
  const handleMintModalSuccess = () => {
    setRefreshTrigger((trigger) => trigger + 1);
  };

  const handleSendClick = async () => {
    if (await activateWallet()) toggleSendModal();
  };

  const handleSendModalSuccess = () => {
    setRefreshTrigger((trigger) => trigger + 1);
  };

  const handleTabClick = (tab: CurrencyTab) => {
    const params = new URLSearchParams(searchParams);

    if (tab === DEFAULT_TAB) {
      params.delete(TAB_PARAM);
    } else {
      params.set(TAB_PARAM, tab);
    }

    // The way back to the list is part of the state of the page, so it stays with it
    setSearchParams(params, {replace: true, state: location.state});
  };

  const handleWalletClick = async () => {
    if (await activateWallet()) navigate('/wallets/home');
  };

  const handleWhitepaperModalSuccess = async () => {
    try {
      const whitepaperData = await getWhitepaper(currencyId);
      setWhitepaper(whitepaperData);
    } catch (error) {
      displayErrorToast('Error updating whitepaper');
    }
  };

  const menuOptions = [
    {
      label: 'Edit Details',
      onClick: toggleCurrencyModal,
    },
    {
      label: whitepaper ? 'Edit Whitepaper' : 'Write Whitepaper',
      onClick: toggleWhitepaperModal,
    },
    {
      label: 'Delete',
      onClick: handleDeleteCurrency,
    },
  ];

  const renderHeader = () => {
    return (
      <S.Header>
        <S.BackButton onClick={handleBackClick} type="button">
          <Icon icon={mdiArrowLeft} size={20} />
          <span>All Currencies</span>
        </S.BackButton>
        {currency && (
          <S.HeaderActions>
            <S.HeaderButton onClick={handleCopyLinkClick} title={`Copy the link to ${currency.ticker}`} type="button">
              <Icon icon={mdiLinkVariant} size={18} />
              <span>Copy link</span>
            </S.HeaderButton>
            {isOwner && <DropdownMenu icon={mdiDotsVertical} options={menuOptions} />}
          </S.HeaderActions>
        )}
      </S.Header>
    );
  };

  const renderHolding = () => {
    if (!stats) return null;

    if (stats.user_balance || stats.user_reserved) {
      return (
        <HoldingPanel
          currency={{...stats, user_balance: coinBalance}}
          onSendClick={handleSendClick}
          onWalletClick={handleWalletClick}
        />
      );
    }

    // Without a wallet there is no address to deposit a currency of another network to
    if (isAuthenticated && stats.domain && stats.user_balance === null) {
      return (
        <S.Deposit aria-label={`Deposit ${currency.ticker}`}>
          <S.DepositCopy>
            <S.DepositTitle>Bring your {currency.ticker} here</S.DepositTitle>
            <S.DepositText>
              {currency.ticker} lives on {stats.domain}. Your wallet gives you an address to deposit it to.
            </S.DepositText>
          </S.DepositCopy>
          <S.DepositButton disabled={isCreatingWallet} onClick={handleCreateWalletClick} type="button">
            Get a deposit address
          </S.DepositButton>
        </S.Deposit>
      );
    }

    return null;
  };

  // What the member has and can do with the currency stands beside the page on a wide screen, where it stays in view.
  // On a narrow one it follows the summary, what the member holds first
  const renderRail = () => {
    if (!currency) return null;

    if (!stats) {
      // The figures say whether the currency can be traded. Until they arrive the room of the panels is kept, which
      // every currency but the one the others are priced in ends up needing
      if (currency.ticker === DEFAULT_CURRENCY_TICKER) return null;
      return <S.Item $order={3}>{renderRailSkeleton()}</S.Item>;
    }

    const holding = renderHolding();
    if (assetPairId === null) return holding ? <S.Item $order={2}>{holding}</S.Item> : null;

    return (
      <>
        <S.Item $order={3}>
          <TradePanel
            assetPairId={assetPairId}
            buyOrders={buyOrders}
            coinBalance={coinBalance}
            isLoading={!isBookLoaded && !hasBookFailed}
            onOrderPlaced={handleMarketChange}
            sellOrders={sellOrders}
            ticker={currency.ticker}
            tnbBalance={tnbBalance}
          />
        </S.Item>
        {holding && <S.Item $order={2}>{holding}</S.Item>}
        {!!openOrders.length && (
          <S.Item $order={4}>
            <OpenOrders onCancelClick={setOrderToCancel} orders={openOrders} ticker={currency.ticker} />
          </S.Item>
        )}
      </>
    );
  };

  const renderRailSkeleton = () => (
    <S.SkeletonPanel aria-hidden="true">
      <Skeleton height={24} width="60%" />
      <S.SkeletonStats $columns={2}>
        <Skeleton borderRadius={12} height={64} width="100%" />
        <Skeleton borderRadius={12} height={64} width="100%" />
      </S.SkeletonStats>
      <Skeleton borderRadius={12} height={48} width="100%" />
      <Skeleton borderRadius={12} height={48} width="100%" />
      <Skeleton borderRadius={12} height={48} width="100%" />
    </S.SkeletonPanel>
  );

  const renderTabContent = () => {
    if (!currency) return null;

    if (activeTab === CurrencyTab.SUPPLY) {
      return (
        <SupplySection
          currency={currency}
          isOwner={isOwner}
          onMintClick={toggleMintModal}
          refreshTrigger={refreshTrigger}
        />
      );
    }

    if (activeTab === CurrencyTab.ORDER_BOOK && assetPairId !== null) {
      return (
        <OrderBook
          buyOrders={buyOrders}
          hasFailed={hasBookFailed}
          isLoading={!isBookLoaded}
          sellOrders={sellOrders}
          ticker={currency.ticker}
        />
      );
    }

    if (activeTab === CurrencyTab.WHITEPAPER) {
      return (
        <WhitepaperSection
          isLoading={isLoadingWhitepaper}
          isOwner={isOwner}
          onDeleteClick={handleDeleteWhitepaper}
          onEditClick={toggleWhitepaperModal}
          ticker={currency.ticker}
          whitepaper={whitepaper}
        />
      );
    }

    // A trade moves coins between holders, and the date of the last trade changes with every trade. Coins that are
    // sent do not trade, but they move what the member holds
    const holdersKey = `${refreshTrigger}:${stats?.last_trade_date ?? ''}:${coinBalance}`;

    if (activeTab === CurrencyTab.HOLDERS) {
      return <BalancesSection currency={currency} refreshTrigger={holdersKey} selfId={self.id} />;
    }

    return (
      <ActivitySection
        currencyId={currency.id}
        key={currency.id}
        refreshKey={`${holdersKey}:${marketKey}`}
        ticker={currency.ticker}
      />
    );
  };

  if (!currency) {
    if (isLoading) {
      return (
        <S.Container className={className}>
          {renderHeader()}
          <S.ScrollableContent>
            <S.Content aria-busy="true" aria-label="Loading the currency">
              <S.Layout $hasRail>
                <S.Main>
                  <S.Item $order={1}>
                    <S.SkeletonPanel>
                      <S.SkeletonSummary>
                        <Skeleton circle height={88} width={88} />
                        <S.SkeletonIdentity>
                          <Skeleton height={32} width={140} />
                          <Skeleton height={16} width={180} />
                        </S.SkeletonIdentity>
                      </S.SkeletonSummary>
                      <Skeleton count={2} height={16} width="60%" />
                      <S.SkeletonStats $columns={4}>
                        {Array.from({length: 4}, (_, index) => (
                          <Skeleton borderRadius={12} height={92} key={index} width="100%" />
                        ))}
                      </S.SkeletonStats>
                    </S.SkeletonPanel>
                  </S.Item>
                </S.Main>
                <S.Rail>
                  <S.Item $order={2}>{renderRailSkeleton()}</S.Item>
                </S.Rail>
              </S.Layout>
            </S.Content>
          </S.ScrollableContent>
        </S.Container>
      );
    }

    return (
      <S.Container className={className}>
        {renderHeader()}
        <EmptyPage
          bottomText="The requested currency could not be found"
          graphic={LeavesEmptyState}
          topText="Currency not found"
        />
      </S.Container>
    );
  }

  const railContent = renderRail();

  return (
    <>
      <S.Container className={className}>
        {renderHeader()}
        <S.ScrollableContent ref={setScroller}>
          <S.Content>
            <S.Layout $hasRail={!!railContent}>
              <S.Main>
                <S.Item $order={1}>
                  <CurrencyInfoSection currency={currency} isOwner={isOwner} onMintClick={toggleMintModal} />
                </S.Item>
                {stats && assetPairId !== null && (
                  <S.Item $order={5}>
                    <PriceHistory
                      assetPairId={assetPairId}
                      key={assetPairId}
                      refreshKey={stats.last_trade_date}
                      ticker={currency.ticker}
                    />
                  </S.Item>
                )}
                <S.Item $order={6}>
                  <Tabs>
                    <Tab
                      isActive={activeTab === CurrencyTab.ACTIVITY}
                      onClick={() => handleTabClick(CurrencyTab.ACTIVITY)}
                    >
                      Activity
                    </Tab>
                    <Tab
                      isActive={activeTab === CurrencyTab.HOLDERS}
                      onClick={() => handleTabClick(CurrencyTab.HOLDERS)}
                    >
                      Holders
                      {stats && <S.TabCount>{stats.holder_count.toLocaleString()}</S.TabCount>}
                    </Tab>
                    <Tab isActive={activeTab === CurrencyTab.SUPPLY} onClick={() => handleTabClick(CurrencyTab.SUPPLY)}>
                      Supply
                    </Tab>
                    {assetPairId !== null && (
                      <Tab
                        isActive={activeTab === CurrencyTab.ORDER_BOOK}
                        onClick={() => handleTabClick(CurrencyTab.ORDER_BOOK)}
                      >
                        Order book
                      </Tab>
                    )}
                    <Tab
                      isActive={activeTab === CurrencyTab.WHITEPAPER}
                      onClick={() => handleTabClick(CurrencyTab.WHITEPAPER)}
                    >
                      Whitepaper
                    </Tab>
                  </Tabs>
                  <S.TabContent>{renderTabContent()}</S.TabContent>
                </S.Item>
              </S.Main>
              {railContent && (
                <S.Rail ref={setRail} style={{top: railTop}}>
                  {railContent}
                </S.Rail>
              )}
            </S.Layout>
          </S.Content>
        </S.ScrollableContent>
      </S.Container>
      {currencyModalIsOpen && <CurrencyModal close={toggleCurrencyModal} currency={currency} />}
      {deleteCurrencyConfirmationOpen && (
        <ConfirmationModal
          close={() => setDeleteCurrencyConfirmationOpen(false)}
          confirmText="Delete"
          header="Delete Currency"
          message="Are you sure you want to delete this currency? This action cannot be undone."
          onConfirm={handleConfirmDeleteCurrency}
        />
      )}
      {deleteWhitepaperConfirmationOpen && (
        <ConfirmationModal
          close={() => setDeleteWhitepaperConfirmationOpen(false)}
          confirmText="Delete"
          header="Delete Whitepaper"
          message="Are you sure you want to delete this whitepaper? This action cannot be undone."
          onConfirm={handleConfirmDeleteWhitepaper}
        />
      )}
      {orderToCancel && (
        <CancelOrderModal close={() => setOrderToCancel(null)} onCancelled={handleMarketChange} order={orderToCancel} />
      )}
      <OrderBookWebSocket assetPairId={assetPairId} />
      {mintModalIsOpen && <MintModal close={toggleMintModal} currency={currency} onSuccess={handleMintModalSuccess} />}
      {sendModalIsOpen && <SendModal close={toggleSendModal} onSuccess={handleSendModalSuccess} />}
      {whitepaperModalIsOpen && (
        <WhitepaperModal
          close={toggleWhitepaperModal}
          currency={currency}
          onSuccess={handleWhitepaperModalSuccess}
          whitepaper={whitepaper}
        />
      )}
    </>
  );
};

export default Detail;
