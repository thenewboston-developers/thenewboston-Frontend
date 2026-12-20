import {useId, useState} from 'react';

import {ChessPoolStats, ChessRatingPoint} from 'types/chess';

import {chess} from '../theme';
import {formatRatingDelta} from '../utils';

import * as S from './Styles';

const DAY = 86400000;
const RANGES = ['Recent', 7, 30, 90, 'All'] as const;
type Period = (typeof RANGES)[number];
const calendar = new Intl.DateTimeFormat(undefined, {day: 'numeric', month: 'short', timeZone: 'UTC', year: 'numeric'});
const clock = new Intl.DateTimeFormat(undefined, {hour: 'numeric', minute: '2-digit', timeZone: 'UTC'});

const getSeries = ({history, recent}: ChessPoolStats, period: Period) => {
  if (period === 'Recent') {
    const points = [...recent].reverse();
    // Recent is capped. The earliest result still carries the rating change from the previous one.
    return {byResult: true, opening: points[0].rating - points[0].delta, points};
  }

  // Keep the last closing rating before the window so the first result in it counts.
  const start = period === 'All' ? 0 : (Math.floor(Date.now() / DAY) - period + 1) * DAY;
  const first = history.findIndex(({date}) => Date.parse(date) >= start);
  const opening = history[first - 1]?.rating ?? 1200;
  return {byResult: false, opening, points: first === -1 ? [] : history.slice(first)};
};

interface PlotProps {
  byResult: boolean;
  opening: number;
  points: ChessRatingPoint[];
}

const Plot = ({byResult, opening, points}: PlotProps) => {
  const [selected, setSelected] = useState(points.length);
  const gradient = useId();
  const ratings = [opening, ...points.map(({rating}) => rating)];
  const minimum = Math.min(...ratings);
  const maximum = Math.max(...ratings);
  const step = Math.max(5, Math.ceil((maximum - minimum) / 15) * 5);
  const bottom = (Math.round((minimum + maximum) / (2 * step)) - 2) * step;
  const top = bottom + step * 4;
  const x = (index: number) => (100 * index) / points.length;
  const y = (rating: number) => (100 * (top - rating)) / (top - bottom);
  const path = ratings.map((rating, index) => `${index ? 'L' : 'M'}${x(index)} ${y(rating)}`).join(' ');
  const date = selected ? new Date(points[selected - 1].date) : null;
  const label = date ? calendar.format(date) + (byResult ? ` · ${clock.format(date)} UTC` : '') : 'Starting rating';
  const delta = ratings[selected] - opening;

  return (
    <>
      <S.Readout>
        <strong>{ratings[selected]}</strong>
        <S.Change $delta={delta}>{formatRatingDelta(delta)}</S.Change>
        <span>{label}</span>
      </S.Readout>
      <S.Plot>
        {[0, 1, 2, 3, 4].map((index) => (
          <S.GridLine aria-hidden key={index} style={{top: `${index * 25}%`}}>
            <span>{top - index * step}</span>
          </S.GridLine>
        ))}
        <svg aria-hidden height="100%" preserveAspectRatio="none" viewBox="0 0 100 100" width="100%">
          <defs>
            <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={chess.mint} stopOpacity=".28" />
              <stop offset="1" stopColor={chess.mint} stopOpacity=".01" />
            </linearGradient>
          </defs>
          <path d={`${path} L100 100 L0 100 Z`} fill={`url(#${gradient})`} />
          <path
            d={path}
            fill="none"
            stroke={chess.mint}
            strokeLinejoin="round"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <S.Cursor aria-hidden style={{left: `${x(selected)}%`}}>
          <span style={{top: `${y(ratings[selected])}%`}} />
        </S.Cursor>
        <input
          aria-label="Inspect rating history"
          aria-valuetext={`${label}, rating ${ratings[selected]}, change ${formatRatingDelta(delta)}`}
          max={points.length}
          min={0}
          onChange={(event) => setSelected(event.target.valueAsNumber)}
          onPointerLeave={(event) => {
            if (event.pointerType === 'mouse') setSelected(points.length);
          }}
          onPointerMove={(event) => {
            if (event.pointerType !== 'mouse') return;
            const {left, width} = event.currentTarget.getBoundingClientRect();
            if (width)
              setSelected(Math.round(Math.max(0, Math.min(1, (event.clientX - left) / width)) * points.length));
          }}
          type="range"
          value={selected}
        />
      </S.Plot>
      <S.Axis>
        <span>{points.length > 1 ? calendar.format(new Date(points[0].date)) : 'Start'}</span>
        <span>{byResult ? 'By result' : 'By active day · UTC'}</span>
        <span>{calendar.format(new Date(points[points.length - 1].date))}</span>
      </S.Axis>
    </>
  );
};

const RatingChart = ({stats, title}: {stats: ChessPoolStats; title: string}) => {
  const [period, setPeriod] = useState<Period>(stats.history.length <= 1 && stats.recent.length ? 'Recent' : 'All');
  const series = getSeries(stats, period);

  return (
    <S.Panel aria-label={`${title} rating history`}>
      <S.Header>
        <h2>{title} rating</h2>
        <S.Ranges aria-label="Chart period" role="group">
          {RANGES.filter((range) => range !== 'Recent' || stats.recent.length).map((range) => (
            <button aria-pressed={period === range} key={range} onClick={() => setPeriod(range)} type="button">
              {typeof range === 'number' ? `${range}D` : range}
            </button>
          ))}
        </S.Ranges>
      </S.Header>
      {series.points.length ? (
        <Plot key={period} {...series} />
      ) : (
        <S.Empty role="status">
          {typeof period === 'number' ? `No rated results in the last ${period} days.` : 'No rating history yet.'}
          <button onClick={() => setPeriod('All')} type="button">
            See all time
          </button>
        </S.Empty>
      )}
    </S.Panel>
  );
};

export default RatingChart;
