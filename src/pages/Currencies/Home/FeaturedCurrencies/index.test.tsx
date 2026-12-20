import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getFeaturedCurrencies} from 'api/featuredCurrencies';
import {CurrencyListing, FeaturedCurrency} from 'types';

import FeaturedCurrencies from './index';
import {clearRememberedFeaturedCurrencies} from './utils';

jest.mock('api/featuredCurrencies', () => ({getFeaturedCurrencies: jest.fn()}));
let mockViewer: number | null = null;
jest.mock('react-redux', () => ({
  useSelector: (selector: (state: unknown) => unknown) => selector({self: {id: mockViewer}}),
}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
const mockGetFeaturedCurrencies = getFeaturedCurrencies as jest.MockedFunction<typeof getFeaturedCurrencies>;
let container: HTMLDivElement;
let root: Root;

const makeFeaturedCurrency = (
  id: number,
  ticker: string,
  overrides: Partial<FeaturedCurrency> = {},
  currencyOverrides: Partial<CurrencyListing> = {},
): FeaturedCurrency => ({
  accent_color: '#c4b5fd',
  currency: {
    asset_pair_id: id + 100,
    created_date: '2025-06-14T00:06:32Z',
    description: `${ticker} in the words of its owner`,
    domain: null,
    holder_count: id + 4,
    id: id + 30,
    logo: `${ticker}.png`,
    owner: {avatar: null, id: id + 60, username: `${ticker.toLowerCase()}_owner`},
    price: id * 10,
    ticker,
    total_minted: 100000,
    user_balance: null,
    ...currencyOverrides,
  } as unknown as CurrencyListing,
  description: '',
  headline: '',
  id,
  link_label: '',
  link_url: '',
  note: '',
  position: id,
  ...overrides,
});
const BNSI = makeFeaturedCurrency(1, 'BNSI', {
  description: 'Buy real bonsai trees with BNSI.',
  headline: 'Your BNSI. A real bonsai.',
  link_label: 'Shop bonsai trees',
  link_url: 'https://thenewbonsai.com/shop',
  note: 'Pickup only in Brooklyn, NY.',
});
// A link that would run a script. Put together here, since the linter does not want to see one written out
const SCRIPT_LINK = ['javascript', 'alert(1)'].join(':');
const EYE = makeFeaturedCurrency(2, 'EYE', {headline: 'See through the chaos. Meme with meaning.'});
const BEEP = makeFeaturedCurrency(3, 'BEEP');

// A request that stays open until the test answers it
const makePendingRequest = () => {
  let reject: (error: Error) => void = () => undefined;
  let resolve: (featuredCurrencies: FeaturedCurrency[]) => void = () => undefined;
  const promise = new Promise<FeaturedCurrency[]>((resolvePromise, rejectPromise) => {
    reject = rejectPromise;
    resolve = resolvePromise;
  });
  return {promise, reject, resolve};
};

const activeTicker = () => {
  const open = slides().filter((slide) => !content(slide).hasAttribute('inert'));
  expect(open).toHaveLength(1);
  return open[0].getAttribute('aria-label')!.split(': ')[1];
};
const click = async (element: Element) => {
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', {bubbles: true}));
  });
};
const content = (slide: Element) => slide.querySelector('[tabindex="-1"]')!;
const countdown = () => container.querySelector('[data-rotation-progress]');
// What the countdown does when it has run out
const finishCountdown = async () => {
  await act(async () => {
    countdown()!.dispatchEvent(new Event('animationend', {bubbles: true}));
  });
};
const press = async (key: string, options: KeyboardEventInit = {}) => {
  await act(async () => {
    stage().dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key, ...options}));
  });
};
const rail = () => container.querySelector('[aria-label="Choose a featured currency"]');
const render = async () => {
  await act(async () =>
    root.render(
      <MemoryRouter>
        <FeaturedCurrencies />
      </MemoryRouter>,
    ),
  );
};
const rotationButton = () =>
  content(slides().find((slide) => !content(slide).hasAttribute('inert'))!).querySelector('button')!;
const slide = (ticker: string) =>
  slides().find((element) => element.getAttribute('aria-label')!.endsWith(`: ${ticker}`))!;
const slides = () => Array.from(container.querySelectorAll('[aria-roledescription="slide"]'));
const stage = () => slides()[0].parentElement!;
const strip = (ticker: string) => slide(ticker).querySelector(`:scope > button[aria-label="Show ${ticker}"]`)!;
const swipe = async (from: [number, number], to: [number, number]) => {
  const touchEvent = (type: string, key: 'changedTouches' | 'touches', [clientX, clientY]: [number, number]) => {
    const event = new Event(type, {bubbles: true});
    Object.defineProperty(event, key, {value: [{clientX, clientY}]});
    Object.defineProperty(event, key === 'touches' ? 'changedTouches' : 'touches', {value: []});
    return event;
  };

  await act(async () => {
    stage().dispatchEvent(touchEvent('touchstart', 'touches', from));
    stage().dispatchEvent(touchEvent('touchend', 'changedTouches', to));
  });
};

