import {buildView, canReplay, cardText, deedLabel, describeEntry, openingStep, stepCount, stepDelay} from './replay';
import {Hand, HandSeat, LogEntry} from './types';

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

const kings = {cards: ['Kd', 'Kc', 'Ah', '7d', '2s'], category: 1, name: 'Pair of Kings'};
const flop: LogEntry = {cards: ['2s', '7d', 'Kc'], street: 'flop'};
const opening: LogEntry[] = [
  {action: 'small_blind', amount: 5, seat: 1},
  {action: 'big_blind', amount: 10, seat: 2},
  {action: 'raise', amount: 30, seat: 0, to: 30},
  {action: 'fold', amount: 0, seat: 1},
  {action: 'call', amount: 20, seat: 2, to: 30},
  flop,
];

// The viewer, in seat 0, has raised before the flop and now waits for seat 2
const live: Hand = {
  big_blind: 2,
  board: ['2s', '7d', 'Kc'],
  current_bet: 0,
  dealer: 0,
  legal: null,
  log: opening,
  pot: 65,
  seats: [
    seat({cards: ['Ah', 'Kd'], committed: 30, hand: kings, stack: 970}),
    seat({committed: 5, folded: true, stack: 995}),
    seat({committed: 30, stack: 970}),
  ],
  small_blind: 1,
  street: 'flop',
  turn: 2,
  winners: [],
};

// Seat 2 checks, the viewer bets and takes the pot when seat 2 gives up
const won: Hand = {
  ...live,
  log: [
    ...opening,
    {action: 'check', amount: 0, seat: 2},
    {action: 'bet', amount: 40, seat: 0, to: 40},
    {action: 'fold', amount: 0, seat: 2},
    {action: 'refund', amount: 40, seat: 0},
  ],
  seats: [live.seats[0], live.seats[1], seat({committed: 30, folded: true, stack: 970})].map((item, index) =>
    index ? item : {...item, stack: 1035},
  ),
  street: 'complete',
  turn: null,
  winners: [{amount: 65, hand: null, seat: 0}],
};

const names = (index: number) => ['Ada', 'Lou', 'Max'][index];
const pace = {computer: true, fast: false, seed: 7, viewer: 0, watching: false};

describe('the steps of a hand', () => {
  it('counts one step for each recorded event and one more for the result', () => {
    expect(stepCount(live)).toBe(6);
    expect(stepCount(won)).toBe(11);
  });

  it('shows a hand from the deal only while it is still in its first betting round', () => {
    expect(openingStep({...live, board: [], log: opening.slice(0, 2), street: 'preflop', turn: 0})).toBe(0);
    expect(openingStep(live)).toBe(6);
    expect(openingStep(won)).toBe(11);
    expect(openingStep({...live, board: [], log: opening.slice(0, 5), street: 'preflop', turn: null})).toBe(5);
  });

  it('cannot play back a hand that was dealt before the record existed', () => {
    const old = {...live, log: undefined, seats: live.seats.map(({start, ...rest}) => rest)};
    expect(canReplay(old)).toBe(false);
    expect(stepCount(old)).toBe(0);
    expect(canReplay({...live, log: null})).toBe(false);
  });
});

