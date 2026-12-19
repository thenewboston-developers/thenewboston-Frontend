import {CurrencyListing, GetCurrenciesParams, PaginatedResponse} from 'types';

export enum CurrencyScope {
  ALL = 'all',
  CREATED = 'created',
  FOR_SALE = 'for-sale',
  HELD = 'held',
}

export enum CurrencySort {
  HOLDERS = 'holders',
  NEWEST = 'newest',
  OLDEST = 'oldest',
  PRICE = 'price',
  SUPPLY = 'supply',
  TICKER = 'ticker',
  TRADED = 'traded',
}

// What the list is showing. It lives in the address of the page, so a reload, a shared link and the way back from a
// currency all land on the same currencies
export interface CurrencyQuery {
  page: number;
  scope: CurrencyScope;
  search: string;
  sort: CurrencySort;
}

export type CurrencyPage = PaginatedResponse<CurrencyListing>;

// Tells the page of the currency that it was opened from the list, so its way back can return to the same spot
export const CURRENCY_LIST_LINK_STATE = {fromCurrencyList: true};

// The scopes that are about the member mean nothing to a visitor
export const CURRENCY_SCOPE_OPTIONS = [
  {isPersonal: false, label: 'All', value: CurrencyScope.ALL},
  {isPersonal: false, label: 'For sale', value: CurrencyScope.FOR_SALE},
  {isPersonal: true, label: 'Holding', value: CurrencyScope.HELD},
  {isPersonal: true, label: 'Created by you', value: CurrencyScope.CREATED},
];

export const CURRENCY_SORT_OPTIONS = [
  {label: 'Most holders', value: CurrencySort.HOLDERS},
  {label: 'Recently traded', value: CurrencySort.TRADED},
  {label: 'Highest price', value: CurrencySort.PRICE},
  {label: 'Largest supply', value: CurrencySort.SUPPLY},
  {label: 'Newest', value: CurrencySort.NEWEST},
  {label: 'Oldest', value: CurrencySort.OLDEST},
  {label: 'Ticker A to Z', value: CurrencySort.TICKER},
];

export const DEFAULT_QUERY: CurrencyQuery = {
  page: 1,
  scope: CurrencyScope.ALL,
  search: '',
  sort: CurrencySort.HOLDERS,
};

// Fills the last row at two, three and four cards per row
export const PAGE_SIZE = 24;

const MAX_REMEMBERED_PAGES = 40;

const ORDERINGS: Record<CurrencySort, string> = {
  [CurrencySort.HOLDERS]: '-holder_count',
  [CurrencySort.NEWEST]: '-created_date',
  [CurrencySort.OLDEST]: 'created_date',
  [CurrencySort.PRICE]: '-price',
  [CurrencySort.SUPPLY]: '-total_minted',
  [CurrencySort.TICKER]: 'ticker',
  [CurrencySort.TRADED]: '-last_trade_date',
};

const PARAMS = {page: 'page', scope: 'show', search: 'q', sort: 'sort'};

// The pages that were shown before, by request. A page that is opened again (most often on the way back from a
// currency) appears at once and is then brought up to date
const rememberedPages = new Map<string, CurrencyPage>();

let rememberedScroll: {search: string; top: number} | null = null;

export const buildSearchParams = (query: CurrencyQuery): URLSearchParams => {
  const params = new URLSearchParams();

  if (query.search) params.set(PARAMS.search, query.search);
  if (query.scope !== DEFAULT_QUERY.scope) params.set(PARAMS.scope, query.scope);
  if (query.sort !== DEFAULT_QUERY.sort) params.set(PARAMS.sort, query.sort);
  if (query.page !== DEFAULT_QUERY.page) params.set(PARAMS.page, String(query.page));

  return params;
};

export const clearRememberedPages = () => {
  rememberedPages.clear();
  rememberedScroll = null;
};

export const getRememberedPage = (key: string): CurrencyPage | null => rememberedPages.get(key) || null;

export const getRequestKey = (params: GetCurrenciesParams): string => JSON.stringify(params);

export const getRequestParams = (query: CurrencyQuery, selfId: number | null): GetCurrenciesParams => ({
  for_sale: query.scope === CurrencyScope.FOR_SALE ? true : undefined,
  held: query.scope === CurrencyScope.HELD ? true : undefined,
  ordering: ORDERINGS[query.sort],
  owner: query.scope === CurrencyScope.CREATED && selfId ? selfId : undefined,
  page: query.page,
  page_size: PAGE_SIZE,
  search: query.search || undefined,
});

export const getSummary = (count: number, {scope, search}: CurrencyQuery): string => {
  const currencies = `${count ? count.toLocaleString() : 'No'} ${count === 1 ? 'currency' : 'currencies'}`;
  const matching = search ? ` ${count === 1 ? 'matches' : 'match'} “${search}”` : '';

  if (scope === CurrencyScope.CREATED) return `${currencies} created by you${matching}`;
  if (scope === CurrencyScope.FOR_SALE) return `${currencies} with coins for sale right now${matching}`;
  if (scope === CurrencyScope.HELD) return `${currencies} in your wallet${matching}`;
  if (search) return `${currencies}${matching}`;
  return `${currencies} created by the community`;
};

export const getScopeOptions = (isAuthenticated: boolean) =>
  CURRENCY_SCOPE_OPTIONS.filter(({isPersonal}) => isAuthenticated || !isPersonal);

// Anything the address does not say, or says wrong, falls back to the default. The scopes that are about the member
// mean nothing to a visitor
export const parseSearchParams = (params: URLSearchParams, isAuthenticated: boolean): CurrencyQuery => {
  const page = Number(params.get(PARAMS.page));
  const scope = params.get(PARAMS.scope) as CurrencyScope;
  const sort = params.get(PARAMS.sort) as CurrencySort;
  const isKnownScope = getScopeOptions(isAuthenticated).some(({value}) => value === scope);

  return {
    page: Number.isInteger(page) && page > 0 ? page : DEFAULT_QUERY.page,
    scope: isKnownScope ? scope : DEFAULT_QUERY.scope,
    search: (params.get(PARAMS.search) || '').trim(),
    sort: Object.values(CurrencySort).includes(sort) ? sort : DEFAULT_QUERY.sort,
  };
};

export const rememberPage = (key: string, page: CurrencyPage) => {
  // Setting a key again moves it to the end, which leaves the page that was opened longest ago in front
  rememberedPages.delete(key);
  rememberedPages.set(key, page);

  if (rememberedPages.size > MAX_REMEMBERED_PAGES) {
    rememberedPages.delete(rememberedPages.keys().next().value as string);
  }
};

export const rememberScroll = (search: string, top: number) => {
  rememberedScroll = {search, top};
};

// The scroll position belongs to one exact list. It is handed out once, so a later visit starts at the top again
export const takeRememberedScroll = (search: string): number | null => {
  const remembered = rememberedScroll;
  rememberedScroll = null;

  return remembered && remembered.search === search ? remembered.top : null;
};