beforeEach(() => {
  clearRememberedFeaturedCurrencies();
  container = document.createElement('div');
  document.body.appendChild(container);
  mockGetFeaturedCurrencies.mockReset().mockResolvedValue([BNSI, EYE, BEEP]);
  mockViewer = null;
  root = createRoot(container);
  window.matchMedia = jest.fn().mockReturnValue({matches: false});
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('loading the featured currencies', () => {
  it('holds their place until they arrive', async () => {
    const request = makePendingRequest();
    mockGetFeaturedCurrencies.mockReturnValue(request.promise);

    await render();

    expect(slides()).toHaveLength(0);
    expect(container.querySelector('section[aria-hidden="true"]')).not.toBeNull();

    await act(async () => request.resolve([BNSI, EYE, BEEP]));

    expect(container.querySelector('section[aria-hidden="true"]')).toBeNull();
    expect(slides().map((element) => element.getAttribute('aria-label'))).toEqual([
      '1 of 3: BNSI',
      '2 of 3: EYE',
      '3 of 3: BEEP',
    ]);
    expect(activeTicker()).toBe('BNSI');
  });

  it('leaves the showcase out when they cannot be loaded', async () => {
    const request = makePendingRequest();
    mockGetFeaturedCurrencies.mockReturnValue(request.promise);

    await render();
    await act(async () => request.reject(new Error('Network Error')));

    expect(container.innerHTML).toBe('');
  });

  it('leaves the showcase out when no currency is featured', async () => {
    mockGetFeaturedCurrencies.mockResolvedValue([]);

    await render();

    expect(container.innerHTML).toBe('');
  });

  it('shows what it showed the last time while it asks again', async () => {
    await render();
    act(() => root.unmount());

    const request = makePendingRequest();
    mockGetFeaturedCurrencies.mockReturnValue(request.promise);
    root = createRoot(container);
    await render();

    expect(slides()).toHaveLength(3);

    await act(async () => request.resolve([EYE, BNSI]));

    expect(slides().map((element) => element.getAttribute('aria-label'))).toEqual(['1 of 2: EYE', '2 of 2: BNSI']);
    expect(activeTicker()).toBe('EYE');
  });

  it('keeps what a member saw from the next viewer', async () => {
    mockViewer = 7;
    await render();
    act(() => root.unmount());

    const request = makePendingRequest();
    mockGetFeaturedCurrencies.mockReturnValue(request.promise);
    mockViewer = null;
    root = createRoot(container);
    await render();

    expect(slides()).toHaveLength(0);
  });
});

describe('a featured currency', () => {
  it('is presented with the words written for it', async () => {
    await render();
    const panel = slide('BNSI');

    expect(panel.querySelector('h2')!.textContent).toBe('Your BNSI.A real bonsai.');
    expect(panel.querySelector('h2 span')!.textContent).toBe('A real bonsai.');
    expect(panel.textContent).toContain('Buy real bonsai trees with BNSI.');
    expect(panel.textContent).not.toContain('BNSI in the words of its owner');
    expect(panel.textContent).toContain('Pickup only in Brooklyn, NY.');
    expect(panel.querySelector('a[href="/profile/61"]')!.textContent).toBe('bnsi_owner');
    expect(Array.from(panel.querySelectorAll('dt')).map((label) => label.textContent)).toEqual([
      'Price',
      'Holders',
      'Supply',
    ]);
    expect(Array.from(panel.querySelectorAll('dd')).map((value) => value.textContent)).toEqual([
      '10 TNB',
      '5',
      '100,000',
    ]);
  });

  it('falls back on its ticker and its own description', async () => {
    await render();
    const panel = slide('BEEP');

    expect(panel.querySelector('h2')!.textContent).toBe('BEEP');
    expect(panel.textContent).toContain('BEEP in the words of its owner');
  });

  it('leads to the page outside of the platform in a new tab, and to its own page', async () => {
    await render();
    const links = Array.from(content(slide('BNSI')).querySelectorAll('a')).slice(1);

    expect(links.map((link) => link.textContent)).toEqual(['Shop bonsai trees', 'Explore BNSI']);
    expect(links[0].getAttribute('href')).toBe('https://thenewbonsai.com/shop');
    expect(links[0].getAttribute('rel')).toBe('noopener noreferrer');
    expect(links[0].getAttribute('target')).toBe('_blank');
    expect(links[1].getAttribute('href')).toBe('/currencies/31');
  });

  it('offers a trade when there is nothing else to lead to', async () => {
    await render();
    const links = Array.from(content(slide('EYE')).querySelectorAll('a')).slice(1);

    expect(links.map((link) => link.textContent)).toEqual(['Buy or sell EYE']);
    expect(links[0].getAttribute('href')).toBe('/currencies/32');
  });

  it('does not follow a link that is not a web page', async () => {
    mockGetFeaturedCurrencies.mockResolvedValue([
      makeFeaturedCurrency(1, 'BNSI', {link_label: 'Shop', link_url: SCRIPT_LINK}),
      makeFeaturedCurrency(2, 'TNB', {}, {asset_pair_id: null, price: null}),
    ]);

    await render();

    expect(container.querySelector('a[target="_blank"]')).toBeNull();
    expect(
      Array.from(content(slide('BNSI')).querySelectorAll('a'))
        .slice(1)
        .map((link) => link.textContent),
    ).toEqual(['Buy or sell BNSI']);
    // The currency everything is priced in has no market of its own
    expect(
      Array.from(content(slide('TNB')).querySelectorAll('a'))
        .slice(1)
        .map((link) => link.textContent),
    ).toEqual(['Explore TNB']);
    expect(strip('TNB').textContent).toContain('Not traded');
  });

  it('stands alone without a slideshow', async () => {
    mockGetFeaturedCurrencies.mockResolvedValue([BNSI]);

    await render();

    expect(activeTicker()).toBe('BNSI');
    expect(container.querySelectorAll('button')).toHaveLength(0);
    expect(countdown()).toBeNull();
    expect(rail()).toBeNull();
  });
});

describe('the slideshow', () => {
  it('moves on to the next currency when the countdown runs out, and starts over after the last', async () => {
    await render();

    expect(rotationButton().getAttribute('aria-label')).toBe('Pause the slideshow');
    expect(stage().getAttribute('aria-live')).toBe('off');

    await finishCountdown();
    expect(activeTicker()).toBe('EYE');
    expect(slide('EYE').contains(countdown())).toBe(true);

    await finishCountdown();
    await finishCountdown();
    expect(activeTicker()).toBe('BNSI');
  });

  it('pauses and plays', async () => {
    await render();

    await click(rotationButton());

    expect(countdown()).toBeNull();
    expect(rotationButton().getAttribute('aria-label')).toBe('Play the slideshow');
    expect(stage().getAttribute('aria-live')).toBe('polite');
    expect(activeTicker()).toBe('BNSI');

    await click(rotationButton());

    expect(countdown()).not.toBeNull();
    expect(rotationButton().getAttribute('aria-label')).toBe('Pause the slideshow');
  });

  it('stays on the currency a visitor opens, and hands it the focus', async () => {
    await render();

    await click(strip('BEEP'));

    expect(activeTicker()).toBe('BEEP');
    expect(countdown()).toBeNull();
    expect(document.activeElement).toBe(content(slide('BEEP')));
    expect(strip('BEEP').getAttribute('tabindex')).toBe('-1');
    expect(strip('BNSI').getAttribute('tabindex')).toBe('0');
  });

  it('is chosen from the row of buttons under a narrow showcase', async () => {
    await render();
    const buttons = Array.from(rail()!.querySelectorAll('button'));

    expect(buttons.map((element) => element.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false']);

    await click(buttons[1]);

    expect(activeTicker()).toBe('EYE');
    expect(countdown()).toBeNull();
    expect(buttons.map((element) => element.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
  });

  it('follows the arrow keys, around both ends', async () => {
    await render();

    await press('ArrowLeft');
    expect(activeTicker()).toBe('BEEP');
    expect(countdown()).toBeNull();

    await press('ArrowRight');
    expect(activeTicker()).toBe('BNSI');

    await press('ArrowRight');
    expect(activeTicker()).toBe('EYE');

    await press('ArrowRight', {shiftKey: true});
    await press('Enter');
    expect(activeTicker()).toBe('EYE');
  });

  it('follows a swipe to the side, not a scroll', async () => {
    await render();

    await swipe([300, 200], [120, 220]);
    expect(activeTicker()).toBe('EYE');

    await swipe([120, 200], [300, 190]);
    expect(activeTicker()).toBe('BNSI');

    await swipe([200, 100], [150, 400]);
    await swipe([200, 200], [170, 200]);
    expect(activeTicker()).toBe('BNSI');
  });

  it('waits to be started by a visitor who prefers less motion', async () => {
    window.matchMedia = jest.fn().mockReturnValue({matches: true});

    await render();

    expect(countdown()).toBeNull();
    expect(rotationButton().getAttribute('aria-label')).toBe('Play the slideshow');
  });

  it('starts over when other currencies are featured', async () => {
    await render();
    await click(strip('BEEP'));
    act(() => root.unmount());

    mockGetFeaturedCurrencies.mockResolvedValue([EYE, BEEP]);
    root = createRoot(container);
    await render();

    expect(activeTicker()).toBe('EYE');
    expect(countdown()).not.toBeNull();
  });
});
