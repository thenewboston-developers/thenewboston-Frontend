// The Marketplace: every open listing on one sheet, with an order that fills many goods listings at once, what every
// good last sold for with the chart of its price, and the public log of every trade made. A tape of the latest prices
// runs across its top. Beside it, the case for posting a listing of one's own, whose forms open in dialogs, and the
// market's rules. A leader also places and buys a weapon in a dialog of its own.

import {FormEvent, ReactNode, useEffect, useRef, useState} from 'react';
import {
  CircleCheck,
  Globe,
  Handshake,
  LoaderCircle,
  Lock,
  Plus,
  Search,
  Store,
  Swords,
  TriangleAlert,
  UserRound,
  X,
} from 'lucide-react';

import {TribesAccount, TribesListing, TribesOrderLine, TribesPanelProps} from 'types/tribes';
import {captureGameplayEvent} from 'utils/gameplayAnalytics';

import ItemIcon from '../art/ItemIcon';
import {count, goodsPlace, label, plural, wholeNumber} from '../common';
import EmptyState from '../components/EmptyState';
import Flag from '../components/Flag';
import PlayerAvatar from '../components/PlayerAvatar';
import {canCancelListing} from '../economy';
import useBlockerTracking from '../useBlockerTracking';

import {CreateListing, ListingKind, ListingPrompt, WeaponListing} from './Create';
import {
  CATEGORIES,
  Category,
  checkOrder,
  describeGoods,
  holdings,
  inCategory,
  isManaged,
  isOwn,
  isWeapon,
  matches,
  PLACES,
  Sort,
  sortListings,
  SORTS,
  View,
} from './market';
import PriceList from './PriceList';
import {PRICE_SORTS, PriceSort, Range} from './pricing';
import {Managed, Offer} from './Rows';
import * as S from './Styles';
import Ticker from './Ticker';
import TradeLog from './TradeLog';
import usePrices from './usePrices';
import useTradeLog from './useTradeLog';
import WeaponPurchase from './WeaponPurchase';

// How long the line about a finished trade stays in the order bar
const RECEIPT_TIME = 8000;

const VIEWS: {id: View; text: string}[] = [
  {id: 'sale', text: 'For sale'},
  {id: 'wanted', text: 'Wanted'},
  {id: 'mine', text: 'My listings'},
  {id: 'prices', text: 'Prices'},
  {id: 'log', text: 'Trades'},
];

interface Section {
  flag?: {code: string; name: string};
  id: string;
  listings: TribesListing[];
  note?: string;
  title: string;
}

