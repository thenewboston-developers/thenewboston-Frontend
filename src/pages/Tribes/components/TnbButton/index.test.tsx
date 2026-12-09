import {act, createRef} from 'react';
import {createRoot, Root} from 'react-dom/client';

import TnbButton from './index';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const button = () => container.querySelector('button')!;
// Each click's sparks are one element straight under the button, holding a spark for each direction
const bursts = () => Array.from(button().children).filter((element) => element.children.length === 10) as HTMLElement[];
const end = async (element: Element) =>
  act(async () => {
    element.dispatchEvent(new Event('animationend', {bubbles: true}));
  });

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('reads as what it does and what it costs, and passes on what the page gives it', async () => {
  const ref = createRef<HTMLButtonElement>();
  await act(async () =>
    root.render(
      <TnbButton aria-expanded={false} price={1250} ref={ref} title="See what the price covers">
        Finish now
      </TnbButton>,
    ),
  );

  expect(button().textContent).toBe('Finish now · 1,250 TNB');
  expect(button()).toHaveAttribute('type', 'button');
  expect(button()).toHaveAttribute('aria-expanded', 'false');
  expect(button()).toHaveAttribute('title', 'See what the price covers');
  expect(ref.current).toBe(button());

  await act(async () =>
    root.render(
      <TnbButton joiner=" " price={30} size="small">
        Pay
      </TnbButton>,
    ),
  );
  expect(button().textContent).toBe('Pay 30 TNB');
});

test('a click throws sparks from where it landed and clears them once they land', async () => {
  const onClick = jest.fn();
  await act(async () =>
    root.render(
      <TnbButton onClick={onClick} price={30}>
        Finish now
      </TnbButton>,
    ),
  );
  expect(bursts()).toHaveLength(0);
  jest
    .spyOn(button(), 'getBoundingClientRect')
    .mockReturnValue({height: 40, left: 100, top: 50, width: 160} as DOMRect);

  await act(async () => {
    button().dispatchEvent(new MouseEvent('click', {bubbles: true, clientX: 112, clientY: 58, detail: 1}));
  });
  expect(onClick).toHaveBeenCalledTimes(1);
  expect(bursts()).toHaveLength(1);
  expect(bursts()[0].style.getPropertyValue('--x')).toBe('12px');
  expect(bursts()[0].style.getPropertyValue('--y')).toBe('8px');
  // A click from the keyboard has no place on the button, so its sparks come from the middle
  await act(async () => button().click());
  expect(onClick).toHaveBeenCalledTimes(2);
  expect(bursts()).toHaveLength(2);
  expect(bursts()[1].style.getPropertyValue('--x')).toBe('50%');
  expect(bursts()[1].style.getPropertyValue('--y')).toBe('50%');

  // A spark landing leaves its burst in place; the burst's own ring ending takes it away
  await end(bursts()[0].children[0]);
  expect(bursts()).toHaveLength(2);
  await end(bursts()[0]);
  expect(bursts()).toHaveLength(1);

  // Clicking fast keeps only the last three bursts
  await act(async () => {
    for (let index = 0; index < 4; index += 1) button().click();
  });
  expect(bursts()).toHaveLength(3);
});

test('a disabled button neither pays nor throws sparks', async () => {
  const onClick = jest.fn();
  await act(async () =>
    root.render(
      <TnbButton disabled onClick={onClick} price={30}>
        Pay
      </TnbButton>,
    ),
  );

  await act(async () => button().click());
  expect(onClick).not.toHaveBeenCalled();
  expect(bursts()).toHaveLength(0);
});
