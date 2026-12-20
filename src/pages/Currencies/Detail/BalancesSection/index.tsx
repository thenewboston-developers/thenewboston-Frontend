import {useEffect, useRef, useState} from 'react';

import {getCurrencyBalances} from 'api/currencyBalances';
import rank1Image from 'assets/badges/rank1.png';
import rank2Image from 'assets/badges/rank2.png';
import rank3Image from 'assets/badges/rank3.png';
import Loader from 'components/Loader';
import UserLabel from 'components/UserLabel';
import {useIsMobile} from 'hooks';
import {Currency, CurrencyBalance, PaginatedResponse, SFC} from 'types';
import {displayErrorToast} from 'utils/toasts';

import {getTopHoldersShare} from '../utils';

import * as S from './Styles';

export interface BalancesSectionProps {
  currency: Currency;
  // Changes when the holders may have changed: the list is then read again, and stays on display meanwhile
  refreshTrigger: number | string;
  // The member who is looking, whose own row is pointed out
  selfId: number | null;
}

// Keeps the rows of the compact table short and leaves more of the fixed width to the username
const MOBILE_AVATAR_SIZE = '32px';
const PAGE_SIZE = 20;
const TOP_HOLDERS_COUNT = 5;

const formatPercentage = (percentage: number) => `${percentage.toFixed(2)}%`;

