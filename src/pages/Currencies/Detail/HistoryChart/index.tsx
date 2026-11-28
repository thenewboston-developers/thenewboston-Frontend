import {Area, AreaChart, CartesianGrid, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis} from 'recharts';

import {colors} from 'styles';
import {SFC} from 'types';

import {formatHistoryTick, HistoryPoint} from '../utils';

import * as S from './Styles';

export interface HistoryChartProps {
  // What the chart shows, for those who cannot see it
  description: string;
  formatValue(value: number): string;
  points: HistoryPoint[];
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: {payload?: HistoryPoint}[];
}

const CHART_HEIGHT = 220;
const SERIES_COLOR = colors.palette.blue[500];
const TICK_COUNT = 5;

// Whole values drop their decimal, so the axis reads 30K instead of 30.0K
const formatAxisValue = (value: number): string => {
  if (value < 10_000) return value.toLocaleString();
  return new Intl.NumberFormat(undefined, {maximumFractionDigits: 1, notation: 'compact'}).format(value);
};

/**
 * One value over time, drawn as steps: the value holds until the moment it changes. The points arrive oldest first
 * and the last one marks the present.
 */
const HistoryChart: SFC<HistoryChartProps> = ({className, description, formatValue, points}) => {
  const first = points[0];
  const last = points[points.length - 1];
  const span = last.time - first.time;
  // Evenly spaced dates from the first value to the present, whatever the moments the values changed at
  const ticks = span
    ? Array.from({length: TICK_COUNT}, (_, index) => first.time + (span * index) / (TICK_COUNT - 1))
    : [first.time];

  const renderTooltip = ({active, payload}: ChartTooltipProps) => {
    const point = payload?.[0]?.payload;
    if (!active || !point) return null;

    const date = new Date(point.time).toLocaleString(undefined, {dateStyle: 'medium', timeStyle: 'short'});

    return (
      <S.Tooltip>
        <S.TooltipValue>{formatValue(point.value)}</S.TooltipValue>
        <S.TooltipDate>{point.isNow ? 'Now' : date}</S.TooltipDate>
      </S.Tooltip>
    );
  };

  return (
    <S.Container aria-label={description} className={className} role="img">
      <ResponsiveContainer height={CHART_HEIGHT} width="100%">
        <AreaChart data={points} margin={{bottom: 0, left: 0, right: 12, top: 12}}>
          <CartesianGrid stroke={colors.borderSubtle} vertical={false} />
          <XAxis
            axisLine={{stroke: colors.borderSubtle}}
            dataKey="time"
            domain={['dataMin', 'dataMax']}
            minTickGap={48}
            scale="time"
            stroke={colors.secondary}
            tick={{fontSize: 12}}
            tickFormatter={(time: number) => formatHistoryTick(time, span)}
            tickLine={false}
            ticks={ticks}
            type="number"
          />
          <YAxis
            allowDecimals={false}
            axisLine={false}
            domain={[0, 'auto']}
            stroke={colors.secondary}
            tick={{fontSize: 12}}
            tickFormatter={formatAxisValue}
            tickLine={false}
            width={52}
          />
          <Tooltip
            content={renderTooltip}
            cursor={{stroke: colors.palette.gray[400], strokeWidth: 1}}
            isAnimationActive={false}
          />
          <Area
            activeDot={{fill: SERIES_COLOR, r: 4, stroke: colors.white, strokeWidth: 2}}
            dataKey="value"
            dot={false}
            fill={SERIES_COLOR}
            fillOpacity={0.1}
            isAnimationActive={false}
            stroke={SERIES_COLOR}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            type="stepAfter"
          />
          <ReferenceDot
            fill={SERIES_COLOR}
            ifOverflow="visible"
            r={4}
            stroke={colors.white}
            strokeWidth={2}
            x={last.time}
            y={last.value}
          />
        </AreaChart>
      </ResponsiveContainer>
    </S.Container>
  );
};

export {CHART_HEIGHT};
export default HistoryChart;
