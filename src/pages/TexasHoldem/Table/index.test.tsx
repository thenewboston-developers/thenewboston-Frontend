import {act, ComponentProps} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {HandSeat, LogEntry} from '../types';

import Table from './index';

jest.mock('components/GameShare/ResultDialog', () => (props: unknown) => (
  <div data-share={JSON.stringify(props)} role="dialog" />
));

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
const seat = (over: Partial<HandSeat> = {}): HandSeat => ({
  bet: 0,
  cards: [],
  committed: 0,
  folded: false,
  hand: null,
  last_action: null,
  stack: 1000,
  start: 1000,
  ...over,
});
const blinds: LogEntry[] = [
  {action: 'small_blind', amount: 5, seat: 1},
  {action: 'big_blind', amount: 10, seat: 0},
];

// Lou, the viewer, is the dealer and small blind of a two-player hand and is first to act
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
    log: blinds,
    pot: 15,
    seats: [
      seat({bet: 10, committed: 10, last_action: 'Big blind · 10', stack: 990}),
      seat({
        bet: 5,
        cards: ['As', 'Td'],
        committed: 5,
        hand: {cards: ['As', 'Td'], category: 0, name: 'Ace high'},
        last_action: 'Small blind · 5',
        stack: 995,
      }),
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
  turn_seconds: 60,
  version: 1,
  viewer: 1,
  your_turn: true,
};

const straight = {cards: ['2s', '3d', '4s', '5c', '6h'], category: 4, name: 'Straight, Six high'};
const finished: TableRoom['hand'] = {
  ...room.hand,
  board: straight.cards,
  current_bet: 0,
  legal: null,
  log: [
    ...blinds,
    {action: 'call', amount: 5, seat: 1, to: 10},
    {action: 'check', amount: 0, seat: 0},
    {cards: ['2s', '3d', '4s'], street: 'flop'},
    {cards: ['5c'], street: 'turn'},
    {cards: ['6h'], street: 'river'},
  ],
  pot: 20,
  seats: [
    seat({cards: ['Qc', 'Kh'], committed: 10, hand: straight}),
    seat({cards: ['As', 'Td'], committed: 10, hand: straight}),
  ],
  street: 'complete',
  turn: null,
  winners: [
    {amount: 10, hand: 'Straight', seat: 0},
    {amount: 10, hand: 'Straight', seat: 1},
  ],
};

const button = (label: string | RegExp) =>
  Array.from(container.querySelectorAll('button')).find((item) =>
    typeof label === 'string' ? item.textContent === label : label.test(item.textContent ?? ''),
  )!;
const click = (label: string | RegExp) => act(() => button(label).click());
const player = (name: string) => container.querySelector(`[aria-label="${name}"]`)!;
const press = (key: string, target: EventTarget = window) =>
  act(() => {
    target.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key}));
  });
const status = () => container.querySelector('[role=status]');
const type = (value: string) => {
  const input = container.querySelector('input[type=number]')!;
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', {bubbles: true}));
  });
};
const render = (current = room, busy = false, fast = false) =>
  act(() => root.render(<Table busy={busy} fast={fast} onDeal={onDeal} onMove={onMove} room={current} />));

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
  delete (window as {matchMedia?: unknown}).matchMedia;
});

it('keeps private cards out of analytics, identifies the button, and exposes the blinds and actions', () => {
  render();
  const mine = player('Lou');
  expect(mine.closest('[data-private]')).not.toBeNull();
  expect(mine.closest('.ph-no-capture')).not.toBeNull();
  expect(mine).toHaveTextContent('You');
  expect(mine.querySelector('[aria-label="Dealer"]')).toBeInTheDocument();
  expect(mine.querySelector('[aria-label="Ace of spades"]')).toBeInTheDocument();
  expect(mine.querySelector('[aria-label="10 of diamonds"]')).toBeInTheDocument();
  expect(mine).toHaveTextContent('Ace high');
  expect(player('Ada').querySelectorAll('[aria-label="Hidden card"]')).toHaveLength(2);
  expect(player('Ada').querySelector('[aria-label="Dealer"]')).toBeNull();
  expect(player('Ada')).toHaveTextContent('Big blind 10');
  expect(container.querySelector('[aria-label="Ada’s bet"]')).toHaveTextContent('10');
  expect(container.querySelector('[aria-label="Your bet"]')).toHaveTextContent('5');
  expect(container).toHaveTextContent('Pot 15');
  expect(container).toHaveTextContent('Hand 1 · Pre-flop');
  expect(status()).toHaveTextContent('Your turn · 5 to call');
  expect(button('Check')).toBeUndefined();
  click('Call 5');
  expect(onMove).toHaveBeenCalledWith('call');
  click('Fold');
  expect(onMove).toHaveBeenCalledWith('fold');
});

