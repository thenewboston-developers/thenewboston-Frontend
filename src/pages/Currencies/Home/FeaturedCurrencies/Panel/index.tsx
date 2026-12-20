import {CSSProperties, Ref} from 'react';
import {Link} from 'react-router-dom';
import {mdiArrowRight, mdiOpenInNew, mdiPause, mdiPlay, mdiPlus} from '@mdi/js';
import MdiIcon from '@mdi/react';

import {getCurrencyStats} from 'components/CurrencyCard';
import {DEFAULT_CURRENCY_TICKER} from 'constants/general';
import {FeaturedCurrency, SFC} from 'types';
import {analyticsTarget} from 'utils/analyticsAttributes';
import {formatAmount} from 'utils/currencies';

import {CURRENCY_LIST_LINK_STATE} from '../../utils';
import {getAccent, getAccentInk, getArtwork, getBase, isExternalLink, isLongHeadline, splitHeadline} from '../utils';

import * as S from './Styles';

export interface PanelProps {
  contentRef: Ref<HTMLDivElement>;
  count: number;
  featuredCurrency: FeaturedCurrency;
  index: number;
  isActive: boolean;
  // The countdown to the next currency waits: the showcase is out of view
  isOnHold: boolean;
  isRotating: boolean;
  onRotationEnd: () => void;
  onRotationToggle: () => void;
  onSelect: () => void;
}

// The rings around the medallion (how far they are from the edge of the scene), two of them with a light that
// travels along them (how many seconds a round takes, backwards when negative)
const RINGS = [
  {inset: '31%', opacity: 1},
  {duration: 26, inset: '23%', opacity: 0.85},
  {inset: '14%', opacity: 0.7},
  {duration: -38, inset: '4%', opacity: 0.55},
];

