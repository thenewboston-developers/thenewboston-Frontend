// The rows of the Marketplace: who stands behind a listing, a listing someone else offers or asks for with what the
// player can do about it, and a listing of the player's own or their country's with the way to cancel it.

import {ReactNode, useEffect, useRef} from 'react';
import {Globe, MapPin} from 'lucide-react';

import {Tribe, TribesAccount, TribesListing, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import Category from '../Combat/Category';
import {count, goodsPlace, label, memberAvatar, ownedPlots} from '../common';
import Flag from '../components/Flag';
import PlayerAvatar from '../components/PlayerAvatar';
import {SEA_ITEMS} from '../IsoMap/placement';
import {suits} from '../Military/model';
import {usePickInput} from '../PlotMap/usePickInput';
import useBlockerTracking from '../useBlockerTracking';

import {holdings, isOwn, isWeapon, party, PLACES, playerName, weaponFacts} from './market';
import * as S from './Styles';

// Who is behind a listing: the world's opening stock, a country, or a player and the country they belong to now. The
// line has up to two parts, and breaks between them when the column is too narrow for both.
export const Party = ({listing, state}: {listing: TribesListing; state: TribesState}) => {
  const who = party(state, listing);
  if (who.kind === 'market')
    return (
      <S.Seller>
        <S.SellerMark>
          <Globe aria-hidden size={14} />
        </S.SellerMark>
        <S.SellerText>
          <S.SellerPart title="The world’s starting supply. It is never restocked.">Opening market</S.SellerPart>
        </S.SellerText>
      </S.Seller>
    );
  if (who.kind === 'country')
    return (
      <S.Seller>
        {who.country && (
          <S.SellerMark>
            <Flag code={who.country.country_code} decorative name={who.country.name} size={18} />
          </S.SellerMark>
        )}
        <S.SellerText>
          <S.SellerPart>
            <strong>{who.name}</strong>
          </S.SellerPart>
          {listing.user_id !== null && (
            <S.SellerPart>
              <S.SellerDot aria-hidden="true"> · </S.SellerDot>
              {'listed by '}
              <S.ProfileLink to={`/profile/${listing.user_id}`}>{playerName(state, listing.user_id)}</S.ProfileLink>
            </S.SellerPart>
          )}
        </S.SellerText>
      </S.Seller>
    );
  return (
    <S.Seller>
      <S.SellerMark>
        <S.AvatarLink aria-hidden="true" tabIndex={-1} to={`/profile/${listing.user_id}`}>
          <PlayerAvatar avatar={memberAvatar(state, listing.user_id!)} name={who.name} size={18} />
        </S.AvatarLink>
      </S.SellerMark>
      <S.SellerText>
        <S.SellerPart>
          <S.ProfileLink to={`/profile/${listing.user_id}`}>{who.name}</S.ProfileLink>
        </S.SellerPart>
        <S.SellerPart>
          <S.SellerDot aria-hidden="true"> · </S.SellerDot>
          {who.country ? (
            <>
              <Flag code={who.country.country_code} decorative name={who.country.name} size={15} /> {who.country.name}
            </>
          ) : (
            'no country'
          )}
        </S.SellerPart>
      </S.SellerText>
    </S.Seller>
  );
};

interface OfferProps {
  account: TribesAccount;
  amount: string;
  canPlay: boolean;
  leader: boolean;
  listing: TribesListing;
  onAmount: (listing: TribesListing, text: string) => void;
  // The leader picked a weapon to buy, with what picked it: 'key', 'mouse', 'pen' or 'touch'
  onPlace: (listing: TribesListing, input: string) => void;
  state: TribesState;
  tribe?: Tribe;
  visible?: boolean;
}

// A listing someone else offers or asks for, with what this player can do about it
export const Offer = ({
  account,
  amount,
  canPlay,
  leader,
  listing,
  onAmount,
  onPlace,
  state,
  tribe,
  visible = true,
}: OfferProps) => {
  const held = holdings(state, tribe, account)[listing.item] ?? 0;
  const name = label(listing.item).toLowerCase();
  const pickInput = usePickInput();
  const quantity = Number(amount) || 0;
  const selling = listing.kind === 'buy';
  const weapon = isWeapon(state, listing.item);
  const who = party(state, listing).name;
  const own = isOwn(state, tribe, listing);
  useBlockerTracking({
    action: weapon ? 'fill_listing' : 'fill_listings',
    conditions: {
      insufficient_materials: selling && !held,
      permission_denied: weapon && !leader,
    },
    scope: `${state.viewer?.id}:${listing.id}`,
    screen: 'market',
    tournamentId: state.tournament.id,
    visible: visible && canPlay && !own,
  });
  let mode: S.RowMode = selling ? 'supply' : 'trade';
  if (!canPlay) mode = 'view';

  // Why this player cannot fill the listing, if they cannot
  const renderReason = (): ReactNode => {
    if (listing.user_id !== null && listing.user_id === state.viewer?.id) return 'Your listing';
    if (isOwn(state, tribe, listing)) return 'Your country’s listing';
    if (weapon && !leader) return 'Your leader buys weapons';
    if (weapon && state.units.find((unit) => unit.id === listing.unit_id)?.targeted)
      return 'An incoming attack pins this weapon until it lands';
    if (weapon && !ownedPlots(state, tribe).some((plot) => suits(plot, listing.item)))
      return `No ${SEA_ITEMS.includes(listing.item) ? 'sea' : 'land'} plot to place it`;
    if (selling && !held) return `None in ${goodsPlace(state.catalog, account, listing.item)}`;
    return null;
  };

  const reason = canPlay ? renderReason() : null;

  const renderControl = () => {
    if (reason) return <S.Own>{reason}</S.Own>;
    // A weapon is never part of the goods order. It is bought on its own, where it is given its spot on the country's
    // land. The treasury pays for it, whichever account the goods order uses.
    if (weapon)
      return (
        <S.Place onPointerDownCapture={pickInput.onPointerDownCapture}>
          <S.Button
            $secondary
            $size="small"
            aria-haspopup="dialog"
            aria-label={`Choose where ${who}’s ${name} stands, then buy it for ${count(listing.price)} TNB`}
            onClick={(event) => onPlace(listing, pickInput.inputOf(event))}
            type="button"
          >
            <MapPin aria-hidden size={14} />
            Place and buy
          </S.Button>
        </S.Place>
      );
    return (
      <S.Amount>
        <S.Field>
          <input
            aria-label={`Quantity of ${name} to ${selling ? 'sell to' : 'buy from'} ${who} at ${count(listing.price)} TNB each`}
            inputMode="numeric"
            max={selling ? Math.min(listing.quantity, held) : listing.quantity}
            min={1}
            name={`quantity-${listing.id}`}
            onChange={(event) => onAmount(listing, event.target.value)}
            placeholder="0"
            step="1"
            type="number"
            value={amount}
          />
        </S.Field>
      </S.Amount>
    );
  };

  return (
    <S.Listing $mode={mode} $selected={quantity > 0}>
      <S.Icon>
        <ItemIcon item={listing.item} size={36} />
      </S.Icon>
      <S.Name>
        <strong>{label(listing.item)}</strong>
        <Category catalog={state.catalog} item={listing.item} />
        {weapon && <S.Facts>{weaponFacts(state, tribe, listing)}</S.Facts>}
      </S.Name>
      {mode === 'supply' && !reason && <S.Have>You have {count(held)}</S.Have>}
      <Party listing={listing} state={state} />
      <S.Price>
        {count(listing.price)} TNB<small> each</small>
      </S.Price>
      <S.Stock>
        {count(listing.quantity)}
        <em> {selling ? 'wanted' : 'left'}</em>
      </S.Stock>
      {canPlay && renderControl()}
      {canPlay && !reason && !weapon && (
        <S.Cost $empty={!quantity}>{quantity ? `${count(quantity * listing.price)} TNB` : '—'}</S.Cost>
      )}
    </S.Listing>
  );
};

interface ManagedProps {
  canCancel: boolean;
  closed: boolean;
  confirming: boolean;
  listing: TribesListing;
  onCancel: (listing: TribesListing) => void;
  onConfirm: (listing: TribesListing | null) => void;
  state: TribesState;
  tribe?: Tribe;
  visible?: boolean;
}

// One of the player's own listings or their country's, with what cancelling it gives back
export const Managed = ({
  canCancel,
  closed,
  confirming,
  listing,
  onCancel,
  onConfirm,
  state,
  tribe,
  visible = true,
}: ManagedProps) => {
  const keep = useRef<HTMLButtonElement>(null);
  const buying = listing.kind === 'buy';
  const country = state.tribes.find((entry) => entry.id === listing.tribe_id);
  const name = label(listing.item).toLowerCase();
  const personal = listing.account === 'personal';
  useBlockerTracking({
    action: 'cancel_listing',
    conditions: {permission_denied: !canCancel},
    scope: `${state.viewer?.id}:${listing.id}`,
    screen: 'market',
    tournamentId: state.tournament.id,
    visible: visible && !closed,
  });
  const weapon = isWeapon(state, listing.item);
  let returned = `${count(listing.quantity)} ${name} go back to ${goodsPlace(state.catalog, listing.account, listing.item)}.`;
  if (buying)
    returned = `The ${count(listing.quantity * listing.price)} TNB set aside returns to ${PLACES.tnb[listing.account]}.`;
  if (weapon) returned = `The ${name} stays where it stands. It keeps its health and ammunition.`;

  // The question takes the focus so a keyboard player answers it straight away
  useEffect(() => {
    if (confirming) keep.current?.focus();
  }, [confirming]);

  // The section heading names the account, so the row says where the goods or TNB come from, or who listed it
  const renderOwner = () => {
    if (personal)
      return (
        <S.Seller>
          <S.SellerText>
            <S.SellerPart>{buying ? `Paid from ${PLACES.tnb.personal}` : 'From your pack'}</S.SellerPart>
          </S.SellerText>
        </S.Seller>
      );
    let lister = country?.name ?? 'Your country';
    if (listing.user_id !== null)
      lister = `Listed by ${listing.user_id === state.viewer?.id ? 'you' : playerName(state, listing.user_id)}`;
    return (
      <S.Seller>
        {country && (
          <S.SellerMark>
            <Flag code={country.country_code} decorative name={country.name} size={18} />
          </S.SellerMark>
        )}
        <S.SellerText>
          <S.SellerPart>{lister}</S.SellerPart>
        </S.SellerText>
      </S.Seller>
    );
  };

  const renderAction = () => {
    if (!canCancel)
      return (
        <S.Action>
          <S.Quiet>{weapon ? 'Your leader manages it' : 'Only its owner can cancel'}</S.Quiet>
        </S.Action>
      );
    return (
      <S.Action>
        <S.Button
          $size="small"
          $variant="danger"
          aria-expanded={confirming}
          aria-label={`Cancel the ${buying ? 'buy order' : 'listing'} for ${count(listing.quantity)} ${name} at ${count(listing.price)} TNB each`}
          disabled={closed}
          onClick={() => onConfirm(confirming ? null : listing)}
          type="button"
        >
          Cancel
        </S.Button>
      </S.Action>
    );
  };

  return (
    <S.Listing $mode="manage" $selected={confirming}>
      <S.Icon>
        <ItemIcon item={listing.item} size={36} />
      </S.Icon>
      <S.Name>
        <strong>{label(listing.item)}</strong>
        <Category catalog={state.catalog} item={listing.item} />
        <S.Kind $buying={buying}>{buying ? 'Buying' : 'Selling'}</S.Kind>
        {weapon && <S.Facts>{weaponFacts(state, tribe, listing)}</S.Facts>}
      </S.Name>
      {renderOwner()}
      <S.Price>
        {count(listing.price)} TNB<small> each</small>
      </S.Price>
      <S.Stock>
        {count(listing.quantity)}
        <em> {buying ? 'wanted' : 'left'}</em>
      </S.Stock>
      <S.Held>
        {buying ? (
          <>
            <strong>{count(listing.quantity * listing.price)}</strong> TNB set aside
          </>
        ) : (
          <>
            <strong>{count(listing.quantity)}</strong> {weapon ? 'listed' : 'committed'}
          </>
        )}
      </S.Held>
      {renderAction()}
      {confirming && (
        <S.Detail $tone="ember" aria-label="Confirm cancellation" role="group">
          <p>
            <strong>Cancel this {buying ? 'buy order' : 'listing'}?</strong> {returned}
          </p>
          <S.DetailActions>
            <S.Button $secondary $size="small" onClick={() => onConfirm(null)} ref={keep} type="button">
              Keep it
            </S.Button>
            <S.Button $size="small" $variant="danger" onClick={() => onCancel(listing)} type="button">
              Cancel {buying ? 'buy order' : 'listing'}
            </S.Button>
          </S.DetailActions>
        </S.Detail>
      )}
    </S.Listing>
  );
};
