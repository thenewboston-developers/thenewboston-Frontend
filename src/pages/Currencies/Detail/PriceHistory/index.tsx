import {useEffect, useMemo, useRef, useState} from 'react';
import {mdiTrendingDown, mdiTrendingUp} from '@mdi/js';
import MdiIcon from '@mdi/react';

import {getTradePriceHistory} from 'api/tradePriceHistory';
import Skeleton from 'components/Skeleton';
import {DEFAULT_CURRENCY_TICKER} from 'constants/general';
import {SFC, TradePriceHistory, TradePriceRange} from 'types';
import {formatAmount} from 'utils/currencies';
import {getTimeAgo, longDate} from 'utils/dates';
import {displayErrorToast} from 'utils/toasts';

import HistoryChart, {CHART_HEIGHT} from '../HistoryChart';
import {getPriceChange, getPricePoints, getPriceRangeOptions} from '../utils';

import * as S from './Styles';

export interface PriceHistoryProps {
  assetPairId: number;
  // Changes when the currency was traded while the page is open, which the history then picks up
  refreshKey?: string | null;
  ticker: string;
}

const formatPrice = (price: number) => `${price.toLocaleString()} ${DEFAULT_CURRENCY_TICKER}`;

/**
 * What one coin has sold for over time, for the whole history or for the last day, week or month of it. The stretches
 * on offer are the ones that are shorter than the currency has been traded for.
 */
