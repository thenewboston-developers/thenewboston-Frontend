// What puts something on the market: goods at a price of one's own, from the pack or from the country's warehouse, and
// one of the country's weapons, which only the leader sells. The market keeps a short case for doing so beside its
// list, and each form opens in a dialog from there, so the market itself stays a list to shop from.

import {ReactNode, Ref, useEffect, useRef, useState} from 'react';
import {Coins, Hammer, PackageOpen, Plus, Swords, Tag, Undo2, X} from 'lucide-react';

import {TribesAccount, TribesPanelProps, TribesUnit} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {AccountField, ActionForm, count, countryStore, goodsPlace, label, sentenceStart, wholeNumber} from '../common';
import {strength} from '../Military/model';
import {placeName} from '../places';
import useBlockerTracking from '../useBlockerTracking';

import Dialog from './WeaponPurchase/Dialog';
import * as D from './WeaponPurchase/Styles';
import {funds, holdings, PLACES, priceGuide} from './market';
import * as S from './Styles';

export type ListingKind = 'buy' | 'sell';

// The server allows this many open listings per player
const LISTING_LIMIT = 50;

interface DialogProps {
  onClose: () => void;
  // Where the focus goes afterwards when the button that opened the dialog has left the page
  returnTo?: () => HTMLElement | null;
}

interface CreateProps extends TribesPanelProps, DialogProps {
  account: TribesAccount;
  kind: ListingKind;
  onAccount: (account: TribesAccount) => void;
  onKind: (kind: ListingKind) => void;
}

// A form of the market's, over the page. It opens with the focus on what is filled in first, and closes on Escape,
// on a press outside it or on its close button, except while its order is being sent. The job board's forms open in
// it too.
export const ListingDialog = ({
  busy,
  children,
  first,
  icon,
  lead,
  onClose,
  returnTo,
  title,
  titleId,
}: DialogProps & {
  busy: boolean;
  children: ReactNode;
  // What takes the focus when the dialog opens
  first: string;
  icon: ReactNode;
  lead: string;
  title: string;
  titleId: string;
}) => {
  const body = useRef<HTMLDivElement>(null);

  // This runs after the dialog has noted the button that opened it, so the focus can still go back there afterwards
  useEffect(() => {
    body.current?.querySelector<HTMLElement>(first)?.focus({preventScroll: true});
  }, [first]);

  const handleClose = () => {
    if (!busy) onClose();
  };

  return (
    <Dialog compact labelledBy={titleId} onDismiss={handleClose} onEscape={handleClose} returnTo={returnTo}>
      <D.Head>
        <S.ListingMark aria-hidden>{icon}</S.ListingMark>
        <D.HeadText>
          <h2 id={titleId}>{title}</h2>
          <D.Facts>{lead}</D.Facts>
        </D.HeadText>
        <D.Close aria-label="Close" disabled={busy} onClick={handleClose} type="button">
          <X aria-hidden size={20} />
        </D.Close>
      </D.Head>
      <S.ListingBody ref={body}>{children}</S.ListingBody>
    </Dialog>
  );
};

