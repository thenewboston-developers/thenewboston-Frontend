import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import LearnMore from './index';

const mockRequireAuthentication = jest.fn();
jest.mock('hooks', () => ({
  useRequireAuthentication: () => mockRequireAuthentication,
  useToggle: jest.requireActual('hooks/useToggle').default,
}));
jest.mock('modals/CurrencyModal', () => ({close}: {close(): void}) => (
  <button onClick={() => close()} type="button">
    Close currency form
  </button>
));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

const button = (label: string) =>
  Array.from(container.querySelectorAll('button')).find((element) => element.textContent?.trim() === label);

beforeEach(() => {
  mockRequireAuthentication.mockReset().mockReturnValue(false);
  container = document.createElement('div');
  container.className = 'analytics-scroll-root';
  document.body.appendChild(container);
  root = createRoot(container);
  act(() =>
    root.render(
      <MemoryRouter
        future={{v7_relativeSplatPath: true, v7_startTransition: true}}
        initialEntries={['/currencies/learn-more']}
      >
        <LearnMore />
      </MemoryRouter>,
    ),
  );
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('links to the currency list, wallet and orders without prompting readers to sign in', () => {
  expect(container.querySelector('a[href="/currencies/home"]')).toHaveTextContent(/browse currencies/i);
  expect(container.querySelector('a[href="/wallets/home"]')).toBeInTheDocument();
  expect(container.querySelector('a[href="/wallets/orders"]')).toBeInTheDocument();
  expect(mockRequireAuthentication).not.toHaveBeenCalled();
});

it('keeps all five section links and their destinations available', () => {
  const navigation = container.querySelector('nav[aria-label="Guide sections"]')!;
  for (const section of ['currency', 'wallet', 'trading', 'external', 'questions']) {
    const target = `#guide-${section}`;
    expect(navigation.querySelector(`a[href="${target}"]`)).toBeInTheDocument();
    expect(container.querySelector(target)).toBeInTheDocument();
  }
});

it('requires sign-in before opening the creation form and lets members close it', () => {
  act(() => button('Create currency')!.click());
  expect(mockRequireAuthentication).toHaveBeenCalledWith('create your own currency');
  expect(button('Close currency form')).toBeUndefined();

  mockRequireAuthentication.mockReturnValue(true);
  act(() => button('Create currency')!.click());
  act(() => button('Close currency form')!.click());
  expect(button('Close currency form')).toBeUndefined();
});

it('subtracts the coins reserved by open orders from the example wallet balance', () => {
  const wallet = container.querySelector('#guide-wallet')!;
  const reserved = wallet.querySelector<HTMLInputElement>('input[type="range"]')!;
  expect(reserved.value).toBe('250');
  expect(wallet).toHaveTextContent('750');
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(reserved, '400');
    reserved.dispatchEvent(new Event('input', {bubbles: true}));
  });
  expect(wallet).toHaveTextContent('400');
  expect(wallet).toHaveTextContent('600');
});

it('tracks the current section in the currency layout’s scrolling pane', () => {
  const current = () => container.querySelector('nav a[aria-current="location"]')?.getAttribute('href');
  expect(current()).toBe('#guide-currency');
  Object.defineProperties(container, {
    clientHeight: {value: 600},
    scrollHeight: {value: 2000},
  });
  const wallet = container.querySelector('#guide-wallet')!;
  jest.spyOn(wallet, 'getBoundingClientRect').mockReturnValue({bottom: 300} as DOMRect);
  const scrollTo = (position: number) => {
    container.scrollTop = position;
    act(() => {
      container.dispatchEvent(new Event('scroll'));
    });
  };
  scrollTo(680);
  expect(current()).toBe('#guide-wallet');
  scrollTo(1400);
  expect(current()).toBe('#guide-questions');
});
