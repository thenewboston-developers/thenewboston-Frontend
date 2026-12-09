import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import StockMeter, {stockTone} from './StockMeter';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const meter = () => container.querySelector('[role="meter"]')!;

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('turns gold from four fifths full and red once full', () => {
  expect(stockTone(0, 100)).toBe('normal');
  expect(stockTone(79, 100)).toBe('normal');
  expect(stockTone(80, 100)).toBe('high');
  expect(stockTone(100, 100)).toBe('full');
  expect(stockTone(120, 100)).toBe('full');
  // A building that holds nothing is never full
  expect(stockTone(0, 0)).toBe('normal');
});

test('shows whole amounts, with the button that empties it beside them', async () => {
  await act(async () =>
    root.render(
      <StockMeter
        action={<button type="button">Collect what fits</button>}
        filling
        icon="wheat"
        label="Wheat stored"
        max={100}
        note="It keeps what it makes until a citizen collects it."
        of="wheat"
        pace="10 an hour"
        value={62.4}
      />,
    ),
  );

  // A farm fills a little at a time, but only whole wheat can be collected
  expect(container).toHaveTextContent('62 / 100 wheat10 an hourCollect what fits');
  expect(meter()).toHaveAttribute('aria-label', 'Wheat stored');
  expect(meter()).toHaveAttribute('aria-valuenow', '62');
  expect(meter()).toHaveAttribute('aria-valuetext', '62 of 100 wheat');
  expect(container).toHaveTextContent('It keeps what it makes until a citizen collects it.');
});

test('a store over its limit says so in full, and its bar stops at the top', async () => {
  await act(async () =>
    root.render(
      <StockMeter icon="warehouse" label="Warehouse space" max={100} of="spaces used" pace="0 free" value={120} />,
    ),
  );

  expect(container).toHaveTextContent('120 / 100 spaces used0 free');
  expect(meter()).toHaveAttribute('aria-valuenow', '100');
  expect(meter()).toHaveAttribute('aria-valuetext', '120 of 100 spaces used');
  expect(meter().firstElementChild).toHaveStyle({width: '100%'});
  expect(container.querySelector('button')).toBeNull();
});
