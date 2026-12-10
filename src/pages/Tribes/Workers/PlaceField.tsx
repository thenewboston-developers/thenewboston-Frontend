import {TribesAccount} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {ACCOUNTS} from '../common';

import * as S from './Styles';

// The player's own pack or the country building that keeps the goods, each with a line on what choosing it means right
// now. The player's own is always on the left and the country's on the right, as everywhere else in the game. A place
// that falls short of what is asked says so in the alert color.
const PlaceField = ({
  country,
  label: text,
  name,
  notes,
  onChange,
  short,
  value,
}: {
  // The country's place for these goods: its warehouse, or its food store for food
  country: {icon: string; text: string};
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
      {(
        [
          ['personal', ACCOUNTS.goods.personal],
          ['tribe', country],
        ] as const
      ).map(([account, place]) => (
        <S.Place $short={!!short?.[account]} key={account}>
          <input
            checked={value === account}
            name={name}
            onChange={() => onChange(account)}
            type="radio"
            value={account}
          />
          <span>
            <ItemIcon item={place.icon} size={26} />
            <span>
              <b>{place.text}</b>
              <small>{notes[account]}</small>
            </span>
          </span>
        </S.Place>
      ))}
    </S.Places>
  </S.Step>
);

export default PlaceField;