const Panel: SFC<PanelProps> = ({
  className,
  contentRef,
  count,
  featuredCurrency,
  index,
  isActive,
  isOnHold,
  isRotating,
  onRotationEnd,
  onRotationToggle,
  onSelect,
}) => {
  const {currency, description, headline, link_label, link_url, note} = featuredCurrency;
  const {asset_pair_id, logo, owner, price, ticker} = currency;
  const accent = getAccent(featuredCurrency.accent_color);
  const artwork = getArtwork(ticker);
  const currencyPath = `/currencies/${currency.id}`;
  const hasLink = !!link_label && isExternalLink(link_url);
  const headlineParts = splitHeadline(headline || ticker);
  const placement: S.CoinPlacement = artwork ? 'badge' : 'medallion';
  const style = {'--accent': accent, '--accent-ink': getAccentInk(accent), '--base': getBase(accent, artwork)};
  const text = description || currency.description;

  const renderActions = () => {
    // Every currency but the default one can be bought and sold
    const currencyLabel = hasLink || asset_pair_id === null ? `Explore ${ticker}` : `Buy or sell ${ticker}`;

    return (
      <S.Actions>
        {hasLink && (
          <S.Action
            $isPrimary
            as="a"
            href={link_url}
            rel="noopener noreferrer"
            target="_blank"
            {...analyticsTarget('featured currency link')}
          >
            {link_label}
            <MdiIcon aria-hidden="true" path={mdiOpenInNew} size="16px" />
          </S.Action>
        )}
        <S.Action
          $isPrimary={!hasLink}
          as={Link}
          state={CURRENCY_LIST_LINK_STATE}
          to={currencyPath}
          {...analyticsTarget('featured currency page')}
        >
          {currencyLabel}
          {!hasLink && <MdiIcon aria-hidden="true" path={mdiArrowRight} size="16px" />}
        </S.Action>
      </S.Actions>
    );
  };

  const renderRotation = () => {
    if (count < 2) return null;

    return (
      <S.Rotation>
        <S.Count aria-hidden="true">
          {index + 1} / {count}
        </S.Count>
        <S.RotationButton
          aria-label={isRotating ? 'Pause the slideshow' : 'Play the slideshow'}
          onClick={onRotationToggle}
          type="button"
          {...analyticsTarget('featured currencies slideshow')}
        >
          <S.RotationRing aria-hidden="true" viewBox="0 0 40 40">
            <circle cx="20" cy="20" r="18.5" />
            {isActive && isRotating && (
              <S.RotationProgress
                $isOnHold={isOnHold}
                cx="20"
                cy="20"
                data-rotation-progress=""
                onAnimationEnd={onRotationEnd}
                pathLength={100}
                r="18.5"
              />
            )}
          </S.RotationRing>
          <MdiIcon aria-hidden="true" path={isRotating ? mdiPause : mdiPlay} size="16px" />
        </S.RotationButton>
      </S.Rotation>
    );
  };

  const renderScene = () => {
    if (artwork) {
      return (
        <S.Scene>
          <S.Art $narrow={artwork.narrow} $wide={artwork.wide} aria-label={artwork.label} role="img" />
          <S.Shade $isActive={isActive} />
        </S.Scene>
      );
    }

    return (
      <S.Scene aria-hidden="true">
        <S.Wash style={{backgroundImage: `url("${logo}")`}} />
        <S.Halo />
        <S.Rings>
          {RINGS.map(({duration, inset, opacity}) => (
            <S.Ring $duration={duration} key={inset} style={{inset, opacity}} />
          ))}
        </S.Rings>
      </S.Scene>
    );
  };

  const renderStats = () => {
    return getCurrencyStats(currency).map(({label, title, unit, value}) => (
      <S.Stat key={label}>
        <dt>{label}</dt>
        <dd title={title}>
          {value}
          {unit ? (
            <>
              {' '}
              <small>{unit}</small>
            </>
          ) : null}
        </dd>
      </S.Stat>
    ));
  };

  return (
    <S.Panel
      $isActive={isActive}
      aria-label={`${index + 1} of ${count}: ${ticker}`}
      aria-roledescription="slide"
      className={className}
      role="group"
      style={style as CSSProperties}
    >
      {renderScene()}
      <S.Coin $isActive={isActive} $placement={placement} aria-hidden="true">
        <S.CoinFace $isMedallion={isActive && placement === 'medallion'}>
          <img alt="" src={logo} />
        </S.CoinFace>
      </S.Coin>
      <S.Content $isActive={isActive} $placement={placement} inert={!isActive} ref={contentRef} tabIndex={-1}>
        <S.Copy $isActive={isActive}>
          <S.Eyebrow $hasBadge={placement === 'badge'}>
            <span>
              Featured<i> currency</i> <strong>{ticker}</strong>
            </span>
            <S.Owner>
              by <Link to={`/profile/${owner.id}`}>{owner.username}</Link>
            </S.Owner>
          </S.Eyebrow>
          <S.Zone $placement={placement} />
          <S.Title $isLong={isLongHeadline(headlineParts)}>
            {headlineParts[0]}
            {headlineParts[1] && <span>{headlineParts[1]}</span>}
          </S.Title>
          {text && <S.Description>{text}</S.Description>}
          <S.Stats>{renderStats()}</S.Stats>
          {renderActions()}
          {note && <S.Note>{note}</S.Note>}
        </S.Copy>
        {renderRotation()}
      </S.Content>
      {count > 1 && (
        <S.Face
          $isActive={isActive}
          aria-label={`Show ${ticker}`}
          onClick={onSelect}
          tabIndex={isActive ? -1 : 0}
          type="button"
          {...analyticsTarget('featured currency strip')}
        >
          <S.FaceTicker>{ticker}</S.FaceTicker>
          <S.FacePrice>
            {price === null ? 'Not traded' : `${formatAmount(price)} ${DEFAULT_CURRENCY_TICKER}`}
          </S.FacePrice>
          <S.FaceIcon>
            <MdiIcon aria-hidden="true" path={mdiPlus} size="18px" />
          </S.FaceIcon>
        </S.Face>
      )}
    </S.Panel>
  );
};

export default Panel;
