import {mdiWalletOutline} from '@mdi/js';
import MdiIcon from '@mdi/react';

import {DEFAULT_CURRENCY_TICKER} from 'constants/general';
import {CurrencyListing, SFC} from 'types';

import {formatShare} from '../utils';

import * as S from './Styles';

export interface HoldingPanelProps {
  currency: CurrencyListing;
  onSendClick(): void;
  onWalletClick(): void;
}

/**
 * What the member has of the currency: the amount, what it would sell for at the last trade price, how much of the
 * supply it is, and the way to do something with it.
 */
const HoldingPanel: SFC<HoldingPanelProps> = ({className, currency, onSendClick, onWalletClick}) => {
  const {domain, price, ticker, total_minted, user_balance} = currency;
  const balance = user_balance || 0;

  const renderDetails = () => {
    const details: string[] = [];
    // External currencies are minted on their own network, so their supply is not known here
    const share = domain ? null : formatShare(balance, total_minted);

    if (price !== null && ticker !== DEFAULT_CURRENCY_TICKER) {
      details.push(`about ${(balance * price).toLocaleString()} ${DEFAULT_CURRENCY_TICKER} at the last trade price`);
    }

    if (share) details.push(`${share} of the supply`);

    if (!details.length) return null;

    const text = details.join(' · ');
    return <S.Details>{text.charAt(0).toUpperCase() + text.slice(1)}</S.Details>;
  };

  return (
    <S.Container aria-label={`Your ${ticker}`} className={className}>
      <S.Icon aria-hidden="true">
        <MdiIcon path={mdiWalletOutline} size="22px" />
      </S.Icon>
      <S.Copy>
        <S.Label>You hold</S.Label>
        <S.Amount>
          {balance.toLocaleString()} <S.Ticker>{ticker}</S.Ticker>
        </S.Amount>
        {renderDetails()}
      </S.Copy>
      <S.Actions>
        <S.Action $isPrimary onClick={onSendClick} type="button">
          Send
        </S.Action>
        <S.Action onClick={onWalletClick} type="button">
          Open wallet
        </S.Action>
      </S.Actions>
    </S.Container>
  );
};

export default HoldingPanel;
