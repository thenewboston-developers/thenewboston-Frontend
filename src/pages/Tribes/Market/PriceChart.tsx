// A good's price drawn over a stretch of time: a line that steps at every trade, since a price holds until the next
// trade changes it, with the units traded in each span as bars beneath it. Pointing at the chart reads out one span.
// The small version beside a good's name is the same line without its scales.

import {PointerEvent, useEffect, useId, useRef, useState} from 'react';

import {TribesPriceCandle} from 'types/tribes';

import {count} from '../common';
import {palette} from '../theme';

import * as S from './PriceStyles';
import {changeLabel, DAY, Point, pricePoints, priceTicks, PriceWindow, timeTicks, Trend, trendOf} from './pricing';

// The line and the wash under it, by where the price went
const INK: Record<Trend, string> = {down: palette.ember, flat: palette.faint, up: palette.leaf};

const AXIS = 46;
const FOOT = 22;
const HEAD = 12;
const HEIGHT = 232;
// Read until the chart has been measured, and wherever it cannot be
const WIDTH = 560;
// How much of the drawing the bars of traded units may take
const BARS = 0.2;

interface Scale {
  x: (time: number) => number;
  y: (price: number) => number;
}

// The line through the points, stepping at each one: across to the moment of the trade, then up or down to its price
const stepPath = (points: Point[], {x, y}: Scale) =>
  points
    .map((point, index) =>
      index
        ? `H${x(point.time).toFixed(1)}V${y(point.price).toFixed(1)}`
        : `M${x(point.time).toFixed(1)},${y(point.price).toFixed(1)}`,
    )
    .join('');

// The lowest and highest price a chart has to show, with a little room when the price never moved
const bounds = (stretch: PriceWindow, points: Point[]) => {
  const prices = [...points.map((point) => point.price), stretch.reference];
  stretch.candles.forEach((candle) => prices.push(candle[2], candle[3]));
  const high = Math.max(...prices);
  const low = Math.min(...prices);
  if (high === low) return {high: high + 1, low: Math.max(0, low - 1)};
  return {high, low};
};

const dayText = (time: number) => new Date(time * 1000).toLocaleDateString([], {day: 'numeric', month: 'short'});
const hourText = (time: number) => new Date(time * 1000).toLocaleTimeString([], {hour: 'numeric'});
const spanText = (time: number, interval: number) =>
  interval >= DAY
    ? new Date(time * 1000).toLocaleDateString([], {day: 'numeric', month: 'short', weekday: 'short'})
    : new Date(time * 1000).toLocaleString([], {
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        month: 'short',
      });

interface SparklineProps {
  height?: number;
  stretch: PriceWindow;
  width?: number;
}

// The price line alone, for a row of the price list. What it shows is said in words beside it.
export const Sparkline = ({height = 28, stretch, width = 92}: SparklineProps) => {
  const id = useId();
  const points = pricePoints(stretch);
  if (!points.length) return null;
  const {high, low} = bounds(stretch, points);
  const scale: Scale = {
    x: (time) => 1 + ((time - stretch.start) / Math.max(1, stretch.end - stretch.start)) * (width - 5),
    y: (price) => 3 + (1 - (price - low) / (high - low)) * (height - 6),
  };
  const ink = INK[trendOf(stretch.change)];
  const line = stepPath(points, scale);
  const last = points[points.length - 1];
  const start = scale.x(points[0].time).toFixed(1);
  return (
    <svg aria-hidden="true" height={height} viewBox={`0 0 ${width} ${height}`} width={width}>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={ink} stopOpacity="0.22" />
          <stop offset="1" stopColor={ink} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line}V${height}H${start}Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={ink} strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
      <circle cx={scale.x(last.time)} cy={scale.y(last.price)} fill={ink} r="2.2" />
    </svg>
  );
};

interface PriceChartProps {
  // How long one span of the history is, in seconds
  interval: number;
  // The good, as it is named in a sentence
  name: string;
  // What the stretch is called after "over"
  over: string;
  stretch: PriceWindow;
}

