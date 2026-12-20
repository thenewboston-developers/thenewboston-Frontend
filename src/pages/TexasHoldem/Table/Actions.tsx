import {useState} from 'react';

import {Hand, Move} from '../types';

import * as S from './Styles';

interface Props {
  busy: boolean;
  currentBet: number;
  legal: NonNullable<Hand['legal']>;
  onMove: (move: Move, amount?: number) => void;
  pot: number;
  stack: number;
}

const Actions = ({busy, currentBet, legal, onMove, pot, stack}: Props) => {
  const {call, check, fold, max_raise_to: maximum, min_raise_to: minimum} = legal;
  const [amount, setAmount] = useState(String(minimum ?? ''));
  const canRaise = minimum !== null && maximum !== null;
  const label = currentBet ? 'Raise to' : 'Bet';
  const target = Number(amount);
  const valid = canRaise && Number.isSafeInteger(target) && target >= minimum && target <= maximum;

  const raiseLabel = () => {
    if (!valid) return currentBet ? 'Raise' : 'Bet';
    if (target === maximum) return `All in ${target}`;
    return `${label} ${target}`;
  };

  // A pot-sized raise first calls the outstanding bet, then adds the size of the resulting pot.
  const sizeBet = (fraction: number) => {
    if (!canRaise) return;
    const total = currentBet + Math.floor((pot + call) * fraction);
    setAmount(String(Math.max(minimum, Math.min(maximum, total))));
  };

  return (
    <S.Controls disabled={busy}>
      {canRaise && maximum > minimum && (
        <>
          <S.Sizing>
            <S.Amount>
              {label}
              <input
                aria-invalid={!valid}
                aria-label={`${label} amount`}
                inputMode="numeric"
                max={maximum}
                min={minimum}
                onChange={(event) => setAmount(event.target.value)}
                type="number"
                value={amount}
              />
            </S.Amount>
            <input
              aria-label="Adjust bet size"
              max={maximum}
              min={minimum}
              onChange={(event) => setAmount(event.target.value)}
              type="range"
              value={valid ? target : minimum}
            />
            <S.Presets>
              <button onClick={() => sizeBet(0.5)} type="button">
                ½ pot
              </button>
              <button onClick={() => sizeBet(1)} type="button">
                Pot
              </button>
              <button onClick={() => setAmount(String(maximum))} type="button">
                All in
              </button>
            </S.Presets>
          </S.Sizing>
          {!valid && (
            <S.Hint role="alert">
              Enter a whole number from {minimum} to {maximum}.
            </S.Hint>
          )}
        </>
      )}
      <S.Moves>
        {fold && (
          <S.Button $tone="fold" onClick={() => onMove('fold')} type="button">
            Fold
          </S.Button>
        )}
        {check && (
          <S.Button onClick={() => onMove('check')} type="button">
            Check
          </S.Button>
        )}
        {call > 0 && (
          <S.Button onClick={() => onMove('call')} type="button">
            {call === stack ? 'Call all in' : 'Call'} {call}
          </S.Button>
        )}
        {canRaise && (
          <S.Button $tone="gold" disabled={!valid} onClick={() => onMove('raise', target)} type="button">
            {raiseLabel()}
          </S.Button>
        )}
      </S.Moves>
    </S.Controls>
  );
};

export default Actions;
