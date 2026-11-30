import {useState} from 'react';
import {Tag} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import {AccountField, ActionForm, count, ItemField, wholeNumber} from '../common';

import * as S from './Styles';

// Naming a price of one's own: goods offered for sale, or TNB set aside for goods someone else will supply
const Create = ({act, busy, canPlay, state}: TribesPanelProps) => {
  const [kind, setKind] = useState('sell');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const total = Number(price) * Number(quantity);

  const handlePlaced = () => {
    setPrice('');
    setQuantity('');
  };

  return (
    <S.Card>
      <S.Eyebrow>
        <Tag size={14} /> Name your price
      </S.Eyebrow>
      <h2>Create a listing</h2>
      <S.Muted>
        A sell order sets your goods aside until they are bought. A buy order sets the full TNB amount aside until
        someone supplies the goods. A buy order uses your tribe’s resource allowance when filled, so suppliers may need
        to wait for it to refill. To sell military units, open your arsenal in Military.
      </S.Muted>
      <ActionForm
        act={act}
        action="create_listing"
        disabled={busy || !canPlay}
        onSuccess={handlePlaced}
        submit="Place listing"
      >
        <S.FieldGroup aria-label="Order type" role="radiogroup">
          Order type
          <S.Segmented>
            <S.Segment>
              <input checked={kind === 'sell'} name="kind" onChange={() => setKind('sell')} type="radio" value="sell" />
              <span>Sell goods</span>
            </S.Segment>
            <S.Segment>
              <input checked={kind === 'buy'} name="kind" onChange={() => setKind('buy')} type="radio" value="buy" />
              <span>Request goods</span>
            </S.Segment>
          </S.Segmented>
        </S.FieldGroup>
        <ItemField items={state.catalog.trade_items} />
        <S.InlineFields>
          <S.Field>
            Quantity
            <input
              inputMode="numeric"
              max={1000000}
              min={1}
              name="quantity"
              onChange={(event) => setQuantity(wholeNumber(event.target.value, 1000000))}
              required
              step="1"
              type="number"
              value={quantity}
            />
          </S.Field>
          <S.Field>
            TNB per item
            <input
              inputMode="numeric"
              max={1000000}
              min={1}
              name="price"
              onChange={(event) => setPrice(wholeNumber(event.target.value, 1000000))}
              required
              step="1"
              type="number"
              value={price}
            />
          </S.Field>
        </S.InlineFields>
        <AccountField
          initial="personal"
          label={kind === 'sell' ? 'Sell from' : 'Pay from'}
          mode={kind === 'sell' ? 'goods' : 'tnb'}
        />
        <S.Total>
          <span>{kind === 'sell' ? 'You receive when filled' : 'Held in escrow now'}</span>
          <strong>{total ? `${count(total)} TNB` : '—'}</strong>
        </S.Total>
      </ActionForm>
    </S.Card>
  );
};

export default Create;