const Market = (props: TribesPanelProps) => {
  const [choice, setAccount] = useState<TribesAccount>('personal');
  const [amounts, setAmounts] = useState<Record<number, string>>({});
  const [category, setCategory] = useState<Category>('all');
  // The good whose price chart is open
  const [chart, setChart] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<number | null>(null);
  // The listing form open over the page, if any
  const [creating, setCreating] = useState<'goods' | 'weapon' | null>(null);
  const [kind, setKind] = useState<ListingKind>('sell');
  const [priceSort, setPriceSort] = useState<PriceSort>('item');
  // The weapon the leader is buying, with what picked it: 'key', 'mouse', 'pen' or 'touch'
  const [purchase, setPurchase] = useState<{input: string; listing: TribesListing} | null>(null);
  const [query, setQuery] = useState('');
  // The stretch of time price changes are told over
  const [range, setRange] = useState<Range>('all');
  const [receipt, setReceipt] = useState<{id: number; text: string} | null>(null);
  const [sort, setSort] = useState<Sort>('item');
  const [submitting, setSubmitting] = useState(false);
  const [view, setView] = useState<View>('sale');
  const prompt = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLElement>(null);
  const {act, busy, canPlay, go, now, state, tribe} = props;
  const closed = state.tournament.status !== 'active' || now >= new Date(state.tournament.ends_at).getTime();
  const items = state.catalog.market_items ?? state.catalog.trade_items;
  const shared = state.viewer?.has_asset_access !== false;
  const account = shared ? choice : 'personal';
  const leader = !!tribe && tribe.leader_id === state.viewer?.id;
  const logging = view === 'log';
  const prices = usePrices(state);
  const pricing = view === 'prices';
  const selling = view === 'wanted';
  const trading = canPlay && (view === 'sale' || view === 'wanted');
  const trades = useTradeLog(state);

  const open = state.listings.filter((listing) => listing.quantity > 0);
  const groups: Record<View, TribesListing[]> = {
    log: [],
    mine: open.filter((listing) => isManaged(state, tribe, listing)),
    prices: [],
    sale: open.filter((listing) => listing.kind === 'sell'),
    wanted: open.filter((listing) => listing.kind === 'buy'),
  };
  const shown = sortListings(
    groups[view].filter((listing) => inCategory(state, listing.item, category) && matches(state, listing, query)),
    sort,
    items,
  );
  const filtering = category !== 'all' || !!query.trim();
  // Every good the market trades, and any other that was ever traded on it, as the price list names them
  const priced = [
    ...items,
    ...(prices.board?.items ?? []).map((entry) => entry.item).filter((item) => !items.includes(item)),
  ]
    .filter((item) => inCategory(state, item, category))
    .filter((item) => label(item).toLowerCase().includes(query.trim().toLowerCase()));

  const held = holdings(state, tribe, account);
  // Goods are ordered by quantity, many lines at once. A weapon is bought on its own, where it is placed.
  const tradeable = (listing: TribesListing) =>
    trading &&
    !isOwn(state, tribe, listing) &&
    !isWeapon(state, listing.item) &&
    (listing.kind === 'sell' || (held[listing.item] ?? 0) > 0);
  // Every line the player has filled in on this tab, including any the search or a category now hides
  const lines = groups[view]
    .filter(tradeable)
    .map((listing) => ({listing, quantity: Number(amounts[listing.id]) || 0}))
    .filter((line) => line.quantity > 0);
  const hidden = lines.filter((line) => !shown.includes(line.listing)).length;
  const check = checkOrder(state, tribe, account, lines);
  const other: TribesAccount = account === 'personal' ? 'tribe' : 'personal';
  // The other account is offered only when it can take the whole order: pay for it and store every good
  const canSwitch = shared && !!check.short && !!tribe && !checkOrder(state, tribe, other, lines).problem;
  const goods = lines.reduce((sum, line) => sum + line.quantity, 0);
  const otherBlocker = check.problem ? undefined : false;
  const blockerRemedy = useBlockerTracking({
    action: 'fill_listings',
    conditions: {
      insufficient_materials: check.blockerReason === 'insufficient_materials' ? true : otherBlocker,
      pack_full: check.blockerReason === 'pack_full' ? true : otherBlocker,
    },
    scope: `${state.viewer?.id}:${view}`,
    screen: 'market',
    tournamentId: state.tournament.id,
    visible: trading && lines.length > 0 && !creating && !purchase,
  });
  const permissionRemedy = useBlockerTracking({
    action: 'fill_listings',
    conditions: {permission_denied: !canPlay},
    scope: state.viewer?.id,
    screen: 'market',
    tournamentId: state.tournament.id,
    visible: !closed && (view === 'sale' || view === 'wanted') && !creating && !purchase,
  });

  // Only the leader of a country in play buys weapons. A purchase left open when that ends is put away, so it does not
  // come back by itself later.
  useEffect(() => {
    if (purchase && !(tribe && leader && canPlay)) setPurchase(null);
  }, [canPlay, leader, purchase, tribe]);

  // A finished trade is described for a few seconds, or until the player starts a new order
  useEffect(() => {
    if (!receipt) return undefined;
    const timer = window.setTimeout(() => setReceipt(null), RECEIPT_TIME);
    return () => window.clearTimeout(timer);
  }, [receipt]);

  const handleAccount = (next: TribesAccount) => {
    if (next === account) return;
    blockerRemedy('pack_full', 'switch_material_source');
    blockerRemedy('insufficient_materials', 'switch_material_source');
    setAccount(next);
  };

  const handleAmount = (listing: TribesListing, text: string) => {
    // A request takes no more than the player holds, an offer no more than it has left
    const limit = listing.kind === 'buy' ? Math.min(listing.quantity, held[listing.item] ?? 0) : listing.quantity;
    setAmounts((value) => ({...value, [listing.id]: wholeNumber(text, limit)}));
    setReceipt(null);
  };

  const handleCancel = async (listing: TribesListing) => {
    if (await act('cancel_listing', {listing_id: listing.id})) setConfirming(null);
  };

  // A good picked on the tape opens its chart, whatever the search or a category was hiding
  const handleChart = (item: string) => {
    setCategory('all');
    setConfirming(null);
    setQuery('');
    setReceipt(null);
    setChart(item);
    setView('prices');
  };

  const handleClear = () => {
    const ids = new Set(lines.map(({listing}) => listing.id));
    setAmounts((value) => Object.fromEntries(Object.entries(value).filter(([id]) => !ids.has(Number(id)))));
  };

  const handleClearFilters = () => {
    setCategory('all');
    setQuery('');
  };

  const handleCreate = (next?: ListingKind) => {
    if (next) setKind(next);
    setCreating('goods');
  };

  const handlePlace = (listing: TribesListing, input: string) => setPurchase({input, listing});

  // From a good's chart to its listings: what is for sale, or what is wanted
  const handleShow = (item: string, next: 'sale' | 'wanted') => {
    setCategory('all');
    setQuery(label(item));
    handleView(next);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!trading || submitting) return;
    if (!lines.length) {
      // Nothing was asked for yet: point at the first place a quantity goes instead of sending an empty order
      captureGameplayEvent('game_action_blocked', 'tribes', {action: 'fill_listings', reason: 'validation'});
      form.querySelector<HTMLElement>('input[type="number"]')?.focus();
      return;
    }
    if (check.problem || !form.checkValidity()) {
      captureGameplayEvent('game_action_blocked', 'tribes', {action: 'fill_listings', reason: 'validation'});
      if (!check.problem) form.reportValidity();
      return;
    }
    const sent = [...lines];
    const orders: TribesOrderLine[] = sent.map(({listing, quantity}) => ({listing_id: listing.id, quantity}));
    setSubmitting(true);
    const success = await act('fill_listings', {account, orders});
    setSubmitting(false);
    if (!success) return;
    const ids = new Set(orders.map((line) => line.listing_id));
    setAmounts((value) => Object.fromEntries(Object.entries(value).filter(([id]) => !ids.has(Number(id)))));
    const kept = goodsPlace(
      state.catalog,
      account,
      sent.map(({listing}) => listing.item),
    );
    let text = `Bought ${describeGoods(sent)} for ${count(check.total)} TNB. They are in ${kept}.`;
    if (selling) text = `Sold ${describeGoods(sent)} for ${count(check.total)} TNB, paid into ${PLACES.tnb[account]}.`;
    setReceipt({id: Date.now(), text});
  };

  const handleView = (next: View) => {
    setConfirming(null);
    setReceipt(null);
    setView(next);
  };

  const renderBalances = () => {
    if (account === 'tribe')
      return (
        <S.Balances aria-live="polite">
          <span>
            <ItemIcon item="treasury" size={18} />
            <strong>{count(tribe?.treasury)}</strong> TNB in the treasury
          </span>
          <span>
            <ItemIcon item="warehouse" size={18} />
            Warehouse <strong>{count(tribe?.storage?.materials.used)}</strong> /{' '}
            {count(tribe?.storage?.materials.capacity)}
          </span>
          <span>
            <ItemIcon item="food_store" size={18} />
            Food store <strong>{count(tribe?.storage?.food.used)}</strong> / {count(tribe?.storage?.food.capacity)}
          </span>
        </S.Balances>
      );
    return (
      <S.Balances aria-live="polite">
        <span>
          <ItemIcon item="tnb" size={18} />
          <strong>{count(state.viewer?.wallet_balance)}</strong> TNB in your wallet
        </span>
        <span>
          <ItemIcon item="pack" size={18} />
          Pack <strong>{count(state.viewer?.storage.used)}</strong> / {count(state.viewer?.storage.capacity)}
        </span>
      </S.Balances>
    );
  };

  const renderEmpty = () => {
    if (filtering)
      return (
        <EmptyState scene="stall" title="Nothing matches">
          {query.trim() ? `No listing here matches “${query.trim()}”` : 'No listing here is in that category'}
          {category !== 'all' && query.trim() ? ' in that category.' : '.'}{' '}
          <S.Button $secondary $size="small" onClick={handleClearFilters} type="button">
            Show everything
          </S.Button>
        </EmptyState>
      );
    if (view === 'mine')
      return (
        <EmptyState scene="stall" title="You have nothing on the market">
          Offer goods at your price, or set TNB aside and ask for what you need. Your open listings and your country’s
          are kept here.{' '}
          {canPlay && (
            <S.Button $secondary $size="small" onClick={() => handleCreate()} type="button">
              Create a listing
            </S.Button>
          )}
        </EmptyState>
      );
    if (view === 'wanted')
      return (
        <EmptyState scene="stall" title="No one is buying yet">
          When players or countries ask for goods, their requests appear here with the TNB already set aside.{' '}
          {canPlay && (
            <S.Button $secondary $size="small" onClick={() => handleCreate('buy')} type="button">
              Place a buy order
            </S.Button>
          )}
        </EmptyState>
      );
    return (
      <EmptyState scene="stall" title="The stalls are empty">
        Everything on offer has been bought. Ask the world for what you need with a buy order.{' '}
        {canPlay && (
          <S.Button $secondary $size="small" onClick={() => handleCreate('buy')} type="button">
            Place a buy order
          </S.Button>
        )}
      </EmptyState>
    );
  };

  const renderNote = (): ReactNode => {
    if (check.problem)
      return (
        <S.OrderNote $tone="problem">
          <TriangleAlert aria-hidden size={14} />
          <span>{check.problem}</span>
          {canSwitch && (
            <button onClick={() => handleAccount(other)} type="button">
              Pay from {PLACES.tnb[other]}
            </button>
          )}
        </S.OrderNote>
      );
    if (hidden)
      return (
        <S.OrderNote $tone="problem">
          <span>
            {hidden === 1 ? '1 line in your order is' : `${hidden} lines in your order are`} hidden by your search.
          </span>
          <button onClick={handleClearFilters} type="button">
            Show all
          </button>
        </S.OrderNote>
      );
    if (receipt)
      return (
        <S.OrderNote $tone="done">
          <CircleCheck aria-hidden size={14} />
          <span>{receipt.text}</span>
        </S.OrderNote>
      );
    // Food is kept in the country's food store and everything else in its warehouse
    const place = goodsPlace(
      state.catalog,
      account,
      lines.map(({listing}) => listing.item),
    );
    if (selling) return <S.OrderNote>{`From ${place} · TNB is paid into ${PLACES.tnb[account]}`}</S.OrderNote>;
    return <S.OrderNote>{`Paid from ${PLACES.tnb[account]} · goods go into ${place}`}</S.OrderNote>;
  };

  const renderNotice = () => {
    if (!state.viewer) return <S.Hint>Sign in and join a country to trade.</S.Hint>;
    if (state.tournament.status === 'finished')
      return (
        <S.Banner $tone="neutral">Trading has closed. These listings were open when the tournament ended.</S.Banner>
      );
    if (closed) return <S.Banner $tone="neutral">Trading is closed after the tournament ends.</S.Banner>;
    if (!tribe)
      return (
        <S.Callout>
          <Handshake size={18} />
          <div>
            Join a country to buy and sell. Your personal listings stay on the market and still pay your wallet.
          </div>
          {go && (
            <S.Button
              $secondary
              $size="small"
              onClick={() => {
                permissionRemedy('permission_denied', 'join_country');
                go('rosters');
              }}
              type="button"
            >
              Find a country
            </S.Button>
          )}
        </S.Callout>
      );
    return null;
  };

  const renderOrderBar = () => {
    if (!trading || !groups[view].length) return null;
    let action = selling ? 'Sell' : 'Buy';
    if (submitting) action = selling ? 'Selling…' : 'Buying…';
    return (
      <S.OrderBar>
        <S.OrderSummary aria-live="polite">
          <strong>
            {check.total > 0 && <S.SummaryTotal>{count(check.total)} TNB</S.SummaryTotal>}
            <span>
              {lines.length
                ? `${plural(lines.length, 'line')} · ${plural(goods, 'item')}`
                : 'Nothing in your order yet'}
            </span>
            {lines.length > 0 && (
              <button onClick={handleClear} type="button">
                Clear
              </button>
            )}
          </strong>
          {renderNote()}
        </S.OrderSummary>
        <S.OrderTotal>
          <span>{selling ? 'You receive' : 'Total'}</span>
          <strong>{check.total ? `${count(check.total)} TNB` : '—'}</strong>
        </S.OrderTotal>
        <S.Button disabled={!!check.problem} type="submit">
          {submitting && (
            <S.Busy aria-hidden>
              <LoaderCircle size={16} />
            </S.Busy>
          )}
          {action}
        </S.Button>
      </S.OrderBar>
    );
  };

  const renderRows = (listings: TribesListing[]) => (
    <S.Rows>
      {listings.map((listing) =>
        view === 'mine' ? (
          <Managed
            canCancel={canCancelListing(state, listing)}
            closed={closed}
            confirming={confirming === listing.id}
            key={listing.id}
            listing={listing}
            onCancel={handleCancel}
            onConfirm={(value) => setConfirming(value?.id ?? null)}
            state={state}
            tribe={tribe}
            visible={!creating && !purchase}
          />
        ) : (
          <Offer
            account={account}
            amount={amounts[listing.id] ?? ''}
            canPlay={trading}
            key={listing.id}
            leader={leader}
            listing={listing}
            onAmount={handleAmount}
            onPlace={handlePlace}
            state={state}
            tribe={tribe}
            visible={!creating && !purchase}
          />
        ),
      )}
    </S.Rows>
  );

  const renderTitles = () => {
    if (view === 'mine')
      return (
        <S.ColumnTitles $mode="manage" aria-hidden="true">
          <span>Listing</span>
          <span>Price</span>
          <span>Left</span>
          <span>Held</span>
          <span />
        </S.ColumnTitles>
      );
    if (!trading)
      return (
        <S.ColumnTitles $mode="view" aria-hidden="true">
          <span>Item</span>
          <span>Price</span>
          <span>{selling ? 'Wanted' : 'Available'}</span>
        </S.ColumnTitles>
      );
    return (
      <S.ColumnTitles $mode={selling ? 'supply' : 'trade'} aria-hidden="true">
        <span>Item</span>
        <span>Price</span>
        <span>{selling ? 'Wanted' : 'Available'}</span>
        <span>Quantity</span>
        <span>{selling ? 'You get' : 'Cost'}</span>
      </S.ColumnTitles>
    );
  };

  const renderTrading = () => {
    if (!trading) return null;
    return (
      <S.Trading>
        {shared && (
          <S.FieldGroup aria-label="Trading as" role="radiogroup">
            Trading as
            <S.Segmented>
              <S.Segment>
                <input
                  checked={account === 'personal'}
                  name="market-account"
                  onChange={() => handleAccount('personal')}
                  type="radio"
                  value="personal"
                />
                <span>
                  {state.viewer ? (
                    <PlayerAvatar avatar={state.viewer.avatar} name={state.viewer.username} size={18} />
                  ) : (
                    <UserRound aria-hidden size={16} />
                  )}
                  Personal
                </span>
              </S.Segment>
              <S.Segment>
                <input
                  checked={account === 'tribe'}
                  name="market-account"
                  onChange={() => handleAccount('tribe')}
                  type="radio"
                  value="tribe"
                />
                <span>
                  <Flag code={tribe?.country_code} decorative name={tribe?.name} size={18} />
                  {tribe?.name}
                </span>
              </S.Segment>
            </S.Segmented>
          </S.FieldGroup>
        )}
        {renderBalances()}
      </S.Trading>
    );
  };

  const sections = (): Section[] => {
    if (view === 'sale')
      return [
        {
          id: 'opening',
          listings: shown.filter((listing) => listing.user_id === null),
          note: 'The world’s starting supply. It is never restocked.',
          title: 'Opening market',
        },
        {id: 'players', listings: shown.filter((listing) => listing.user_id !== null), title: 'Players and countries'},
      ];
    if (view === 'wanted')
      return [
        {
          id: 'requests',
          listings: shown,
          note: 'The buyer’s TNB is already set aside. Sell into a request at its price.',
          title: 'Buy orders',
        },
      ];
    return [
      {
        id: 'personal',
        listings: shown.filter((listing) => listing.account === 'personal'),
        note: 'Only you can cancel these. They stay yours if you move country.',
        title: 'Personal',
      },
      {
        flag: tribe ? {code: tribe.country_code, name: tribe.name} : undefined,
        id: 'country',
        listings: shown.filter((listing) => listing.account === 'tribe'),
        note: 'Citizens with shared access can cancel goods listings. The leader manages weapons.',
        title: tribe?.name ?? 'Your country',
      },
    ];
  };

  return (
    <S.Grid $wide>
      <S.Sheet aria-labelledby="market-title" ref={sheet} tabIndex={-1}>
        <S.Head>
          <S.HeadTop>
            <div>
              <S.Eyebrow>
                <Store size={14} /> World market
              </S.Eyebrow>
              <h2 id="market-title">Every country has something to offer</h2>
            </div>
            {canPlay && (
              <S.Button $secondary $size="small" onClick={() => handleCreate()} type="button">
                <Plus aria-hidden size={15} />
                New listing
              </S.Button>
            )}
          </S.HeadTop>
          <Ticker live={!closed} onPick={handleChart} prices={prices} />
          {renderNotice()}
          <S.FieldGroup aria-label="Listings to show" role="radiogroup">
            <S.Views>
              {VIEWS.filter(({id}) => id !== 'mine' || state.viewer).map(({id, text}) => (
                <S.Segment key={id}>
                  <input
                    checked={view === id}
                    name="market-view"
                    onChange={() => handleView(id)}
                    type="radio"
                    value={id}
                  />
                  <span>
                    {text}
                    {id !== 'log' && id !== 'prices' && <S.TabCount>{count(groups[id].length)}</S.TabCount>}
                    {id === 'log' && trades.count !== null && <S.TabCount>{count(trades.count)}</S.TabCount>}
                    {id === 'prices' && prices.board && <S.TabCount>{count(prices.board.items.length)}</S.TabCount>}
                  </span>
                </S.Segment>
              ))}
            </S.Views>
          </S.FieldGroup>
          {renderTrading()}
          {!logging && (
            <>
              <S.Toolbar>
                <S.Search>
                  <Search aria-hidden size={16} />
                  <input
                    aria-label="Search the market"
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={
                      pricing ? 'Search goods' : `Search goods, ${selling ? 'buyers' : 'sellers'} or countries`
                    }
                    type="search"
                    value={query}
                  />
                  {query && (
                    <button aria-label="Clear the search" onClick={() => setQuery('')} type="button">
                      <X size={15} />
                    </button>
                  )}
                </S.Search>
                {pricing ? (
                  <S.Sort>
                    Sort
                    <select
                      aria-label="Sort prices"
                      onChange={(event) => setPriceSort(event.target.value as PriceSort)}
                      value={priceSort}
                    >
                      {PRICE_SORTS.map(({id, text}) => (
                        <option key={id} value={id}>
                          {text}
                        </option>
                      ))}
                    </select>
                  </S.Sort>
                ) : (
                  <S.Sort>
                    Sort
                    <select
                      aria-label="Sort listings"
                      onChange={(event) => setSort(event.target.value as Sort)}
                      value={sort}
                    >
                      {SORTS.map(({id, text}) => (
                        <option key={id} value={id}>
                          {text}
                        </option>
                      ))}
                    </select>
                  </S.Sort>
                )}
              </S.Toolbar>
              <S.Chips aria-label="Category" role="radiogroup">
                {CATEGORIES.map(({id, text}) => (
                  <S.Chip key={id}>
                    <input
                      checked={category === id}
                      name="market-category"
                      onChange={() => setCategory(id)}
                      type="radio"
                      value={id}
                    />
                    <span>{text}</span>
                  </S.Chip>
                ))}
              </S.Chips>
            </>
          )}
        </S.Head>
        {logging && <TradeLog log={trades} now={now} state={state} />}
        {pricing && (
          <PriceList
            filtering={filtering}
            items={priced}
            onClearFilters={handleClearFilters}
            onOpen={setChart}
            onRange={setRange}
            onShow={handleShow}
            open={chart}
            prices={prices}
            range={range}
            sort={priceSort}
            state={state}
          />
        )}
        {!logging && !pricing && (
          <form noValidate onSubmit={handleSubmit}>
            <fieldset disabled={busy}>
              <S.List>
                {shown.length ? (
                  <>
                    {renderTitles()}
                    {sections()
                      .filter((section) => section.listings.length)
                      .map((section) => (
                        <S.Section aria-labelledby={`market-${section.id}`} key={section.id}>
                          <S.SectionHead>
                            <h3 id={`market-${section.id}`}>
                              {section.id === 'opening' && <Globe aria-hidden size={14} />}
                              {section.flag && (
                                <Flag code={section.flag.code} decorative name={section.flag.name} size={18} />
                              )}
                              {section.title}
                              <small>{count(section.listings.length)}</small>
                            </h3>
                            {section.note && <p>{section.note}</p>}
                          </S.SectionHead>
                          {renderRows(section.listings)}
                        </S.Section>
                      ))}
                  </>
                ) : (
                  <S.Empty>{renderEmpty()}</S.Empty>
                )}
              </S.List>
              {renderOrderBar()}
            </fieldset>
          </form>
        )}
      </S.Sheet>
      <S.Stack>
        {canPlay && (
          <ListingPrompt
            buttonRef={prompt}
            leader={leader}
            onCreate={() => handleCreate()}
            onWeapon={() => setCreating('weapon')}
          />
        )}
        <S.Card aria-labelledby="market-rules-title">
          <S.Eyebrow>
            <Handshake size={14} /> Fair trade
          </S.Eyebrow>
          <h2 id="market-rules-title">How the market works</h2>
          <S.Notes>
            <li>
              <ItemIcon item="pack" size={22} />
              <span>
                <strong>Personal trades</strong> use your wallet and pack. Your personal listings stay yours if you move
                country.
              </span>
            </li>
            <li>
              <ItemIcon item="treasury" size={22} />
              <span>
                <strong>Country trades</strong> use the treasury, warehouse and food store. Citizens with shared access
                can cancel country goods listings. The leader manages weapons.
              </span>
            </li>
            <li>
              <Lock aria-hidden size={18} />
              <span>
                <strong>Listed goods are committed.</strong> They keep their storage space until they sell or are
                cancelled. A buy order holds its TNB until it is filled.
              </span>
            </li>
            <li>
              <CircleCheck aria-hidden size={18} />
              <span>
                <strong>Orders are all or nothing.</strong> Every line completes together, or none of them does. An
                order is refused when the pack, warehouse or food store that receives the goods has no room for them.
              </span>
            </li>
            <li>
              <Swords aria-hidden size={18} />
              <span>
                <strong>Weapons are sold where they stand.</strong> Only a leader lists one, and only a leader buys one,
                for the country. A listed weapon cannot fire. Its health and ammunition stay with it when sold. Defenses
                are never sold.
              </span>
            </li>
            <li>
              <Globe aria-hidden size={18} />
              <span>
                <strong>Opening-market</strong> sales, like land and speed-up payments, go to the game rewards fund when
                the tournament ends.
              </span>
            </li>
          </S.Notes>
        </S.Card>
      </S.Stack>
      {canPlay && creating === 'goods' && (
        <CreateListing
          {...props}
          account={account}
          kind={kind}
          onAccount={setAccount}
          onClose={() => setCreating(null)}
          onKind={setKind}
          returnTo={() => prompt.current}
        />
      )}
      {canPlay && leader && creating === 'weapon' && (
        <WeaponListing {...props} onClose={() => setCreating(null)} returnTo={() => prompt.current} />
      )}
      {purchase && tribe && leader && canPlay && (
        <WeaponPurchase
          act={act}
          busy={busy}
          go={go}
          input={purchase.input}
          key={purchase.listing.id}
          listing={purchase.listing}
          now={now}
          onClose={() => setPurchase(null)}
          returnTo={() => sheet.current}
          state={state}
          tribe={tribe}
        />
      )}
    </S.Grid>
  );
};

export default Market;
