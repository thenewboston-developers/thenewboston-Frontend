// The two forms that put something on the market: goods at a price of one's own, from the pack or from the country's
// stores, and one of the country's weapons, which only the leader sells.

import {Ref, useState} from 'react';
import {Hammer, Swords, Tag} from 'lucide-react';

import {TribesAccount, TribesPanelProps, TribesUnit} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {AccountField, ActionForm, count, label, NumberField, wholeNumber} from '../common';
import {strength} from '../Military/model';
import {placeName} from '../places';

import {funds, holdings, PLACES, priceGuide} from './market';
import * as S from './Styles';

export type ListingKind = 'buy' | 'sell';

// The server allows this many open listings per player
const LISTING_LIMIT = 50;

interface CreateProps extends TribesPanelProps {
  account: TribesAccount;
  anchor: Ref<HTMLElement>;
  kind: ListingKind;
  onAccount: (account: TribesAccount) => void;
  onKind: (kind: ListingKind) => void;
}

// Naming a price of one's own: goods offered for sale, or TNB set aside for goods someone else will supply
export const CreateListing = ({
  account,
  act,
  anchor,
  busy,
  canPlay,
  kind,
  onAccount,
  onKind,
  state,
  tribe,
}: CreateProps) => {
  const [chosen, setChosen] = useState<string | null>(null);
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const available = funds(state, tribe, account);
  const held = holdings(state, tribe, account);
  const selling = kind === 'sell';
  const stocked = state.catalog.trade_items.filter((entry) => (held[entry] ?? 0) > 0);
  // Until the player picks an item, a sale starts from the first goods they actually hold
  const item = chosen ?? (selling ? stocked[0] : undefined) ?? state.catalog.trade_items[0];
  const guide = priceGuide(state, item);
  const name = label(item).toLowerCase();
  const open = state.listings.filter((listing) => listing.quantity > 0 && listing.user_id === state.viewer?.id).length;
  const store = account === 'personal' ? 'Your pack' : 'Country storage';
  const total = Number(price) * Number(quantity);

  let problem = '';
  if (open >= LISTING_LIMIT)
    problem = `You have ${LISTING_LIMIT} open listings, the most allowed. Cancel one to place another.`;
  else if (selling && !stocked.length) problem = `${store} has nothing to sell yet.`;
  else if (selling && !held[item]) problem = `There is no ${name} in ${PLACES.goods[account]}.`;
  else if (selling && Number(quantity) > held[item]) problem = `${store} holds only ${count(held[item])} ${name}.`;
  else if (!selling && total > available)
    problem = `This needs ${count(total - available)} TNB more than ${PLACES.tnb[account]} holds.`;

  const handlePlaced = () => {
    setPrice('');
    setQuantity('');
  };

  const renderNote = () => {
    // Before anything is typed, a blocker reads as guidance rather than as a mistake
    if (problem && !quantity && !price && open < LISTING_LIMIT) return <S.Hint>{problem}</S.Hint>;
    if (problem) return <S.OrderNote $tone="problem">{problem}</S.OrderNote>;
    if (selling)
      return (
        <S.Hint>
          {count(held[item])} {name} ready in {PLACES.goods[account]}. Listed goods keep their storage space until they
          sell or you cancel.
        </S.Hint>
      );
    return (
      <S.Hint>
        {count(available)} TNB in {PLACES.tnb[account]}. Keep room in {PLACES.goods[account]} for the goods you receive.
      </S.Hint>
    );
  };

  return (
    <S.Card aria-labelledby="market-create-title" ref={anchor}>
      <S.Eyebrow>
        <Tag size={14} /> Name your price
      </S.Eyebrow>
      <h2 id="market-create-title">Create a listing</h2>
      <S.Muted>
        Offer goods at your price, or set TNB aside and ask the world for what you need. Players fill your listing at
        the price you name.
      </S.Muted>
      <ActionForm
        act={act}
        action="create_listing"
        disabled={busy || !canPlay}
        onSuccess={handlePlaced}
        resetOnSuccess={false}
        submit={selling ? 'List for sale' : 'Place buy order'}
        submitDisabled={!!problem}
      >
        <S.FieldGroup aria-label="Listing type" role="radiogroup">
          Listing type
          <S.Segmented>
            <S.Segment>
              <input checked={selling} name="kind" onChange={() => onKind('sell')} type="radio" value="sell" />
              <span>Sell goods</span>
            </S.Segment>
            <S.Segment>
              <input checked={!selling} name="kind" onChange={() => onKind('buy')} type="radio" value="buy" />
              <span>Buy goods</span>
            </S.Segment>
          </S.Segmented>
        </S.FieldGroup>
        <S.Field>
          Item
          <S.IconControl>
            <ItemIcon item={item} size={24} />
            <select name="item" onChange={(event) => setChosen(event.target.value)} required value={item}>
              {state.catalog.trade_items.map((entry) => (
                <option key={entry} value={entry}>
                  {label(entry)}
                  {selling ? ` (${count(held[entry])})` : ''}
                </option>
              ))}
            </select>
          </S.IconControl>
        </S.Field>
        <S.InlineFields>
          <S.Field>
            Quantity
            <input
              inputMode="numeric"
              max={selling ? Math.max(1, held[item] ?? 0) : 1000000}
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
        {(guide.offer !== null || guide.request !== null) && (
          <S.PriceGuide aria-label={`Current prices for ${name}`}>
            {guide.offer !== null && (
              <span>
                Lowest offer <strong>{count(guide.offer)} TNB</strong>
              </span>
            )}
            {guide.request !== null && (
              <span>
                Best request <strong>{count(guide.request)} TNB</strong>
              </span>
            )}
          </S.PriceGuide>
        )}
        <AccountField
          label={selling ? 'Sell from' : 'Pay from'}
          mode={selling ? 'goods' : 'tnb'}
          onChange={onAccount}
          value={account}
        />
        <S.Total>
          <span>{selling ? 'You receive when it sells' : 'Set aside now'}</span>
          <strong>{total ? `${count(total)} TNB` : '—'}</strong>
        </S.Total>
        {renderNote()}
      </ActionForm>
    </S.Card>
  );
};

