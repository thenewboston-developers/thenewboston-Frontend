import {mdiPlus, mdiWeb} from '@mdi/js';
import MdiIcon from '@mdi/react';

import Linkify from 'components/Linkify';
import Skeleton from 'components/Skeleton';
import SocialLinks from 'components/SocialLinks';
import UserLabel from 'components/UserLabel';
import {DEFAULT_CURRENCY_TICKER} from 'constants/general';
import {Currency, CurrencyListing, SFC} from 'types';
import {formatAmount, isNewCurrency} from 'utils/currencies';
import {getTimeAgo, longDate} from 'utils/dates';

import {hasStats} from '../utils';

import * as S from './Styles';

export interface CurrencyInfoSectionProps {
  // A currency that is already known from somewhere else in the app arrives without its figures at first
  currency: Currency | CurrencyListing;
  isOwner: boolean;
  onMintClick(): void;
}

const CurrencyInfoSection: SFC<CurrencyInfoSectionProps> = ({className, currency, isOwner, onMintClick}) => {
  const {created_date, description, domain, logo, owner, ticker} = currency;
  const isDefaultCurrency = ticker === DEFAULT_CURRENCY_TICKER;
  const stats = hasStats(currency) ? currency : null;

  const renderActions = () => {
    if (!isOwner || domain) return null;

    return (
      <S.Actions>
        <S.MintButton onClick={onMintClick} type="button">
          <MdiIcon aria-hidden="true" path={mdiPlus} size="18px" />
          Mint
        </S.MintButton>
      </S.Actions>
    );
  };

  const renderBadge = () => {
    if (isDefaultCurrency) return <S.Badge $tone="blue">Base currency</S.Badge>;

    if (domain) {
      return (
        <S.Badge $tone="gray" title={`Issued by ${domain}`}>
          <MdiIcon aria-hidden="true" path={mdiWeb} size="14px" />
          <S.BadgeText>{domain}</S.BadgeText>
        </S.Badge>
      );
    }

    if (isNewCurrency(created_date)) return <S.Badge $tone="green">New</S.Badge>;

    return null;
  };

  const renderPrice = () => {
    if (!stats) return renderStatSkeleton();

    if (stats.price === null) {
      return (
        <>
          <S.StatValue $isEmpty>—</S.StatValue>
          <S.StatNote>Not traded yet</S.StatNote>
        </>
      );
    }

    return (
      <>
        <S.StatValue>
          {stats.price.toLocaleString()} <S.StatUnit>{DEFAULT_CURRENCY_TICKER}</S.StatUnit>
        </S.StatValue>
        <S.StatNote>{isDefaultCurrency ? 'Every price is in TNB' : 'At the last trade'}</S.StatNote>
      </>
    );
  };

  const renderStatSkeleton = () => <Skeleton height={22} width={72} />;

  // The coins members sent each other in public, which says whether the currency is used. The figures come with the
  // page of the currency, a currency that is known from a list waits for them
  const renderTransfers = () => {
    if (!stats || stats.transfer_count === undefined) return renderStatSkeleton();

    const volume = stats.transfer_volume || 0;

    return (
      <>
        <S.StatValue>{stats.transfer_count.toLocaleString()}</S.StatValue>
        <S.StatNote title={stats.transfer_count ? `${volume.toLocaleString()} ${ticker}` : undefined}>
          {stats.transfer_count ? `${formatAmount(volume)} ${volume === 1 ? 'coin' : 'coins'} sent` : 'Tips and sends'}
        </S.StatNote>
      </>
    );
  };

  // External currencies are minted on their own network, so their supply here would always read as zero
  const renderSupply = () => {
    if (domain) {
      return (
        <>
          <S.StatValue title={domain}>{domain}</S.StatValue>
          <S.StatNote>Its own network</S.StatNote>
        </>
      );
    }

    if (!stats) return renderStatSkeleton();

    return (
      <>
        <S.StatValue>{stats.total_minted.toLocaleString()}</S.StatValue>
        <S.StatNote>Coins minted</S.StatNote>
      </>
    );
  };

  return (
    <S.Panel className={className}>
      <S.GlowClip aria-hidden="true">
        <S.Glow style={{backgroundImage: `url("${logo}")`}} />
      </S.GlowClip>
      <S.Summary>
        <S.CurrencyLogo logo={logo} width="100%" />
        <S.Identity>
          <S.TitleRow>
            <S.CurrencyName>{ticker}</S.CurrencyName>
            {renderBadge()}
          </S.TitleRow>
          <S.OwnerRow>
            <S.OwnerPrefix>Created by</S.OwnerPrefix>
            <UserLabel avatar={owner.avatar} avatarSize="24px" description="" id={owner.id} username={owner.username} />
            <S.CreatedDate title={`${longDate(created_date)} (${getTimeAgo(created_date).toLowerCase()})`}>
              on {new Date(created_date).toLocaleDateString(undefined, {dateStyle: 'medium'})}
            </S.CreatedDate>
          </S.OwnerRow>
        </S.Identity>
        {renderActions()}
      </S.Summary>
      {description && (
        <S.Description>
          <Linkify>{description}</Linkify>
        </S.Description>
      )}
      <SocialLinks entity={currency} />
      <S.Stats>
        <S.Stat>
          <S.StatLabel>Price</S.StatLabel>
          {renderPrice()}
        </S.Stat>
        <S.Stat>
          <S.StatLabel>Holders</S.StatLabel>
          {stats ? (
            <>
              <S.StatValue>{stats.holder_count.toLocaleString()}</S.StatValue>
              <S.StatNote>{stats.holder_count === 1 ? 'Member' : 'Members'}</S.StatNote>
            </>
          ) : (
            renderStatSkeleton()
          )}
        </S.Stat>
        <S.Stat>
          <S.StatLabel>{domain ? 'Issued by' : 'Supply'}</S.StatLabel>
          {renderSupply()}
        </S.Stat>
        <S.Stat>
          <S.StatLabel>Transfers</S.StatLabel>
          {renderTransfers()}
        </S.Stat>
      </S.Stats>
    </S.Panel>
  );
};

export default CurrencyInfoSection;