describe('the table at one step', () => {
  it('starts with every stack whole and only the viewer’s own cards', () => {
    const view = buildView(live, 0, 0);
    expect(view.seats.map(({stack}) => stack)).toEqual([1000, 1000, 1000]);
    expect(view.seats.map(({cards}) => cards)).toEqual([['Ah', 'Kd'], [], []]);
    expect(view).toMatchObject({acting: null, board: [], caughtUp: false, pot: 0, street: 'preflop'});
  });

  it('posts the blinds, then waits on the player whose action comes next', () => {
    const view = buildView(live, 2, 0);
    expect(view.seats.map(({bet, stack}) => [bet, stack])).toEqual([
      [0, 1000],
      [5, 995],
      [10, 990],
    ]);
    expect(view.seats[2].last).toEqual({amount: 10, deed: 'big_blind'});
    expect(view).toMatchObject({acting: 0, gathered: 0, highBet: 10, pot: 15});
  });

  it('records a raise by its total and a call by the chips added', () => {
    expect(buildView(live, 3, 0).seats[0]).toMatchObject({bet: 30, last: {amount: 30, deed: 'raise'}, stack: 970});
    const view = buildView(live, 5, 0);
    expect(view.seats[1]).toMatchObject({folded: true, last: {amount: 0, deed: 'fold'}});
    expect(view.seats[2]).toMatchObject({bet: 30, last: {amount: 20, deed: 'call'}, stack: 970});
    expect(view.acting).toBeNull();
  });

  it('sweeps the bets into the pot when the next street is dealt', () => {
    const view = buildView(live, 6, 0);
    expect(view.seats.map(({bet}) => bet)).toEqual([0, 0, 0]);
    expect(view.seats.map(({last}) => last?.deed)).toEqual([undefined, 'fold', undefined]);
    expect(view).toMatchObject({acting: 2, board: flop.cards, caughtUp: true, gathered: 65, pot: 65, street: 'flop'});
  });

  it('never names a hand made with cards that have not been shown yet', () => {
    expect(buildView(live, 5, 0).seats[0].hand).toBeNull();
    expect(buildView(live, 6, 0).seats[0].hand).toEqual(kings);
  });

  it('marks a player who puts in their last chips as all in', () => {
    const short = {...live, seats: [live.seats[0], live.seats[1], seat({start: 30})]};
    expect(buildView(short, 5, 0).seats[2]).toMatchObject({last: {amount: 20, deed: 'all_in'}, stack: 0});
    // An all-in player keeps that label on later streets
    expect(buildView(short, 6, 0).seats[2].last?.deed).toBe('all_in');
  });

  it('seats a player with no chips out of the hand', () => {
    const view = buildView({...live, seats: [live.seats[0], seat({stack: 0, start: 0}), live.seats[2]]}, 0, 0);
    expect(view.seats[1]).toMatchObject({folded: true, out: true});
  });

  it('gives back a bet nobody called before it shows the result', () => {
    const before = buildView(won, 10, 0);
    expect(before.seats[0]).toMatchObject({bet: 0, committed: 30, stack: 970, won: 0});
    expect(before).toMatchObject({pot: 65, settled: false, winners: []});
    const after = buildView(won, 11, 0);
    expect(after.seats[0]).toMatchObject({stack: 1035, won: 65});
    expect(after).toMatchObject({caughtUp: true, settled: true, showdown: false, street: 'complete'});
    expect(after.winners).toEqual(won.winners);
  });

  it('turns over the other hands only once the result is shown', () => {
    const queens = {cards: ['Qs', 'Qh', 'Kc', '7d', '2s'], category: 1, name: 'Pair of Queens'};
    const shown: Hand = {
      ...won,
      log: [...opening, {action: 'check', amount: 0, seat: 2}, {action: 'check', amount: 0, seat: 0}],
      seats: [won.seats[0], won.seats[1], seat({cards: ['Qs', 'Qh'], committed: 30, hand: queens, stack: 970})],
    };
    const before = buildView(shown, 8, 0);
    expect(before.seats[2]).toMatchObject({cards: [], hand: null});
    expect(before.showdown).toBe(false);
    const after = buildView(shown, 9, 0);
    expect(after.seats[2]).toMatchObject({cards: ['Qs', 'Qh'], hand: queens});
    expect(after.showdown).toBe(true);
  });

  it('draws an older hand as the server has it', () => {
    const old: Hand = {
      ...live,
      log: undefined,
      seats: [
        seat({bet: 30, cards: ['Ah', 'Kd'], committed: 30, last_action: 'Raise · 30', stack: 970, start: undefined}),
        seat({committed: 5, folded: true, last_action: 'Fold', stack: 995, start: undefined}),
        seat({bet: 10, committed: 10, last_action: 'Big blind · 10', stack: 990, start: undefined}),
      ],
    };
    const view = buildView(old, 0, 0);
    expect(view.seats.map(({last}) => last)).toEqual([
      {amount: 30, deed: 'raise'},
      {amount: 0, deed: 'fold'},
      {amount: 10, deed: 'big_blind'},
    ]);
    expect(view).toMatchObject({acting: 2, caughtUp: true, highBet: 30, pot: 45});
  });
});

describe('the pace of a hand', () => {
  it('shows the viewer’s own move at once and gives everyone else a moment', () => {
    expect(stepDelay(live, 2, pace)).toBe(0);
    const fold = stepDelay(live, 3, pace);
    const call = stepDelay(live, 4, pace);
    expect(fold).toBeGreaterThanOrEqual(520);
    expect(fold).toBeLessThanOrEqual(1140);
    expect(call).toBeGreaterThanOrEqual(760);
    expect(call).toBeLessThanOrEqual(1380);
    // The same step always takes the same time
    expect(stepDelay(live, 3, pace)).toBe(fold);
    expect(stepDelay(live, 3, {...pace, computer: false})).toBe(420);
  });

  it('is quicker in fast play and for a player who is only watching', () => {
    const normal = stepDelay(live, 4, pace);
    expect(stepDelay(live, 4, {...pace, fast: true})).toBe(Math.round(normal * 0.45));
    expect(stepDelay(live, 4, {...pace, watching: true})).toBeLessThan(normal);
  });

  it('pauses before a new street and longer before the result of a hand that ran out', () => {
    expect(stepDelay(live, 0, pace)).toBe(650);
    expect(stepDelay(live, 1, pace)).toBe(280);
    expect(stepDelay(live, 5, pace)).toBe(700);
    expect(stepDelay(won, 9, pace)).toBe(450);
    expect(stepDelay(won, 10, pace)).toBe(900);
    const runout = {...won, log: [...opening, {cards: ['9c'], street: 'turn'} as LogEntry]};
    expect(stepDelay(runout, 6, pace)).toBe(1300);
    expect(stepDelay(runout, 7, pace)).toBe(1500);
  });
});

describe('the words for a hand', () => {
  it('labels what a player did last', () => {
    expect(deedLabel({amount: 5, deed: 'small_blind'})).toBe('Small blind 5');
    expect(deedLabel({amount: 120, deed: 'raise'})).toBe('Raise to 120');
    expect(deedLabel({amount: 20, deed: 'call'})).toBe('Call 20');
    expect(deedLabel({amount: 0, deed: 'check'})).toBe('Check');
    expect(deedLabel({amount: 400, deed: 'all_in'})).toBe('All in');
  });

  it('writes each line of the history from the viewer’s side of the table', () => {
    expect(won.log!.map((entry) => describeEntry(entry, names, 0))).toEqual([
      'Lou posts the small blind, 5',
      'Max posts the big blind, 10',
      'You raise to 30',
      'Lou folds',
      'Max calls 20',
      'Flop: 2♠ 7♦ K♣',
      'Max checks',
      'You bet 40',
      'Max folds',
      '40 that nobody called goes back to you',
    ]);
    expect(describeEntry({action: 'refund', amount: 40, seat: 2}, names, 0)).toBe(
      '40 that nobody called goes back to Max',
    );
  });

  it('writes a ten as 10', () => {
    expect(cardText('Th')).toBe('10♥');
    expect(cardText('as')).toBe('A♠');
  });
});
