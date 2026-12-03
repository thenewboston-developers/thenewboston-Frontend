import {Tribe, TribesAccount, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {ACCOUNTS, count, label} from '../common';
import {availableRoom} from '../economy';

import {storeFor} from './model';
import * as S from './Styles';

// How much room a delivery of an item would find in each place, in a few words
export const roomNotes = (state: TribesState, tribe: Tribe | undefined, item: string) => {
  const note = (account: TribesAccount) => {
    const room = availableRoom(state, tribe, account, item);
    if (account === 'personal') return room ? `${count(room)} free` : 'Full';
    return `${label(storeFor(state.catalog, account, item))} · ${room ? `${count(room)} free` : 'full'}`;
  };
  return {personal: note('personal'), tribe: note('tribe')};
};

// The player's own pack or the country's storage, each with a line on what choosing it means right now. The player's
// own is always on the left and the country's on the right, as everywhere else in the game.
const PlaceField = ({
  label: text,
  name,
  notes,
  onChange,
  value,
}: {
  label: string;
  name: string;
  notes: Record<TribesAccount, string>;
  onChange: (account: TribesAccount) => void;
  value: TribesAccount;
}) => (
  <S.Step aria-label={text} role="radiogroup">
    <S.StepLabel>{text}</S.StepLabel>
    <S.Places>
      {(['personal', 'tribe'] as const).map((account) => (
        <S.Place key={account}>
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
