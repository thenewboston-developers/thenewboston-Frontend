// How full a building is, as a bar on its card under the plot map: what a production building holds of what it makes,
// with the button that collects it beside the amount, or how many of a store's spaces are taken. The bar turns gold
// as it nears the top and red once it is full, and stripes run along it while the building is making more.

import {ReactNode} from 'react';

import ItemIcon from '../art/ItemIcon';
import {count} from '../common';

import * as W from './Styles';

export type StockTone = 'full' | 'high' | 'normal';

export const stockTone = (value: number, max: number): StockTone => {
  if (max > 0 && value >= max) return 'full';
  if (max > 0 && value / max >= 0.8) return 'high';
  return 'normal';
};

const StockMeter = ({
  action,
  filling,
  icon,
  label,
  max,
  note,
  of,
  pace,
  value,
}: {
  // The button that empties it, beside the amount
  action?: ReactNode;
  // The building is making more right now
  filling?: boolean;
  icon: string;
  // What the bar measures, for screen readers: "Wheat stored", "Food store space"
  label: string;
  max: number;
  note?: ReactNode;
  // What the amount counts, after the most it can be: "wheat", "spaces used"
  of: string;
  // What the amount is doing: how fast it rises, when it is full, how much is free
  pace?: ReactNode;
  value: number;
}) => {
  const limit = Math.max(max, 1);
  const shown = Math.floor(Math.max(0, value));
  const tone = stockTone(shown, max);
  const share = Math.min(1, shown / limit);
  return (
    <W.Gauge $tone={tone}>
      <W.GaugeTop>
        <W.GaugeIcon aria-hidden>
          <ItemIcon item={icon} size={30} />
        </W.GaugeIcon>
        <W.GaugeFigures>
          <W.GaugeAmount>
            <strong>{count(shown)}</strong>
            <span>
              {' '}
              / {count(max)} {of}
            </span>
          </W.GaugeAmount>
          {pace && <W.GaugePace $tone={tone}>{pace}</W.GaugePace>}
        </W.GaugeFigures>
        {action && <W.GaugeAction>{action}</W.GaugeAction>}
      </W.GaugeTop>
      <W.GaugeTrack
        aria-label={label}
        aria-valuemax={max}
        aria-valuemin={0}
        aria-valuenow={Math.min(shown, max)}
        aria-valuetext={`${count(shown)} of ${count(max)} ${of}`}
        role="meter"
      >
        <W.GaugeFill $filling={!!filling && tone !== 'full'} $tone={tone} style={{width: `${share * 100}%`}} />
      </W.GaugeTrack>
      {note && <W.GaugeNote $tone={tone}>{note}</W.GaugeNote>}
    </W.Gauge>
  );
};

export default StockMeter;
