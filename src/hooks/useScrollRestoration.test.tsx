import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import useScrollRestoration, {clearRememberedScrollPositions} from './useScrollRestoration';

let mockKey = 'list';
let mockNavigationType = 'PUSH';
jest.mock('react-router-dom', () => ({
  useLocation: () => ({key: mockKey}),
  useNavigationType: () => mockNavigationType,
}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root;
let scrollRoot: HTMLDivElement;

const List = ({canRestore}: {canRestore: boolean}) => {
  const containerRef = useScrollRestoration<HTMLDivElement>(canRestore);
  return <div ref={containerRef}>List</div>;
};

const leave = () => act(() => root.unmount());
const open = async (canRestore = true) => {
  root = createRoot(scrollRoot);
  await act(async () => root.render(<List canRestore={canRestore} />));
};
const scrollTo = (top: number) => {
  scrollRoot.scrollTop = top;
  scrollRoot.dispatchEvent(new Event('scroll'));
};

beforeEach(() => {
  clearRememberedScrollPositions();
  mockKey = 'list';
  mockNavigationType = 'PUSH';
  scrollRoot = document.createElement('div');
  scrollRoot.id = 'main-scrollable-area';
  document.body.appendChild(scrollRoot);
});
afterEach(() => {
  scrollRoot.remove();
});

it('puts a visitor who comes back on the spot they left the list at', async () => {
  await open();
  scrollTo(1200);
  leave();
  // The page that came next starts where it likes
  scrollRoot.scrollTop = 0;

  mockNavigationType = 'POP';
  await open();

  expect(scrollRoot.scrollTop).toBe(1200);
});

it('leaves the page where it is when the list is opened anew', async () => {
  await open();
  scrollTo(1200);
  leave();
  scrollRoot.scrollTop = 300;

  await open();

  expect(scrollRoot.scrollTop).toBe(300);
});

it('leaves the page where it is when the list has to load first', async () => {
  await open();
  scrollTo(1200);
  leave();
  scrollRoot.scrollTop = 0;

  mockNavigationType = 'POP';
  await open(false);

  expect(scrollRoot.scrollTop).toBe(0);
});

it('keeps the position of each entry of the history apart', async () => {
  await open();
  scrollTo(1200);
  leave();

  mockKey = 'another list';
  await open();
  scrollTo(40);
  leave();

  mockKey = 'list';
  mockNavigationType = 'POP';
  await open();

  expect(scrollRoot.scrollTop).toBe(1200);
});

it('ignores what the page that came next did to the position', async () => {
  await open();
  scrollTo(1200);
  leave();
  // The browser reports the shorter page after the list is gone
  scrollTo(0);

  mockNavigationType = 'POP';
  await open();

  expect(scrollRoot.scrollTop).toBe(1200);
});
