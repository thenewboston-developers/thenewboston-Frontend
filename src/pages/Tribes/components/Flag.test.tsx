import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import Flag, {countryName, FLAGS} from './Flag';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const SUPPORTED = {
  BR: 'Brazil',
  CA: 'Canada',
  CN: 'China',
  DE: 'Germany',
  EG: 'Egypt',
  GB: 'United Kingdom',
  IL: 'Israel',
  IN: 'India',
  NG: 'Nigeria',
  PH: 'Philippines',
  PS: 'Palestine',
  RU: 'Russia',
  UA: 'Ukraine',
  US: 'United States',
  VE: 'Venezuela',
};

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('draws and names a flag for every country in the game', async () => {
  expect(Object.keys(FLAGS).sort()).toEqual(Object.keys(SUPPORTED));
  await act(async () =>
    root.render(
      <>
        {Object.keys(SUPPORTED).map((code) => (
          <Flag code={code} key={code} />
        ))}
      </>,
    ),
  );
  const flags = Array.from(container.querySelectorAll('[role="img"]'));
  expect(flags.map((flag) => flag.getAttribute('aria-label'))).toEqual(
    Object.values(SUPPORTED).map((name) => `Flag of ${name}`),
  );
  flags.forEach((flag) => {
    expect(flag.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 900 600');
    expect(flag.querySelector('svg')?.children.length).toBeGreaterThan(0);
  });
});

test('keeps clip paths unique when the same flag appears twice', async () => {
  await act(async () =>
    root.render(
      <>
        <Flag code="GB" />
        <Flag code="GB" />
      </>,
    ),
  );
  const ids = Array.from(container.querySelectorAll('clipPath')).map((clip) => clip.id);
  expect(ids).toHaveLength(2);
  expect(new Set(ids).size).toBe(2);
  container.querySelectorAll('[clip-path]').forEach((shape) => {
    expect(ids).toContain(/url\(#(.+)\)/.exec(shape.getAttribute('clip-path')!)![1]);
  });
});

test('labels a country without a drawing by its code and can stay silent beside its name', async () => {
  await act(async () =>
    root.render(
      <>
        <Flag code="fr" />
        <Flag code="CA" decorative />
      </>,
    ),
  );
  const [unknown, silent] = Array.from(container.children);
  expect(unknown.getAttribute('aria-label')).toBe('Flag of fr');
  expect(unknown).toHaveTextContent('FR');
  expect(silent.getAttribute('aria-hidden')).toBe('true');
  expect(silent.getAttribute('role')).toBeNull();
  expect(countryName('ca')).toBe('Canada');
  expect(countryName(null)).toBe('Unknown country');
});
