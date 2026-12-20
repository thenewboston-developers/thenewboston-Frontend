import {FeaturedCurrency} from 'types';

import {
  clearRememberedFeaturedCurrencies,
  getAccent,
  getAccentInk,
  getArtwork,
  getBase,
  getNarrowWidth,
  getRememberedFeaturedCurrencies,
  isExternalLink,
  isLongHeadline,
  NARROW,
  rememberFeaturedCurrencies,
  splitHeadline,
} from './utils';

describe('featured currency colors', () => {
  it('accepts a plain color and replaces everything else', () => {
    expect(getAccent('#D4ED92')).toBe('#d4ed92');
    expect(getAccent('')).toBe('#ffffff');
    expect(getAccent('red')).toBe('#ffffff');
    expect(getAccent('#fff')).toBe('#ffffff');
    expect(getAccent('#d4ed92; background: url(x)')).toBe('#ffffff');
  });

  it('writes dark on a light accent and white on a dark one', () => {
    expect(getAccentInk('#d4ed92')).toBe('#0b0f14');
    expect(getAccentInk('#c4b5fd')).toBe('#0b0f14');
    expect(getAccentInk('#ffffff')).toBe('#0b0f14');
    expect(getAccentInk('#1d4ed8')).toBe('#ffffff');
    expect(getAccentInk('#000000')).toBe('#ffffff');
  });

  it('fills a panel with the color of its artwork, or with a dark shade of its accent', () => {
    const artwork = getArtwork('BNSI');

    expect(artwork).not.toBeNull();
    expect(getBase('#d4ed92', artwork)).toBe(artwork!.base);
    expect(getArtwork('EYE')).toBeNull();
    expect(getBase('#c4b5fd', null)).toBe('color-mix(in srgb, #c4b5fd 11%, #05080b)');
  });
});

describe('featured currency headlines', () => {
  it('splits a headline after its first sentence', () => {
    expect(splitHeadline('Your BNSI. A real bonsai.')).toEqual(['Your BNSI.', 'A real bonsai.']);
    expect(splitHeadline('  Ready? Send a BEEP!  ')).toEqual(['Ready?', 'Send a BEEP!']);
  });

  it('keeps a headline of one sentence, or without a sentence, in one piece', () => {
    expect(splitHeadline('Say thanks.')).toEqual(['Say thanks.', '']);
    expect(splitHeadline('BEEP')).toEqual(['BEEP', '']);
    expect(splitHeadline('Worth 1.5 times more')).toEqual(['Worth 1.5 times more', '']);
  });

  it('sets a headline with a long line in smaller type', () => {
    expect(isLongHeadline(['Your BNSI.', 'A real bonsai.'])).toBe(false);
    expect(isLongHeadline(['See through the chaos.', 'Meme with meaning.'])).toBe(true);
  });
});

describe('featured currency links', () => {
  it('only follows links to web pages', () => {
    expect(isExternalLink('https://thenewbonsai.com/shop')).toBe(true);
    expect(isExternalLink('HTTP://example.com')).toBe(true);
    expect(isExternalLink('')).toBe(false);
    expect(isExternalLink('/currencies/7')).toBe(false);
    // Put together here, since the linter does not want to see a link that runs a script written out
    expect(isExternalLink(['javascript', 'alert(1)'].join(':'))).toBe(false);
  });
});

describe('the narrow showcase', () => {
  it('takes over sooner for every further currency', () => {
    expect(getNarrowWidth(1)).toBe(639);
    expect(getNarrowWidth(3)).toBe(787);
    expect(getNarrowWidth(6)).toBe(1009);
    expect(getNarrowWidth(0)).toBe(639);
  });

  it('goes by three currencies until the showcase says how many there are', () => {
    expect(NARROW({theme: {}})).toBe('@container featured-currencies (max-width: 787px)');
    expect(NARROW({theme: {featuredCurrencyCount: 5}})).toBe('@container featured-currencies (max-width: 935px)');
  });
});

describe('remembered featured currencies', () => {
  const featuredCurrencies = [{id: 1}] as FeaturedCurrency[];

  beforeEach(() => {
    clearRememberedFeaturedCurrencies();
  });

  it('remembers the showcase for the viewer it was loaded for', () => {
    expect(getRememberedFeaturedCurrencies(7)).toBeNull();

    rememberFeaturedCurrencies(7, featuredCurrencies);

    expect(getRememberedFeaturedCurrencies(7)).toBe(featuredCurrencies);
    expect(getRememberedFeaturedCurrencies(0)).toBeNull();
  });

  it('forgets it when asked to', () => {
    rememberFeaturedCurrencies(7, featuredCurrencies);
    clearRememberedFeaturedCurrencies();

    expect(getRememberedFeaturedCurrencies(7)).toBeNull();
  });
});
