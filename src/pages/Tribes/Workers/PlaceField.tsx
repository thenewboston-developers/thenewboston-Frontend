import {TribesAccount} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {ACCOUNTS} from '../common';

import * as S from './Styles';

// The player's own pack or the country's storage, each with a line on what choosing it means right now. The player's
// own is always on the left and the country's on the right, as everywhere else in the game. A place that falls short
// of what is asked says so in the alert color.
const PlaceField = ({
  label: text,
  name,
  notes,
  onChange,
  short,
  value,
}: {
  label: string;
  name: string;
  notes: Record<TribesAccount, string>;
  onChange: (account: TribesAccount) => void;
  short?: Partial<Record<TribesAccount, boolean>>;
  value: TribesAccount;
}) => (
  <S.Step aria-label={text} role="radiogroup">
    <S.StepLabel>{text}</S.StepLabel>
    <S.Places>
      {(['personal', 'tribe'] as const).map((account) => (
        <S.Place $short={!!short?.[account]} key={account}>
          <input
            checked={value === account}
            name={name}
            onChange={() => onChange(account)}
            type="radio"
            value={account}
          />
          <span>
            <ItemIcon item={ACCOUNTS.goods[account].icon} size={26} />
            <span>
              <b>{ACCOUNTS.goods[account].text}</b>
              <small>{notes[account]}</small>
            </span>
          </span>
        </S.Place>
      ))}
    </S.Places>
  </S.Step>
);

export default PlaceField;
