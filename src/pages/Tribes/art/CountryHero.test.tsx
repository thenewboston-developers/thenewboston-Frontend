import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {FLAGS} from '../components/Flag';

import CountryHero, {COUNTRY_BANNER_CODES} from './CountryHero';

jest.mock('./HeroScene', () => ({__esModule: true, default: ({phase}: {phase: string}) => <div data-phase={phase} />}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('selects a distinct desktop banner and mobile crop for every playable country', async () => {
  expect([...COUNTRY_BANNER_CODES]).toEqual(Object.keys(FLAGS).sort());
});

test.each(COUNTRY_BANNER_CODES)('selects the responsive decorative banner for %s', async (code) => {
  await act(async () => root.render(<CountryHero countryCode={code.toLowerCase()} phase="active" />));
  const image = container.querySelector('img')!;
  const mobile = container.querySelector('source')!;
  expect(image.getAttribute('src')).toBe(`/tribes/country-banners/${code.toLowerCase()}.webp`);
  expect(mobile.getAttribute('srcset')).toBe(`/tribes/country-banners/${code.toLowerCase()}-mobile.webp`);
  expect(mobile.getAttribute('media')).toBe('(max-width: 768px)');
  expect(image).toHaveAttribute('alt', '');
  expect(image).toHaveAttribute('fetchpriority', 'high');
  expect(image).toHaveAttribute('aria-hidden', 'true');
  expect(container.querySelector('[data-phase]')).toBeNull();
});

test.each([undefined, null, '', 'XX'])(
  'retains the tournament scene without supported membership (%s)',
  async (code) => {
    await act(async () => root.render(<CountryHero countryCode={code} phase="finished" />));
    expect(container.querySelector('picture')).toBeNull();
    expect(container.querySelector('[data-phase]')).toHaveAttribute('data-phase', 'finished');
  },
);

test('falls back on a failed download and resets when the player changes country', async () => {
  await act(async () => root.render(<CountryHero countryCode="US" phase="active" />));
  await act(async () => container.querySelector('img')!.dispatchEvent(new Event('error')));
  expect(container.querySelector('img')).toBeNull();
  expect(container.querySelector('[data-phase]')).toHaveAttribute('data-phase', 'active');

  await act(async () => root.render(<CountryHero countryCode="US" phase="final" />));
  expect(container.querySelector('[data-phase]')).toHaveAttribute('data-phase', 'final');

  await act(async () => root.render(<CountryHero countryCode="CA" phase="final" />));
  expect(container.querySelector('img')).toHaveAttribute('src', '/tribes/country-banners/ca.webp');
  expect(container.querySelector('[data-phase]')).toBeNull();

  await act(async () => root.render(<CountryHero countryCode="US" phase="final" />));
  expect(container.querySelector('img')).toHaveAttribute('src', '/tribes/country-banners/us.webp');
});
