import {ChangeEvent, useEffect, useMemo, useRef, useState} from 'react';
import {mdiMagnify, mdiWeb} from '@mdi/js';
import MdiIcon from '@mdi/react';

import Skeleton from 'components/Skeleton';
import {DEFAULT_CURRENCY_TICKER} from 'constants/general';
import {SFC, Wallet} from 'types';

import {
  filterWallets,
  getReservedAmount,
  getWalletTotal,
  getWalletValue,
  isEmptyWallet,
  Markets,
  Reserved,
  sortWallets,
  WALLET_SORT_OPTIONS,
  WalletSort,
} from '../utils';

import * as S from './Styles';

export interface WalletListProps {
  activeWalletId: number | null;
  isLoading: boolean;
  onWalletClick(wallet: Wallet): void;
  prices: Markets['prices'];
  // What the open orders of the member hold, which counts as theirs
  reserved: Reserved;
  wallets: Wallet[];
}

const SKELETON_ROW_COUNT = 6;

const WalletList: SFC<WalletListProps> = ({
  activeWalletId,
  className,
  isLoading,
  onWalletClick,
  prices,
  reserved,
  wallets,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showsEmptyWallets, setShowsEmptyWallets] = useState(false);
  const [sort, setSort] = useState(WalletSort.VALUE);
  const activeRowRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const isSearching = !!searchTerm.trim();
  // A wallet stays after its last coin is gone, and a list of those buries the ones that hold something. The open
  // wallet and the wallet of the default currency are always there, and a search looks through all of them
  const emptyWallets = useMemo(
    () =>
      wallets.filter(
        (wallet) =>
          isEmptyWallet(wallet, reserved) &&
          wallet.id !== activeWalletId &&
          wallet.currency.ticker !== DEFAULT_CURRENCY_TICKER,
      ),
    [activeWalletId, reserved, wallets],
  );
  const visibleWallets = useMemo(() => {
    const hidden = new Set(showsEmptyWallets || isSearching ? [] : emptyWallets.map(({id}) => id));
    const shown = wallets.filter(({id}) => !hidden.has(id));
    return sortWallets(filterWallets(shown, searchTerm), sort, prices, reserved);
  }, [emptyWallets, isSearching, prices, reserved, searchTerm, showsEmptyWallets, sort, wallets]);

  // Keeps the open wallet in sight, also after the list is sorted again (prices arrive after the wallets do). Only the
  // list itself is scrolled, so the page never moves because of it
  useEffect(() => {
    const list = listRef.current;
    const row = activeRowRef.current;
    if (!list || !row) return;

    const listRect = list.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();

    if (rowRect.top < listRect.top) {
      list.scrollTop -= listRect.top - rowRect.top;
    } else if (rowRect.bottom > listRect.bottom) {
      list.scrollTop += rowRect.bottom - listRect.bottom;
    }
  }, [activeWalletId, visibleWallets]);

  const getDetail = (wallet: Wallet): string => {
    const {currency} = wallet;
    const inOrders = getReservedAmount(wallet, reserved);

    if (inOrders) return `${inOrders.toLocaleString()} in open orders`;
    if (currency.ticker === DEFAULT_CURRENCY_TICKER) return 'Base currency';

    const price = prices[currency.id];
    if (price !== undefined) return `${price.toLocaleString()} ${DEFAULT_CURRENCY_TICKER} each`;

    return currency.domain || 'Not traded yet';
  };

  const handleSearchChange = ({target}: ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(target.value);
  };

  const handleSortChange = ({target}: ChangeEvent<HTMLSelectElement>) => {
    setSort(target.value as WalletSort);
  };

  const renderEmptyWalletsToggle = () => {
    if (isSearching || !emptyWallets.length || (isLoading && !wallets.length)) return null;

    const count = emptyWallets.length;

    return (
      <li>
        <S.EmptyWalletsToggle onClick={() => setShowsEmptyWallets(!showsEmptyWallets)} type="button">
          {showsEmptyWallets
            ? 'Hide empty wallets'
            : `Show ${count.toLocaleString()} empty ${count === 1 ? 'wallet' : 'wallets'}`}
        </S.EmptyWalletsToggle>
      </li>
    );
  };

  const renderRows = () => {
    if (isLoading && !wallets.length) {
      return Array.from({length: SKELETON_ROW_COUNT}, (_, index) => (
        <S.SkeletonRow key={index}>
          <Skeleton circle height={36} width={36} />
          <S.SkeletonLines>
            <Skeleton height={14} width={64} />
            <Skeleton height={10} width={96} />
          </S.SkeletonLines>
          <Skeleton height={14} width={72} />
        </S.SkeletonRow>
      ));
    }

    if (!visibleWallets.length) {
      return (
        <S.Empty>{searchTerm.trim() ? `No wallet matches "${searchTerm.trim()}"` : 'You hold no coins yet'}</S.Empty>
      );
    }

    return visibleWallets.map((wallet) => {
      const {currency, id} = wallet;
      const balance = getWalletTotal(wallet, reserved);
      const isActive = id === activeWalletId;
      const isDefaultCurrency = currency.ticker === DEFAULT_CURRENCY_TICKER;
      const value = getWalletValue(wallet, prices, reserved);

      return (
        <li key={id}>
          <S.Row
            $isActive={isActive}
            aria-current={isActive ? 'true' : undefined}
            onClick={() => onWalletClick(wallet)}
            ref={isActive ? activeRowRef : undefined}
            type="button"
          >
            <S.Logo alt="" src={currency.logo} />
            <S.Name>
              <S.Ticker>
                {currency.ticker}
                {currency.domain ? (
                  <MdiIcon aria-label="External currency" path={mdiWeb} size="14px" title="External currency" />
                ) : null}
              </S.Ticker>
              <S.Detail>{getDetail(wallet)}</S.Detail>
            </S.Name>
            <S.Amounts>
              <S.Balance $isEmpty={balance === 0}>{balance.toLocaleString()}</S.Balance>
              {!isDefaultCurrency && value !== null && balance > 0 ? (
                <S.Value>
                  ≈ {value.toLocaleString()} {DEFAULT_CURRENCY_TICKER}
                </S.Value>
              ) : null}
            </S.Amounts>
          </S.Row>
        </li>
      );
    });
  };

  return (
    <S.Container className={className}>
      <S.Controls>
        <S.SearchContainer>
          <S.SearchIcon aria-hidden="true" path={mdiMagnify} size="18px" />
          <S.SearchInput
            aria-label="Search wallets"
            onChange={handleSearchChange}
            placeholder="Search wallets"
            type="text"
            value={searchTerm}
          />
        </S.SearchContainer>
        <S.SortSelect aria-label="Sort wallets" onChange={handleSortChange} value={sort}>
          {WALLET_SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </S.SortSelect>
      </S.Controls>
      <S.List aria-busy={isLoading} aria-label="Your wallets" ref={listRef}>
        {renderRows()}
        {renderEmptyWalletsToggle()}
      </S.List>
    </S.Container>
  );
};

export default WalletList;