it('sizes raises as totals, requires a separate submission, and resets for a new turn', () => {
  render();
  expect(button('Min')).toHaveAttribute('aria-pressed', 'true');
  click('Pot');
  expect(button('Pot')).toHaveAttribute('aria-pressed', 'true');
  expect(button('Min')).toHaveAttribute('aria-pressed', 'false');
  expect(onMove).not.toHaveBeenCalled();
  click('Raise to 30');
  expect(onMove).toHaveBeenCalledWith('raise', 30);
  click('+');
  click('Raise to 40');
  expect(onMove).toHaveBeenCalledWith('raise', 40);
  click('−');
  click('−');
  expect(button('Raise to 20')).toBeEnabled();
  click('All in');
  click(/^All in 1.000$/);
  expect(onMove).toHaveBeenCalledWith('raise', 1000);
  render({...room, version: 2});
  expect(button('Raise to 20')).toBeEnabled();
  render({...room, version: 2}, true);
  expect(button('Raise to 20')).toBeDisabled();
  expect(button('Call 5')).toBeDisabled();
});

it('marks only the first of two presets that come to the same amount', () => {
  // Half the pot is less than the smallest raise allowed, so both buttons give 20
  render();
  expect(button('Min')).toHaveAttribute('aria-pressed', 'true');
  expect(button('½ pot')).toHaveAttribute('aria-pressed', 'false');
});

it('rejects out of range and fractional raises without blocking a call or moving the buttons', () => {
  render();
  ['19', '1001', '20.5', ''].forEach((value) => {
    type(value);
    expect(button('Raise')).toBeDisabled();
    expect(button('Call 5')).toBeEnabled();
    expect(container.querySelector('[role=alert]')).toHaveTextContent(/whole number from 20 to 1.000/);
  });
  press('r');
  expect(onMove).not.toHaveBeenCalled();
  type('60');
  expect(container.querySelector('[role=alert]')).toBeNull();
  press('Enter', container.querySelector('input[type=number]')!);
  expect(onMove).toHaveBeenCalledWith('raise', 60);
});

it('plays from the keyboard, except while the player is typing an amount', () => {
  render();
  press('c');
  expect(onMove).toHaveBeenLastCalledWith('call');
  press('F');
  expect(onMove).toHaveBeenLastCalledWith('fold');
  press('r');
  expect(onMove).toHaveBeenLastCalledWith('raise', 20);
  press('f', container.querySelector('input[type=number]')!);
  expect(onMove).toHaveBeenCalledTimes(3);
  render(room, true);
  press('c');
  expect(onMove).toHaveBeenCalledTimes(3);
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
  expect(status()).toHaveTextContent('Your turn · Check or bet');
  click('Check');
  expect(onMove).toHaveBeenCalledWith('check');
  expect(container.querySelectorAll('button')).toHaveLength(2);
  render({...room, hand: {...room.hand, legal: {...legal, call: 995}, seats: room.hand.seats}});
  expect(button('Call all in 995')).toBeEnabled();
  jest.useFakeTimers();
  render({...room, deadline: new Date(Date.now() + 5000).toISOString(), hand: {...room.hand, legal: null, turn: 0}});
  expect(container.querySelector('button')).toBeNull();
  expect(status()).toHaveTextContent('Ada to act · Bet to match 10');
  act(() => {
    jest.advanceTimersByTime(2000);
  });
  expect(player('Ada').querySelector('[role=timer]')).toHaveTextContent('3s');
  expect(player('Lou').querySelector('[role=timer]')).toBeNull();
});

it('reveals hands and all payouts at showdown, and deals only with permission', () => {
  render({...room, hand: finished});
  expect(player('Ada').querySelector('[aria-label="Queen of clubs"]')).toBeInTheDocument();
  expect(container.querySelectorAll('[aria-label="Community cards"] [role=img]')).toHaveLength(5);
  expect(container).toHaveTextContent('Hand 1 · Hand over');
  expect(player('Ada')).toHaveTextContent('Won 10');
  expect(player('Lou')).toHaveTextContent('Won 10');
  expect(status()).toHaveTextContent('Ada wins 10 · Straight, Six high');
  expect(status()).toHaveTextContent('You win 10 · Straight, Six high');
  expect(button('Next hand')).toBeUndefined();
  expect(container).toHaveTextContent('Waiting for the next deal.');
  press('n');
  expect(onDeal).not.toHaveBeenCalled();
  render({...room, can_deal: true, hand: finished});
  click('Next hand');
  press('n');
  render({...room, can_deal: true, hand: finished, restart: true});
  click('Play again');
  expect(onDeal).toHaveBeenCalledTimes(3);
});

