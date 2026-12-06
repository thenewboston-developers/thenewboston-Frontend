import {Minus, Plus} from 'lucide-react';

import {wholeNumber} from '../common';

import * as S from './Styles';

export interface AmountPick {
  text: string;
  value: number;
}

// A whole number typed or stepped. It starts empty, so the wanted amount can be typed straight in, and the shortcuts
// under it fill in the amounts players ask for most.
const Amount = ({
  cap,
  label,
  most,
  name,
  onChange,
  picks,
  unit,
  value,
}: {
  // The largest amount the field accepts at all
  cap: number;
  label: string;
  // The largest amount that would go through right now
  most: number;
  name: string;
  onChange: (text: string) => void;
  picks: AmountPick[];
  unit?: (amount: number) => string;
  value: string;
}) => {
  const amount = Number(value) || 0;

  const handleStep = (delta: number) => onChange(String(Math.min(cap, Math.max(1, amount + delta))));

  return (
    <>
      <S.Amount $centered={!unit}>
        <S.AmountButton
          aria-label={`${label}: one less`}
          disabled={amount <= 1}
          onClick={() => handleStep(-1)}
          type="button"
        >
          <Minus size={16} />
        </S.AmountButton>
        <label>
          <S.VisuallyHidden>{label}</S.VisuallyHidden>
          <input
            inputMode="numeric"
            max={cap}
            min={1}
            name={name}
            onChange={(event) => onChange(wholeNumber(event.target.value, cap))}
            placeholder="0"
            required
            step={1}
            type="number"
            value={value}
          />
          {unit?.(amount)}
        </label>
        <S.AmountButton
          aria-label={`${label}: one more`}
          disabled={amount >= Math.min(cap, Math.max(most, 1))}
          onClick={() => handleStep(1)}
          type="button"
        >
          <Plus size={16} />
        </S.AmountButton>
      </S.Amount>
      <S.Quick>
        {picks.map((pick) => (
          <S.QuickButton
            $on={amount > 0 && amount === pick.value}
            disabled={pick.value < 1 || pick.value > most}
            key={pick.text}
            onClick={() => onChange(String(pick.value))}
            type="button"
          >
            {pick.text}
          </S.QuickButton>
        ))}
      </S.Quick>
    </>
  );
};

export default Amount;
