import {useEffect, useMemo, useState} from 'react';

import {getTradePriceHistory} from 'api/tradePriceHistory';
import Skeleton from 'components/Skeleton';
import {DEFAULT_CURRENCY_TICKER} from 'constants/general';
import {SFC, TradePriceHistory} from 'types';
import {formatAmount} from 'utils/currencies';
import {getTimeAgo, longDate} from 'utils/dates';

import HistoryChart, {CHART_HEIGHT} from '../HistoryChart';
import {getHistoryPoints} from '../utils';

import * as S from './Styles';

export interface PriceHistoryProps {
  assetPairId: number;
  // Changes when the currency was traded while the page is open, which the history then picks up
  refreshKey?: string | null;
  ticker: string;
}

const formatPrice = (price: number) => `${price.toLocaleString()} ${DEFAULT_CURRENCY_TICKER}`;

const PriceHistory: SFC<PriceHistoryProps> = ({assetPairId, className, refreshKey, ticker}) => {
  const [hasFailed, setHasFailed] = useState(false);
  const [history, setHistory] = useState<TradePriceHistory | null>(null);
  const points = useMemo(
    () => getHistoryPoints((history?.points || []).map(({date, price}) => ({date, value: price}))),
    [history],
  );

  useEffect(() => {
    let isCurrent = true;

    (async () => {
      try {
        const data = await getTradePriceHistory(assetPairId);
        if (!isCurrent) return;

        setHasFailed(false);
        setHistory(data);
      } catch (error) {
        // The history is one part of the page, so its failure stays inside its own panel
        if (isCurrent) setHasFailed(true);
      }
    })();

    return () => {
      isCurrent = false;
    };
  }, [assetPairId, refreshKey]);

  const renderBody = () => {
    if (!history) {
      if (hasFailed) return <S.Message role="alert">The price history could not be loaded.</S.Message>;

      return (
        <S.Loading aria-busy="true" aria-label="Loading the price history">
          <Skeleton borderRadius={12} height={CHART_HEIGHT} width="100%" />
        </S.Loading>
      );
    }

    if (!history.trade_count || history.high === null || history.low === null) {
      return (
        <S.Message>
          <S.MessageTitle>{ticker} has not been traded yet</S.MessageTitle>
          The first trade sets its price.
        </S.Message>
      );
    }

    // The highest and the lowest price are those of single trades. A long history is drawn from the price each stretch
    // of time ended on, so a trade in between can lie outside of what the chart shows
    return (
      <>
        <HistoryChart
          description={`Price of ${ticker} in ${DEFAULT_CURRENCY_TICKER} since its first trade, ${formatPrice(
            points[points.length - 1].value,
          )} now, with trades between ${formatPrice(history.low)} and ${formatPrice(history.high)}`}
          formatValue={formatPrice}
          points={points}
        />
        <S.Stats>
          <S.Stat>
            <S.StatLabel>Highest trade</S.StatLabel>
            <S.StatValue>{formatPrice(history.high)}</S.StatValue>
          </S.Stat>
          <S.Stat>
            <S.StatLabel>Lowest trade</S.StatLabel>
            <S.StatValue>{formatPrice(history.low)}</S.StatValue>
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
      </>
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

  return (
    <S.Container aria-labelledby="price-history-title" className={className}>
      <S.Header>
        <S.Heading>
          <S.Title id="price-history-title">Price history</S.Title>
          <S.Caption>{renderCaption()}</S.Caption>
        </S.Heading>
      </S.Header>
      {renderBody()}
    </S.Container>
  );
};

export default PriceHistory;
