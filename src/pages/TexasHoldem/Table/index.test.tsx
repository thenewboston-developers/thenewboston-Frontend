import {act, ComponentProps} from 'react';
import {createRoot, Root} from 'react-dom/client';

import Table from './index';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

type TableRoom = ComponentProps<typeof Table>['room'];
let container: HTMLDivElement;
let root: Root;
const onDeal = jest.fn();
const onMove = jest.fn();
const players = [
  {id: 8, left: false, username: 'Ada'},
  {id: 9, left: false, username: 'Lou'},
];
const legal = {call: 5, check: false, fold: true, max_raise_to: 1000, min_raise_to: 20};

const room: TableRoom = {
  available: 4,
  can_deal: false,
  count: 2,
  deadline: null,
  hand: {
    big_blind: 0,
    board: [],
    current_bet: 10,
    dealer: 1,
    legal,
    pot: 15,
    seats: [
      {bet: 10, cards: [], committed: 10, folded: false, last_action: 'Big blind · 10', stack: 990},
      {bet: 5, cards: ['As', 'Td'], committed: 5, folded: false, last_action: 'Small blind · 5', stack: 995},
    ],
    small_blind: 1,
    street: 'preflop',
    turn: 1,
    winners: [],
  },
  hand_number: 1,
  host: players[0],
  id: '1',
  invitations: [],
  invited: false,
  is_host: false,
  mode: 'private',
  players,
  restart: false,
  status: 'playing',
  version: 1,
  viewer: 1,
  your_turn: true,
};

const button = (label: string) =>
  Array.from(container.querySelectorAll('button')).find((item) => item.textContent === label)!;
const click = (label: string) => act(() => button(label).click());
const render = (current = room, busy = false) =>
  act(() => root.render(<Table busy={busy} onDeal={onDeal} onMove={onMove} room={current} />));

beforeEach(() => {
  jest.clearAllMocks();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
});

it('keeps private cards out of analytics, identifies the button, and exposes the blinds and actions', () => {
  render();
  const mine = container.querySelector('[aria-label="Lou"]')!;
  expect(mine.closest('[data-private]')).not.toBeNull();
  expect(mine.querySelector('[aria-label="Dealer"]')).toBeInTheDocument();
  expect(mine.querySelector('[aria-label="Ace of spades"]')).toBeInTheDocument();
  expect(mine.querySelector('[aria-label="10 of diamonds"]')).toBeInTheDocument();
  expect(container.querySelectorAll('[aria-label="Hidden card"]')).toHaveLength(2);
  expect(container).toHaveTextContent('Big blind · 10');
  expect(container).toHaveTextContent('Pot 15');
  expect(button('Check')).toBeUndefined();
  click('Call 5');
  expect(onMove).toHaveBeenCalledWith('call');
  click('Fold');
  expect(onMove).toHaveBeenCalledWith('fold');
});

it('sizes raises as totals, requires a separate submission, and resets for a new turn', () => {
  render();
  click('Pot');
  expect(onMove).not.toHaveBeenCalled();
  click('Raise to 30');
  expect(onMove).toHaveBeenCalledWith('raise', 30);
  click('All in');
  click('All in 1000');
  expect(onMove).toHaveBeenCalledWith('raise', 1000);
  render({...room, version: 2});
  expect(button('Raise to 20')).toBeEnabled();
  render({...room, version: 2}, true);
  expect(button('Raise to 20')).toBeDisabled();
  expect(button('Call 5')).toBeDisabled();
});

it('rejects out of range and fractional raises without blocking a call', () => {
  render();
  const input = container.querySelector('input[type=number]')!;
  ['19', '1001', '20.5', ''].forEach((value) => {
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
      input.dispatchEvent(new Event('input', {bubbles: true}));
    });
    expect(button('Raise')).toBeDisabled();
    expect(button('Call 5')).toBeEnabled();
  });
});

it('offers only legal moves, including a short all-in, or no actions when waiting', () => {
  render({...room, hand: {...room.hand, legal: {...legal, max_raise_to: 17, min_raise_to: 17}}});
  expect(container.querySelector('input')).toBeNull();
  click('All in 17');
  expect(onMove).toHaveBeenCalledWith('raise', 17);
  render({
    ...room,
    hand: {...room.hand, legal: {...legal, call: 0, check: true, max_raise_to: null, min_raise_to: null}},
  });
  click('Check');
  expect(onMove).toHaveBeenCalledWith('check');
  expect(container.querySelectorAll('button')).toHaveLength(2);
  jest.useFakeTimers();
  render({...room, deadline: new Date(Date.now() + 5000).toISOString(), hand: {...room.hand, legal: null, turn: 0}});
  expect(container.querySelector('button')).toBeNull();
  expect(container.querySelector('[role=status]')).toHaveTextContent('Ada’s turn');
  act(() => {
    jest.advanceTimersByTime(2000);
  });
  expect(container.querySelector('[role=timer]')).toHaveTextContent('3s');
});

it('reveals hands and all payouts at showdown, and deals only with permission', () => {
  const hand: TableRoom['hand'] = {
    ...room.hand,
    board: ['2s', '3d', '4s', '5c', '6h'],
    current_bet: 0,
    legal: null,
    pot: 20,
    seats: room.hand.seats.map((seat, index) => ({
      ...seat,
      bet: 0,
      cards: index ? seat.cards : ['Qc', 'Kh'],
      stack: 1000,
    })),
    street: 'complete',
    turn: null,
    winners: [
      {amount: 10, hand: 'Straight', seat: 0},
      {amount: 10, hand: 'Straight', seat: 1},
    ],
  };
  render({...room, hand});
  expect(container.querySelector('[aria-label="Queen of clubs"]')).toBeInTheDocument();
  expect(container.querySelectorAll('[aria-label="Community cards"] [role=img]')).toHaveLength(5);
  expect(container).toHaveTextContent('Ada wins 10 · Straight');
  expect(container).toHaveTextContent('You win 10 · Straight');
  expect(container.querySelector('button')).toBeNull();
  render({...room, can_deal: true, hand});
  click('Next hand');
  render({...room, can_deal: true, hand, restart: true});
  click('Play again');
  expect(onDeal).toHaveBeenCalledTimes(2);
});

it('keeps all six seats aligned with their cards when someone folds, runs out, or leaves', () => {
  const inactive = {...room.hand.seats[0], bet: 0, committed: 0, folded: true, last_action: null};
  const seats = [
    ...room.hand.seats,
    {...inactive, stack: 0},
    inactive,
    {...inactive, last_action: 'Fold'},
    {...inactive, bet: 10, committed: 10, folded: false, stack: 0},
  ];
  const others = ['Cal', 'Jen', 'Rio', 'Max'].map((username, index) => ({id: 10 + index, left: index === 1, username}));
  render({...room, available: 1, count: 5, hand: {...room.hand, seats}, players: [...players, ...others]});
  expect(container.querySelector('[aria-label="Cal"]')).toHaveTextContent('Out of chips');
  expect(container.querySelector('[aria-label="Jen"]')).toHaveTextContent('Left');
  expect(container.querySelector('[aria-label="Rio"]')).toHaveTextContent('Folded');
  expect(container.querySelector('[aria-label="Max"]')).toHaveTextContent('All in · 10');
  expect(container.querySelectorAll('[aria-label="Hidden card"]')).toHaveLength(4);
  expect(container.querySelector('[aria-label="Lou"] [aria-label="Ace of spades"]')).toBeInTheDocument();
});
