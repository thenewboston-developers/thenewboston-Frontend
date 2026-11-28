import {mdiArrowRight, mdiWalletOutline, mdiWeb} from '@mdi/js';
import MdiIcon from '@mdi/react';

import UserLabel from 'components/UserLabel';
import {DEFAULT_CURRENCY_TICKER} from 'constants/general';
import {CurrencyListing, SFC} from 'types';
import {longDate} from 'utils/dates';

import {formatAmount, isNewCurrency} from '../utils';

import * as S from './Styles';

export interface CurrencyCardProps {
  currency: CurrencyListing;
}

// Tells the page of the currency that it was opened from the list, so its way back can return to the same spot
export const CURRENCY_LIST_LINK_STATE = {fromCurrencyList: true};

const EMPTY_VALUE = '—';

const CurrencyCard: SFC<CurrencyCardProps> = ({className, currency}) => {
  const {asset_pair_id, created_date, description, domain, holder_count, logo, owner, price, ticker} = currency;
  const {total_minted, user_balance} = currency;
  const isDefaultCurrency = ticker === DEFAULT_CURRENCY_TICKER;

  const renderBadge = () => {
    if (isDefaultCurrency) return <S.Badge $tone="blue">Base currency</S.Badge>;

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

  const renderHolding = () => {
    if (!user_balance) return null;

    const label = `You hold ${user_balance.toLocaleString()} ${ticker}`;

    return (
      <S.Holding aria-label={label} title={label}>
        <MdiIcon aria-hidden="true" path={mdiWalletOutline} size="14px" />
        {formatAmount(user_balance)}
      </S.Holding>
    );
  };

  const renderPrice = () => {
    if (price === null)
      return (
        <S.StatValue $isEmpty title="Not traded yet">
          {EMPTY_VALUE}
        </S.StatValue>
      );

    return (
      <S.StatValue title={`${price.toLocaleString()} ${DEFAULT_CURRENCY_TICKER} at the last trade`}>
        {formatAmount(price)} <S.StatUnit>{DEFAULT_CURRENCY_TICKER}</S.StatUnit>
      </S.StatValue>
    );
  };

  // External currencies are minted on their own network, so their supply here would always read as zero
  const renderSupply = () => {
    if (domain)
      return (
        <S.StatValue $isEmpty title={`Minted on ${domain}`}>
          {EMPTY_VALUE}
        </S.StatValue>
      );
    return (
      <S.StatValue title={`${total_minted.toLocaleString()} ${ticker} minted`}>
        {formatAmount(total_minted)}
      </S.StatValue>
    );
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
            <S.TickerLink
              aria-label={`${ticker} currency details`}
              state={CURRENCY_LIST_LINK_STATE}
              to={`/currencies/${currency.id}`}
            >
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
      <S.Stats>
        <S.Stat>
          <S.StatLabel>Price</S.StatLabel>
          {renderPrice()}
        </S.Stat>
        <S.Stat>
          <S.StatLabel>Holders</S.StatLabel>
          <S.StatValue>{holder_count.toLocaleString()}</S.StatValue>
        </S.Stat>
        <S.Stat>
          <S.StatLabel>Supply</S.StatLabel>
          {renderSupply()}
        </S.Stat>
      </S.Stats>
      <S.Footer>
        <S.Created title={longDate(created_date)}>
          Created {new Date(created_date).toLocaleDateString(undefined, {dateStyle: 'medium'})}
        </S.Created>
        {asset_pair_id !== null && (
          <S.TradeLink aria-label={`Trade ${ticker}`} to={`/exchange/trade/${asset_pair_id}`}>
            Trade
            <MdiIcon aria-hidden="true" path={mdiArrowRight} size="15px" />
          </S.TradeLink>
        )}
      </S.Footer>
    </S.Container>
  );
};

export default CurrencyCard;