// Beside the market, while trading is open: why a player would post a listing of their own rather than take the
// offers already there, and the way into the forms that do it
export const ListingPrompt = ({
  buttonRef,
  leader,
  onCreate,
  onWeapon,
}: {
  buttonRef: Ref<HTMLButtonElement>;
  leader: boolean;
  onCreate: () => void;
  onWeapon: () => void;
}) => (
  <S.Card aria-labelledby="market-prompt-title">
    <S.Eyebrow>
      <Tag size={14} /> Name your price
    </S.Eyebrow>
    <h2 id="market-prompt-title">Trade on your own terms</h2>
    <S.Muted>
      No offer at the price you want? Post your own. Every country’s marketplace shows it, and other players fill it
      while you get on with your day.
    </S.Muted>
    <S.Reasons>
      <li>
        <span aria-hidden>
          <Coins size={15} />
        </span>
        <span>
          <strong>Sell what you have spare</strong> for the TNB you ask.
        </span>
      </li>
      <li>
        <span aria-hidden>
          <PackageOpen size={15} />
        </span>
        <span>
          <strong>Ask for what you need.</strong> Set TNB aside, and the goods come to you as players sell into it.
        </span>
      </li>
      <li>
        <span aria-hidden>
          <Undo2 size={15} />
        </span>
        <span>
          <strong>Change your mind?</strong> Cancel it and get back whatever has not sold.
        </span>
      </li>
    </S.Reasons>
    <S.PromptActions>
      <S.Button $block onClick={onCreate} ref={buttonRef} type="button">
        <Plus aria-hidden size={16} />
        Create a listing
      </S.Button>
      {leader && (
        <S.Button $block $secondary onClick={onWeapon} type="button">
          <Swords aria-hidden size={15} />
          Sell a weapon
        </S.Button>
      )}
    </S.PromptActions>
  </S.Card>
);

