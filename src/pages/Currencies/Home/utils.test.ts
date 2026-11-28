import {
  buildSearchParams,
  clearRememberedPages,
  CurrencyPage,
  CurrencyScope,
  CurrencySort,
  DEFAULT_QUERY,
  formatAmount,
  getRememberedPage,
  getRequestParams,
  getSummary,
  isNewCurrency,
  PAGE_SIZE,
  parseSearchParams,
  rememberPage,
  rememberScroll,
  takeRememberedScroll,
} from './utils';

const makePage = (count: number): CurrencyPage => ({count, next: null, previous: null, results: []});

beforeEach(() => {
  clearRememberedPages();
});

describe('the address of the list', () => {
  it('leaves the defaults out', () => {
    expect(buildSearchParams(DEFAULT_QUERY).toString()).toBe('');
  });

  it('holds everything that differs from the defaults and reads it back', () => {
    const query = {page: 3, scope: CurrencyScope.HELD, search: 'bon', sort: CurrencySort.NEWEST};
    const params = buildSearchParams(query);

    expect(params.toString()).toBe('q=bon&show=held&sort=newest&page=3');
    expect(parseSearchParams(params, true)).toEqual(query);
  });

  it('falls back to the defaults for anything it does not understand', () => {
    const params = new URLSearchParams('q=%20%20&show=everything&sort=cheapest&page=-2');

    expect(parseSearchParams(params, true)).toEqual(DEFAULT_QUERY);
    expect(parseSearchParams(new URLSearchParams('page=1.5'), true).page).toBe(1);
    expect(parseSearchParams(new URLSearchParams('page=abc'), true).page).toBe(1);
  });

  it('trims the search', () => {
    expect(parseSearchParams(new URLSearchParams('q=%20gold%20'), true).search).toBe('gold');
  });

  it('ignores the scopes that are about the member for a visitor', () => {
    const params = new URLSearchParams('show=created&sort=price');

    expect(parseSearchParams(params, false)).toEqual({...DEFAULT_QUERY, sort: CurrencySort.PRICE});
  });
});

describe('getRequestParams', () => {
  it('asks for the most held currencies by default', () => {
    expect(getRequestParams(DEFAULT_QUERY, null)).toEqual({
      held: undefined,
      ordering: '-holder_count',
      owner: undefined,
      page: 1,
      page_size: PAGE_SIZE,
      search: undefined,
    });
  });

  it.each([
    [CurrencySort.HOLDERS, '-holder_count'],
    [CurrencySort.NEWEST, '-created_date'],
    [CurrencySort.OLDEST, 'created_date'],
    [CurrencySort.PRICE, '-price'],
    [CurrencySort.SUPPLY, '-total_minted'],
    [CurrencySort.TICKER, 'ticker'],
  ])('orders "%s" by %s', (sort, ordering) => {
    expect(getRequestParams({...DEFAULT_QUERY, sort}, null).ordering).toBe(ordering);
  });

  it('narrows the list to what the member holds or created', () => {
    const held = getRequestParams({...DEFAULT_QUERY, page: 2, scope: CurrencyScope.HELD, search: 'tea'}, 7);
    expect(held).toMatchObject({held: true, owner: undefined, page: 2, search: 'tea'});

    const created = getRequestParams({...DEFAULT_QUERY, scope: CurrencyScope.CREATED}, 7);
    expect(created).toMatchObject({held: undefined, owner: 7});
  });
});

describe('getSummary', () => {
  it('counts the currencies of the community', () => {
    expect(getSummary(82, DEFAULT_QUERY)).toBe('82 currencies created by the community');
    expect(getSummary(1, DEFAULT_QUERY)).toBe('1 currency created by the community');
    expect(getSummary(1234, DEFAULT_QUERY)).toBe('1,234 currencies created by the community');
  });

  it('says what a search matched', () => {
    expect(getSummary(2, {...DEFAULT_QUERY, search: 'bon'})).toBe('2 currencies match “bon”');
    expect(getSummary(1, {...DEFAULT_QUERY, search: 'bon'})).toBe('1 currency matches “bon”');
    expect(getSummary(0, {...DEFAULT_QUERY, search: 'zzz'})).toBe('No currencies match “zzz”');
  });

  it('says whose currencies are listed', () => {
    expect(getSummary(12, {...DEFAULT_QUERY, scope: CurrencyScope.HELD})).toBe('12 currencies in your wallets');
    expect(getSummary(1, {...DEFAULT_QUERY, scope: CurrencyScope.CREATED})).toBe('1 currency created by you');
    expect(getSummary(0, {...DEFAULT_QUERY, scope: CurrencyScope.CREATED})).toBe('No currencies created by you');
    expect(getSummary(1, {...DEFAULT_QUERY, scope: CurrencyScope.HELD, search: 'tea'})).toBe(
      '1 currency in your wallets matches “tea”',
    );
  });
});

describe('formatAmount', () => {
  it('writes out everything below a million', () => {
    expect(formatAmount(0)).toBe('0');
    expect(formatAmount(30000)).toBe('30,000');
    expect(formatAmount(999999)).toBe('999,999');
  });

  it('rounds the large amounts', () => {
    expect(formatAmount(1_000_000)).toBe('1M');
    expect(formatAmount(1_540_000)).toBe('1.5M');
    expect(formatAmount(1_000_000_000)).toBe('1B');
  });
});

describe('isNewCurrency', () => {
  const now = new Date('2026-11-28T12:00:00Z');

  it('is true for the first thirty days', () => {
    expect(isNewCurrency('2026-11-28T11:00:00Z', now)).toBe(true);
    expect(isNewCurrency('2026-10-30T12:00:00Z', now)).toBe(true);
    expect(isNewCurrency('2026-10-28T12:00:00Z', now)).toBe(false);
    expect(isNewCurrency(new Date('2025-06-14T00:00:00Z'), now)).toBe(false);
  });
});

describe('remembered pages', () => {
  it('returns a page that was shown before', () => {
    expect(getRememberedPage('a')).toBeNull();

    rememberPage('a', makePage(1));
    expect(getRememberedPage('a')).toEqual(makePage(1));

    rememberPage('a', makePage(2));
    expect(getRememberedPage('a')).toEqual(makePage(2));
  });

  it('forgets the pages that were opened longest ago', () => {
    for (let index = 0; index < 40; index += 1) rememberPage(`page-${index}`, makePage(index));
    // Opening the first page again makes the second one the oldest
    rememberPage('page-0', makePage(0));
    rememberPage('one-more', makePage(99));

    expect(getRememberedPage('page-0')).not.toBeNull();
    expect(getRememberedPage('page-1')).toBeNull();
    expect(getRememberedPage('page-2')).not.toBeNull();
    expect(getRememberedPage('one-more')).not.toBeNull();
  });
});

describe('remembered scroll position', () => {
  it('is handed out once, and only for the list it was left on', () => {
    expect(takeRememberedScroll('page=2')).toBeNull();

    rememberScroll('page=2', 1500);
    expect(takeRememberedScroll('page=2')).toBe(1500);
    expect(takeRememberedScroll('page=2')).toBeNull();

    rememberScroll('page=2', 1500);
    expect(takeRememberedScroll('page=3')).toBeNull();
    expect(takeRememberedScroll('page=2')).toBeNull();
  });
});
