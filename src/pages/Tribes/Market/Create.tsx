import {Ref, useState} from 'react';
import {Map as MapIcon, Swords, Tag} from 'lucide-react';

import {TribesAccount, TribesPanelProps, TribesUnit} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {AccountField, ActionForm, count, label, NumberField, plural, wholeNumber} from '../common';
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

// Only the elected leader lists the country's finished weapons and defenses, one at a time. Each is named by where it
// stands and what it is aimed at, so two of a kind can be told apart.
export const WeaponListing = ({act, busy, canPlay, go, state, tribe}: TribesPanelProps) => {
  const [unit, setUnit] = useState('');
  const {catalog} = state;
  // Weapons before defenses, each kind in the catalog's order, the armory's before the placed ones
  const order = [...Object.keys(catalog.units), ...Object.keys(catalog.defenses)];
  const weapons = state.units
    .filter((entry) => entry.tribe_id === tribe?.id)
    .sort(
      (a, b) => order.indexOf(a.item) - order.indexOf(b.item) || (a.plot_id ?? 0) - (b.plot_id ?? 0) || a.id - b.id,
    );
  const chosen = weapons.find((entry) => String(entry.id) === unit);

  // Where a weapon or defense stands, and what a weapon is aimed at
  const where = (entry: TribesUnit) => {
    const plot = state.plots.find((place) => place.id === entry.plot_id);
    if (!plot) {
      // The armory's weapons of one kind are alike, so they are counted off
      const alike = weapons.filter((other) => other.plot_id === null && other.item === entry.item);
      return alike.length > 1 ? `in the armory, ${alike.indexOf(entry) + 1} of ${alike.length}` : 'in the armory';
    }
    const spot = `${placeName(state, plot)}, tile ${(entry.x ?? 0) + 1}, ${(entry.y ?? 0) + 1}`;
    if (!catalog.units[entry.item]) return spot;
    const target = state.tribes.find((country) => country.id === entry.target_id);
    return `${spot}, ${target ? `aimed at ${target.name}` : 'no target'}`;
  };

  const renderChosen = () => {
    if (!chosen) return 'Choose which one to sell. Each is listed with where it stands.';
    const stats = catalog.units[chosen.item];
    const worth = stats
      ? `${count(stats.damage)} damage, range ${plural(stats.range, 'plot')}`
      : `${count(catalog.defenses[chosen.item] ?? 0)} defense`;
    return `${worth}. ${chosen.target_id != null ? 'Listing it clears its target.' : 'It leaves the battle while it is listed.'}`;
  };

  const renderOptions = (kind: 'defenses' | 'units', title: string) => {
    const part = weapons.filter((entry) => catalog[kind][entry.item] !== undefined);
    if (!part.length) return null;
    return (
      <optgroup label={title}>
        {part.map((entry) => (
          <option key={entry.id} value={entry.id}>
            {label(entry.item)} · {where(entry)}
          </option>
        ))}
      </optgroup>
    );
  };

  return (
    <S.Card aria-labelledby="market-weapon-title">
      <S.Eyebrow>
        <Swords size={14} /> Leader only
      </S.Eyebrow>
      <h2 id="market-weapon-title">Sell a weapon</h2>
      <S.Muted>
        Another country’s leader buys it and places it on their land. A listed weapon cannot fight until it sells or you
        cancel the listing.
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
                {renderOptions('units', 'Weapons')}
                {renderOptions('defenses', 'Defenses')}
              </select>
            </S.IconControl>
          </S.Field>
          <S.Hint>{renderChosen()}</S.Hint>
          <NumberField label="Price in TNB" max={1000000} name="price" />
        </ActionForm>
      ) : (
        <>
          <S.Hint>
            Your country has no finished weapon or defense to sell. Weapons are made in Military. Defenses are built on
            your land in World.
          </S.Hint>
          {/* Each kind is made in a different section, so each gets its own way there */}
          {go && (
            <S.Actions style={{marginTop: 12}}>
              <S.Button $secondary $size="small" onClick={() => go('military')} type="button">
                <Swords aria-hidden size={14} /> Make a weapon in Military
              </S.Button>
              <S.Button $secondary $size="small" onClick={() => go('world')} type="button">
                <MapIcon aria-hidden size={14} /> Build a defense in World
              </S.Button>
            </S.Actions>
          )}
        </>
      )}
    </S.Card>
  );
};
