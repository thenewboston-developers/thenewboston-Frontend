import {LockKeyhole} from 'lucide-react';

import {LetItRideBet} from 'types/casino';
import {BETS, getMadeHand} from 'utils/letItRide';

import Card from '../Card';
import Chip from '../Chip';
import {describeMadeHand, formatTnb, getHandLabel, getPayingCards, getVisibleCards} from '../utils';

import * as S from './Styles';

interface FeltProps {
  bet: number;
  hand: LetItRideBet | null;
  isTurning: boolean;
}

const SPOTS = [1, 2, 3];

const Felt = ({bet, hand, isTurning}: FeltProps) => {
  const decision = hand?.result.decisions.length ?? 0;
  const isOver = hand?.status === 'settled' && !isTurning;
  const visibleCards = hand ? getVisibleCards(hand) : [];
  const payingCards = isOver ? getPayingCards(visibleCards) : [];

  const getSpotNote = (state: S.SpotState, index: number) => {
    if (state === 'deciding') return 'Your call';
    if (state === 'lost') return 'Lost';
    if (state === 'pulled') return 'Pulled back';
    if (state === 'won' && hand) return `+${(bet * (hand.result.odds ?? 0)).toLocaleString()}`;
    if (index === BETS - 1) return 'Always plays';
    return state === 'riding' ? 'Riding' : 'Can pull back';
  };

  const getSpotState = (index: number): S.SpotState => {
    if (!hand) return 'empty';
    const choice = hand.result.decisions[index];
    if (choice === 'pull') return 'pulled';
    if (isOver) return hand.result.odds ? 'won' : 'lost';
    if (index === BETS - 1 || choice === 'ride') return 'riding';
    if (index === decision && !isTurning) return 'deciding';
    return 'waiting';
  };

  const renderGroup = (label: string, cards: (string | null)[], offset: number) => (
    <S.Group aria-label={label} role="group">
      <S.GroupLabel>{label}</S.GroupLabel>
      <S.Cards>
        {cards.map((card, index) => {
          const lifted = !!card && payingCards.includes(card);
          return (
            <Card
              card={card}
              dealOrder={offset + index}
              dimmed={payingCards.length > 0 && !lifted}
              key={index}
              lifted={lifted}
            />
          );
        })}
      </S.Cards>
    </S.Group>
  );

  const renderRibbon = () => {
    if (!hand) return 'Three equal bets. Two chances to pull back.';
    if (isTurning) return decision === BETS - 1 ? 'Last card…' : 'Dealing…';
    if (isOver) {
      return hand.profit > 0 ? (
        <S.Result $won>
          {describeMadeHand(visibleCards) ?? getHandLabel(hand.result.hand)} — you won {formatTnb(hand.profit)}
        </S.Result>
      ) : (
        <S.Result $won={false}>No paying hand{hand.payout ? ` — you kept ${formatTnb(hand.payout)}` : ''}</S.Result>
      );
    }
    return getMadeHand(visibleCards)
      ? `${describeMadeHand(visibleCards)} — it already pays`
      : `Decide bet ${decision + 1}`;
  };

  return (
    <S.Felt>
      <S.Wordmark>
        <S.Title>Let It Ride</S.Title>
        <S.Subtitle>Tens or better pay</S.Subtitle>
      </S.Wordmark>
      <S.Deal key={hand?.id ?? 'empty'}>
        {renderGroup('Your cards', hand?.result.cards ?? [null, null, null], 0)}
        {renderGroup('Community cards', hand?.result.community ?? [null, null], 3)}
      </S.Deal>
      <S.Ribbon aria-live="polite" role="status">
        {renderRibbon()}
      </S.Ribbon>
      <S.Spots aria-label="Your three bets" role="group">
        {SPOTS.map((label, index) => {
          const state = getSpotState(index);
          const note = getSpotNote(state, index);
          return (
            <S.Spot $state={state} aria-label={`Bet ${label}: ${note}`} key={label} role="group">
              <S.Circle $state={state}>
                {state === 'pulled' || state === 'lost' ? (
                  <span aria-hidden="true">{label}</span>
                ) : (
                  <Chip amount={bet} />
                )}
              </S.Circle>
              <S.SpotCaption>
                {label === BETS && <LockKeyhole aria-hidden size={12} strokeWidth={2.5} />}
                Bet {label}
              </S.SpotCaption>
              <span>{note}</span>
            </S.Spot>
          );
        })}
      </S.Spots>
    </S.Felt>
  );
};

export default Felt;
