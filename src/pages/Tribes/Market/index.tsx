import {FormEvent, useState} from 'react';
import {Store, Tag} from 'lucide-react';

import {TribesAccount, TribesListing, TribesOrderLine, TribesPanelProps} from 'types/tribes';
import {captureGameplayEvent} from 'utils/gameplayAnalytics';

import ItemIcon from '../art/ItemIcon';
import {
  AccountField,
  ACCOUNTS,
  count,
  label,
  memberAvatar,
  memberName,
  ownedPlots,
  plotName,
  plural,
  tribeName,
  wholeNumber,
} from '../common';
import EmptyState from '../components/EmptyState';
import PlayerAvatar from '../components/PlayerAvatar';

import {marketAllowance} from './allowance';
import Create from './Create';
import * as S from './Styles';

type View = 'mine' | 'sale' | 'wanted';

const VIEWS: {id: View; text: string}[] = [
  {id: 'sale', text: 'For sale'},
  {id: 'wanted', text: 'Wanted'},
  {id: 'mine', text: 'My listings'},
];

const COPY: Record<View, {columns: string[]; empty: string; emptyTitle: string; intro: string}> = {
  mine: {
    columns: ['Item', 'Price', 'Left'],
    empty: 'Offer goods for sale or ask for the ones you need. Your open orders are kept here.',
    emptyTitle: 'You have nothing on the market',
    intro: 'Your open orders. Cancelling one returns the goods or the TNB it set aside.',
  },
  sale: {
    columns: ['Item', 'Price', 'Available', 'Quantity', 'Cost'],
    empty: 'Everything on offer has been bought. Ask for what you need with a buy order.',
    emptyTitle: 'The stalls are empty',
    intro:
      'Type a quantity next to anything you want and pay for all of it at once. Opening stock is the world’s finite supply and is never replenished.',
  },
  wanted: {
    columns: ['Item', 'Pays', 'Wanted', 'Quantity', 'You get'],
    empty: 'Nobody is asking for goods right now. A buy order of your own tells the world what you need.',
    emptyTitle: 'No one is buying yet',
    intro:
      'Goods other players are asking for, with the TNB already set aside. Type how many you will supply and sell it all at once.',
  },
};

const ACCOUNT_NAMES = {
  goods: {personal: 'my pack', tribe: 'the warehouse'},
  tnb: {personal: 'my wallet', tribe: 'the treasury'},
};

