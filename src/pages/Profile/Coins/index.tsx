import {ChangeEvent, useEffect, useMemo, useState} from 'react';
import {useSelector} from 'react-redux';
import {useNavigationType, useParams, useSearchParams} from 'react-router-dom';
import {mdiAlertCircleOutline, mdiCircleMultipleOutline} from '@mdi/js';

import {getUserWallets} from 'api/userWallets';
import CurrencyCardSkeleton from 'components/CurrencyCardSkeleton';
import {useScrollRestoration, useUser} from 'hooks';
import {getSelf} from 'selectors/state';
import {SFC, UserWallet} from 'types';
import {displayErrorToast} from 'utils/toasts';

import TabMessage from '../TabMessage';
import TabToolbar from '../TabToolbar';

import CoinCard from './CoinCard';
import * as S from './Styles';
import {
  buildCoinSearchParams,
  COIN_SORT_OPTIONS,
  CoinFilter,
  CoinQuery,
  CoinSort,
  filterWallets,
  getRememberedWallets,
  getSummaryNoun,
  parseCoinSearchParams,
  rememberWallets,
  sortWallets,
} from './utils';

// The coins that are on display and the request they answer. While the request differs from the current one (another
// member was opened), the tab is loading
interface Listing {
  key: string;
  userWallets: UserWallet[];
}

const SKELETON_CARD_COUNT = 4;

const Coins: SFC = ({className}) => {
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [searchParams, setSearchParams] = useSearchParams();
  const {id} = useParams();
  const navigationType = useNavigationType();
  const query = useMemo(() => parseCoinSearchParams(searchParams), [searchParams]);
  const self = useSelector(getSelf);
  const user = useUser(id);
  const userId = id ? parseInt(id, 10) : null;
  // A member and a visitor get different figures for the same coins, so who is asking is part of the key
  const requestKey = `${self.id || 0}:${userId}`;
  // Coming back to the tab shows the coins as they were left, anything else starts from a fresh answer
  const [listing, setListing] = useState<Listing | null>(() => {
    const userWallets = navigationType === 'POP' ? getRememberedWallets(requestKey) : null;
    return userWallets ? {key: requestKey, userWallets} : null;
  });
  const containerRef = useScrollRestoration<HTMLDivElement>(!!listing);
  const hasFailed = failedKey === requestKey;
  const isOwnProfile = !!userId && userId === self.id;
  const userWallets = listing?.key === requestKey ? listing.userWallets : null;
  const createdCount = useMemo(() => filterWallets(userWallets || [], CoinFilter.CREATED).length, [userWallets]);
  // The filter only makes sense while it tells some of the coins apart
  const hasFilters = !!userWallets && createdCount > 0 && createdCount < userWallets.length;
  const filter = hasFilters ? query.filter : CoinFilter.ALL;
  const username = user?.username || 'this member';
  const visibleWallets = useMemo(
    () => (userWallets ? sortWallets(filterWallets(userWallets, filter), query.sort) : []),
    [filter, query.sort, userWallets],
  );

  useEffect(() => {
    if (!userId) return;

    let isCurrent = true;

    (async () => {
      try {
        const response = await getUserWallets(userId);
        if (!isCurrent) return;

        rememberWallets(requestKey, response);
        setFailedKey(null);
        setListing({key: requestKey, userWallets: response});
      } catch (error) {
        if (!isCurrent) return;

        displayErrorToast('Error fetching coins');
        setFailedKey(requestKey);
      }
    })();

    return () => {
      isCurrent = false;
    };
  }, [requestKey, retryCount, userId]);

  const handleFilterClick = (value: CoinFilter) => {
    if (value !== filter) updateQuery({filter: value});
  };

  const handleRetryClick = () => {
    setFailedKey(null);
    setRetryCount((count) => count + 1);
  };

  const handleSortChange = (event: ChangeEvent<HTMLSelectElement>) => {
    updateQuery({sort: event.target.value as CoinSort});
  };

  const updateQuery = (changes: Partial<CoinQuery>) => {
    setSearchParams(buildCoinSearchParams({...query, filter, ...changes}), {replace: true});
  };

  const renderContent = () => {
    if (!userWallets) {
      if (hasFailed) {
        return (
          <TabMessage
            actionText="Try again"
            description="Check your connection and try again."
            icon={mdiAlertCircleOutline}
            isAlert
            onActionClick={handleRetryClick}
            title="The coins could not be loaded"
          />
        );
      }

      return (
        <S.Cards aria-busy="true" aria-label="Loading coins">
          {Array.from({length: SKELETON_CARD_COUNT}, (_, index) => (
            <CurrencyCardSkeleton key={index} />
          ))}
        </S.Cards>
      );
    }

    if (!userWallets.length) {
      if (isOwnProfile) {
        return (
          <TabMessage
            actionText="Explore currencies"
            description="Coins you buy, earn or receive from other members show up here."
            icon={mdiCircleMultipleOutline}
            title="You have no coins yet"
            to="/currencies/home"
          />
        );
      }

      return (
        <TabMessage
          description="Coins they buy, earn or receive from other members show up here."
          icon={mdiCircleMultipleOutline}
          title={`${username} has no coins yet`}
        />
      );
    }

    return (
      <S.Cards>
        {visibleWallets.map((userWallet) => (
          <CoinCard isOwnProfile={isOwnProfile} key={userWallet.id} userWallet={userWallet} username={username} />
        ))}
      </S.Cards>
    );
  };

  const renderControls = () => {
    if (!userWallets || userWallets.length < 2) return null;

    return (
      <>
        {hasFilters ? (
          <S.Filters aria-label="Coins to show" role="group">
            <S.FilterButton
              $isActive={filter === CoinFilter.ALL}
              aria-pressed={filter === CoinFilter.ALL}
              onClick={() => handleFilterClick(CoinFilter.ALL)}
              type="button"
            >
              All
              <S.FilterCount>{userWallets.length.toLocaleString()}</S.FilterCount>
            </S.FilterButton>
            <S.FilterButton
              $isActive={filter === CoinFilter.CREATED}
              aria-label={`Created by ${isOwnProfile ? 'you' : username}, ${createdCount.toLocaleString()}`}
              aria-pressed={filter === CoinFilter.CREATED}
              onClick={() => handleFilterClick(CoinFilter.CREATED)}
              type="button"
            >
              Created
              <S.FilterCount>{createdCount.toLocaleString()}</S.FilterCount>
            </S.FilterButton>
          </S.Filters>
        ) : null}
        <S.SortSelect aria-label="Sort coins" onChange={handleSortChange} value={query.sort}>
          {COIN_SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </S.SortSelect>
      </>
    );
  };

  const renderSummary = () => {
    if (!userWallets) return hasFailed ? 'Coins' : null;

    const count = visibleWallets.length;
    const creator = filter === CoinFilter.CREATED ? ` created by ${isOwnProfile ? 'you' : username}` : '';

    return (
      <>
        <strong>{count ? count.toLocaleString() : 'No'}</strong> {getSummaryNoun(count)}
        {creator}
      </>
    );
  };

  return (
    <S.Container className={className} ref={containerRef}>
      <TabToolbar summary={renderSummary()}>{renderControls()}</TabToolbar>
      {renderContent()}
    </S.Container>
  );
};

export default Coins;
