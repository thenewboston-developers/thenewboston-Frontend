import {useEffect, useMemo, useState} from 'react';

import {getMintChartData} from 'api/mintChartData';
import {getMints} from 'api/mints';
import Loader from 'components/Loader';
import {Currency, Mint, MintDataPoint, PaginatedResponse, SFC} from 'types';
import {longDate} from 'utils/dates';
import {displayErrorToast} from 'utils/toasts';

import HistoryChart from '../HistoryChart';
import {getHistoryPoints} from '../utils';

import * as S from './Styles';

export interface SupplySectionProps {
  currency: Currency;
  isOwner: boolean;
  onMintClick(): void;
  // Changes when coins were minted, which makes the section read its figures again
  refreshTrigger: number;
}

const PAGE_SIZE = 20;

/**
 * Where the coins of the currency came from: how the supply grew over time, and every mint that made it grow.
 */
const SupplySection: SFC<SupplySectionProps> = ({className, currency, isOwner, onMintClick, refreshTrigger}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [dataPoints, setDataPoints] = useState<MintDataPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [mintsData, setMintsData] = useState<PaginatedResponse<Mint> | null>(null);
  const points = useMemo(
    () =>
      getHistoryPoints(dataPoints.map(({cumulative_total, timestamp}) => ({date: timestamp, value: cumulative_total}))),
    [dataPoints],
  );

  // New coins show up on the first page
  useEffect(() => {
    setCurrentPage(1);
  }, [refreshTrigger]);

  useEffect(() => {
    let isCurrent = true;

    (async () => {
      try {
        const [chartData, mints] = await Promise.all([
          getMintChartData({currency: currency.id}),
          getMints({currency: currency.id, page: currentPage, page_size: PAGE_SIZE}),
        ]);
        if (!isCurrent) return;

        setDataPoints(chartData.data_points);
        setMintsData(mints);
      } catch (error) {
        if (isCurrent) displayErrorToast('Error loading the supply');
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    })();

    return () => {
      isCurrent = false;
    };
  }, [currency.id, currentPage, refreshTrigger]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const renderEmptyState = () => {
    if (currency.domain) {
      return (
        <S.EmptyState>
          <S.EmptyText>External currency</S.EmptyText>
          <S.EmptySubtext>Minting is managed by {currency.domain}</S.EmptySubtext>
        </S.EmptyState>
      );
    }

    return (
      <S.EmptyState>
        <S.EmptyText>No coins have been minted yet</S.EmptyText>
        <S.EmptySubtext>
          {isOwner
            ? 'Mint the first coins to bring your currency to life.'
            : 'The owner has not minted any coins so far.'}
        </S.EmptySubtext>
        {isOwner && (
          <S.EmptyAction onClick={onMintClick} type="button">
            Mint coins
          </S.EmptyAction>
        )}
      </S.EmptyState>
    );
  };

  if (!mintsData) {
    if (!isLoading) return <S.Container className={className}>{renderEmptyState()}</S.Container>;

    return (
      <S.Container className={className}>
        <S.LoaderPanel>
          <Loader />
        </S.LoaderPanel>
      </S.Container>
    );
  }

  if (!mintsData.results.length) return <S.Container className={className}>{renderEmptyState()}</S.Container>;

  const total = points.length ? points[points.length - 1].value : 0;

  return (
    <S.Container className={className}>
      {points.length > 0 && (
        <S.ChartPanel aria-labelledby="supply-history-title">
          <S.ChartHeader>
            <S.ChartTitle id="supply-history-title">Supply over time</S.ChartTitle>
            <S.ChartCaption>
              {total.toLocaleString()} {currency.ticker} minted in {mintsData.count.toLocaleString()}{' '}
              {mintsData.count === 1 ? 'mint' : 'mints'}
            </S.ChartCaption>
          </S.ChartHeader>
          <HistoryChart
            description={`Supply of ${currency.ticker} over time, ${total.toLocaleString()} coins after ${
              mintsData.count
            } ${mintsData.count === 1 ? 'mint' : 'mints'}`}
            formatValue={(value) => `${value.toLocaleString()} ${currency.ticker}`}
            points={points}
          />
        </S.ChartPanel>
      )}
      <S.TableWrapper>
        <S.Table>
          <S.TableHeader>
            <S.TableRow>
              <S.TableHead>Amount</S.TableHead>
              <S.TableHead>Date</S.TableHead>
            </S.TableRow>
          </S.TableHeader>
          <S.TableBody>
            {mintsData.results.map((mint) => (
              <S.TableRow key={mint.id}>
                <S.TableData>
                  <S.Amount>{mint.amount.toLocaleString()}</S.Amount>
                </S.TableData>
                <S.TableData>
                  <S.Date>{longDate(mint.created_date)}</S.Date>
                </S.TableData>
              </S.TableRow>
            ))}
          </S.TableBody>
        </S.Table>
      </S.TableWrapper>
      {mintsData.count > PAGE_SIZE && (
        <S.Pagination
          currentPage={currentPage}
          onPageChange={handlePageChange}
          totalPages={Math.ceil(mintsData.count / PAGE_SIZE)}
        />
      )}
    </S.Container>
  );
};

export default SupplySection;
