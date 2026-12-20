import {ChangeEvent, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {useNavigationType, useSearchParams} from 'react-router-dom';
import {
  mdiAlertCircleOutline,
  mdiClose,
  mdiMagnify,
  mdiPlusCircleOutline,
  mdiTagOutline,
  mdiWalletOutline,
} from '@mdi/js';
import MdiIcon from '@mdi/react';

import {getCurrencies as getCurrencyCount} from 'api/currencies';
import CurrencyCard from 'components/CurrencyCard';
import CurrencyCardSkeleton from 'components/CurrencyCardSkeleton';
import {getCurrencies} from 'dispatchers/currencies';
import {useIsAuthenticated, useRequireAuthentication, useToggle} from 'hooks';
import CurrencyModal from 'modals/CurrencyModal';
import {getSelf} from 'selectors/state';
import {AppDispatch, SFC} from 'types';
import {ANALYTICS_SCROLL_ROOT_SELECTOR} from 'utils/analyticsAttributes';
import {displayErrorToast} from 'utils/toasts';

import CreateCurrencyBanner from './CreateCurrencyBanner';
import FeaturedCurrencies from './FeaturedCurrencies';
import * as S from './Styles';
import {
  buildSearchParams,
  CURRENCY_LIST_LINK_STATE,
  CURRENCY_SORT_OPTIONS,
  CurrencyPage,
  CurrencyQuery,
  CurrencyScope,
  CurrencySort,
  getRememberedPage,
  getRequestKey,
  getRequestParams,
  getScopeOptions,
  getSummary,
  PAGE_SIZE,
  parseSearchParams,
  rememberPage,
  rememberScroll,
  takeRememberedScroll,
} from './utils';

// The page that is on display, the request it answers and what was asked for. While the request differs from the
// current one, the page is kept in place and dimmed, so changing the search, the order or the page never collapses
// the list, and the line above the list keeps describing the currencies that are actually shown
interface Listing {
  key: string;
  page: CurrencyPage;
  query: CurrencyQuery;
}

type ScopeCounts = Partial<Record<CurrencyScope, number>>;

const SEARCH_DEBOUNCE_DELAY_MS = 300;
const SKELETON_CARD_COUNT = 6;

const Home: SFC = ({className}) => {
  const [currencyModalIsOpen, toggleCurrencyModal] = useToggle(false);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [scopeCounts, setScopeCounts] = useState<ScopeCounts>({});
  const [searchParams, setSearchParams] = useSearchParams();
  const isAuthenticated = useIsAuthenticated();
  const self = useSelector(getSelf);
  const query = useMemo(() => parseSearchParams(searchParams, isAuthenticated), [isAuthenticated, searchParams]);
  const requestParams = useMemo(() => getRequestParams(query, self.id), [query, self.id]);
  // A member and a visitor get different figures for the same request, so who is asking is part of the key
  const requestKey = `${self.id || 0}:${getRequestKey(requestParams)}`;
  // These two start from what the address says, so they come after it is read
  const [listing, setListing] = useState<Listing | null>(() => {
    const page = getRememberedPage(requestKey);
    return page ? {key: requestKey, page, query} : null;
  });
  const [searchValue, setSearchValue] = useState(query.search);
  const containerRef = useRef<HTMLDivElement>(null);
  const dispatch = useDispatch<AppDispatch>();
  const exploreRef = useRef<HTMLElement>(null);
  const locationSearchRef = useRef('');
  const navigationType = useNavigationType();
  const queryRef = useRef(query);
  const requireAuthentication = useRequireAuthentication();
  const scrollTopRef = useRef(0);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const hasFailed = failedKey === requestKey;
  const isLoading = !hasFailed && listing?.key !== requestKey;

  locationSearchRef.current = searchParams.toString();
  queryRef.current = query;

  // Coming back to the list (the browser's back button, or "All Currencies" on a currency opened from here) lands on
  // the spot it was left at. The page on display is the remembered one, so the list is as tall as it was
  useLayoutEffect(() => {
    const scrollRoot = containerRef.current?.closest<HTMLElement>(ANALYTICS_SCROLL_ROOT_SELECTOR);
    const top = takeRememberedScroll(locationSearchRef.current);
    if (!scrollRoot || top === null || navigationType !== 'POP' || !getRememberedPage(requestKey)) return;

    scrollRoot.scrollTop = top;
    scrollTopRef.current = top;
    // Only the arrival counts, later changes of the list start from where the visitor is
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const scrollRoot = containerRef.current?.closest<HTMLElement>(ANALYTICS_SCROLL_ROOT_SELECTOR);
    if (!scrollRoot) return;

    const handleScroll = () => {
      scrollTopRef.current = scrollRoot.scrollTop;
    };

    scrollRoot.addEventListener('scroll', handleScroll, {passive: true});

    return () => {
      scrollRoot.removeEventListener('scroll', handleScroll);
      rememberScroll(locationSearchRef.current, scrollTopRef.current);
    };
  }, []);

  useEffect(() => {
    let isCurrent = true;

    const rememberedPage = getRememberedPage(requestKey);
    if (rememberedPage) setListing({key: requestKey, page: rememberedPage, query});

    (async () => {
      try {
        const page = await dispatch(getCurrencies(requestParams));
        if (!isCurrent) return;

        rememberPage(requestKey, page);
        setFailedKey(null);
        setListing({key: requestKey, page, query});
      } catch (error) {
        if (!isCurrent) return;

        // The list can get shorter while a later page of it is open, the first page always exists
        if (queryRef.current.page > 1) {
          setSearchParams(buildSearchParams({...queryRef.current, page: 1}), {replace: true});
          return;
        }

        displayErrorToast('Error fetching currencies');
        setFailedKey(requestKey);
      }
    })();

    return () => {
      isCurrent = false;
    };
    // requestKey stands for requestParams and for the query they were made from
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, requestKey, retryCount, setSearchParams]);

  // The counts on the "All", "For sale", "Holding" and "Created by you" buttons. They are a detail, so a failed
  // request only leaves a button without its count
  useEffect(() => {
    let isCurrent = true;

    const requests: [CurrencyScope, {for_sale?: boolean; held?: boolean; owner?: number}][] = [
      [CurrencyScope.ALL, {}],
      [CurrencyScope.FOR_SALE, {for_sale: true}],
    ];

    if (isAuthenticated && self.id) {
      requests.push([CurrencyScope.CREATED, {owner: self.id}], [CurrencyScope.HELD, {held: true}]);
    }

    requests.forEach(async ([scope, params]) => {
      try {
        const {count} = await getCurrencyCount({...params, page_size: 1});
        if (isCurrent) setScopeCounts((counts) => ({...counts, [scope]: count}));
      } catch (error) {
        // The button stays without a count
      }
    });

    return () => {
      isCurrent = false;
    };
  }, [isAuthenticated, self.id]);

  useEffect(() => {
    const search = searchValue.trim();
    if (search === queryRef.current.search) return;

    const timeoutId = window.setTimeout(() => {
      setSearchParams(buildSearchParams({...queryRef.current, page: 1, search}), {replace: true});
    }, SEARCH_DEBOUNCE_DELAY_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [searchValue, setSearchParams]);

  const handleClearSearchClick = () => {
    setSearchValue('');
    updateQuery({page: 1, search: ''});
    searchInputRef.current?.focus();
  };

  const handleCreateCurrencyClick = () => {
    if (!requireAuthentication('create your own currency')) return;
    toggleCurrencyModal();
  };

  const handlePageChange = (page: number) => {
    updateQuery({page});

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    exploreRef.current?.scrollIntoView({behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start'});
  };

  const handleResetClick = () => {
    setSearchValue('');
    updateQuery({page: 1, scope: CurrencyScope.ALL, search: ''});
  };

  const handleRetryClick = () => {
    setFailedKey(null);
    setRetryCount((count) => count + 1);
  };

  const handleScopeClick = (scope: CurrencyScope) => {
    if (scope !== query.scope) updateQuery({page: 1, scope});
  };

  const handleSearchChange = (event: ChangeEvent<HTMLInputElement>) => {
    setSearchValue(event.target.value);
  };

  const handleSortChange = (event: ChangeEvent<HTMLSelectElement>) => {
    updateQuery({page: 1, sort: event.target.value as CurrencySort});
  };

  const updateQuery = (changes: Partial<CurrencyQuery>) => {
    setSearchParams(buildSearchParams({...query, ...changes}), {replace: true});
  };

  const renderEmptyState = () => {
    if (query.search) {
      return (
        <S.EmptyState>
          <S.EmptyIcon>
            <MdiIcon aria-hidden="true" path={mdiMagnify} size="26px" />
          </S.EmptyIcon>
          <S.EmptyTitle>No currencies match “{query.search}”</S.EmptyTitle>
          <S.EmptyDescription>Try a ticker, the name of an owner, or a word from a description.</S.EmptyDescription>
          <S.EmptyAction onClick={handleClearSearchClick} type="button">
            Clear search
          </S.EmptyAction>
        </S.EmptyState>
      );
    }

    if (query.scope === CurrencyScope.CREATED) {
      return (
        <S.EmptyState>
          <S.EmptyIcon>
            <MdiIcon aria-hidden="true" path={mdiPlusCircleOutline} size="26px" />
          </S.EmptyIcon>
          <S.EmptyTitle>You have not created a currency yet</S.EmptyTitle>
          <S.EmptyDescription>All it takes is a ticker, a logo, and a minute.</S.EmptyDescription>
          <S.EmptyAction onClick={handleCreateCurrencyClick} type="button">
            Create currency
          </S.EmptyAction>
        </S.EmptyState>
      );
    }

    if (query.scope === CurrencyScope.FOR_SALE) {
      return (
        <S.EmptyState>
          <S.EmptyIcon>
            <MdiIcon aria-hidden="true" path={mdiTagOutline} size="26px" />
          </S.EmptyIcon>
          <S.EmptyTitle>Nothing is for sale right now</S.EmptyTitle>
          <S.EmptyDescription>
            Nobody is offering coins at the moment. You can still offer to buy on the page of any currency.
          </S.EmptyDescription>
          <S.EmptyAction onClick={handleResetClick} type="button">
            Explore all currencies
          </S.EmptyAction>
        </S.EmptyState>
      );
    }

    if (query.scope === CurrencyScope.HELD) {
      return (
        <S.EmptyState>
          <S.EmptyIcon>
            <MdiIcon aria-hidden="true" path={mdiWalletOutline} size="26px" />
          </S.EmptyIcon>
          <S.EmptyTitle>Your wallet is empty</S.EmptyTitle>
          <S.EmptyDescription>Coins you buy, earn or receive from other members show up here.</S.EmptyDescription>
          <S.EmptyAction onClick={handleResetClick} type="button">
            Explore all currencies
          </S.EmptyAction>
        </S.EmptyState>
      );
    }

    return (
      <S.EmptyState>
        <S.EmptyTitle>No currencies yet</S.EmptyTitle>
        <S.EmptyDescription>The first currency of the community could be yours.</S.EmptyDescription>
      </S.EmptyState>
    );
  };

  const renderResults = () => {
    if (!listing) {
      if (hasFailed) {
        return (
          <S.EmptyState role="alert">
            <S.EmptyIcon>
              <MdiIcon aria-hidden="true" path={mdiAlertCircleOutline} size="26px" />
            </S.EmptyIcon>
            <S.EmptyTitle>The currencies could not be loaded</S.EmptyTitle>
            <S.EmptyDescription>Check your connection and try again.</S.EmptyDescription>
            <S.EmptyAction onClick={handleRetryClick} type="button">
              Try again
            </S.EmptyAction>
          </S.EmptyState>
        );
      }

      const skeletonCards = Array.from({length: SKELETON_CARD_COUNT}, (_, index) => (
        <CurrencyCardSkeleton key={index} />
      ));

      return (
        <S.CardsContainer aria-busy="true" aria-label="Loading currencies">
          {skeletonCards}
        </S.CardsContainer>
      );
    }

    const {count, results} = listing.page;

    return (
      <S.Results $isLoading={isLoading} aria-busy={isLoading}>
        {results.length ? (
          <S.CardsContainer>
            {results.map((currency) => (
              <CurrencyCard currency={currency} key={currency.id} linkState={CURRENCY_LIST_LINK_STATE} />
            ))}
          </S.CardsContainer>
        ) : (
          renderEmptyState()
        )}
        <S.Pagination
          currentPage={query.page}
          onPageChange={handlePageChange}
          totalPages={Math.ceil(count / PAGE_SIZE)}
        />
      </S.Results>
    );
  };

  const renderScopes = () => {
    return (
      <S.Scopes aria-label="Currencies to show" role="group">
        {getScopeOptions(isAuthenticated).map(({label, value}) => {
          const count = scopeCounts[value];

          return (
            <S.ScopeButton
              $isActive={query.scope === value}
              aria-pressed={query.scope === value}
              key={value}
              onClick={() => handleScopeClick(value)}
              type="button"
            >
              {label}
              {count !== undefined && <S.ScopeCount>{count.toLocaleString()}</S.ScopeCount>}
            </S.ScopeButton>
          );
        })}
      </S.Scopes>
    );
  };

  const renderSummary = () => {
    // Until the first currencies arrive the line says what the list is for
    if (!listing) return 'Select a currency to buy or sell it and to see its holders and whitepaper.';
    return getSummary(listing.page.count, listing.query);
  };

  return (
    <>
      <S.Container className={className} ref={containerRef}>
        <S.Content>
          <S.Introduction>
            <div>
              <S.PageTitle>Community currencies</S.PageTitle>
              <S.IntroductionDescription>
                Discover community coins, buy and sell them, and see what you can do with them.
              </S.IntroductionDescription>
            </div>
          </S.Introduction>
          <FeaturedCurrencies />
          <S.Explore aria-labelledby="explore-currencies-title" ref={exploreRef}>
            <S.SectionHeader>
              <S.SectionHeading>
                <S.SectionTitle id="explore-currencies-title">Explore currencies</S.SectionTitle>
                <S.SectionDescription aria-live="polite">{renderSummary()}</S.SectionDescription>
              </S.SectionHeading>
              <S.FiltersContainer>
                <S.SearchContainer>
                  <S.SearchIcon icon={mdiMagnify} size={20} totalSize="unset" />
                  <S.SearchInput
                    $hasValue={!!searchValue}
                    aria-label="Search currencies"
                    autoComplete="off"
                    enterKeyHint="search"
                    onChange={handleSearchChange}
                    placeholder="Search by ticker, owner, or keyword"
                    ref={searchInputRef}
                    spellCheck={false}
                    type="text"
                    value={searchValue}
                  />
                  {searchValue && (
                    <S.ClearSearchButton aria-label="Clear search" onClick={handleClearSearchClick} type="button">
                      <MdiIcon aria-hidden="true" path={mdiClose} size="16px" />
                    </S.ClearSearchButton>
                  )}
                </S.SearchContainer>
                <S.SortSelect aria-label="Sort currencies" onChange={handleSortChange} value={query.sort}>
                  {CURRENCY_SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </S.SortSelect>
              </S.FiltersContainer>
            </S.SectionHeader>
            {renderScopes()}
            {renderResults()}
          </S.Explore>
          <CreateCurrencyBanner onCreateClick={handleCreateCurrencyClick} />
        </S.Content>
      </S.Container>
      {currencyModalIsOpen ? <CurrencyModal close={toggleCurrencyModal} /> : null}
    </>
  );
};

export default Home;