// Naming a price of one's own: goods offered for sale, or TNB set aside for goods someone else will supply
export const CreateListing = ({
  account,
  act,
  busy,
  canPlay,
  kind,
  onAccount,
  onClose,
  onKind,
  returnTo,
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
  // The country keeps food in its food store and everything else in its warehouse
  const place = goodsPlace(state.catalog, account, item);
  const store = sentenceStart(place);
  const total = Number(price) * Number(quantity);
  let materialsBlocked: boolean | undefined = false;
  if (selling && (!held[item] || Number(quantity) > held[item]))
    materialsBlocked = open < LISTING_LIMIT ? true : undefined;
  const blockerRemedy = useBlockerTracking({
    action: 'create_listing',
    conditions: {
      insufficient_materials: materialsBlocked,
      permission_denied: !canPlay,
    },
    scope: `${state.viewer?.id}:${kind}:${item}`,
    screen: 'market',
    tournamentId: state.tournament.id,
  });

  let problem = '';
  if (open >= LISTING_LIMIT)
    problem = `You have ${LISTING_LIMIT} open listings, the most allowed. Cancel one to place another.`;
  else if (selling && !stocked.length)
    problem =
      account === 'personal'
        ? 'Your pack has nothing to sell yet.'
        : 'The warehouse and food store have nothing to sell yet.';
  else if (selling && !held[item]) problem = `There is no ${name} in ${place}.`;
  else if (selling && Number(quantity) > held[item]) problem = `${store} holds only ${count(held[item])} ${name}.`;
  else if (!selling && total > available)
    problem = `This needs ${count(total - available)} TNB more than ${PLACES.tnb[account]} holds.`;

  const renderNote = () => {
    // Before anything is typed, a blocker reads as guidance rather than as a mistake
    if (problem && !quantity && !price && open < LISTING_LIMIT) return <S.Hint>{problem}</S.Hint>;
    if (problem) return <S.OrderNote $tone="problem">{problem}</S.OrderNote>;
    if (selling)
      return (
        <S.Hint>
          {count(held[item])} {name} ready in {place}. Listed goods keep their storage space until they sell or you
          cancel.
        </S.Hint>
      );
    return (
      <S.Hint>
        {count(available)} TNB in {PLACES.tnb[account]}. Keep room in {place} for the goods you receive.
      </S.Hint>
    );
  };

  return (
    <ListingDialog
      busy={busy}
      first='select[name="item"]'
      icon={<Tag size={20} />}
      lead="Offer goods at your price, or set TNB aside for what you need. Players fill it at the price you name."
      onClose={onClose}
      returnTo={returnTo}
      title="Create a listing"
      titleId="market-create-title"
    >
      <ActionForm
        act={act}
        action="create_listing"
        disabled={busy || !canPlay}
        onSuccess={onClose}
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
        {state.viewer?.has_asset_access !== false && (
          <AccountField
            country={selling ? countryStore(state.catalog, [item]) : undefined}
            label={selling ? 'Sell from' : 'Pay from'}
            mode={selling ? 'goods' : 'tnb'}
            onChange={(next) => {
              blockerRemedy('insufficient_materials', 'switch_material_source');
              onAccount(next);
            }}
            value={account}
          />
        )}
        <S.Total>
          <span>{selling ? 'You receive when it sells' : 'Set aside now'}</span>
          <strong>{total ? `${count(total)} TNB` : '—'}</strong>
        </S.Total>
        {renderNote()}
      </ActionForm>
    </ListingDialog>
  );
};

// Only the elected leader lists the country's finished weapons, one at a time. A weapon is sold from where it
// stands, so each is named by its plot, tile, health and ammunition, which tell two of a kind apart.
export const WeaponListing = ({
  act,
  busy,
  canPlay,
  go,
  onClose,
  returnTo,
  state,
  tribe,
}: TribesPanelProps & DialogProps) => {
  const [unit, setUnit] = useState('');
  const {catalog} = state;
  const order = Object.keys(catalog.units);
  const owned = state.units.filter((entry) => entry.tribe_id === tribe?.id && !!catalog.units[entry.item]);
  // The ones not for sale yet, each kind in the catalog's order, plot by plot
  const weapons = owned
    .filter((entry) => entry.listing_id == null && !entry.targeted && !entry.recovery_job_id)
    .sort((a, b) => order.indexOf(a.item) - order.indexOf(b.item) || a.plot_id - b.plot_id || a.id - b.id);
  const chosen = weapons.find((entry) => String(entry.id) === unit);

  // Where a weapon stands, with its current health and ammunition
  const where = (entry: TribesUnit) => {
    const plot = state.plots.find((place) => place.id === entry.plot_id);
    const spot = `${plot ? placeName(state, plot) : `Plot #${entry.plot_id}`}, tile ${entry.x + 1}, ${entry.y + 1}`;
    return `${spot}, ${entry.health ?? state.catalog.units[entry.item].damage} health, ${entry.armed === false ? 'needs ammunition' : 'armed'}`;
  };

  const renderChosen = () => {
    if (!chosen) return 'Choose which weapon to sell. Each is listed with where it stands.';
    return `${strength(catalog, chosen.item)}. Its health and ammunition stay with it when sold.`;
  };

  const handleBuild = () => {
    onClose();
    go?.('world?build=weapons');
  };

  return (
    <ListingDialog
      busy={busy}
      first={weapons.length ? 'select[name="unit_id"]' : 'button'}
      icon={<Swords size={20} />}
      lead="Only the leader sells the country’s weapons, one at a time."
      onClose={onClose}
      returnTo={returnTo}
      title="Sell a weapon"
      titleId="market-weapon-title"
    >
      <S.Muted>
        A listed weapon stays where it stands and cannot fire. Its health and ammunition stay with it when sold. The
        leader who buys it places it on their own country’s land.
      </S.Muted>
      {weapons.length ? (
        <ActionForm
          act={act}
          action="create_listing"
          disabled={busy || !canPlay}
          fixed={{account: 'tribe', kind: 'sell', quantity: 1}}
          onSuccess={onClose}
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
          <S.Field>
            Price in TNB
            <input inputMode="numeric" max={1000000} min={1} name="price" required step="1" type="number" />
          </S.Field>
        </ActionForm>
      ) : (
        <>
          <S.Hint>
            {owned.length
              ? 'Every finished weapon is already listed, pinned by an incoming attack, or undergoing recovery work.'
              : 'Your country has no finished weapon to sell. Weapons are built on your land, from the build menu in World.'}
          </S.Hint>
          {go && (
            <S.Actions style={{marginTop: 12}}>
              <S.Button $secondary $size="small" onClick={handleBuild} type="button">
                <Hammer aria-hidden size={14} /> Build a weapon in World
              </S.Button>
            </S.Actions>
          )}
        </>
      )}
    </ListingDialog>
  );
};
