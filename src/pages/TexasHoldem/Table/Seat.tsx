import {CSSProperties, ReactNode, useEffect, useState} from 'react';

import Portrait from '../Portrait';
import {deedLabel, SeatView} from '../replay';
import {room as palette} from '../theme';

import Card from './Card';
import Chips from './Chips';
import {place, toPot} from './layout';
import * as S from './Styles';

type Tone = 'call' | 'fold' | 'muted' | 'raise' | 'risk' | 'win';

interface Props {
  acting: boolean;
  avatar?: string | null;
  // Which computer player sits here, or undefined for a person
  bot?: number;
  // The turn clock, when a person is on it
  clock: {deadline: string; seconds: number} | null;
  dealer: boolean;
  // The hand is being shown from its first card
  dealt: boolean;
  handKey: string;
  hero: boolean;
  // The seat's place in drawing order, the viewer being 0
  index: number;
  left: boolean;
  // The cards of the winning hands, once they are shown
  lit: Set<string> | null;
  name: string;
  seat: SeatView;
  settled: boolean;
  showdown: boolean;
  size: number;
}

const RING = 2 * Math.PI * 46;

const Countdown = ({deadline, seconds: total}: {deadline: string; seconds: number}) => {
  const [now, setNow] = useState(Date.now);
  const left = Math.max(0, Date.parse(deadline) - now);
  const seconds = Math.ceil(left / 1000);
  const share = Math.min(1, left / (total * 1000));
  const urgent = seconds <= 10;
  let color = palette.green;
  if (urgent) color = palette.red;
  else if (share < 0.5) color = palette.amber;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      <S.Ring aria-hidden viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="46" stroke="#ffffff2e" />
        <circle cx="50" cy="50" r="46" stroke={color} strokeDasharray={RING} strokeDashoffset={RING * (1 - share)} />
      </S.Ring>
      <S.Clock $urgent={urgent} aria-label="Time to act" role="timer">
        {seconds}s
      </S.Clock>
    </>
  );
};

const lastTone = (deed: string): Tone => {
  if (deed === 'fold') return 'fold';
  if (deed === 'all_in') return 'risk';
  if (deed === 'bet' || deed === 'raise') return 'raise';
  if (deed === 'call') return 'call';
  return 'muted';
};

const Seat = ({
  acting,
  avatar,
  bot,
  clock,
  dealer,
  dealt,
  handKey,
  hero,
  index,
  left,
  lit,
  name,
  seat,
  settled,
  showdown,
  size,
}: Props) => {
  const winner = settled && seat.won > 0;
  const gone = left || seat.out;
  const faded = gone || seat.folded;
  const shown = seat.cards.length > 0;

  const tag = (): {text: ReactNode; tone: Tone} | null => {
    if (left) return {text: 'Left', tone: 'fold'};
    if (seat.out) return {text: 'Out of chips', tone: 'fold'};
    if (winner) return {text: `Won ${seat.won.toLocaleString()}`, tone: 'win'};
    if (seat.folded) return {text: 'Folded', tone: 'fold'};
    if (showdown && seat.hand && !hero) return {text: seat.hand.name, tone: 'muted'};
    if (acting && bot !== undefined)
      return {
        text: (
          <S.Dots aria-label="Thinking">
            <i />
            <i />
            <i />
          </S.Dots>
        ),
        tone: 'muted',
      };
    if (seat.last) return {text: deedLabel(seat.last), tone: lastTone(seat.last.deed)};
    if (settled && !seat.stack) return {text: 'Out of chips', tone: 'fold'};
    return null;
  };
  const status = tag();

  const cards = gone ? null : (
    <S.Hole
      $folded={seat.folded}
      $hero={hero}
      $shown={shown}
      // An opponent's folded cards fade out of sight, so they are not read out either
      aria-hidden={(seat.folded && !hero) || undefined}
      data-dealt={dealt || undefined}
      key={handKey}
      style={
        {
          ...toPot(index, size, 'seat'),
          '--deal': `${index * 90}ms`,
          '--round': `${size * 90}ms`,
        } as CSSProperties
      }
    >
      {[0, 1].map((slot) => {
        const card = seat.cards[slot];
        return (
          <Card
            card={card}
            dim={!!lit && !!card && !lit.has(card)}
            flipAfter={hero && dealt ? index * 90 + slot * size * 90 + 330 : undefined}
            hidden
            key={slot}
            lit={!!lit && !!card && lit.has(card)}
          />
        );
      })}
    </S.Hole>
  );

  const plate = (
    <S.Plate $acting={acting && !settled} $faded={faded} $hero={hero} $winner={winner}>
      <S.Face>
        <Portrait avatar={avatar} bot={bot} name={name} />
        {acting && clock && <Countdown deadline={clock.deadline} key={clock.deadline} seconds={clock.seconds} />}
      </S.Face>
      <S.Who>
        <strong title={name}>{hero ? 'You' : name}</strong>
        <span>
          <Chips amount={seat.stack} /> {seat.stack.toLocaleString()}
        </span>
      </S.Who>
      {dealer && (
        <S.Dealer aria-label="Dealer" title="Dealer button">
          D
        </S.Dealer>
      )}
    </S.Plate>
  );

  if (hero)
    return (
      <S.Seat
        $acting={acting}
        $faded={faded}
        $hero
        $winner={winner}
        aria-label={name}
        role="group"
        style={place(index, size, 'seat')}
      >
        <S.HeroCards>
          {cards}
          {seat.hand && !seat.folded && !gone && (
            <S.Strength title="Your best hand so far">{seat.hand.name}</S.Strength>
          )}
        </S.HeroCards>
        <S.Mine>
          {status && (
            <S.Tag $hero $tone={status.tone} key={typeof status.text === 'string' ? status.text : 'thinking'}>
              {status.text}
            </S.Tag>
          )}
          {plate}
        </S.Mine>
      </S.Seat>
    );

  return (
    <S.Seat
      $acting={acting}
      $faded={faded}
      $hero={false}
      $winner={winner}
      aria-label={name}
      role="group"
      style={place(index, size, 'seat')}
    >
      {cards}
      {plate}
      {status && (
        <S.Tag $tone={status.tone} key={typeof status.text === 'string' ? status.text : 'thinking'}>
          {status.text}
        </S.Tag>
      )}
    </S.Seat>
  );
};

export default Seat;
