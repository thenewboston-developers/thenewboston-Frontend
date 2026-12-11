// The market's price list: what every good last sold for, how far its price has moved over the stretch the player
// picks, and the units that changed hands. A good opens into its chart, with what it is offered and asked for now.

import {useEffect} from 'react';
import {ChevronDown, LoaderCircle, Minus, TrendingDown, TrendingUp} from 'lucide-react';

import {TribesPriceBoard, TribesPriceItem, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, date, label, plural} from '../common';
import EmptyState from '../components/EmptyState';

import PriceChart, {Sparkline} from './PriceChart';
import * as S from './PriceStyles';
import {
  bestOffer,
  bestRequest,
  changeLabel,
  changeText,
  percent,
  percentText,
  PriceSort,
  PriceWindow,
  priceWindow,
  pulse,
  Range,
  RANGES,
  rangesFor,
  Trend,
  trendOf,
} from './pricing';
import {Prices as PriceFeed} from './usePrices';

const ARROWS = {down: TrendingDown, flat: Minus, up: TrendingUp};

interface ChangeProps {
  change: number;
  reference: number;
  // The move in TNB as well as in percent
  whole?: boolean;
}

// How far a price moved: an arrow, and the move in percent. The arrow and the words carry it, not the color alone.
export const Change = ({change, reference, whole}: ChangeProps) => {
  const trend: Trend = trendOf(change);
  const Arrow = ARROWS[trend];
  return (
    <S.Change $trend={trend}>
      <Arrow aria-hidden size={14} />
      <S.Hidden>{changeLabel(change, reference)}</S.Hidden>
      <span aria-hidden="true">
        {whole && change ? `${changeText(change)} (${percentText(percent(change, reference))})` : null}
        {whole && !change ? 'No change' : null}
        {!whole && percentText(percent(change, reference))}
      </span>
    </S.Change>
  );
};

interface RangeSwitchProps {
  name: string;
  onRange: (range: Range) => void;
  range: Range;
  ranges: typeof RANGES;
}

const RangeSwitch = ({name, onRange, range, ranges}: RangeSwitchProps) => (
  <S.Ranges aria-label="Price change over" role="radiogroup">
    {ranges.map(({id, short, text}) => (
      <S.Segment key={id}>
        <input
          aria-label={text}
          checked={range === id}
          name={name}
          onChange={() => onRange(id)}
          type="radio"
          value={id}
        />
        <span>{short}</span>
      </S.Segment>
    ))}
  </S.Ranges>
);

interface PriceListProps {
  // The goods to list, already narrowed by the search and the category
  items: string[];
  // Whether the search or a category is hiding goods
  filtering: boolean;
  onClearFilters: () => void;
  onOpen: (item: string | null) => void;
  onRange: (range: Range) => void;
  // Leaves for the listings of one good: what is for sale, or what is wanted
  onShow: (item: string, view: 'sale' | 'wanted') => void;
  // The good whose chart is open
  open: string | null;
  prices: PriceFeed;
  range: Range;
  sort: PriceSort;
  state: TribesState;
}

interface Row {
  entry?: TribesPriceItem;
  item: string;
  stretch?: PriceWindow;
}

// What a good is offered and asked for right now, in the line under its name
const quoteText = (offer: number | null, request: number | null) => {
  if (offer === null && request === null) return 'No open listings';
  if (request === null) return `Offered at ${count(offer)} TNB`;
  if (offer === null) return `Wanted at ${count(request)} TNB`;
  return `Offered at ${count(offer)} · wanted at ${count(request)} TNB`;
};

// When a good last changed hands, without the year: a tournament lasts a week
const tradeTime = (value: string) =>
  new Date(value).toLocaleString([], {day: 'numeric', hour: 'numeric', minute: '2-digit', month: 'short'});

const order = (rows: Row[], sort: PriceSort) => {
  const moved = (row: Row) => (row.stretch ? percent(row.stretch.change, row.stretch.reference) : 0);
  // A good that never traded has nothing to be ranked by, so it follows the ones that did
  const traded = (row: Row) => (row.entry ? 0 : 1);
  return [...rows].sort((a, b) => {
    let result = 0;
    if (sort === 'rise') result = traded(a) - traded(b) || moved(b) - moved(a);
    if (sort === 'fall') result = traded(a) - traded(b) || moved(a) - moved(b);
    if (sort === 'traded') result = (b.stretch?.quantity ?? -1) - (a.stretch?.quantity ?? -1);
    if (sort === 'price') result = (b.entry?.last ?? -1) - (a.entry?.last ?? -1);
    return result || rows.indexOf(a) - rows.indexOf(b);
  });
};