it('keeps the finished result private and stable when a new hand arrives while sharing', async () => {
  render({...room, can_deal: true, hand: finished});
  await act(async () => button('Share result').click());
  const dialog = container.querySelector<HTMLElement>('[role="dialog"]')!;
  // No table ID, cards, names or chips go to the dialog.
  expect(JSON.parse(dialog.dataset.share!)).toEqual({
    detail: 'Showdown',
    game: 'texas_holdem',
    outcome: 'draw',
  });
  press('n', dialog);
  expect(onDeal).not.toHaveBeenCalled();
  render({...room, hand_number: 2, version: 2});
  expect(button('Share result')).toBeUndefined();
  expect(dialog).toBeInTheDocument();
  expect(JSON.parse(dialog.dataset.share!).outcome).toBe('draw');
  press('f', dialog);
  expect(onMove).not.toHaveBeenCalled();
});

it('says how a hand ended when nobody had to show their cards', () => {
  const hand: TableRoom['hand'] = {
    ...room.hand,
    current_bet: 0,
    legal: null,
    log: [...blinds, {action: 'fold', amount: 0, seat: 1}, {action: 'refund', amount: 5, seat: 0}],
    pot: 10,
    seats: [seat({committed: 5, stack: 1005}), seat({...room.hand.seats[1], bet: 0, folded: true})],
    street: 'complete',
    turn: null,
    winners: [{amount: 10, hand: null, seat: 0}],
  };
  render({...room, hand});
  expect(status()).toHaveTextContent('Ada wins 10 · Everyone else folded');
  expect(player('Ada').querySelectorAll('[aria-label="Hidden card"]')).toHaveLength(2);
  expect(player('Lou')).toHaveTextContent('Folded');
  expect(container.querySelector('ol')).toHaveTextContent('5 that nobody called goes back to Ada');
  expect(container.querySelector('ol')).toHaveTextContent('Ada wins 10 after everyone else folded');
});

it('keeps all six seats aligned with their cards when someone folds, runs out, or leaves', () => {
  const seats = [
    ...room.hand.seats,
    seat({folded: true, stack: 0, start: 0}),
    seat({folded: true}),
    seat({folded: true}),
    seat({bet: 10, committed: 10, stack: 0, start: 10}),
  ];
  const log: LogEntry[] = [
    ...blinds,
    {action: 'fold', amount: 0, seat: 3},
    {action: 'fold', amount: 0, seat: 4},
    {action: 'call', amount: 10, seat: 5, to: 10},
  ];
  const others = ['Cal', 'Jen', 'Rio', 'Max'].map((username, index) => ({id: 10 + index, left: index === 1, username}));
  render({
    ...room,
    available: 1,
    count: 5,
    hand: {...room.hand, log, pot: 25, seats},
    players: [...players, ...others],
  });
  expect(player('Cal')).toHaveTextContent('Out of chips');
  expect(player('Jen')).toHaveTextContent('Left');
  expect(player('Rio')).toHaveTextContent('Folded');
  expect(player('Max')).toHaveTextContent('All in');
  expect(player('Cal').querySelector('[role=img]')).toBeNull();
  expect(player('Jen').querySelector('[role=img]')).toBeNull();
  expect(player('Rio').querySelector('[aria-hidden] [aria-label="Hidden card"]')).toBeInTheDocument();
  expect(player('Max').querySelectorAll('[aria-label="Hidden card"]')).toHaveLength(2);
  expect(container.querySelector('[aria-label="Max’s bet"]')).toHaveTextContent('10');
  expect(player('Lou').querySelector('[aria-label="Ace of spades"]')).toBeInTheDocument();
  expect(container).toHaveTextContent('Pot 25');
});

it('draws a hand dealt before the record existed from what the server reports', () => {
  const seats = room.hand.seats.map(({start, ...rest}) => rest);
  render({...room, hand: {...room.hand, log: undefined, seats}});
  expect(player('Ada')).toHaveTextContent('Big blind 10');
  expect(player('Lou')).toHaveTextContent('Small blind 5');
  expect(button('Call 5')).toBeEnabled();
  expect(container.querySelector('details')).toBeNull();
});

