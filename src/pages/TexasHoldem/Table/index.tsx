import {useEffect, useState} from 'react';

import {Hand, Move, Room} from '../types';

import Actions from './Actions';
import Card from './Card';
import * as S from './Styles';

type SeatedRoom = Room & {hand: Hand; viewer: number};

interface Props {
  busy: boolean;
  onDeal: () => void;
  onMove: (move: Move, amount?: number) => void;
  room: SeatedRoom;
}

const Clock = ({deadline}: {deadline: string}) => {
  const [now, setNow] = useState(Date.now);
  const seconds = Math.max(0, Math.ceil((Date.parse(deadline) - now) / 1000));

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <S.Clock $urgent={seconds <= 10} aria-label="Time to act" role="timer">
      {seconds}s
    </S.Clock>
  );
};

const seatStatus = ({hand, players}: SeatedRoom, seat: number) => {
  const {bet, committed, folded, last_action: action, stack} = hand.seats[seat];
  if (players[seat].left) return 'Left';
  if (!stack && (folded || hand.street === 'complete')) return 'Out of chips';
  if (folded) return 'Folded';
  if (hand.street === 'complete') return hand.winners.some((win) => win.seat === seat) ? 'Winner' : 'Showdown';
  if (!stack) return `All in · ${committed}`;
  return action ?? (bet ? `Bet ${bet}` : 'In hand');
};

const Seat = ({room, seat}: {room: SeatedRoom; seat: number}) => {
  const {hand, players, viewer} = room;
  const {cards, folded, stack} = hand.seats[seat];
  const name = players[seat].username;
  const status = seatStatus(room, seat);

  return (
    <S.Seat $mine={seat === viewer} aria-label={name} role="group">
      <S.Pocket $folded={folded}>
        {[0, 1].map((index) => (
          <Card card={cards[index]} hidden={!folded} key={index} />
        ))}
      </S.Pocket>
      <S.Plaque $active={seat === hand.turn} $winner={status === 'Winner'}>
        <S.Name>
          {seat === hand.dealer && (
            <S.Dealer aria-label="Dealer" title="Dealer">
              D
            </S.Dealer>
          )}
          <strong title={name}>{seat === viewer ? 'You' : name}</strong>
        </S.Name>
        <S.Stack>
          <S.Chip aria-hidden /> {stack.toLocaleString()}
        </S.Stack>
        <S.LastAction>{status}</S.LastAction>
      </S.Plaque>
    </S.Seat>
  );
};

const Table = ({busy, onDeal, onMove, room}: Props) => {
  const {deadline, hand, players, viewer} = room;
  const {board, legal, street, turn, winners} = hand;
  // Seat the viewer at the bottom, preserving clockwise order as the dealer moves.
  const opponents = players.slice(1).map((_, index) => (viewer + index + 1) % players.length);
  const sides = opponents.length >= 3;
  const top = sides ? opponents.slice(1, -1) : opponents;

  return (
    <S.Table aria-label="Texas Hold’em table" className="ph-no-capture" data-private>
      <S.Felt key={`hand-${room.hand_number}`}>
        <S.Opponents>
          {top.map((seat) => (
            <Seat key={seat} room={room} seat={seat} />
          ))}
        </S.Opponents>
        <S.Board>
          <S.Pot>
            <span>
              Hand {room.hand_number} · {street === 'preflop' ? 'Pre-flop' : street}
            </span>
            <strong>
              <S.Chip aria-hidden /> Pot {hand.pot.toLocaleString()}
            </strong>
          </S.Pot>
          <S.Community aria-label="Community cards" role="group">
            {[0, 1, 2, 3, 4].map((index) => (
              <Card card={board[index]} key={index} />
            ))}
          </S.Community>
        </S.Board>
        {sides && (
          <S.Position $area="left">
            <Seat room={room} seat={opponents[0]} />
          </S.Position>
        )}
        <S.Position $area="you">
          <Seat room={room} seat={viewer} />
        </S.Position>
        {sides && (
          <S.Position $area="right">
            <Seat room={room} seat={opponents[opponents.length - 1]} />
          </S.Position>
        )}
      </S.Felt>
      <S.Status>
        <div role="status">
          {winners.map(({amount, hand: rank, seat}) => (
            <div key={seat}>
              <strong>
                {seat === viewer ? 'You win' : `${players[seat].username} wins`} {amount.toLocaleString()}
              </strong>
              {' · '}
              {rank ?? 'Everyone else folded'}
            </div>
          ))}
          {turn !== null && (
            <>
              <strong>{turn === viewer ? 'Your turn' : `${players[turn].username}’s turn`}</strong>
              {hand.current_bet > 0 && ` · Current bet ${hand.current_bet}`}
            </>
          )}
        </div>
        {deadline && turn !== null && <Clock deadline={deadline} key={deadline} />}
        {room.can_deal && (
          <S.Button $tone="gold" disabled={busy} onClick={onDeal} type="button">
            {room.restart ? 'Play again' : 'Next hand'}
          </S.Button>
        )}
      </S.Status>
      {turn === viewer && legal && (
        <Actions
          busy={busy}
          currentBet={hand.current_bet}
          key={`turn-${room.version}`}
          legal={legal}
          onMove={onMove}
          pot={hand.pot}
          stack={hand.seats[viewer].stack}
        />
      )}
    </S.Table>
  );
};

export default Table;
