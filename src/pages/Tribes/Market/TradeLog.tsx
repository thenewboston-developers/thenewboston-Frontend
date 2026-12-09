// The market's public log: every listing anyone filled, newest first, grouped by day. Each trade says what changed hands
// and for how much, who bought it and who sold it.

import {Fragment} from 'react';
import {Globe, LoaderCircle} from 'lucide-react';

import {TribesState, TribesTrade, TribesTradeSide} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, date, dayName, label, plural, time} from '../common';
import EmptyState from '../components/EmptyState';
import Flag from '../components/Flag';
import PlayerAvatar from '../components/PlayerAvatar';

import * as S from './Styles';
import {TradeLog as Log} from './useTradeLog';

interface SideProps {
  kind: 'buyer' | 'seller';
  side: TribesTradeSide | null;
  state: TribesState;
}

// One side of a trade: the opening market, a country with the citizen who traded for it, or a player with the country
// they traded from
const Side = ({kind, side, state}: SideProps) => {
  const country = side?.tribe_id ? state.tribes.find((tribe) => tribe.id === side.tribe_id) : undefined;
  const renderWho = () => {
    if (!side)
      return (
        <>
          <S.SellerMark>
            <Globe aria-hidden size={14} />
          </S.SellerMark>
          <S.SellerText>
            <S.SellerPart title="The world’s starting supply. It is never restocked.">
              <strong>Opening market</strong>
            </S.SellerPart>
          </S.SellerText>
        </>
      );
    const player =
      side.user_id === null ? null : (
        <S.ProfileLink to={`/profile/${side.user_id}`}>{side.username ?? `Player ${side.user_id}`}</S.ProfileLink>
      );
    if (side.account === 'tribe')
      return (
        <>
          {country && (
            <S.SellerMark>
              <Flag code={country.country_code} decorative name={country.name} size={18} />
            </S.SellerMark>
          )}
          <S.SellerText>
            <S.SellerPart>
              <strong>{country?.name ?? 'A country'}</strong>
            </S.SellerPart>
            {player && (
              <S.SellerPart>
                <S.SellerDot aria-hidden="true"> · </S.SellerDot>
                {'by '}
                {player}
              </S.SellerPart>
            )}
          </S.SellerText>
        </>
      );
    return (
      <>
        <S.SellerMark>
          {side.user_id === null ? (
            <PlayerAvatar avatar={null} name="A player" size={18} />
          ) : (
            <S.AvatarLink aria-hidden="true" tabIndex={-1} to={`/profile/${side.user_id}`}>
              <PlayerAvatar avatar={side.avatar} name={side.username ?? ''} size={18} />
            </S.AvatarLink>
          )}
        </S.SellerMark>
        <S.SellerText>
          <S.SellerPart>{player ?? <strong>A player</strong>}</S.SellerPart>
          {country && (
            <S.SellerPart>
              <S.SellerDot aria-hidden="true"> · </S.SellerDot>
              <Flag code={country.country_code} decorative name={country.name} size={15} /> {country.name}
            </S.SellerPart>
          )}
        </S.SellerText>
      </>
    );
  };
  return (
    <S.TradeSide $area={kind}>
      <S.SideLabel>{kind === 'buyer' ? 'Buyer' : 'Seller'}</S.SideLabel>
      {renderWho()}
    </S.TradeSide>
  );
};

const Trade = ({state, trade}: {state: TribesState; trade: TribesTrade}) => (
  <S.Listing $mode="log">
    <S.Icon>
      <ItemIcon item={trade.item} size={36} />
    </S.Icon>
    <S.Name>
      <strong>
        {count(trade.quantity)} {label(trade.item).toLowerCase()}
      </strong>
    </S.Name>
    <S.TradeEach>{count(trade.price)} TNB each</S.TradeEach>
    <Side kind="buyer" side={trade.buyer} state={state} />
    <Side kind="seller" side={trade.seller} state={state} />
    <S.TradeTotal>{count(trade.total)} TNB</S.TradeTotal>
    <S.TradeTime>
      <time dateTime={trade.created_at} title={date(trade.created_at)}>
        {time(trade.created_at)}
      </time>
    </S.TradeTime>
  </S.Listing>
);

interface TradeLogProps {
  log: Log;
  now: number;
  state: TribesState;
}

const TradeLog = ({log, now, state}: TradeLogProps) => {
  const {canLoadOlder, failed, loadingOlder, onLoadOlder, onRetry, rows} = log;

  const renderDays = (trades: TribesTrade[]) => {
    const days: {name: string; trades: TribesTrade[]}[] = [];
    trades.forEach((trade) => {
      const name = dayName(trade.created_at, now);
      if (days[days.length - 1]?.name === name) days[days.length - 1].trades.push(trade);
      else days.push({name, trades: [trade]});
    });
    return days.map((day, index) => (
      <S.Section aria-labelledby={`market-trades-${index}`} key={`${day.name}-${day.trades[0].id}`}>
        <S.SectionHead>
          <h3 id={`market-trades-${index}`}>{day.name}</h3>
        </S.SectionHead>
        <S.Rows>
          {day.trades.map((trade) => (
            <Trade key={trade.id} state={state} trade={trade} />
          ))}
        </S.Rows>
      </S.Section>
    ));
  };

  const renderBody = () => {
    if (failed)
      return (
        <S.LogWait role="alert">
          The trade log could not be loaded.
          <S.Button $secondary $size="small" onClick={onRetry} type="button">
            Try again
          </S.Button>
        </S.LogWait>
      );
    if (!rows)
      return (
        <S.LogWait aria-live="polite">
          <S.Busy aria-hidden>
            <LoaderCircle size={16} />
          </S.Busy>
          Loading trades…
        </S.LogWait>
      );
    if (!rows.length)
      return (
        <S.Empty>
          <EmptyState scene="scroll" title="No trades yet">
            When anyone buys or sells on the market, the trade is written here for everyone to see: who bought how many
            of what, from whom, and for how much.
          </EmptyState>
        </S.Empty>
      );
    return (
      <>
        <S.TradeTitles $mode="log" aria-hidden="true">
          <span>Trade</span>
          <span>Buyer</span>
          <span>Seller</span>
          <span>Total</span>
        </S.TradeTitles>
        {renderDays(rows)}
        {canLoadOlder && (
          <S.LogFoot>
            <S.Button $secondary $size="small" disabled={loadingOlder} onClick={onLoadOlder} type="button">
              {loadingOlder && (
                <S.Busy aria-hidden>
                  <LoaderCircle size={15} />
                </S.Busy>
              )}
              {loadingOlder ? 'Loading…' : 'Show older trades'}
            </S.Button>
          </S.LogFoot>
        )}
      </>
    );
  };

  return (
    <S.List aria-label="Trade log">
      {!!log.count && (
        <S.LogSummary>
          <p>
            <strong>{plural(log.count, 'trade')}</strong> · <strong>{count(log.volume)} TNB</strong> changed hands
          </p>
          <small>Every filled listing, newest first. Open to everyone.</small>
        </S.LogSummary>
      )}
      {renderBody()}
    </S.List>
  );
};

export default TradeLog;