// Only the elected leader lists the country's finished weapons, one at a time. A weapon is sold from where it
// stands, so each is named by its plot and tile and by what it is aimed at, which also tells two of a kind apart.
export const WeaponListing = ({act, busy, canPlay, go, state, tribe}: TribesPanelProps) => {
  const [unit, setUnit] = useState('');
  const {catalog} = state;
  const order = Object.keys(catalog.units);
  const owned = state.units.filter((entry) => entry.tribe_id === tribe?.id && !!catalog.units[entry.item]);
  // The ones not for sale yet, each kind in the catalog's order, plot by plot
  const weapons = owned
    .filter((entry) => entry.listing_id == null)
    .sort((a, b) => order.indexOf(a.item) - order.indexOf(b.item) || a.plot_id - b.plot_id || a.id - b.id);
  const chosen = weapons.find((entry) => String(entry.id) === unit);

  // Where a weapon stands, and what it is aimed at
  const where = (entry: TribesUnit) => {
    const plot = state.plots.find((place) => place.id === entry.plot_id);
    const spot = `${plot ? placeName(state, plot) : `Plot #${entry.plot_id}`}, tile ${entry.x + 1}, ${entry.y + 1}`;
    const target = state.tribes.find((country) => country.id === entry.target_id);
    return `${spot}, ${target ? `aimed at ${target.name}` : 'no target'}`;
  };

  const renderChosen = () => {
    if (!chosen) return 'Choose which weapon to sell. Each is listed with where it stands.';
    const target = state.tribes.find((country) => country.id === chosen.target_id);
    return `${strength(catalog, chosen.item)}. ${
      target ? `Listing it clears its target, ${target.name}.` : 'It has no target to lose.'
    }`;
  };

  return (
    <S.Card aria-labelledby="market-weapon-title">
      <S.Eyebrow>
        <Swords size={14} /> Leader only
      </S.Eyebrow>
      <h2 id="market-weapon-title">Sell a weapon</h2>
      <S.Muted>
        A listed weapon stays where it stands. It loses its target and does not fight until it is bought or you cancel
        the listing. The leader who buys it places it on their own country’s land.
      </S.Muted>
      {weapons.length ? (
        <ActionForm
          act={act}
          action="create_listing"
          disabled={busy || !canPlay}
          fixed={{account: 'tribe', kind: 'sell', quantity: 1}}
          onSuccess={() => setUnit('')}
          submit="List weapon"
          transform={(data) => ({...data, item: weapons.find((entry) => entry.id === data.unit_id)?.item ?? ''})}
        >
          <S.Field>
            Weapon
            <S.IconControl>
              <ItemIcon item={chosen?.item ?? 'unknown'} size={24} />
              <select name="unit_id" onChange={(event) => setUnit(event.target.value)} required value={unit}>
                <option value="">Choose a weapon</option>
                {weapons.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {label(entry.item)} · {where(entry)}
                  </option>
                ))}
              </select>
            </S.IconControl>
          </S.Field>
          <S.Hint>{renderChosen()}</S.Hint>
          <NumberField label="Price in TNB" max={1000000} name="price" />
        </ActionForm>
      ) : (
        <>
          <S.Hint>
            {owned.length
              ? 'Every finished weapon of your country is listed already.'
              : 'Your country has no finished weapon to sell. Weapons are built on your land, from the build menu in World.'}
          </S.Hint>
          {go && (
            <S.Actions style={{marginTop: 12}}>
              <S.Button $secondary $size="small" onClick={() => go('world?build=weapons')} type="button">
                <Hammer aria-hidden size={14} /> Build a weapon in World
              </S.Button>
            </S.Actions>
          )}
        </>
      )}
    </S.Card>
  );
};