const PriceHistory: SFC<PriceHistoryProps> = ({assetPairId, className, refreshKey, ticker}) => {
  const [hasFailed, setHasFailed] = useState(false);
  const [history, setHistory] = useState<TradePriceHistory | null>(null);
  const [range, setRange] = useState<TradePriceRange>('all');
  const firstTradeDate = history?.first_trade_date ?? null;
  const points = useMemo(() => (history ? getPricePoints(history) : []), [history]);
  const rangeOptions = useMemo(() => getPriceRangeOptions(firstTradeDate), [firstTradeDate]);
  // The stretch on display, for the request that fails to replace it
  const shownRangeRef = useRef<TradePriceRange | null>(null);
  const activeOption = rangeOptions.find(({value}) => value === history?.range);
  // The history on display is that of another stretch until the one that was chosen arrives
  const isStale = !!history && history.range !== range;

  useEffect(() => {
    let isCurrent = true;

    (async () => {
      try {
        const data = await getTradePriceHistory(assetPairId, range);
        if (!isCurrent) return;

        setHasFailed(false);
        setHistory(data);
        shownRangeRef.current = data.range;
      } catch (error) {
        if (!isCurrent) return;

        // The history is one part of the page, so its failure stays inside its own panel
        setHasFailed(true);

        // A stretch that could not be read leaves the one on display as it is, and chosen
        if (shownRangeRef.current && shownRangeRef.current !== range) {
          setRange(shownRangeRef.current);
          displayErrorToast('The price history could not be loaded');
        }
      }
    })();

    return () => {
      isCurrent = false;
    };
  }, [assetPairId, range, refreshKey]);

  const renderBody = () => {
    if (!history) {
      if (hasFailed) return <S.Message role="alert">The price history could not be loaded.</S.Message>;

      return (
        <S.Loading aria-busy="true" aria-label="Loading the price history">
          <Skeleton borderRadius={12} height={CHART_HEIGHT} width="100%" />
        </S.Loading>
      );
    }

    if (!history.last_trade_date) {
      return (
        <S.Message>
          <S.MessageTitle>{ticker} has not been traded yet</S.MessageTitle>
          The first trade sets its price.
        </S.Message>
      );
    }

    // One trade is a price, not a history: a chart of it would be a flat line across a few minutes
    if (history.range === 'all' && history.trade_count === 1 && history.high !== null) {
      return (
        <S.Message>
          <S.MessageTitle>One trade so far</S.MessageTitle>
          {history.volume.toLocaleString()} {ticker} changed hands at {formatPrice(history.high)} each. The next trade
          starts the chart.
        </S.Message>
      );
    }

    if (!points.length) return <S.Message>No trades {activeOption?.name || 'in this time'}.</S.Message>;

    const price = points[points.length - 1].value;
    const stretch = activeOption?.name || 'since the first trade';
    const bounds =
      history.high !== null && history.low !== null
        ? `, with trades between ${formatPrice(history.low)} and ${formatPrice(history.high)}`
        : ', without a trade';

    // The highest and the lowest price are those of single trades. A long history is drawn from the price each stretch
    // of time ended on, so a trade in between can lie outside of what the chart shows
    return (
      <S.Body $isStale={isStale} aria-busy={isStale}>
        <S.PriceLine>
          <S.Price>
            {price.toLocaleString()} <S.PriceUnit>{DEFAULT_CURRENCY_TICKER}</S.PriceUnit>
          </S.Price>
          {renderChange(points[0].value, price, stretch)}
        </S.PriceLine>
        <HistoryChart
          description={`Price of ${ticker} in ${DEFAULT_CURRENCY_TICKER} ${stretch}, ${formatPrice(price)} now${bounds}`}
          formatValue={formatPrice}
          points={points}
        />
        <S.Stats>
          <S.Stat>
            <S.StatLabel>Highest trade</S.StatLabel>
            <S.StatValue>{history.high === null ? '—' : formatPrice(history.high)}</S.StatValue>
          </S.Stat>
          <S.Stat>
            <S.StatLabel>Lowest trade</S.StatLabel>
            <S.StatValue>{history.low === null ? '—' : formatPrice(history.low)}</S.StatValue>
          </S.Stat>
          <S.Stat>
            <S.StatLabel>Trades</S.StatLabel>
            <S.StatValue>{history.trade_count.toLocaleString()}</S.StatValue>
          </S.Stat>
          <S.Stat>
            <S.StatLabel>Coins traded</S.StatLabel>
            <S.StatValue title={`${history.volume.toLocaleString()} ${ticker}`}>
              {formatAmount(history.volume)}
            </S.StatValue>
          </S.Stat>
        </S.Stats>
      </S.Body>
    );
  };

  const renderCaption = () => {
    if (!history) return 'What one coin has sold for over time';
    if (!history.last_trade_date) return 'No trades yet';

    return (
      <span title={longDate(history.last_trade_date)}>
        Last traded {getTimeAgo(history.last_trade_date).toLowerCase()}
      </span>
    );
  };

  // Always there, so the chart keeps its place whatever the price did
  const renderChange = (from: number, to: number, stretch: string) => {
    const change = getPriceChange(from, to);

    if (!change) return <S.Change $tone="none">Unchanged {stretch}</S.Change>;

    const amount = formatPrice(Math.abs(change.amount));

    return (
      <S.Change $tone={change.isUp ? 'up' : 'down'}>
        <MdiIcon aria-hidden="true" path={change.isUp ? mdiTrendingUp : mdiTrendingDown} size="16px" />
        <span>
          {change.isUp ? 'Up' : 'Down'} {amount}
          {change.percent ? ` (${change.percent})` : ''} <S.ChangeStretch>{stretch}</S.ChangeStretch>
        </span>
      </S.Change>
    );
  };

  return (
    <S.Container aria-labelledby="price-history-title" className={className}>
      <S.Header>
        <S.Heading>
          <S.Title id="price-history-title">Price history</S.Title>
          <S.Caption>{renderCaption()}</S.Caption>
        </S.Heading>
        {rangeOptions.length > 0 && (
          <S.Ranges aria-label="Time shown" role="group">
            {rangeOptions.map(({label, name, value}) => (
              <S.Range
                $active={range === value}
                aria-pressed={range === value}
                key={value}
                onClick={() => setRange(value)}
                title={`The price ${name}`}
                type="button"
              >
                {label}
              </S.Range>
            ))}
          </S.Ranges>
        )}
      </S.Header>
      {renderBody()}
    </S.Container>
  );
};

export default PriceHistory;
