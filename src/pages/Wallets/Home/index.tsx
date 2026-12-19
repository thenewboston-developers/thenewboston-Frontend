import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {mdiArrowDownCircleOutline, mdiArrowUpCircleOutline, mdiSwapHorizontal} from '@mdi/js';
import MdiIcon from '@mdi/react';

import {getAssetPairMarkets} from 'api/assetPairs';
import {getCurrencies} from 'api/currencies';
import {getReservedAmounts} from 'api/exchangeOrders';
import Skeleton from 'components/Skeleton';
import Tab from 'components/Tab';
import Tabs from 'components/Tabs';
import {DEFAULT_CURRENCY_TICKER} from 'constants/general';
import {createWallet, getAllUserWallets} from 'dispatchers/wallets';
import {WalletTab} from 'enums';
import {useToggle} from 'hooks';
import SendModal from 'modals/SendModal';
import {getManager, getSelf, getWallets as getWalletsState} from 'selectors/state';
import {updateManager} from 'store/manager';
import {AppDispatch, SFC, Wallet} from 'types';
import {displayErrorToast} from 'utils/toasts';

import * as S from './Styles';
import {
  EMPTY_MARKETS,
  EMPTY_RESERVED,
  getAllPages,
  getMarkets,
  getReservedList,
  getTotalValue,
  isEmptyWallet,
  Markets,
  Reserved,
} from './utils';
import WalletActivity from './WalletActivity';
import WalletDeposit from './WalletDeposit';
import WalletHero from './WalletHero';
import WalletList from './WalletList';
import WalletWithdraw from './WalletWithdraw';

type WalletsStatus = 'failed' | 'loaded' | 'loading';