const BalancesSection: SFC<BalancesSectionProps> = ({className, currency, refreshTrigger, selfId}) => {
  const [balancesData, setBalancesData] = useState<PaginatedResponse<CurrencyBalance> | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const isMobile = useIsMobile();
  const loadedPageRef = useRef<string | null>(null);
  // External currencies are minted on their own network, so there is no supply here to hold a share of
  const showShare = !currency.domain;

  useEffect(() => {
    const page = `${currency.id}:${currentPage}`;
    // A page that is on display already is replaced when its new figures arrive. Taking it away for a loader would
    // make the page jump on every trade
    const isRefresh = loadedPageRef.current === page;
    let isCurrent = true;

    (async () => {
      if (!isRefresh) setLoading(true);
      try {
        const data = await getCurrencyBalances({
          currency: currency.id,
          page: currentPage,
          page_size: PAGE_SIZE,
        });
        if (!isCurrent) return;
        loadedPageRef.current = page;
        setBalancesData(data);
      } catch (error) {
        if (isCurrent && !isRefresh) displayErrorToast('Error loading balances');
      } finally {
        if (isCurrent) setLoading(false);
      }
    })();

    return () => {
      isCurrent = false;
    };
  }, [currency.id, currentPage, refreshTrigger]);

  // The largest holders have a color of their own in the bar above the table, which their rows repeat. Everybody
  // else shares one
  const getStep = (currencyBalance: CurrencyBalance): number | null => {
    if (currentPage !== 1 || !balancesData) return null;

    const index = balancesData.results.indexOf(currencyBalance);
    return index >= 0 && index < TOP_HOLDERS_COUNT ? index : null;
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const renderBalancesList = () => {
    if (loading) {
      return (
        <S.LoaderPanel>
          <Loader />
        </S.LoaderPanel>
      );
    }

    if (!balancesData || balancesData.results.length === 0) {
      return (
        <S.EmptyState>
          <S.EmptyText>Nobody holds {currency.ticker} yet</S.EmptyText>
          <S.EmptySubtext>Everyone with coins in their wallet shows up here.</S.EmptySubtext>
        </S.EmptyState>
      );
    }

    return (
      <>
        {renderSummary()}
        <S.TableWrapper>
          <S.Table>
            <S.TableHeader>
              <S.TableRow>
                <S.TableHead>Rank</S.TableHead>
                <S.TableHead>Holder</S.TableHead>
                <S.TableHead>Balance</S.TableHead>
                {showShare && <S.TableHead>Share</S.TableHead>}
              </S.TableRow>
            </S.TableHeader>
            <S.TableBody>
              {balancesData.results.map((currencyBalance) => {
                const isSelf = currencyBalance.owner.id === selfId;
                const percentage = formatPercentage(currencyBalance.percentage);

                return (
                  <S.TableRow $isSelf={isSelf} key={currencyBalance.owner.id}>
                    <S.TableData>
                      {currencyBalance.rank === 1 && <S.RankBadge alt="Rank 1" src={rank1Image} />}
                      {currencyBalance.rank === 2 && <S.RankBadge alt="Rank 2" src={rank2Image} />}
                      {currencyBalance.rank === 3 && <S.RankBadge alt="Rank 3" src={rank3Image} />}
                      {currencyBalance.rank > 3 && <S.Rank>#{currencyBalance.rank}</S.Rank>}
                    </S.TableData>
                    <S.TableData>
                      <S.Holder>
                        <UserLabel
                          avatar={currencyBalance.owner.avatar}
                          avatarSize={isMobile ? MOBILE_AVATAR_SIZE : undefined}
                          description=""
                          id={currencyBalance.owner.id}
                          username={currencyBalance.owner.username}
                        />
                        {isSelf && <S.SelfChip>You</S.SelfChip>}
                      </S.Holder>
                    </S.TableData>
                    <S.TableData>
                      <S.Balance>{currencyBalance.balance.toLocaleString()}</S.Balance>
                      {showShare && <S.StackedPercentage>{percentage}</S.StackedPercentage>}
                    </S.TableData>
                    {showShare && (
                      <S.TableData>
                        <S.Share>
                          {currencyBalance.percentage > 0 && (
                            <S.ShareTrack aria-hidden="true">
                              <S.ShareFill
                                $step={getStep(currencyBalance)}
                                style={{width: `${Math.min(currencyBalance.percentage, 100)}%`}}
                              />
                            </S.ShareTrack>
                          )}
                          <S.Percentage>{percentage}</S.Percentage>
                        </S.Share>
                      </S.TableData>
                    )}
                  </S.TableRow>
                );
              })}
            </S.TableBody>
          </S.Table>
        </S.TableWrapper>
        {balancesData.count > PAGE_SIZE && (
          <S.Pagination
            currentPage={currentPage}
            onPageChange={handlePageChange}
            totalPages={Math.ceil(balancesData.count / PAGE_SIZE)}
          />
        )}
      </>
    );
  };

  // How concentrated the currency is, in a sentence. It needs the largest holders, which the first page starts with,
  // and a supply to hold a share of, which an external currency does not have here
  const renderSummary = () => {
    if (!balancesData || currentPage !== 1 || balancesData.count < 2) return null;

    const [largest] = balancesData.results;
    if (!largest || largest.percentage <= 0) return null;

    const topCount = Math.min(TOP_HOLDERS_COUNT, balancesData.count);
    const topHolders = balancesData.results.slice(0, topCount).filter(({percentage}) => percentage > 0);
    const topPercentage = getTopHoldersShare(balancesData.results, topCount);
    const topShare = formatPercentage(topPercentage);
    // What the holders further down the list have between them
    const rest = balancesData.count > topCount ? Math.max(100 - topPercentage, 0) : 0;
    const parts = [
      ...topHolders.map(({owner, percentage}) => `${owner.username} ${formatPercentage(percentage)}`),
      ...(rest > 0 ? [`everyone else ${formatPercentage(rest)}`] : []),
    ];

    return (
      <S.Summary>
        <S.Distribution aria-label={`Who holds the supply of ${currency.ticker}: ${parts.join(', ')}`} role="img">
          {topHolders.map(({balance, owner, percentage}, index) => (
            <S.Segment
              $step={index}
              key={owner.id}
              style={{flexGrow: percentage}}
              title={`${owner.username}: ${balance.toLocaleString()} ${currency.ticker} (${formatPercentage(
                percentage,
              )})`}
            />
          ))}
          {rest > 0 && (
            <S.Segment
              $step={null}
              style={{flexGrow: rest}}
              title={`Everyone else: ${formatPercentage(rest)} of the supply`}
            />
          )}
        </S.Distribution>
        <S.SummaryText>
          The largest holder has <strong>{formatPercentage(largest.percentage)}</strong> of the supply
          {topCount > 1 && (
            <>
              , the {topCount === balancesData.count ? `${topCount} holders` : `top ${topCount}`} hold{' '}
              <strong>{topShare}</strong> between them
            </>
          )}
          .
        </S.SummaryText>
      </S.Summary>
    );
  };

  return <S.Container className={className}>{renderBalancesList()}</S.Container>;
};

export default BalancesSection;
