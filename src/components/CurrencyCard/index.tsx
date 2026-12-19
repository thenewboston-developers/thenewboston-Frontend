import {ReactNode} from 'react';
import {mdiArrowRight, mdiWalletOutline, mdiWeb} from '@mdi/js';
import MdiIcon from '@mdi/react';

import UserLabel from 'components/UserLabel';
import {DEFAULT_CURRENCY_TICKER} from 'constants/general';
import {CurrencyListing, SFC} from 'types';
import {formatAmount, isNewCurrency} from 'utils/currencies';
import {longDate} from 'utils/dates';

import * as S from './Styles';

export interface CurrencyCardBadge {
  label: string;
  title?: string;
  tone: S.BadgeTone;
}

// One of the three figures of the card
export interface CurrencyCardStat {
  // Nothing to show: the value (a dash, for example) is toned down
  isEmpty?: boolean;
  label: string;
  // What the pointer says about the value
  title?: string;
  // Small print after the value, as in "50 TNB"
  unit?: string;
  value: ReactNode;
}

export interface CurrencyCardProps {
  // Replaces the badge next to the ticker (base currency, external network, new)
  badge?: CurrencyCardBadge;
  currency: CurrencyListing;
  // Replaces the day the currency was created, at the bottom of the card
  footnote?: ReactNode;
  // Leaves out what the member holds of the currency, where the card already says it
  hideHolding?: boolean;
  // Handed to the page of the currency
  linkState?: unknown;
  // Replace the price, the holders and the supply
  stats?: CurrencyCardStat[];
}

const EMPTY_VALUE = '—';

// The figures of the currency itself: what one coin costs, who holds it and how much of it exists
export const getCurrencyStats = (currency: CurrencyListing): CurrencyCardStat[] => {
  const {domain, holder_count, price, ticker, total_minted} = currency;

  const priceStat: CurrencyCardStat =
    price === null
      ? {isEmpty: true, label: 'Price', title: 'Not traded yet', value: EMPTY_VALUE}
      : {
          label: 'Price',
          title: `${price.toLocaleString()} ${DEFAULT_CURRENCY_TICKER} at the last trade`,
          unit: DEFAULT_CURRENCY_TICKER,
          value: formatAmount(price),
        };

  // External currencies are minted on their own network, so their supply here would always read as zero
  const supplyStat: CurrencyCardStat = domain
    ? {isEmpty: true, label: 'Supply', title: `Minted on ${domain}`, value: EMPTY_VALUE}
    : {label: 'Supply', title: `${total_minted.toLocaleString()} ${ticker} minted`, value: formatAmount(total_minted)};

  return [priceStat, {label: 'Holders', value: holder_count.toLocaleString()}, supplyStat];
};

// A currency at a glance. The currencies page shows the figures of the currency, a profile what its member holds of
// it: the look is the same, the three figures, the badge and the line at the bottom can be replaced
const CurrencyCard: SFC<CurrencyCardProps> = ({
  badge,
  className,
  currency,
  footnote,
  hideHolding,
  linkState,
  stats,
}) => {
  const {asset_pair_id, best_ask, best_bid, created_date, description, domain, logo, owner, ticker} = currency;
  // Coins that wait in an open order have left the wallet, but they are still the member's
  const holding = (currency.user_balance || 0) + (currency.user_reserved || 0);

  const renderBadge = () => {
    if (badge) {
      return (
        <S.Badge $tone={badge.tone} title={badge.title}>
          {badge.label}
        </S.Badge>
      );
    }

    if (ticker === DEFAULT_CURRENCY_TICKER) return <S.Badge $tone="blue">Base currency</S.Badge>;

    if (domain) {
      return (
        <S.Badge $tone="gray" title={`Issued by ${domain}`}>
          <MdiIcon aria-hidden="true" path={mdiWeb} size="12px" />
          <S.BadgeText>{domain}</S.BadgeText>
        </S.Badge>
      );
    }

    if (isNewCurrency(created_date)) return <S.Badge $tone="green">New</S.Badge>;

    return null;
  };

  const renderFootnote = () => {
    if (footnote !== undefined) return <S.Footnote>{footnote}</S.Footnote>;

    // What the market says right now tells more than a birthday
    if (best_ask !== null && best_ask !== undefined) {
      return (
        <S.Footnote>
          For sale from {best_ask.toLocaleString()} {DEFAULT_CURRENCY_TICKER}
        </S.Footnote>
      );
    }

    if (best_bid !== null && best_bid !== undefined) {
      return (
        <S.Footnote>
          Buyers offer {best_bid.toLocaleString()} {DEFAULT_CURRENCY_TICKER}
        </S.Footnote>
      );
    }

    return (
      <S.Footnote title={longDate(created_date)}>
        Created {new Date(created_date).toLocaleDateString(undefined, {dateStyle: 'medium'})}
      </S.Footnote>
    );
  };

  const renderHolding = () => {
    if (hideHolding || !holding) return null;

    const label = `You hold ${holding.toLocaleString()} ${ticker}`;

    return (
      <S.Holding aria-label={label} title={label}>
        <MdiIcon aria-hidden="true" path={mdiWalletOutline} size="14px" />
        {formatAmount(holding)}
      </S.Holding>
    );
  };

  const renderStats = () => {
    return (stats || getCurrencyStats(currency)).map(({isEmpty, label, title, unit, value}) => (
      <S.Stat key={label}>
        <S.StatLabel>{label}</S.StatLabel>
        <S.StatValue $isEmpty={isEmpty} title={title}>
          {value}
          {unit ? (
            <>
              {' '}
              <S.StatUnit>{unit}</S.StatUnit>
            </>
          ) : null}
        </S.StatValue>
      </S.Stat>
    ));
  };

  return (
    <S.Container className={className}>
      <S.GlowClip aria-hidden="true">
        <S.Glow style={{backgroundImage: `url("${logo}")`}} />
      </S.GlowClip>
      <S.Header>
        <S.CurrencyLogo logo={logo} width="48px" />
        <S.Identity>
          <S.TitleRow>
            <S.TickerLink aria-label={`${ticker} currency details`} state={linkState} to={`/currencies/${currency.id}`}>
              {ticker}
            </S.TickerLink>
            {renderBadge()}
          </S.TitleRow>
          <S.Owner>
            <S.OwnerPrefix>by</S.OwnerPrefix>
            <UserLabel avatar={owner.avatar} avatarSize="18px" description="" id={owner.id} username={owner.username} />
          </S.Owner>
        </S.Identity>
        {renderHolding()}
      </S.Header>
      <S.Description $isEmpty={!description}>{description || 'No description yet.'}</S.Description>
      <S.Stats>{renderStats()}</S.Stats>
      <S.Footer>
        {renderFootnote()}
        {asset_pair_id !== null && (
          <S.TradeLink aria-label={`Buy or sell ${ticker}`} state={linkState} to={`/currencies/${currency.id}`}>
            Buy or sell
            <MdiIcon aria-hidden="true" path={mdiArrowRight} size="15px" />
          </S.TradeLink>
        )}
      </S.Footer>
    </S.Container>
  );
};

export default CurrencyCard;
