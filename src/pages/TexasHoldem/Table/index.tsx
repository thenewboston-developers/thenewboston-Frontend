import {useEffect, useMemo, useRef, useState} from 'react';

import ShareResult from 'components/GameShare/ShareResult';

import {describeEntry, isAction, View} from '../replay';
import {Hand, Move, Room} from '../types';
import useReplay from '../useReplay';

import Actions, {ignoreTableShortcut} from './Actions';
import Card from './Card';
import Chips from './Chips';
import {place, seatOrder, toPot} from './layout';
import Seat from './Seat';
import * as S from './Styles';

type SeatedRoom = Room & {hand: Hand; viewer: number};

export interface TableSounds {
  card(): void;
  chip(): void;
  chips(): void;
  knock(): void;
  lose(): void;
  sweep(): void;
  turn(): void;
  win(): void;
}

interface Props {
  busy: boolean;
  // Halves every pause between steps
  fast?: boolean;
  onDeal: () => void;
  onMove: (move: Move, amount?: number) => void;
  room: SeatedRoom;
  sounds?: TableSounds;
}

interface Ghost {
  // Bets on their way to the pot, by seat
  bets: number[];
  id: number;
  // Chips on their way from the pot to a winner
  payouts: {amount: number; seat: number}[];
}

const STREETS = {complete: 'Hand over', flop: 'Flop', preflop: 'Pre-flop', river: 'River', turn: 'Turn'};

