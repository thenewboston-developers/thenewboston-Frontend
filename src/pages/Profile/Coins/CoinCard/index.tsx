import {mdiTrophy} from '@mdi/js';
import MdiIcon from '@mdi/react';

import CurrencyCard, {CurrencyCardBadge, CurrencyCardStat} from 'components/CurrencyCard';
import {DEFAULT_CURRENCY_TICKER} from 'constants/general';
import {SFC, UserWallet} from 'types';
import {formatAmount} from 'utils/currencies';

import {formatShare, getShare} from '../utils';

import * as S from './Styles';

export interface CoinCardProps {
  // The profile is the one of the signed-in member, who needs no reminder of what they hold
  isOwnProfile: boolean;
  userWallet: UserWallet;
  // Whose coins these are
  username: string;
}

const EMPTY_VALUE = '—';
const PODIUM_PLACES = 3;

// The card of the currencies page, with what the member of the profile holds in place of the figures of the currency:
// the balance, where it ranks among the holders, and the share of everything that was minted
const CoinCard: SFC<CoinCardProps> = ({className, isOwnProfile, userWallet, username}) => {
  const {balance, currency, is_owner, rank, total_users} = userWallet;
  const {domain, price, ticker, total_minted} = currency;
  const isDefaultCurrency = ticker === DEFAULT_CURRENCY_TICKER;

  const getBadge = (): CurrencyCardBadge | undefined => {
    // The default currency keeps its own badge, which says more about it
    if (!is_owner || isDefaultCurrency) return undefined;
    return {label: 'Creator', title: `Created by ${username}`, tone: 'blue'};
  };

  const getRankStat = (): CurrencyCardStat => {
    const holders = `${total_users.toLocaleString()} ${total_users === 1 ? 'holder' : 'holders'}`;

    return {
      label: 'Rank',
      title: rank === 1 ? `The largest of ${holders}` : `Number ${rank.toLocaleString()} of ${holders}, by balance`,
      unit: `of ${total_users.toLocaleString()}`,
      value: (
        <S.Rank $place={rank}>
          {rank <= PODIUM_PLACES ? <MdiIcon aria-hidden="true" path={mdiTrophy} size="14px" /> : null}#
          {rank.toLocaleString()}
        </S.Rank>
      ),
    };
  };

  const getShareStat = (): CurrencyCardStat => {
    const share = getShare(userWallet);

    if (share === null) {
      const title = domain ? `Minted on ${domain}` : 'Nothing was minted yet';
      return {isEmpty: true, label: 'Share', title, value: EMPTY_VALUE};
    }

    return {
      label: 'Share',
      title: `${formatShare(share)} of the ${total_minted.toLocaleString()} ${ticker} minted`,
      value: formatShare(share),
    };
  };

  // One coin of the default currency always costs one, which says nothing: its card keeps the day it was created
  const renderFootnote = () => {
    if (isDefaultCurrency) return undefined;
    if (price === null) return 'Not traded yet';

    return (
      <span title={`${price.toLocaleString()} ${DEFAULT_CURRENCY_TICKER} at the last trade`}>
        Last price{' '}
        <S.Price>
          {formatAmount(price)} {DEFAULT_CURRENCY_TICKER}
        </S.Price>
      </span>
    );
  };

  return (
    <CurrencyCard
      badge={getBadge()}
      className={className}
      currency={currency}
      footnote={renderFootnote()}
      hideHolding={isOwnProfile}
      stats={[
        {label: 'Balance', title: `${balance.toLocaleString()} ${ticker}`, value: formatAmount(balance)},
        getRankStat(),
        getShareStat(),
      ]}
    />
  );
};

export default CoinCard;
