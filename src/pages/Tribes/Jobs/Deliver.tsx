// Delivering to a job: how many of the goods, and whether they come from the player's own pack or their country's
// stores. A delivery is paid the moment it arrives, so the form says what it earns before it is sent.

import {useState} from 'react';
import {PackageCheck} from 'lucide-react';

import {TribesAccount, TribesContract, TribesContractLine, TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {AccountField, ActionForm, count, countryStore, goodsPlace, label, wholeNumber} from '../common';
import {ListingDialog} from '../Market/Create';
import {holdings} from '../Market/market';

import {checkDelivery, left, payment, poster, sources} from './model';
import * as S from './Styles';

interface DeliverProps extends TribesPanelProps {
  contract: TribesContract;
  line: TribesContractLine;
  onClose: () => void;
  // Where the focus goes afterwards when the button that opened the form has left the page
  returnTo?: () => HTMLElement | null;
}

const DeliverJob = ({act, busy, canPlay, contract, line, onClose, returnTo, state, tribe}: DeliverProps) => {
  const allowed = sources(state, tribe, contract);
  // The form opens on a place that holds the goods: the pack, or the country's stores when the pack has none
  const [choice, setAccount] = useState<TribesAccount>(
    () => allowed.find((entry) => (holdings(state, tribe, entry)[line.item] ?? 0) > 0) ?? allowed[0] ?? 'personal',
  );
  const [quantity, setQuantity] = useState('');
  const amount = Number(quantity) || 0;
  const account = allowed.includes(choice) ? choice : 'personal';
  const held = holdings(state, tribe, account)[line.item] ?? 0;
  const most = Math.min(held, left(line));
  const name = label(line.item).toLowerCase();
  const ownCountry = contract.account === 'tribe' && contract.tribe_id === tribe?.id;
  const place = goodsPlace(state.catalog, account, line.item);
  const problem = checkDelivery(state, tribe, line, account, amount);

  const renderNote = () => {
    // Before anything is typed, a blocker reads as guidance rather than as a mistake
    if (problem && !quantity) return <S.Hint>{problem}</S.Hint>;
    if (problem) return <S.OrderNote $tone="problem">{problem}</S.OrderNote>;
    return (
      <S.OrderNote>
        {count(held)} {name} in {place}.
        {amount !== most && (
          <button onClick={() => setQuantity(String(most))} type="button">
            Deliver {count(most)}
          </button>
        )}
      </S.OrderNote>
    );
  };

  return (
    <ListingDialog
      busy={busy}
      first='input[name="quantity"]'
      icon={<PackageCheck size={20} />}
      lead={`For “${contract.title}”, posted by ${poster(state, contract).name}. You are paid the moment the goods arrive.`}
      onClose={onClose}
      returnTo={returnTo}
      title={`Deliver ${name}`}
      titleId="jobs-deliver-title"
    >
      <ActionForm
        act={act}
        action="deliver_contract"
        disabled={busy || !canPlay}
        fixed={{account, contract_id: contract.id, item: line.item}}
        onSuccess={onClose}
        submit="Deliver"
        submitDisabled={!!problem}
        transform={(data) => ({quantity: data.quantity})}
      >
        <S.Brief>
          <ItemIcon item={line.item} size={32} />
          <strong>
            {count(left(line))} more {name} wanted
          </strong>
          <em>{count(line.reward - line.paid)} TNB</em>
          <small>
            {count(line.delivered)} of {count(line.quantity)} delivered so far
          </small>
        </S.Brief>
        <S.Field>
          Quantity
          <input
            inputMode="numeric"
            max={Math.max(1, most)}
            min={1}
            name="quantity"
            onChange={(event) => setQuantity(wholeNumber(event.target.value, 1000000))}
            required
            step="1"
            type="number"
            value={quantity}
          />
        </S.Field>
        {allowed.length > 1 && (
          <AccountField
            country={countryStore(state.catalog, [line.item])}
            label="Deliver from"
            mode="goods"
            name="source"
            onChange={setAccount}
            value={account}
          />
        )}
        <S.Total>
          <span>{account === 'tribe' ? 'The treasury is paid' : 'You are paid'}</span>
          <strong>{amount && !problem ? `${count(payment(line, amount))} TNB` : '—'}</strong>
        </S.Total>
        {renderNote()}
        {ownCountry && (
          <S.Hint>Your country’s own stores cannot fill its job, so this delivery comes from your pack.</S.Hint>
        )}
      </ActionForm>
    </ListingDialog>
  );
};

export default DeliverJob;
