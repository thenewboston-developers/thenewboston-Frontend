import {ReactNode, useEffect, useRef} from 'react';
import {Check, Globe} from 'lucide-react';

import {Tribe, TribesAccount, TribesListing, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, label, memberAvatar, ownedPlots, plotName} from '../common';
import Flag from '../components/Flag';
import PlayerAvatar from '../components/PlayerAvatar';
import {footprintSize} from '../PlotMap/model';

import {holdings, isOwn, isWeapon, party, PLACES, playerName} from './market';
import * as S from './Styles';

export interface Placement {
  column: string;
  plot: string;
  row: string;
}

export const EMPTY_PLACEMENT: Placement = {column: '', plot: '', row: ''};

// Who is behind a listing: the world's opening stock, a country, or a player and the country they belong to now
export const Party = ({listing, state}: {listing: TribesListing; state: TribesState}) => {
  const who = party(state, listing);
  if (who.kind === 'market')
    return (
      <S.Seller>
        <Globe aria-hidden size={14} />
        <span title="The world’s starting supply. It is never restocked.">Opening market</span>
      </S.Seller>
    );
  if (who.kind === 'country')
    return (
      <S.Seller>
        {who.country && <Flag code={who.country.country_code} decorative name={who.country.name} size={18} />}
        <span>
          <strong>{who.name}</strong>
          {listing.user_id !== null && (
            <>
              {' · listed by '}
              <S.ProfileLink to={`/profile/${listing.user_id}`}>{playerName(state, listing.user_id)}</S.ProfileLink>
            </>
          )}
        </span>
      </S.Seller>
    );
  return (
    <S.Seller>
      <S.AvatarLink aria-hidden="true" tabIndex={-1} to={`/profile/${listing.user_id}`}>
        <PlayerAvatar avatar={memberAvatar(state, listing.user_id!)} name={who.name} size={18} />
      </S.AvatarLink>
      <span>
        <S.ProfileLink to={`/profile/${listing.user_id}`}>{who.name}</S.ProfileLink>
        {' · '}
        {who.country ? (
          <>
            <Flag code={who.country.country_code} decorative name={who.country.name} size={15} /> {who.country.name}
          </>
        ) : (
          'no country'
        )}
      </span>
    </S.Seller>
  );
};

interface OfferProps {
  account: TribesAccount;
  amount: string;
  canPlay: boolean;
  leader: boolean;
  listing: TribesListing;
  onAccount: (account: TribesAccount) => void;
  onAmount: (listing: TribesListing, text: string) => void;
  onPlacement: (listing: TribesListing, field: keyof Placement, value: string) => void;
  placement: Placement;
  state: TribesState;
  tribe?: Tribe;
}