const PriceList = ({
  filtering,
  items,
  onClearFilters,
  onOpen,
  onRange,
  onShow,
  open,
  prices,
  range,
  sort,
  state,
}: PriceListProps) => {
  const {board, failed, onRetry} = prices;
  const loaded = !!board;
  const startsAt = state.tournament.starts_at;

  // A good that opens brings its chart into view: it may have been picked on the tape, far from its row
  useEffect(() => {
    if (!open || !loaded) return;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    document
      .getElementById(`market-price-${open}`)
      ?.scrollIntoView?.({behavior: calm ? 'auto' : 'smooth', block: 'nearest'});
  }, [loaded, open]);

  const renderDetail = (row: Row, live: TribesPriceBoard, ranges: typeof RANGES, shown: Range) => {
    const name = label(row.item).toLowerCase();
    const offer = bestOffer(state.listings, row.item);
    const request = bestRequest(state.listings, row.item);
    const over = RANGES.find((entry) => entry.id === shown)!.text;
    return (
      <S.Detail aria-label={`${label(row.item)} prices`} id={`market-price-${row.item}`} role="region">
        {row.entry && row.stretch ? (
          <>
            <S.DetailHead>
              <div>
                <S.Last>
                  {count(row.entry.last)} <small>TNB</small>
                </S.Last>
                <S.Moved>
                  <Change change={row.stretch.change} reference={row.stretch.reference} whole />
                  <span>over {over}</span>
                </S.Moved>
              </div>
              {ranges.length > 1 && (
                <RangeSwitch name={`market-range-${row.item}`} onRange={onRange} range={shown} ranges={ranges} />
              )}
            </S.DetailHead>
            <PriceChart interval={live.interval} name={label(row.item)} over={over} stretch={row.stretch} />
            <S.Stats>
              <div>
                <dt>Opened at</dt>
                <dd>{count(row.stretch.reference)} TNB</dd>
              </div>
              <div>
                <dt>High</dt>
                <dd>{row.stretch.high === null ? '—' : `${count(row.stretch.high)} TNB`}</dd>
              </div>
              <div>
                <dt>Low</dt>
                <dd>{row.stretch.low === null ? '—' : `${count(row.stretch.low)} TNB`}</dd>
              </div>
              <div>
                <dt>Traded</dt>
                <dd>{count(row.stretch.quantity)}</dd>
              </div>
              <div>
                <dt>TNB moved</dt>
                <dd>{count(row.stretch.volume)}</dd>
              </div>
              <div>
                <dt>Last trade</dt>
                <dd>
                  <time dateTime={row.entry.last_at} title={date(row.entry.last_at)}>
                    {tradeTime(row.entry.last_at)}
                  </time>
                </dd>
              </div>
            </S.Stats>
          </>
        ) : (
          <S.Quiet>No one has traded {name} yet. Its price shows here after the first trade.</S.Quiet>
        )}
        <S.Quotes>
          <S.QuoteLine>
            <span>
              Cheapest offer
              <strong>{offer.price === null ? 'None for sale' : `${count(offer.price)} TNB`}</strong>
            </span>
            {offer.listings > 0 && (
              <S.Button $secondary $size="small" onClick={() => onShow(row.item, 'sale')} type="button">
                See {plural(offer.listings, 'offer')}
              </S.Button>
            )}
          </S.QuoteLine>
          <S.QuoteLine>
            <span>
              Best buy order
              <strong>{request.price === null ? 'No one is asking' : `${count(request.price)} TNB`}</strong>
            </span>
            {request.listings > 0 && (
              <S.Button $secondary $size="small" onClick={() => onShow(row.item, 'wanted')} type="button">
                See {plural(request.listings, 'buy order')}
              </S.Button>
            )}
          </S.QuoteLine>
        </S.Quotes>
      </S.Detail>
    );
  };

  const renderPulse = (live: TribesPriceBoard) => {
    const day = pulse(live);
    return (
      <S.Pulse aria-label="The market in the past 24 hours">
        <div>
          <dt>TNB moved · 24h</dt>
          <dd>{count(day.volume)}</dd>
        </div>
        <div>
          <dt>Trades · 24h</dt>
          <dd>{count(day.trades)}</dd>
        </div>
        <div>
          <dt>Top riser · 24h</dt>
          <dd>
            {day.riser ? (
              <>
                <ItemIcon item={day.riser.item} size={18} />
                <span>{label(day.riser.item)}</span>
                <Change change={day.riser.change} reference={day.riser.reference} />
              </>
            ) : (
              <S.Quiet>None</S.Quiet>
            )}
          </dd>
        </div>
        <div>
          <dt>Top faller · 24h</dt>
          <dd>
            {day.faller ? (
              <>
                <ItemIcon item={day.faller.item} size={18} />
                <span>{label(day.faller.item)}</span>
                <Change change={day.faller.change} reference={day.faller.reference} />
              </>
            ) : (
              <S.Quiet>None</S.Quiet>
            )}
          </dd>
        </div>
      </S.Pulse>
    );
  };

  const renderRow = (row: Row, live: TribesPriceBoard, ranges: typeof RANGES, shown: Range) => {
    const isOpen = open === row.item;
    const offer = bestOffer(state.listings, row.item);
    const request = bestRequest(state.listings, row.item);
    return (
      <S.Good $open={isOpen} key={row.item}>
        <S.GoodButton
          aria-controls={`market-price-${row.item}`}
          aria-expanded={isOpen}
          onClick={() => onOpen(isOpen ? null : row.item)}
          type="button"
        >
          <S.GoodIcon>
            <ItemIcon item={row.item} size={36} />
          </S.GoodIcon>
          <S.GoodName>{label(row.item)}</S.GoodName>
          <S.GoodQuote>{quoteText(offer.price, request.price)}</S.GoodQuote>
          {row.entry && row.stretch ? (
            <>
              <S.GoodLast>{count(row.entry.last)} TNB</S.GoodLast>
              <S.GoodChange>
                <Change change={row.stretch.change} reference={row.stretch.reference} />
              </S.GoodChange>
              <S.GoodTrend>
                <Sparkline stretch={row.stretch} />
              </S.GoodTrend>
              <S.GoodTraded>
                {count(row.stretch.quantity)}
                <em> traded</em>
              </S.GoodTraded>
            </>
          ) : (
            <S.GoodNone>No trades yet</S.GoodNone>
          )}
          <S.GoodChevron $open={isOpen}>
            <ChevronDown aria-hidden size={16} />
          </S.GoodChevron>
        </S.GoodButton>
        {isOpen && renderDetail(row, live, ranges, shown)}
      </S.Good>
    );
  };

  if (failed)
    return (
      <S.List aria-label="Prices">
        <S.LogWait role="alert">
          The prices could not be loaded.
          <S.Button $secondary $size="small" onClick={onRetry} type="button">
            Try again
          </S.Button>
        </S.LogWait>
      </S.List>
    );
  if (!board)
    return (
      <S.List aria-label="Prices">
        <S.LogWait aria-live="polite">
          <S.Busy aria-hidden>
            <LoaderCircle size={16} />
          </S.Busy>
          Loading prices…
        </S.LogWait>
      </S.List>
    );

  const ranges = rangesFor(board, startsAt);
  const shown = ranges.some((entry) => entry.id === range) ? range : 'all';
  const {title} = RANGES.find((entry) => entry.id === shown)!;
  const rows = order(
    items.map((item) => {
      const entry = board.items.find((candidate) => candidate.item === item);
      return {entry, item, stretch: entry ? priceWindow(board, entry, shown, startsAt) : undefined};
    }),
    sort,
  );

  return (
    <S.List aria-label="Prices">
      {renderPulse(board)}
      <S.RangeBar>
        <p>
          <strong>{plural(board.items.length, 'good')}</strong> traded so far. A price is what the good last sold for.
        </p>
        {ranges.length > 1 && <RangeSwitch name="market-range" onRange={onRange} range={shown} ranges={ranges} />}
      </S.RangeBar>
      {rows.length ? (
        <>
          <S.GoodTitles aria-hidden="true">
            <span>Item</span>
            <span>Last</span>
            <span>Change · {title}</span>
            <span>Trend</span>
            <span>Traded</span>
          </S.GoodTitles>
          <S.Rows>{rows.map((row) => renderRow(row, board, ranges, shown))}</S.Rows>
        </>
      ) : (
        <S.Empty>
          <EmptyState scene="stall" title="Nothing matches">
            {filtering ? 'No good matches your search or that category. ' : 'This market has no goods to price. '}
            {filtering && (
              <S.Button $secondary $size="small" onClick={onClearFilters} type="button">
                Show everything
              </S.Button>
            )}
          </EmptyState>
        </S.Empty>
      )}
    </S.List>
  );
};

export default PriceList;