const Home: SFC = ({className}) => {
  const [activityRefreshKey, setActivityRefreshKey] = useState(0);
  const [markets, setMarkets] = useState<Markets>(EMPTY_MARKETS);
  // What the open orders of the member hold. Null until it is known, so nothing is shown as all there is while a part
  // of it may still be missing
  const [reserved, setReserved] = useState<Reserved | null>(null);
  const [sendModalIsOpen, toggleSendModal] = useToggle(false);
  const [walletSwitchModalIsOpen, toggleWalletSwitchModal] = useToggle(false);
  const [walletsStatus, setWalletsStatus] = useState<WalletsStatus>('loading');
  const defaultWalletInitializationAttemptedRef = useRef(false);
  const dispatch = useDispatch<AppDispatch>();
  const heroAnchorRef = useRef<HTMLDivElement>(null);
  const manager = useSelector(getManager);
  const self = useSelector(getSelf);
  const wallets = useSelector(getWalletsState);
  const walletList = useMemo(() => Object.values(wallets || {}), [wallets]);
  const {activeWallet} = manager;
  const activeWalletId = activeWallet?.id;
  const previousWalletIdRef = useRef(activeWalletId);
  const isExternalCurrency = !!activeWallet?.currency.domain;
  // Only a currency that lives on another network can be deposited or withdrawn
  const activeTab = (isExternalCurrency && manager.activeWalletTab) || WalletTab.TRANSFERS;
  // Every balance that moves may be an order that was placed, filled or cancelled
  const balanceSignature = useMemo(() => walletList.map(({balance, id}) => `${id}:${balance}`).join('|'), [walletList]);
  const hasPrices = Object.keys(markets.prices).length > 0;
  const knownReserved = reserved || EMPTY_RESERVED;
  const totalValue = useMemo(
    () => getTotalValue(walletList, markets.prices, knownReserved),
    [knownReserved, markets.prices, walletList],
  );

  useEffect(() => {
    let isCancelled = false;

    (async () => {
      try {
        await dispatch(getAllUserWallets());
        if (!isCancelled) setWalletsStatus('loaded');
      } catch (error) {
        if (isCancelled) return;
        displayErrorToast('Error fetching wallets');
        setWalletsStatus('failed');
      }
    })();

    return () => {
      isCancelled = true;
    };
  }, [dispatch]);

  useEffect(() => {
    let isCancelled = false;

    (async () => {
      try {
        const marketItems = await getAllPages(getAssetPairMarkets);
        if (!isCancelled) setMarkets(getMarkets(marketItems));
      } catch (error) {
        // The page works without the prices: the estimates are simply left out
      }
    })();

    return () => {
      isCancelled = true;
    };
  }, []);

  useEffect(() => {
    if (walletsStatus !== 'loaded') return;

    let isCancelled = false;

    (async () => {
      try {
        const items = await getReservedAmounts();
        if (!isCancelled) setReserved(getReservedList(items));
      } catch (error) {
        // The wallets still say what can be spent. What was known about the orders stays as it was
        if (!isCancelled) setReserved((current) => current || EMPTY_RESERVED);
      }
    })();

    return () => {
      isCancelled = true;
    };
  }, [balanceSignature, walletsStatus]);

  // Everyone starts with a wallet for the default currency: it is opened when no wallet is, and created when missing
  useEffect(() => {
    if (defaultWalletInitializationAttemptedRef.current) return;
    if (walletsStatus !== 'loaded' || self.id === null) return;

    defaultWalletInitializationAttemptedRef.current = true;
    if (activeWallet) return;

    const defaultWallet = walletList.find(({currency}) => currency.ticker === DEFAULT_CURRENCY_TICKER);

    if (defaultWallet) {
      dispatch(updateManager({activeWallet: defaultWallet, activeWalletTab: WalletTab.TRANSFERS}));
      return;
    }

    const selfId = self.id;

    (async () => {
      let defaultCurrencyId: number;

      try {
        const currenciesResponse = await getCurrencies({page_size: 100, search: DEFAULT_CURRENCY_TICKER});
        const defaultCurrency = currenciesResponse.results.find(
          ({ticker}) => ticker.toUpperCase() === DEFAULT_CURRENCY_TICKER,
        );

        if (!defaultCurrency) {
          displayErrorToast(`${DEFAULT_CURRENCY_TICKER} currency is unavailable`);
          return;
        }

        defaultCurrencyId = defaultCurrency.id;
      } catch (error) {
        displayErrorToast('Error checking default wallet');
        return;
      }

      try {
        const wallet = await dispatch(createWallet({currency: defaultCurrencyId, owner: selfId}));
        dispatch(updateManager({activeWallet: wallet, activeWalletTab: WalletTab.TRANSFERS}));
      } catch (error) {
        displayErrorToast('Error creating wallet');
      }
    })();
  }, [activeWallet, dispatch, self.id, walletList, walletsStatus]);

  // A wallet picked while its activity is on screen would otherwise open with its balance out of sight
  useEffect(() => {
    if (previousWalletIdRef.current === activeWalletId) return;

    const isSwitch = previousWalletIdRef.current !== undefined;
    previousWalletIdRef.current = activeWalletId;
    if (isSwitch) heroAnchorRef.current?.scrollIntoView?.({block: 'nearest'});
  }, [activeWalletId]);

  const getSummary = (): string => {
    const heldCount = walletList.filter((wallet) => !isEmptyWallet(wallet, knownReserved)).length;
    if (!heldCount) return 'Every coin you hold on thenewboston, in one place.';

    const count = `${heldCount.toLocaleString()} ${heldCount === 1 ? 'currency' : 'currencies'}`;
    if (!hasPrices) return `You hold ${count}`;

    return `You hold ${count} worth about ${totalValue.toLocaleString()} ${DEFAULT_CURRENCY_TICKER} at the last trade prices`;
  };

  const handleTabClick = useCallback(
    (walletTab: WalletTab) => {
      dispatch(updateManager({activeWalletTab: walletTab}));
    },
    [dispatch],
  );

  const handleTransferSuccess = useCallback(() => {
    setActivityRefreshKey((previous) => previous + 1);
  }, []);

  const handleWalletClick = useCallback(
    (wallet: Wallet) => {
      if (wallet.id !== activeWalletId) {
        dispatch(updateManager({activeWallet: wallet, activeWalletTab: WalletTab.TRANSFERS}));
      }
    },
    [activeWalletId, dispatch],
  );

  const handleWalletSwitch = (wallet: Wallet) => {
    handleWalletClick(wallet);
    toggleWalletSwitchModal();
  };

  const renderMain = () => {
    if (!activeWallet || !reserved) {
      return (
        <S.Main aria-busy="true" aria-label="Loading wallet">
          <Skeleton borderRadius={16} height={264} />
          <Skeleton borderRadius={16} height={320} />
        </S.Main>
      );
    }

    return (
      <S.Main>
        <S.HeroAnchor ref={heroAnchorRef}>
          <WalletHero
            markets={markets}
            onSendClick={toggleSendModal}
            onSwitchClick={toggleWalletSwitchModal}
            reserved={reserved}
            wallet={activeWallet}
            walletCount={walletList.length}
          />
        </S.HeroAnchor>
        {renderTabs()}
        {renderTabContent(activeWallet)}
      </S.Main>
    );
  };

  const renderTabContent = (wallet: Wallet) => {
    if (activeTab === WalletTab.DEPOSIT) return <WalletDeposit />;
    if (activeTab === WalletTab.WITHDRAW) return <WalletWithdraw />;
    return <WalletActivity refreshKey={activityRefreshKey} wallet={wallet} />;
  };

  const renderTabs = () => {
    if (!isExternalCurrency) return null;

    return (
      <Tabs>
        <Tab isActive={activeTab === WalletTab.TRANSFERS} onClick={() => handleTabClick(WalletTab.TRANSFERS)}>
          <MdiIcon aria-hidden="true" path={mdiSwapHorizontal} size="18px" />
          <span>Activity</span>
        </Tab>
        <Tab isActive={activeTab === WalletTab.DEPOSIT} onClick={() => handleTabClick(WalletTab.DEPOSIT)}>
          <MdiIcon aria-hidden="true" path={mdiArrowDownCircleOutline} size="18px" />
          <span>Deposit</span>
        </Tab>
        <Tab isActive={activeTab === WalletTab.WITHDRAW} onClick={() => handleTabClick(WalletTab.WITHDRAW)}>
          <MdiIcon aria-hidden="true" path={mdiArrowUpCircleOutline} size="18px" />
          <span>Withdraw</span>
        </Tab>
      </Tabs>
    );
  };

  return (
    <>
      <S.Container className={className}>
        <S.Content>
          <S.Introduction>
            <S.PageTitle>Wallet</S.PageTitle>
            <S.IntroductionDescription>{getSummary()}</S.IntroductionDescription>
          </S.Introduction>
          <S.Layout>
            <S.Sidebar aria-label="Your wallets">
              <S.SidebarHeading>Your wallets</S.SidebarHeading>
              <WalletList
                activeWalletId={activeWalletId ?? null}
                isLoading={walletsStatus === 'loading'}
                onWalletClick={handleWalletClick}
                prices={markets.prices}
                reserved={knownReserved}
                wallets={walletList}
              />
            </S.Sidebar>
            {renderMain()}
          </S.Layout>
        </S.Content>
      </S.Container>
      {sendModalIsOpen ? <SendModal close={toggleSendModal} onSuccess={handleTransferSuccess} /> : null}
      {walletSwitchModalIsOpen ? (
        <S.WalletSwitchModal close={toggleWalletSwitchModal} header="Your wallets">
          <S.WalletSwitchModalBody>
            <WalletList
              activeWalletId={activeWalletId ?? null}
              isLoading={walletsStatus === 'loading'}
              onWalletClick={handleWalletSwitch}
              prices={markets.prices}
              reserved={knownReserved}
              wallets={walletList}
            />
          </S.WalletSwitchModalBody>
        </S.WalletSwitchModal>
      ) : null}
    </>
  );
};

export default Home;