// A listing someone else offers or asks for, with what this player can do about it
export const Offer = ({
  account,
  amount,
  canPlay,
  leader,
  listing,
  onAccount,
  onAmount,
  onPlacement,
  placement,
  state,
  tribe,
}: OfferProps) => {
  const held = holdings(state, tribe, account)[listing.item] ?? 0;
  const name = label(listing.item).toLowerCase();
  const quantity = Number(amount) || 0;
  const selling = listing.kind === 'buy';
  const weapon = isWeapon(state, listing.item);
  const who = party(state, listing).name;
  const size = footprintSize(state.catalog, listing.item);
  const sea = listing.item === 'war_galley';
  const plots = ownedPlots(state, tribe).filter((plot) => sea === (plot.terrain === 'sea'));
  const edge = (state.catalog.tile_size || 16) - size + 1;
  let mode: S.RowMode = selling ? 'supply' : 'trade';
  if (!canPlay) mode = 'view';

  // Why this player cannot fill the listing, if they cannot
  const renderReason = (): ReactNode => {
    if (listing.user_id !== null && listing.user_id === state.viewer?.id) return 'Your listing';
    if (isOwn(state, tribe, listing)) return 'Your country’s listing';
    if (weapon && !leader) return 'Your leader buys weapons';
    if (weapon && account !== 'tribe')
      return (
        <button onClick={() => onAccount('tribe')} type="button">
          Buy for {tribe?.name ?? 'your country'}
        </button>
      );
    if (weapon && !plots.length) return `No ${sea ? 'sea' : 'land'} plot to place it`;
    if (selling && !held) return `None in ${PLACES.goods[account]}`;
    return null;
  };

  const reason = canPlay ? renderReason() : null;

  const renderControl = () => {
    if (reason) return <S.Own>{reason}</S.Own>;
    if (weapon)
      return (
        <S.Amount>
          <S.Toggle
            $on={quantity > 0}
            aria-label={`Add ${who}’s ${name} to your order`}
            aria-pressed={quantity > 0}
            onClick={() => onAmount(listing, quantity ? '' : '1')}
            type="button"
          >
            {quantity > 0 && <Check aria-hidden size={14} />}
            {quantity > 0 ? 'Added' : 'Add'}
          </S.Toggle>
        </S.Amount>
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
      </S.Name>
      <Party listing={listing} state={state} />
      <S.Price>
        {count(listing.price)} TNB<small> each</small>
      </S.Price>
      <S.Stock>
        {count(listing.quantity)}
        <em> {selling ? 'wanted' : 'left'}</em>
      </S.Stock>
      {mode === 'supply' && !reason && <S.Have>You have {count(held)}</S.Have>}
      {canPlay && renderControl()}
      {canPlay && !reason && (
        <S.Cost $empty={!quantity}>{quantity ? `${count(quantity * listing.price)} TNB` : '—'}</S.Cost>
      )}
      {weapon && quantity > 0 && (
        <S.Detail>
          <p>
            Where should it stand? A {name} needs {size === 1 ? '1 free tile' : `${size}×${size} free tiles`} on{' '}
            {sea ? 'a sea' : 'a land'} plot. The server checks the space when you buy.
          </p>
          <S.Placement>
            <S.Field>
              Plot
              <select
                name={`plot-${listing.id}`}
                onChange={(event) => onPlacement(listing, 'plot', event.target.value)}
                required
                value={placement.plot}
              >
                <option value="">Choose a plot</option>
                {plots.map((plot) => (
                  <option key={plot.id} value={plot.id}>
                    {plotName(plot)}
                  </option>
                ))}
              </select>
            </S.Field>
            <S.Field>
              Column (1–{edge})
              <input
                inputMode="numeric"
                max={edge}
                min={1}
                name={`column-${listing.id}`}
                onChange={(event) => onPlacement(listing, 'column', event.target.value)}
                required
                step="1"
                type="number"
                value={placement.column}
              />
            </S.Field>
            <S.Field>
              Row (1–{edge})
              <input
                inputMode="numeric"
                max={edge}
                min={1}
                name={`row-${listing.id}`}
                onChange={(event) => onPlacement(listing, 'row', event.target.value)}
                required
                step="1"
                type="number"
                value={placement.row}
              />
            </S.Field>
          </S.Placement>
        </S.Detail>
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
}

// One of the player's own listings or their country's, with what cancelling it gives back
export const Managed = ({canCancel, closed, confirming, listing, onCancel, onConfirm, state}: ManagedProps) => {
  const keep = useRef<HTMLButtonElement>(null);
  const buying = listing.kind === 'buy';
  const country = state.tribes.find((tribe) => tribe.id === listing.tribe_id);
  const name = label(listing.item).toLowerCase();
  const personal = listing.account === 'personal';
  const weapon = isWeapon(state, listing.item);
  let returned = `${count(listing.quantity)} ${name} go back to ${PLACES.goods[listing.account]}.`;
  if (buying)
    returned = `The ${count(listing.quantity * listing.price)} TNB set aside returns to ${PLACES.tnb[listing.account]}.`;
  if (weapon) returned = `The ${name} returns to your country and can fight again.`;

  // The question takes the focus so a keyboard player answers it straight away
  useEffect(() => {
    if (confirming) keep.current?.focus();
  }, [confirming]);

  // The section heading names the account, so the row says where the goods or TNB come from, or who listed it
  const renderOwner = () => {
    if (personal)
      return (
        <S.Seller>
          <span>{buying ? `Paid from ${PLACES.tnb.personal}` : `From ${PLACES.goods.personal}`}</span>
        </S.Seller>
      );
    let lister = country?.name ?? 'Your country';
    if (listing.user_id !== null)
      lister = `Listed by ${listing.user_id === state.viewer?.id ? 'you' : playerName(state, listing.user_id)}`;
    return (
      <S.Seller>
        {country && <Flag code={country.country_code} decorative name={country.name} size={18} />}
        <span>{lister}</span>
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
        <S.Kind $buying={buying}>{buying ? 'Buying' : 'Selling'}</S.Kind>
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
