// The tape across the top of the Marketplace: every traded good with its last price and how far that moved in the
// past day, the biggest movers first. A tape too long for the sheet rolls by, and stands still for anyone who asked
// for less motion or reaches into it with the keyboard. Picking a good opens its chart.

import {FocusEvent, useLayoutEffect, useRef, useState} from 'react';
import {Minus, TrendingDown, TrendingUp} from 'lucide-react';

import {TribesPriceItem} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, label} from '../common';

import * as S from './PriceStyles';
import {changeLabel, movers, percent, percentText, trendOf} from './pricing';
import {Prices} from './usePrices';

const ARROWS = {down: TrendingDown, flat: Minus, up: TrendingUp};
// How long one good takes to cross, which sets the pace of the whole tape
const PACE = 5;

interface TickerProps {
  // Whether trading is still going on
  live: boolean;
  onPick: (item: string) => void;
  prices: Prices;
}

const Ticker = ({live, onPick, prices}: TickerProps) => {
  // Whether the keyboard is inside the tape, which then stands still so nothing moves under the focus
  const [held, setHeld] = useState(false);
  const [rolling, setRolling] = useState(false);
  const band = useRef<HTMLDivElement>(null);
  const run = useRef<HTMLDivElement>(null);
  const {board, failed} = prices;
  const goods = board ? movers(board) : [];
  const signature = goods.map((entry) => `${entry.item}:${entry.last}:${entry.change}`).join(',');

  // The tape only rolls when its goods do not fit side by side
  useLayoutEffect(() => {
    const measure = () => {
      if (band.current && run.current) setRolling(run.current.scrollWidth > band.current.clientWidth);
    };
    measure();
    if (!band.current || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(band.current);
    return () => observer.disconnect();
  }, [signature]);

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setHeld(false);
  };

  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    let keyboard = true;
    try {
      keyboard = event.target.matches(':focus-visible');
    } catch {
      // A browser that cannot tell is treated as a keyboard, the careful case
    }
    if (keyboard) setHeld(true);
  };

  const renderGood = (entry: TribesPriceItem, copy: boolean) => {
    const trend = trendOf(entry.change);
    const Arrow = ARROWS[trend];
    return (
      <S.Tick $trend={trend} key={entry.item} onClick={() => onPick(entry.item)} tabIndex={copy ? -1 : 0} type="button">
        <ItemIcon item={entry.item} size={18} />
        <b>{label(entry.item)}</b>
        <span>{count(entry.last)}</span>
        <i>
          <Arrow aria-hidden size={13} />
          <span aria-hidden="true">{percentText(percent(entry.change, entry.reference))}</span>
          <S.Hidden>{changeLabel(entry.change, entry.reference)}</S.Hidden>
        </i>
      </S.Tick>
    );
  };

  const renderTape = () => {
    if (!board)
      return <S.TapeNote>{failed ? 'Prices are not available right now.' : 'Reading the latest prices…'}</S.TapeNote>;
    if (!goods.length) return <S.TapeNote>No trades yet. Prices show here after the first one.</S.TapeNote>;
    const moving = rolling && !held;
    return (
      <S.Band $still={!moving} onBlur={handleBlur} onFocus={handleFocus} ref={band}>
        <S.Tape $moving={moving} style={{animationDuration: `${goods.length * PACE}s`}}>
          <S.Run ref={run}>{goods.map((entry) => renderGood(entry, false))}</S.Run>
          {moving && <S.Run aria-hidden="true">{goods.map((entry) => renderGood(entry, true))}</S.Run>}
        </S.Tape>
      </S.Band>
    );
  };

  return (
    <S.Ticker aria-label="Prices over the past 24 hours" role="group">
      <S.TickerLabel $live={live}>
        <i aria-hidden="true" />
        {live ? 'Live' : 'Closed'}
        <small>24h</small>
      </S.TickerLabel>
      {renderTape()}
    </S.Ticker>
  );
};

export default Ticker;
