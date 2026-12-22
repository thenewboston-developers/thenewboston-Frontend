import {useEffect, useRef, useState} from 'react';

import {Hand, Move} from '../types';

import * as S from './Styles';

interface Props {
  bigBlind: number;
  busy: boolean;
  currentBet: number;
  legal: NonNullable<Hand['legal']>;
  onMove: (move: Move, amount?: number) => void;
  pot: number;
  stack: number;
}

export const ignoreTableShortcut = ({altKey, ctrlKey, metaKey, repeat, target}: KeyboardEvent) =>
  repeat ||
  altKey ||
  ctrlKey ||
  metaKey ||
  (target instanceof HTMLElement &&
    (target.isContentEditable ||
      ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName) ||
      !!target.closest('[role="dialog"]')));

const Actions = ({bigBlind, busy, currentBet, legal, onMove, pot, stack}: Props) => {
  const {call, check, fold, max_raise_to: maximum, min_raise_to: minimum} = legal;
  const [amount, setAmount] = useState(String(minimum ?? ''));
  const canRaise = minimum !== null && maximum !== null;
  const label = currentBet ? 'Raise to' : 'Bet';
  const target = Number(amount);
  const valid =
    canRaise && amount.trim() !== '' && Number.isSafeInteger(target) && target >= minimum && target <= maximum;
  const sizing = canRaise && maximum > minimum;
  const allIn = valid && target === maximum;

  // A pot-sized raise first calls the outstanding bet, then adds the size of the resulting pot
  const potSized = (fraction: number) =>
    canRaise ? Math.max(minimum, Math.min(maximum, currentBet + Math.floor((pot + call) * fraction))) : 0;
  const presets: [string, number][] = canRaise
    ? [
        ['Min', minimum],
        ['½ pot', potSized(0.5)],
        ['¾ pot', potSized(0.75)],
        ['Pot', potSized(1)],
        ['All in', maximum],
      ]
    : [];
  // Two presets can come to the same amount, and only the first of them is marked as chosen
  const chosen = valid ? presets.findIndex(([, value]) => value === target) : -1;

  const nudge = (direction: number) => {
    if (!canRaise) return;
    const from = valid ? target : minimum;
    setAmount(String(Math.max(minimum, Math.min(maximum, from + direction * bigBlind))));
  };

  // The slider moves in whole big blinds and still reaches the exact all-in amount at its end
  const slide = (value: number) => {
    if (!canRaise) return;
    const stepped = minimum + Math.round((value - minimum) / bigBlind) * bigBlind;
    setAmount(String(value >= maximum ? maximum : Math.max(minimum, Math.min(maximum, stepped))));
  };

  const raiseLabel = () => {
    if (!valid) return currentBet ? 'Raise' : 'Bet';
    if (allIn) return `All in ${target.toLocaleString()}`;
    return `${label} ${target.toLocaleString()}`;
  };

  const callLabel = call === stack ? `Call all in ${call.toLocaleString()}` : `Call ${call.toLocaleString()}`;

  // The newest values, for the keyboard listener that is attached once
  const latest = useRef({busy, call, canRaise, check, fold, onMove, target, valid});
  latest.current = {busy, call, canRaise, check, fold, onMove, target, valid};

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const now = latest.current;
      if (now.busy || ignoreTableShortcut(event)) return;
      const key = event.key.toLowerCase();
      if (key === 'f' && now.fold) now.onMove('fold');
      else if (key === 'c' && now.check) now.onMove('check');
      else if (key === 'c' && now.call > 0) now.onMove('call');
      else if (key === 'r' && now.canRaise && now.valid) now.onMove('raise', now.target);
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <S.Controls disabled={busy}>
      {sizing && (
        <S.Sizing>
          <S.Amount>
            <label htmlFor="holdem-bet">{label}</label>
            <button aria-label="Lower the amount" onClick={() => nudge(-1)} type="button">
              −
            </button>
            <input
              aria-invalid={!valid}
              aria-label={`${label} amount`}
              id="holdem-bet"
              inputMode="numeric"
              max={maximum}
              min={minimum}
              onChange={(event) => setAmount(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && valid) onMove('raise', target);
              }}
              type="number"
              value={amount}
            />
            <button aria-label="Raise the amount" onClick={() => nudge(1)} type="button">
              +
            </button>
          </S.Amount>
          <input
            aria-label="Adjust bet size"
            max={maximum}
            min={minimum}
            onChange={(event) => slide(Number(event.target.value))}
            type="range"
            value={valid ? target : minimum}
          />
          <S.Presets>
            {presets.map(([name, value], index) => (
              <button aria-pressed={index === chosen} key={name} onClick={() => setAmount(String(value))} type="button">
                {name}
              </button>
            ))}
          </S.Presets>
        </S.Sizing>
      )}
      {sizing && !valid && (
        <S.Hint role="alert">
          Enter a whole number from {minimum.toLocaleString()} to {maximum.toLocaleString()}.
        </S.Hint>
      )}
      <S.Moves>
        {fold && (
          <S.Move $tone="fold" aria-keyshortcuts="F" data-key="F" onClick={() => onMove('fold')} type="button">
            Fold
          </S.Move>
        )}
        {check && (
          <S.Move $tone="call" aria-keyshortcuts="C" data-key="C" onClick={() => onMove('check')} type="button">
            Check
          </S.Move>
        )}
        {call > 0 && (
          <S.Move
            $tone={call === stack ? 'risk' : 'call'}
            aria-keyshortcuts="C"
            data-key="C"
            onClick={() => onMove('call')}
            type="button"
          >
            {callLabel}
          </S.Move>
        )}
        {canRaise && (
          <S.Move
            $tone={allIn || !sizing ? 'risk' : 'raise'}
            aria-keyshortcuts="R"
            data-key="R"
            disabled={!valid}
            onClick={() => onMove('raise', target)}
            type="button"
          >
            {raiseLabel()}
          </S.Move>
        )}
      </S.Moves>
    </S.Controls>
  );
};

export default Actions;
