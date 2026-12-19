import {Link} from 'react-router-dom';
import {mdiArrowTopRight, mdiChevronDown, mdiInformationOutline, mdiSwapHorizontal, mdiViewGridOutline} from '@mdi/js';
import MdiIcon from '@mdi/react';

import BannerArt from 'components/BannerArt';
import {DEFAULT_CURRENCY_TICKER} from 'constants/general';
import {BannerArtVariant} from 'enums';
import {SFC, Wallet} from 'types';

import {getWalletTotal, getWalletValue, Markets, Reserved} from '../utils';

import * as S from './Styles';

export interface WalletHeroProps {
  markets: Markets;
  onSendClick(): void;
  onSwitchClick(): void;
  // What the open orders of the member hold, which counts as theirs
  reserved: Reserved;
  wallet: Wallet;
  walletCount: number;
}

const WalletHero: SFC<WalletHeroProps> = ({
  className,
  markets,
  onSendClick,
  onSwitchClick,
  reserved,
  wallet,
  walletCount,
}) => {
  const {balance, currency} = wallet;
  const currencyPath = `/currencies/${currency.id}`;
  const inOrders = reserved[currency.id];
  const isDefaultCurrency = currency.ticker === DEFAULT_CURRENCY_TICKER;
  const isTradable = !isDefaultCurrency && !!markets.pairIds[currency.id];
  const price = markets.prices[currency.id];
  const total = getWalletTotal(wallet, reserved);
  const value = getWalletValue(wallet, markets.prices, reserved);

  const getEstimate = (): string => {
    if (isDefaultCurrency) return 'The currency every other currency is priced in';
    if (value === null) return 'Not traded yet, so there is no estimate of its value';

    return (
      `≈ ${value.toLocaleString()} ${DEFAULT_CURRENCY_TICKER} at the last trade price of ` +
      `${price.toLocaleString()} ${DEFAULT_CURRENCY_TICKER}`
    );
  };

  // Coins in an open order have left the wallet, but they are still the member's. Saying where they are keeps a
  // balance from looking as if it had gone missing
  const renderSplit = () => {
    if (!inOrders?.amount) return null;

    const {amount, order_count} = inOrders;

    return (
      <S.Split>
        <span>
          <strong>{balance.toLocaleString()}</strong> available
        </span>
        <span>
          <strong>{amount.toLocaleString()}</strong> in {order_count === 1 ? 'an open order' : 'open orders'}
        </span>
        <Link to="/wallets/orders">View orders</Link>
      </S.Split>
    );
  };

  return (
    <S.Container aria-label={`${currency.ticker} wallet`} className={className}>
      <BannerArt variant={BannerArtVariant.coins} />
      <S.Top>
        <S.Identity>
          <S.Logo alt="" src={currency.logo} />
          <S.IdentityText>
            <S.Ticker>{currency.ticker}</S.Ticker>
            <S.Kind>{currency.domain || 'Internal currency'}</S.Kind>
          </S.IdentityText>
        </S.Identity>
        <S.SwitchButton onClick={onSwitchClick} type="button">
          {walletCount > 1 ? `${walletCount} wallets` : 'Wallets'}
          <MdiIcon aria-hidden="true" path={mdiChevronDown} size="18px" />
        </S.SwitchButton>
      </S.Top>
      <S.BalanceLabel>You hold</S.BalanceLabel>
      <S.Balance>
        {total.toLocaleString()}
        <S.BalanceTicker>{currency.ticker}</S.BalanceTicker>
      </S.Balance>
      {renderSplit()}
      <S.Estimate>{getEstimate()}</S.Estimate>
      <S.Actions>
        <S.PrimaryAction disabled={balance === 0} onClick={onSendClick} type="button">
          <MdiIcon aria-hidden="true" path={mdiArrowTopRight} size="18px" />
          Send
        </S.PrimaryAction>
        {isDefaultCurrency ? (
          <S.SecondaryAction as={Link} to="/currencies/home">
            <MdiIcon aria-hidden="true" path={mdiViewGridOutline} size="18px" />
            Browse currencies
          </S.SecondaryAction>
        ) : null}
        {isTradable ? (
          <S.SecondaryAction as={Link} to={currencyPath}>
            <MdiIcon aria-hidden="true" path={mdiSwapHorizontal} size="18px" />
            Buy or sell
          </S.SecondaryAction>
        ) : (
          <S.SecondaryAction as={Link} to={currencyPath}>
            <MdiIcon aria-hidden="true" path={mdiInformationOutline} size="18px" />
            About {currency.ticker}
          </S.SecondaryAction>
        )}
      </S.Actions>
    </S.Container>
  );
};

export default WalletHero;