const Table = ({busy, fast = false, onDeal, onMove, room, sounds}: Props) => {
  const {hand, players, viewer} = room;
  const computer = room.mode === 'computer';
  const handKey = `${room.id}:${room.hand_number}`;
  const {dealt, remaining, skip, step, view} = useReplay({computer, fast, hand, handKey, viewer});
  const size = hand.seats.length;
  const order = seatOrder(viewer, size);
  const nameOf = (seat: number) => players[seat]?.username ?? `Seat ${seat + 1}`;
  const hero = view.seats[viewer];
  const myTurn = view.caughtUp && hand.turn === viewer && !!hand.legal;
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const before = useRef<{key: string; step: number; view: View} | null>(null);
  const drawn = useRef(false);
  const ghostTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const noise = useRef(sounds);
  noise.current = sounds;

  // The cards that make the winning hands are lifted, and every other card steps back
  const lit = useMemo(() => {
    if (!view.showdown) return null;
    const cards = view.winners.flatMap(({seat}) => view.seats[seat].hand?.cards ?? []);
    return cards.length ? new Set(cards) : null;
  }, [view]);

  useEffect(() => {
    drawn.current = true;
    return () => clearTimeout(ghostTimer.current);
  }, []);

  useEffect(() => {
    const last = before.current;
    before.current = {key: handKey, step, view};
    const audio = noise.current;
    if (!last) return;
    if (last.key !== handKey) {
      if (dealt) [0, 140, 280].forEach((wait) => setTimeout(() => noise.current?.card(), wait));
      return;
    }
    if (last.step === step) return;

    const swept = last.view.seats.some((seat) => seat.bet > 0) && view.seats.every((seat) => seat.bet === 0);
    const paid = view.settled && !last.view.settled;
    const {entry} = view;
    if (paid) {
      const won = view.winners.some((win) => win.seat === viewer);
      if (won) audio?.win();
      else if (view.showdown && !view.seats[viewer]?.folded) audio?.lose();
      else audio?.chips();
    } else if (step - last.step > 2) audio?.chip();
    else if (entry && !isAction(entry)) {
      entry.cards.forEach((_, index) => setTimeout(() => noise.current?.card(), index * 140));
    } else if (entry) {
      if (entry.action === 'fold') audio?.sweep();
      else if (entry.action === 'check') audio?.knock();
      else if (entry.action === 'bet' || entry.action === 'raise') audio?.chips();
      else audio?.chip();
    }
    if (view.caughtUp && view.acting === viewer && !(last.view.caughtUp && last.view.acting === viewer))
      setTimeout(() => noise.current?.turn(), 260);

    if (!swept && !paid) return;
    setGhost({
      bets: swept ? last.view.seats.map((seat) => seat.bet) : [],
      id: step,
      payouts: paid ? view.winners.map(({amount, seat}) => ({amount, seat})) : [],
    });
    // The next step can arrive before these chips have landed, so they are cleared on their own clock
    clearTimeout(ghostTimer.current);
    ghostTimer.current = setTimeout(() => setGhost(null), 950);
    // Runs once for each step shown
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handKey, step]);

  const canDeal = view.settled && room.can_deal;
  useEffect(() => {
    if (!canDeal || busy) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (ignoreTableShortcut(event)) return;
      if (event.key.toLowerCase() !== 'n') return;
      event.preventDefault();
      onDeal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, canDeal, onDeal]);

  const winnerLines = view.winners.map(({amount, hand: category, seat}) => ({
    // The hand that won, or nothing when everyone else gave up before the cards were shown
    made: view.showdown ? (view.seats[seat].hand?.name ?? category) : null,
    seat,
    who: `${seat === viewer ? 'You win' : `${nameOf(seat)} wins`} ${amount.toLocaleString()}`,
  }));

  const status = () => {
    if (view.settled) {
      if (room.restart && hero && !hero.stack) return <strong>You are out of chips.</strong>;
      if (room.restart && hero?.stack) return <strong>You won every chip at the table.</strong>;
      return winnerLines.slice(0, 3).map(({made, seat, who}) => (
        <span key={seat}>
          <strong>{who}</strong> · {made ?? 'Everyone else folded'}
        </span>
      ));
    }
    if (myTurn) {
      const {call} = hand.legal!;
      return (
        <span>
          <strong>Your turn</strong>
          {call > 0 ? ` · ${call.toLocaleString()} to call` : ' · Check or bet'}
        </span>
      );
    }
    if (view.acting !== null && view.acting !== viewer) {
      const thinking = computer ? 'is thinking' : 'to act';
      return (
        <span>
          <strong>{nameOf(view.acting)}</strong> {thinking}
          {view.caughtUp && view.highBet > 0 && ` · Bet to match ${view.highBet.toLocaleString()}`}
        </span>
      );
    }
    if (hero?.folded && !hero.out) return 'You folded. Watching the rest of the hand.';
    if (hero && !hero.out && !hero.stack) return 'You are all in.';
    if (hero?.out) return 'You are out of chips. Watch until the table starts again.';
    return view.street === 'preflop' ? 'Dealing…' : STREETS[view.street];
  };

  const renderShare = () => {
    // A friend can deal again while the viewer is writing a post. Keep the dialog mounted across hands.
    const visible = view.settled && !!hero && !hero.out && view.winners.length > 0;
    let outcome: 'win' | 'loss' | 'draw' = 'loss';
    if (hero && hero.won > hero.committed) outcome = 'win';
    if (hero?.won && hero.won === hero.committed) outcome = 'draw';
    let detail = view.showdown ? 'Showdown' : 'Everyone else folded';
    if (hero?.folded) detail = 'Folded';
    return <ShareResult detail={detail} game="texas_holdem" outcome={outcome} visible={visible} />;
  };

  const history = (hand.log ?? []).slice(0, Math.min(step, hand.log?.length ?? 0));

  return (
    <S.Table aria-label="Texas Hold’em table" className="ph-no-capture" data-private>
      <S.Felt>
        <S.Stage>
          <S.Surface />
          <S.Center>
            <S.Street>
              Hand {room.hand_number} · {STREETS[view.street]}
            </S.Street>
            <S.Pot>
              <Chips amount={view.pot} /> <small>Pot</small> {view.pot.toLocaleString()}
            </S.Pot>
            <S.Community aria-label="Community cards" role="group">
              {[0, 1, 2, 3, 4].map((index) => {
                const card = view.board[index];
                const stagger = index < 3 ? index * 150 : 0;
                return (
                  <Card
                    card={card}
                    dim={!!lit && !!card && !lit.has(card)}
                    flipAfter={drawn.current ? stagger + 160 : undefined}
                    key={`${handKey}:${index}:${card ?? ''}`}
                    lit={!!lit && !!card && lit.has(card)}
                    style={{'--delay': `${stagger}ms`} as React.CSSProperties}
                  />
                );
              })}
            </S.Community>
          </S.Center>

          {order.map((seat, index) => (
            <Seat
              acting={view.acting === seat}
              avatar={players[seat]?.avatar}
              bot={computer && seat !== viewer ? seat - 1 : undefined}
              clock={
                view.caughtUp && room.deadline && hand.turn === seat
                  ? {deadline: room.deadline, seconds: room.turn_seconds ?? 60}
                  : null
              }
              dealer={seat === hand.dealer}
              dealt={dealt}
              handKey={handKey}
              hero={seat === viewer}
              index={index}
              key={seat}
              left={!!players[seat]?.left}
              lit={lit}
              name={nameOf(seat)}
              seat={view.seats[seat]}
              settled={view.settled}
              showdown={view.showdown}
              size={size}
            />
          ))}

          {order.map((seat, index) => {
            const {bet} = view.seats[seat];
            if (!bet) return null;
            return (
              <S.Bet
                aria-label={`${seat === viewer ? 'Your' : `${nameOf(seat)}’s`} bet`}
                key={`${handKey}:${view.street}:${seat}`}
                style={{...place(index, size, 'bet'), ...toPot(index, size, 'bet')}}
              >
                <Chips amount={bet} /> {bet.toLocaleString()}
              </S.Bet>
            );
          })}

          {ghost &&
            order.map((seat, index) => {
              const bet = ghost.bets[seat];
              if (!bet) return null;
              return (
                <S.Bet
                  aria-hidden
                  data-leaving
                  key={`leaving:${ghost.id}:${seat}`}
                  style={{...place(index, size, 'bet'), ...toPot(index, size, 'bet')}}
                >
                  <Chips amount={bet} /> {bet.toLocaleString()}
                </S.Bet>
              );
            })}
          {ghost?.payouts.map(({amount, seat}) => {
            const index = order.indexOf(seat);
            return (
              <S.Bet
                aria-hidden
                data-paying
                key={`paying:${ghost.id}:${seat}`}
                style={{...place(index, size, 'seat'), ...toPot(index, size, 'seat')}}
              >
                <Chips amount={amount} />
              </S.Bet>
            );
          })}

          {view.settled && winnerLines.length > 0 && (
            <S.Result key={handKey}>
              {winnerLines.slice(0, 3).map(({made, seat, who}) => (
                <div key={seat}>
                  <strong>{who}</strong> <span>· {made ?? 'Everyone else folded'}</span>
                </div>
              ))}
              {winnerLines.length > 3 && <div>and {winnerLines.length - 3} more</div>}
            </S.Result>
          )}
        </S.Stage>
      </S.Felt>

      <S.Dock>
        <S.Status role="status">{status()}</S.Status>
        {myTurn && (
          <Actions
            bigBlind={10}
            busy={busy}
            currentBet={hand.current_bet}
            key={`turn-${room.version}`}
            legal={hand.legal!}
            onMove={onMove}
            pot={hand.pot}
            stack={hand.seats[viewer].stack}
          />
        )}
        <S.Outcome>
          {canDeal && (
            <S.Move $tone="call" aria-keyshortcuts="N" data-key="N" disabled={busy} onClick={onDeal} type="button">
              {room.restart ? 'Play again' : 'Next hand'}
            </S.Move>
          )}
          {view.settled && !room.can_deal && (
            <span>{room.count === 1 ? 'Invite another player to continue.' : 'Waiting for the next deal.'}</span>
          )}
          {renderShare()}
          {!view.settled && !myTurn && remaining > 2 && (
            <S.Quiet onClick={skip} type="button">
              Skip ahead
            </S.Quiet>
          )}
        </S.Outcome>
      </S.Dock>

      {history.length > 0 && (
        <S.History>
          <summary>Hand history</summary>
          <ol>
            {history.map((entry, index) => (
              // The record only ever grows, so a line never changes place
              // eslint-disable-next-line react/no-array-index-key
              <li data-street={isAction(entry) ? undefined : ''} key={index}>
                {describeEntry(entry, nameOf, viewer)}
              </li>
            ))}
            {winnerLines.map(({made, seat, who}) => (
              <li data-street="" key={`win-${seat}`}>
                {who} {made ? `with ${made}` : 'after everyone else folded'}
              </li>
            ))}
          </ol>
        </S.History>
      )}
    </S.Table>
  );
};

export default Table;
