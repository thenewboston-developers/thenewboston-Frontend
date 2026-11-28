import {useEffect, useRef, useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {useLocation, useNavigate, useParams, useSearchParams} from 'react-router-dom';
import {mdiArrowLeft, mdiDotsVertical} from '@mdi/js';

import {deleteWhitepaper, getWhitepaper} from 'api/whitepapers';
import LeavesEmptyState from 'assets/leaves-empty-state.png';
import DropdownMenu from 'components/DropdownMenu';
import EmptyPage from 'components/EmptyPage';
import Icon from 'components/Icon';
import Skeleton from 'components/Skeleton';
import Tab from 'components/Tab';
import Tabs from 'components/Tabs';
import {DEFAULT_CURRENCY_TICKER} from 'constants/general';
import {deleteCurrency as _deleteCurrency, getCurrency} from 'dispatchers/currencies';
import {getAllUserWallets} from 'dispatchers/wallets';
import {ToastType, WalletTab} from 'enums';
import {useToggle} from 'hooks';
import ConfirmationModal from 'modals/ConfirmationModal';
import CurrencyModal from 'modals/CurrencyModal';
import MintModal from 'modals/MintModal';
import SendModal from 'modals/SendModal';
import WhitepaperModal from 'modals/WhitepaperModal';
import {getCurrencies, getSelf, getWallets} from 'selectors/state';
import {updateManager} from 'store/manager';
import {AppDispatch, SFC, Wallet, Whitepaper} from 'types';
import {displayErrorToast, displayToast} from 'utils/toasts';

import BalancesSection from './BalancesSection';
import CurrencyInfoSection from './CurrencyInfoSection';
import HoldingPanel from './HoldingPanel';
import PriceHistory from './PriceHistory';
import * as S from './Styles';
import SupplySection from './SupplySection';
import {CurrencyTab, getTab, hasStats, TAB_PARAM} from './utils';
import WhitepaperSection from './WhitepaperSection';

const Detail: SFC = ({className}) => {
  const [currencyModalIsOpen, toggleCurrencyModal] = useToggle(false);
  const [deleteCurrencyConfirmationOpen, setDeleteCurrencyConfirmationOpen] = useState(false);
  const [deleteWhitepaperConfirmationOpen, setDeleteWhitepaperConfirmationOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingWhitepaper, setIsLoadingWhitepaper] = useState(true);
  const [mintModalIsOpen, toggleMintModal] = useToggle(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [searchParams, setSearchParams] = useSearchParams();
  const [sendModalIsOpen, toggleSendModal] = useToggle(false);
  const [whitepaper, setWhitepaper] = useState<Whitepaper | null>(null);
  const [whitepaperModalIsOpen, toggleWhitepaperModal] = useToggle(false);
  const {id} = useParams<{id: string}>();
  const activeTab = getTab(searchParams);
  const currencies = useSelector(getCurrencies);
  const currencyId = id ? parseInt(id, 10) : NaN;
  const currency = currencies[currencyId] || null;
  const dispatch = useDispatch<AppDispatch>();
  const isDeleting = useRef(false);
  const location = useLocation();
  const navigate = useNavigate();
  const self = useSelector(getSelf);
  const stats = currency && hasStats(currency) ? currency : null;
  const wallets = useSelector(getWallets);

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
  }, [currencyId, dispatch, refreshTrigger]);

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
    const findWallet = (walletList: Wallet[]) => walletList.find((wallet) => wallet.currency.id === currencyId);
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

    if (tab === CurrencyTab.HOLDERS) {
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
        {currency && isOwner && <DropdownMenu icon={mdiDotsVertical} options={menuOptions} />}
      </S.Header>
    );
  };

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

    return <BalancesSection currency={currency} refreshTrigger={refreshTrigger} selfId={self.id} />;
  };

  if (!currency) {
    if (isLoading) {
      return (
        <S.Container className={className}>
          {renderHeader()}
          <S.ScrollableContent>
            <S.Content aria-busy="true" aria-label="Loading the currency">
              <S.SkeletonPanel>
                <S.SkeletonSummary>
                  <Skeleton circle height={88} width={88} />
                  <S.SkeletonIdentity>
                    <Skeleton height={32} width={140} />
                    <Skeleton height={16} width={180} />
                  </S.SkeletonIdentity>
                </S.SkeletonSummary>
                <Skeleton count={2} height={16} width="60%" />
                <S.SkeletonStats>
                  {Array.from({length: 4}, (_, index) => (
                    <Skeleton borderRadius={12} height={92} key={index} width="100%" />
                  ))}
                </S.SkeletonStats>
              </S.SkeletonPanel>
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

  return (
    <>
      <S.Container className={className}>
        {renderHeader()}
        <S.ScrollableContent>
          <S.Content>
            <CurrencyInfoSection currency={currency} isOwner={isOwner} onMintClick={toggleMintModal} />
            {stats && !!stats.user_balance && (
              <HoldingPanel currency={stats} onSendClick={handleSendClick} onWalletClick={handleWalletClick} />
            )}
            {stats && stats.asset_pair_id !== null && currency.ticker !== DEFAULT_CURRENCY_TICKER && (
              <PriceHistory assetPairId={stats.asset_pair_id} ticker={currency.ticker} />
            )}
            <S.TabSection>
              <Tabs>
                <Tab isActive={activeTab === CurrencyTab.HOLDERS} onClick={() => handleTabClick(CurrencyTab.HOLDERS)}>
                  Holders
                  {stats && <S.TabCount>{stats.holder_count.toLocaleString()}</S.TabCount>}
                </Tab>
                <Tab isActive={activeTab === CurrencyTab.SUPPLY} onClick={() => handleTabClick(CurrencyTab.SUPPLY)}>
                  Supply
                </Tab>
                <Tab
                  isActive={activeTab === CurrencyTab.WHITEPAPER}
                  onClick={() => handleTabClick(CurrencyTab.WHITEPAPER)}
                >
                  Whitepaper
                </Tab>
              </Tabs>
              <S.TabContent>{renderTabContent()}</S.TabContent>
            </S.TabSection>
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