const Market = (props: TribesPanelProps) => {
  const [account, setAccount] = useState<TribesAccount>('personal');
  const [amounts, setAmounts] = useState<Record<number, string>>({});
  const [item, setItem] = useState('all');
  const [stations, setStations] = useState<Record<number, string>>({});
  const [view, setView] = useState<View>('sale');
  const {act, busy, canPlay, now, state, tribe} = props;
  const copy = COPY[view];
  const catalog = state.catalog.market_items ?? state.catalog.trade_items;
  const other: TribesAccount = account === 'personal' ? 'tribe' : 'personal';
  const plots = ownedPlots(state, tribe);
  const selling = view === 'wanted';
  const viewerId = state.viewer?.id;

  const open = state.listings.filter((entry) => entry.quantity > 0);
  const groups: Record<View, TribesListing[]> = {
    mine: open.filter((entry) => entry.user_id === viewerId),
    sale: open.filter((entry) => entry.kind === 'sell'),
    wanted: open.filter((entry) => entry.kind === 'buy'),
  };
  const position = (entry: TribesListing) =>
    catalog.includes(entry.item) ? catalog.indexOf(entry.item) : catalog.length;
  // Listings of one item sit together with the best offer first: the cheapest to buy, the best paid to supply
  const shown = groups[view]
    .filter((entry) => item === 'all' || entry.item === item)
    .sort((a, b) => position(a) - position(b) || (selling ? b.price - a.price : a.price - b.price) || a.id - b.id);

  const funds = (source: TribesAccount) => (source === 'tribe' ? tribe?.treasury : state.viewer?.wallet_balance) ?? 0;
  const held = (entry: string, source: TribesAccount = account) =>
    (source === 'tribe' ? tribe?.inventory : state.viewer?.inventory)?.[entry] ?? 0;
  // Why a listing cannot be filled by this player, if it cannot
  const owner = (entry: TribesListing) => {
    if (entry.user_id === viewerId) return 'Your listing';
    if (entry.account === 'tribe' && entry.tribe_id === state.viewer?.tribe_id) return 'Your tribe’s listing';
    return '';
  };
  const allowance = (resource: string) => marketAllowance(state, resource, now);
  const limit = (entry: TribesListing) =>
    selling
      ? Math.min(entry.quantity, held(entry.item))
      : Math.min(entry.quantity, allowance(entry.item)?.available ?? entry.quantity);
  // Soldiers and defenses stand on a plot, so buying a batch means saying where it will stand
  const military = (entry: TribesListing) =>
    !!(entry.escrow_unit || state.catalog.units[entry.item] || state.catalog.defenses[entry.item]);

  // Only what is on screen is part of the order, so a listing hidden by the filter is never paid for unseen
  const lines =
    view === 'mine'
      ? []
      : shown
          .filter((entry) => !owner(entry))
          .map((entry) => ({listing: entry, quantity: Number(amounts[entry.id]) || 0}))
          .filter((line) => line.quantity > 0);
  const total = lines.reduce((sum, line) => sum + line.quantity * line.listing.price, 0);
  // The first item the order asks for more of than the chosen pack or warehouse holds
  const lacking = selling
    ? Array.from(new Set(lines.map((line) => line.listing.item))).find(
        (entry) =>
          lines.filter((line) => line.listing.item === entry).reduce((sum, line) => sum + line.quantity, 0) >
          held(entry),
      )
    : undefined;
  const short = selling ? 0 : Math.max(0, total - funds(account));
  const limited = selling
    ? undefined
    : Array.from(new Set(lines.map((line) => line.listing.item))).find(
        (resource) =>
          lines.filter((line) => line.listing.item === resource).reduce((sum, line) => sum + line.quantity, 0) >
          (allowance(resource)?.available ?? Infinity),
      );

  const handleAmount = (entry: TribesListing, text: string) =>
    setAmounts((value) => ({...value, [entry.id]: wholeNumber(text, limit(entry))}));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (limited || lacking || short) return;
    if (!lines.length) {
      // Nothing was asked for yet: point at the first place a quantity goes instead of sending an empty order
      captureGameplayEvent('game_action_blocked', 'tribes', {action: 'fill_listings', reason: 'validation'});
      form.querySelector<HTMLInputElement>('input[type="number"]')?.focus();
      return;
    }
    if (!form.checkValidity()) {
      captureGameplayEvent('game_action_blocked', 'tribes', {action: 'fill_listings', reason: 'validation'});
      form.reportValidity();
      return;
    }
    const orders: TribesOrderLine[] = lines.map(({listing, quantity}) => ({
      listing_id: listing.id,
      quantity,
      ...(military(listing) ? {plot_id: Number(stations[listing.id])} : {}),
    }));
    const success = await act('fill_listings', {account, orders});
    if (!success) return;
    setAmounts((value) => {
      const next = {...value};
      orders.forEach((line) => delete next[line.listing_id]);
      return next;
    });
  };

  const renderNote = () => {
    if (limited)
      return (
        <S.OrderNote $short>
          Your tribe can buy {count(allowance(limited)?.available)} more {label(limited).toLowerCase()} now, across all
          listings and payment accounts.
        </S.OrderNote>
      );
    if (lacking)
      return (
        <S.OrderNote $short>
          {held(lacking)
            ? `${ACCOUNTS.goods[account].text} holds only ${count(held(lacking))} ${label(lacking).toLowerCase()}.`
            : `There is no ${label(lacking).toLowerCase()} in ${ACCOUNT_NAMES.goods[account]}.`}
        </S.OrderNote>
      );
    if (short)
      return (
        <S.OrderNote $short>
          {count(short)} TNB more than {ACCOUNT_NAMES.tnb[account]} holds.
          {funds(other) >= total && (
            <button onClick={() => setAccount(other)} type="button">
              Use {ACCOUNT_NAMES.tnb[other]}
            </button>
          )}
        </S.OrderNote>
      );
    if (selling)
      return <S.OrderNote>{lines.length ? `For ${plural(lines.length, 'order')}` : 'Nothing chosen yet'}</S.OrderNote>;
    return (
      <S.OrderNote>
        {lines.length ? 'of ' : ''}
        {count(funds(account))} TNB in {ACCOUNT_NAMES.tnb[account]}
      </S.OrderNote>
    );
  };

  const renderSeller = (entry: TribesListing) => {
    if (view === 'mine') {
      if (entry.escrow_unit) return <span>Selling from your arsenal</span>;
      return (
        <span>
          {entry.kind === 'sell'
            ? `Selling from ${ACCOUNT_NAMES.goods[entry.account]}`
            : `Paying from ${ACCOUNT_NAMES.tnb[entry.account]}`}
        </span>
      );
    }
    if (!entry.user_id) return <span title="The world’s finite supply. Never replenished.">Opening stock</span>;
    return (
      <>
        <S.AvatarLink aria-hidden="true" tabIndex={-1} to={`/profile/${entry.user_id}`}>
          <PlayerAvatar avatar={memberAvatar(state, entry.user_id)} name={memberName(state, entry.user_id)} size={16} />
        </S.AvatarLink>
        <span>
          <S.ProfileLink to={`/profile/${entry.user_id}`}>{memberName(state, entry.user_id)}</S.ProfileLink>
          {' · '}
          {tribeName(state, entry.tribe_id)}
        </span>
      </>
    );
  };

  const renderTrade = (entry: TribesListing) => {
    const name = label(entry.item).toLowerCase();
    if (view === 'mine')
      return canPlay ? (
        <S.Manage>
          <S.Button
            $size="small"
            $variant="danger"
            aria-label={`Cancel the listing for ${name} at ${count(entry.price)} TNB each and return what it set aside`}
            onClick={() => act('cancel_listing', {listing_id: entry.id})}
            type="button"
          >
            Cancel
          </S.Button>
        </S.Manage>
      ) : null;
    if (!canPlay) return null;
    if (owner(entry)) return <S.Own>{owner(entry)}</S.Own>;
    if (selling && !held(entry.item)) return <S.Own>None in {ACCOUNT_NAMES.goods[account]}</S.Own>;
    if (!selling && allowance(entry.item)?.available === 0) return <S.Own>Tribe allowance refilling</S.Own>;
    const quantity = Number(amounts[entry.id]) || 0;
    return (
      <>
        <S.Amount>
          <S.Field>
            <input
              aria-label={`How many ${name} to ${selling ? 'sell' : 'buy'} at ${count(entry.price)} TNB each`}
              inputMode="numeric"
              max={limit(entry)}
              min={1}
              name={`quantity-${entry.id}`}
              onChange={(event) => handleAmount(entry, event.target.value)}
              placeholder="0"
              step="1"
              type="number"
              value={amounts[entry.id] ?? ''}
            />
          </S.Field>
        </S.Amount>
        <S.Cost $empty={!quantity}>{quantity ? `${count(quantity * entry.price)} TNB` : '—'}</S.Cost>
        {military(entry) && (
          <S.Station>
            Station at
            <select
              aria-label={`Where the ${name} will be stationed`}
              name={`plot-${entry.id}`}
              onChange={(event) => setStations((value) => ({...value, [entry.id]: event.target.value}))}
              required={quantity > 0}
              value={stations[entry.id] ?? ''}
            >
              <option value="">Choose an owned plot</option>
              {plots.map((plot) => (
                <option key={plot.id} value={plot.id}>
                  {plotName(plot)}
                </option>
              ))}
            </select>
          </S.Station>
        )}
      </>
    );
  };

  const renderOffer = (entry: TribesListing) => (
    <S.Offer key={entry.id}>
      <S.Icon>
        <ItemIcon item={entry.item} size={24} />
      </S.Icon>
      <S.Name>{label(entry.item)}</S.Name>
      <S.Seller>{renderSeller(entry)}</S.Seller>
      <S.Price>
        {count(entry.price)} TNB<small> each</small>
      </S.Price>
      <S.Stock>
        {count(entry.quantity)}
        <em> {entry.kind === 'sell' ? 'left' : 'wanted'}</em>
        {selling && canPlay && !owner(entry) && !!held(entry.item) && (
          <small> You have {count(held(entry.item))}</small>
        )}
      </S.Stock>
      {renderTrade(entry)}
    </S.Offer>
  );

  return (
    <S.Grid $wide>
      <S.Sheet aria-label="Marketplace listings">
        <S.SheetHead>
          <S.Eyebrow>
            <Store size={14} /> The global marketplace
          </S.Eyebrow>
          <h2>Every tribe has something to offer.</h2>
          <S.Muted>{copy.intro}</S.Muted>
          <S.Filters>
            <S.FieldGroup aria-label="Show" role="radiogroup">
              Show
              <S.Segmented>
                {VIEWS.map(({id, text}) => (
                  <S.Segment key={id}>
                    <input
                      checked={view === id}
                      name="listing-view"
                      onChange={() => setView(id)}
                      type="radio"
                      value={id}
                    />
                    <span>
                      {text}
                      <S.TabCount>{count(groups[id].length)}</S.TabCount>
                    </span>
                  </S.Segment>
                ))}
              </S.Segmented>
            </S.FieldGroup>
            <S.Field>
              Resource
              <S.IconControl>
                <ItemIcon item={item === 'all' ? 'crates' : item} size={24} />
                <select onChange={(event) => setItem(event.target.value)} value={item}>
                  <option value="all">All resources</option>
                  {catalog.map((entry) => (
                    <option key={entry} value={entry}>
                      {label(entry)}
                    </option>
                  ))}
                </select>
              </S.IconControl>
            </S.Field>
          </S.Filters>
        </S.SheetHead>
        <form noValidate onSubmit={handleSubmit}>
          <fieldset disabled={busy}>
            <S.SheetList $roomy={view !== 'sale'}>
              {shown.length ? (
                <>
                  <S.ColumnTitles aria-hidden="true">
                    {copy.columns.map((title, index) => (
                      <span key={title}>{canPlay || view === 'mine' || index < 3 ? title : ''}</span>
                    ))}
                  </S.ColumnTitles>
                  <S.Offers>{shown.map(renderOffer)}</S.Offers>
                </>
              ) : (
                <S.SheetEmpty>
                  <EmptyState
                    scene="stall"
                    title={item === 'all' ? copy.emptyTitle : `No ${label(item).toLowerCase()} here`}
                  >
                    {item === 'all' ? copy.empty : 'Nothing matches that resource. Try another, or show them all.'}
                  </EmptyState>
                </S.SheetEmpty>
              )}
            </S.SheetList>
            {canPlay && view !== 'mine' && !!shown.length && (
              <S.OrderBar>
                <S.OrderFrom>
                  <AccountField
                    label={selling ? 'Sell from' : 'Pay from'}
                    mode={selling ? 'goods' : 'tnb'}
                    name="order-account"
                    onChange={setAccount}
                    value={account}
                  />
                </S.OrderFrom>
                <S.OrderTotal aria-live="polite">
                  <span>{selling ? 'You receive' : 'Total'}</span>
                  <strong>{total ? `${count(total)} TNB` : '—'}</strong>
                  {renderNote()}
                </S.OrderTotal>
                <S.Button disabled={!!limited || !!lacking || !!short} type="submit">
                  {selling ? 'Sell' : 'Buy'}
                </S.Button>
                <S.AccountHint>
                  {selling
                    ? `TNB goes into ${ACCOUNT_NAMES.tnb[account]}`
                    : `Goods go into ${ACCOUNT_NAMES.goods[account]}`}
                </S.AccountHint>
              </S.OrderBar>
            )}
          </fieldset>
        </form>
      </S.Sheet>
      <S.Stack>
        {state.market_allowances && (
          <S.Card aria-label="Shared market purchase allowances">
            <S.Eyebrow>Shared by your whole tribe</S.Eyebrow>
            <h2>Purchase allowances</h2>
            <S.Muted>
              Resources and tools use these shared allowances, whether paid from a personal wallet or the treasury.
              Allowances refill over time up to their cap. Buy orders use allowance when someone fills them.
            </S.Muted>
            {Object.keys(state.market_allowances)
              .filter((resource) => item === 'all' || resource === item)
              .map((resource) => {
                const value = allowance(resource)!;
                return (
                  <S.Row key={resource}>
                    <S.RowMain>
                      <ItemIcon item={resource} size={26} />
                      <div>
                        <strong>{label(resource)}</strong>
                        <small>Refills {count(value.refill_per_hour)} per hour</small>
                      </div>
                    </S.RowMain>
                    <strong>
                      {count(value.available)} / {count(value.capacity)}
                    </strong>
                  </S.Row>
                );
              })}
          </S.Card>
        )}
        <Create {...props} />
        <S.Banner>
          <Tag size={18} />
          <div>
            Goods expire at the end of the tournament. Unfilled buy orders return their TNB escrow. Completed purchases
            are final; spent TNB is not reset or replenished.
          </div>
        </S.Banner>
      </S.Stack>
    </S.Grid>
  );
};

export default Market;