describe('with motion allowed', () => {
  const bots = [
    {id: null, left: false, username: 'You'},
    {id: null, left: false, username: 'River'},
    {id: null, left: false, username: 'Scout'},
  ];
  // A computer game: the viewer is the dealer, and the two computer players post the blinds
  const dealt: TableRoom = {
    ...room,
    count: 3,
    hand: {
      ...room.hand,
      dealer: 0,
      legal: {...legal, call: 10},
      log: [
        {action: 'small_blind', amount: 5, seat: 1},
        {action: 'big_blind', amount: 10, seat: 2},
      ],
      seats: [
        seat({cards: ['As', 'Td'], hand: {cards: ['As', 'Td'], category: 0, name: 'Ace high'}}),
        seat({bet: 5, committed: 5, stack: 995}),
        seat({bet: 10, committed: 10, stack: 990}),
      ],
      turn: 0,
    },
    host: bots[0],
    mode: 'computer',
    players: bots,
    viewer: 0,
  };
  // The answer to the viewer's call: both computer players act and the flop is dealt
  const answered: TableRoom = {
    ...dealt,
    hand: {
      ...dealt.hand,
      board: ['2s', '7d', 'Kc'],
      current_bet: 0,
      legal: {...legal, call: 0, check: true},
      log: [
        ...dealt.hand.log!,
        {action: 'call', amount: 10, seat: 0, to: 10},
        {action: 'fold', amount: 0, seat: 1},
        {action: 'check', amount: 0, seat: 2},
        {cards: ['2s', '7d', 'Kc'], street: 'flop'},
      ],
      pot: 25,
      seats: [
        seat({cards: ['As', 'Td'], committed: 10, hand: {cards: [], category: 0, name: 'Ace high'}, stack: 990}),
        seat({committed: 5, folded: true, stack: 995}),
        seat({committed: 10, stack: 990}),
      ],
      street: 'flop',
    },
    version: 2,
  };
  // Each step is scheduled once the one before it has been drawn, so every step gets its own tick of the clock
  const advance = (...times: number[]) =>
    times.forEach((time) =>
      act(() => {
        jest.advanceTimersByTime(time);
      }),
    );
  const board = () => container.querySelectorAll('[aria-label="Community cards"] [role=img]');

  beforeEach(() => {
    jest.useFakeTimers();
    window.matchMedia = jest.fn().mockReturnValue({matches: false});
  });

  it('deals a new hand in front of the player and waits to offer the buttons', () => {
    render(dealt);
    expect(container).toHaveTextContent('Pot 0');
    expect(player('River')).not.toHaveTextContent('Small blind');
    expect(button('Call 10')).toBeUndefined();
    advance(650);
    expect(player('River')).toHaveTextContent('Small blind 5');
    expect(player('Scout')).not.toHaveTextContent('Big blind');
    expect(button('Call 10')).toBeUndefined();
    advance(280);
    expect(player('Scout')).toHaveTextContent('Big blind 10');
    expect(container).toHaveTextContent('Pot 15');
    expect(status()).toHaveTextContent('Your turn · 10 to call');
    click('Call 10');
    expect(onMove).toHaveBeenCalledWith('call');
  });

  it('shows each computer player’s answer in turn before the next cards', () => {
    render(dealt);
    advance(650, 280);
    render(answered);
    // The viewer's own call lands at once
    advance(0);
    expect(container.querySelector('[aria-label="Your bet"]')).toHaveTextContent('10');
    expect(player('River')).not.toHaveTextContent('Folded');
    expect(player('River').querySelector('[aria-label="Thinking"]')).toBeInTheDocument();
    expect(status()).toHaveTextContent('River is thinking');
    expect(button('Check')).toBeUndefined();
    expect(board()).toHaveLength(0);
    advance(1140);
    expect(player('River')).toHaveTextContent('Folded');
    expect(player('Scout')).not.toHaveTextContent('Check');
    advance(1380);
    expect(player('Scout')).toHaveTextContent('Check');
    expect(board()).toHaveLength(0);
    expect(container).toHaveTextContent('Hand 1 · Pre-flop');
    advance(700);
    expect(board()).toHaveLength(3);
    expect(container).toHaveTextContent('Hand 1 · Flop');
    expect(container.querySelector('[aria-label="Your bet"]')).toBeNull();
    expect(button('Check')).toBeEnabled();
    expect(container.querySelector('ol')).toHaveTextContent('River folds');
  });

  it('lets the player skip straight to the table as it stands', () => {
    render(dealt);
    advance(650, 280);
    render(answered);
    advance(0);
    click('Skip ahead');
    expect(board()).toHaveLength(3);
    expect(player('River')).toHaveTextContent('Folded');
    expect(button('Check')).toBeEnabled();
    expect(button('Skip ahead')).toBeUndefined();
  });

  it('opens a hand that is already past its first round as it stands', () => {
    render(answered);
    expect(board()).toHaveLength(3);
    expect(button('Check')).toBeEnabled();
  });

  it('starts the next hand from the deal', () => {
    render({...dealt, hand: {...finished, dealer: 0}, players: bots.slice(0, 2)});
    expect(board()).toHaveLength(5);
    expect(button('Share result')).toBeEnabled();
    render({...dealt, hand_number: 2, version: 3});
    expect(button('Share result')).toBeUndefined();
    expect(board()).toHaveLength(0);
    expect(container).toHaveTextContent('Hand 2 · Pre-flop');
    expect(container).toHaveTextContent('Pot 0');
    advance(650, 280);
    expect(button('Call 10')).toBeEnabled();
  });
});