const PriceChart = ({interval, name, over, stretch}: PriceChartProps) => {
  const [picked, setPicked] = useState<number | null>(null);
  const [width, setWidth] = useState(WIDTH);
  const frame = useRef<HTMLDivElement>(null);
  const id = useId();
  const points = pricePoints(stretch);
  const {candles, end, start} = stretch;

  // The chart is drawn at the size it is shown at, so its words keep their size on a narrow screen
  useEffect(() => {
    const element = frame.current;
    if (!element || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setWidth(Math.round(entry.contentRect.width));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // A span that was pointed at belongs to the stretch it was in
  useEffect(() => setPicked(null), [end, start]);

  if (!points.length) return null;

  const {high, low} = bounds(stretch, points);
  const room = (high - low) * 0.12;
  const bottom = HEIGHT - FOOT;
  const plot = width - AXIS;
  const scale: Scale = {
    x: (time) => ((time - start) / Math.max(1, end - start)) * plot,
    y: (price) => HEAD + (1 - (price - (low - room)) / (high - low + 2 * room)) * (bottom - HEAD) * (1 - BARS),
  };
  const ink = INK[trendOf(stretch.change)];
  const line = stepPath(points, scale);
  const last = points[points.length - 1];
  const most = Math.max(1, ...candles.map((candle) => candle[5]));
  const span = Math.max(3, (interval / Math.max(1, end - start)) * plot - 1);
  const shown = picked === null ? null : (candles[picked] as TribesPriceCandle | undefined);
  // The middle of a span, where its marks are drawn
  const middle = (candle: TribesPriceCandle) =>
    scale.x(Math.min(end, Math.max(start, candle[0])) + Math.min(interval, end - Math.max(start, candle[0])) / 2);

  const handleLeave = () => setPicked(null);

  const handlePoint = (event: PointerEvent<HTMLDivElement>) => {
    if (!candles.length) return;
    const left = event.clientX - event.currentTarget.getBoundingClientRect().left;
    let nearest = 0;
    candles.forEach((candle, index) => {
      if (Math.abs(middle(candle) - left) < Math.abs(middle(candles[nearest]) - left)) nearest = index;
    });
    setPicked(nearest);
  };

  const renderReadout = () => {
    if (!shown) return null;
    const at = Math.min(Math.max(middle(shown), 84), Math.max(84, width - 84));
    return (
      <S.Readout style={{left: at}}>
        <small>{spanText(shown[0], interval)}</small>
        <strong>{count(shown[4])} TNB</strong>
        {shown[2] !== shown[3] && (
          <span>
            High {count(shown[2])} · Low {count(shown[3])}
          </span>
        )}
        <span>{count(shown[5])} traded</span>
      </S.Readout>
    );
  };

  return (
    <S.Chart
      aria-label={`${name} price over ${over}: ${count(last.price)} TNB, ${changeLabel(stretch.change, stretch.reference)}`}
      onPointerDown={handlePoint}
      onPointerLeave={handleLeave}
      onPointerMove={handlePoint}
      ref={frame}
      role="img"
    >
      <svg aria-hidden="true" height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`} width={width}>
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={ink} stopOpacity="0.2" />
            <stop offset="1" stopColor={ink} stopOpacity="0" />
          </linearGradient>
        </defs>
        {priceTicks(low, high).map((price) => (
          <g key={price}>
            <line stroke={palette.lineSoft} x1="0" x2={plot} y1={scale.y(price)} y2={scale.y(price)} />
            <text dominantBaseline="middle" fill={palette.faint} fontSize="11" x={plot + 8} y={scale.y(price)}>
              {count(price)}
            </text>
          </g>
        ))}
        {timeTicks(start, end).map((tick) => (
          <text
            fill={palette.faint}
            fontSize="11"
            key={tick.time}
            textAnchor="middle"
            x={Math.min(Math.max(scale.x(tick.time), 22), plot - 22)}
            y={HEIGHT - 5}
          >
            {tick.day ? dayText(tick.time) : hourText(tick.time)}
          </text>
        ))}
        {candles.map((candle, index) => (
          <rect
            fill={index === picked ? palette.muted : palette.dune}
            height={Math.max(2, (candle[5] / most) * (bottom - HEAD) * BARS * 0.86)}
            key={candle[0]}
            rx="1"
            width={span}
            x={middle(candle) - span / 2}
            y={bottom - Math.max(2, (candle[5] / most) * (bottom - HEAD) * BARS * 0.86)}
          />
        ))}
        <line stroke={palette.line} x1="0" x2={plot} y1={bottom} y2={bottom} />
        {/* Where the stretch opened: the line the price is measured against */}
        <line
          stroke={palette.faint}
          strokeDasharray="2 4"
          x1="0"
          x2={plot}
          y1={scale.y(stretch.reference)}
          y2={scale.y(stretch.reference)}
        />
        <path
          d={`${line}V${(HEAD + (bottom - HEAD) * (1 - BARS)).toFixed(1)}H${scale.x(points[0].time).toFixed(1)}Z`}
          fill={`url(#${id})`}
        />
        {/* How far the price ranged inside a span that saw more than one */}
        {candles
          .filter((candle) => candle[2] !== candle[3])
          .map((candle) => (
            <line
              key={candle[0]}
              opacity="0.45"
              stroke={ink}
              strokeLinecap="round"
              strokeWidth="2"
              x1={middle(candle)}
              x2={middle(candle)}
              y1={scale.y(candle[2])}
              y2={scale.y(candle[3])}
            />
          ))}
        <path d={line} fill="none" stroke={ink} strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        {shown ? (
          <>
            <line
              stroke={palette.muted}
              strokeDasharray="3 3"
              x1={middle(shown)}
              x2={middle(shown)}
              y1={HEAD}
              y2={bottom}
            />
            <circle
              cx={middle(shown)}
              cy={scale.y(shown[4])}
              fill={palette.white}
              r="4.5"
              stroke={ink}
              strokeWidth="2"
            />
          </>
        ) : (
          <circle cx={scale.x(last.time)} cy={scale.y(last.price)} fill={ink} r="3.5" />
        )}
      </svg>
      {renderReadout()}
    </S.Chart>
  );
};

export default PriceChart;
