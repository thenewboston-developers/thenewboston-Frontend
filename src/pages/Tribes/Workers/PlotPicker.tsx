import {KeyboardEvent, useRef} from 'react';

import {TribesPlot} from 'types/tribes';

import {count, label, plotName, plural} from '../common';
import {palette} from '../theme';
import useBarTip, {BarPointer} from '../useBarTip';

import * as S from './Styles';

const CELL = 28;
const HEIGHT = 168;

// Where each arrow key moves on the map
const STEPS: Record<string, [number, number]> = {
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
};

// The country's plots drawn where they lie on the world map, which is where a plot to gather on is chosen. Plots that
// hold the chosen resource are shaded by how much of it they hold, darkest where there is most, and can be picked with
// a click. Pointing at a plot says what it holds. The capital carries a dot, which is what the other plots are named
// from. For a keyboard the map is a group of radio buttons: the arrow keys move to the nearest plot that can be picked
// that way, and each plot reads out the same figures the tip shows.
const PlotPicker = ({
  chosen,
  item,
  known = true,
  labels = {},
  names = {},
  onChoose,
  open,
  plots,
  recommended,
  shades,
}: {
  chosen?: number;
  // The resource being gathered
  item: string;
  // Whether the plots say which resources they hold. Without that, the plots that can be picked are all that is known.
  known?: boolean;
  // What each plot that can be picked reads out, by plot id
  labels?: Record<number, string>;
  // What the country's plots are called, by plot id
  names?: Record<number, string>;
  onChoose: (plotId: number) => void;
  // The plots that can be picked
  open: number[];
  plots: TribesPlot[];
  // The plot the form calls the best estimate
  recommended?: number;
  // How much of the resource each open plot holds, from 1 to SUPPLY_SHADES. Left out, open plots are drawn alike.
  shades?: Record<number, number> | null;
}) => {
  const tip = useBarTip({anchor: 'part'});
  const svg = useRef<SVGSVGElement>(null);
  const left = Math.min(...plots.map((plot) => plot.x));
  const top = Math.min(...plots.map((plot) => plot.y));
  const columns = Math.max(...plots.map((plot) => plot.x)) - left + 1;
  const rows = Math.max(...plots.map((plot) => plot.y)) - top + 1;
  const cell = Math.min(CELL, HEIGHT / rows);
  const water = item === 'fish' ? 'sea' : 'land';
  const name = label(item).toLowerCase();
  const picked = plots.find((plot) => plot.id === chosen);

  const fill = (plot: TribesPlot) => {
    const sea = plot.terrain === 'sea';
    if (!open.includes(plot.id)) return S.PLOT_EMPTY[sea ? 'sea' : 'land'];
    const shade = shades?.[plot.id];
    if (shade) return S.SUPPLY_COLORS[water][shade - 1];
    return sea ? palette.sky : palette.leaf;
  };

  // Only the chosen plot takes the keyboard's focus with Tab. The arrow keys move between the others.
  const tabIndex = (plot: TribesPlot) => {
    if (!open.includes(plot.id)) return undefined;
    return plot.id === chosen ? 0 : -1;
  };

  // The nearest plot that can be picked in the direction of an arrow key, keeping to the same row or column first
  const handleKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    const step = STEPS[event.key];
    if (!step || !picked) return;
    event.preventDefault();
    const [dx, dy] = step;
    const next = plots
      .filter((plot) => plot.id !== picked.id && open.includes(plot.id))
      .map((plot) => ({
        across: Math.abs((plot.x - picked.x) * dy + (plot.y - picked.y) * dx),
        along: (plot.x - picked.x) * dx + (plot.y - picked.y) * dy,
        plot,
      }))
      .filter(({along}) => along > 0)
      .sort((a, b) => a.along + 2 * a.across - (b.along + 2 * b.across) || a.across - b.across)[0];
    if (!next) return;
    svg.current?.querySelector<SVGRectElement>(`[data-part="${next.plot.id}"]`)?.focus();
    onChoose(next.plot.id);
  };

  const renderTip = ({part}: BarPointer) => {
    const plot = plots.find((entry) => String(entry.id) === part);
    if (!plot) return null;
    const gathering = plot.gathering?.[item];
    const title = names[plot.id] ?? plotName(plot);
    if (!open.includes(plot.id))
      return (
        <>
          <S.TipLabel>{title}</S.TipLabel>
          <S.TipTitle>{known ? `No ${name}` : 'Cannot be chosen'}</S.TipTitle>
        </>
      );
    return (
      <>
        <S.TipLabel>
          {title}
          {plot.id === recommended ? ' · Best estimate' : ''}
        </S.TipLabel>
        {gathering ? (
          <>
            <S.TipTitle>
              {count(gathering.remaining)} {name} left
            </S.TipTitle>
            <S.TipLine>{gathering.renewable ? 'Grows back over time' : 'A fixed amount'}</S.TipLine>
            <S.TipLine>
              {plural(gathering.workers, 'other worker')} · {plural(gathering.buildings, 'building')}
            </S.TipLine>
            <S.TipLine>
              About {count(gathering.estimated_hour_yield)} {name} in the next hour
            </S.TipLine>
          </>
        ) : (
          <S.TipTitle>
            {plot.resources?.[item]
              ? `${plural(plot.resources[item], 'tile')} of ${name}`
              : `Supply of ${name} unavailable`}
          </S.TipTitle>
        )}
      </>
    );
  };

  return (
    <S.PlotMap $width={columns * cell} {...tip.bar}>
      <svg
        aria-label="Plot to gather on"
        onKeyDown={handleKeyDown}
        ref={svg}
        role="radiogroup"
        viewBox={`0 0 ${columns} ${rows}`}
      >
        {plots.map((plot) => {
          const pickable = open.includes(plot.id);
          return (
            <S.PlotCell
              $fill={fill(plot)}
              $open={pickable}
              aria-checked={pickable ? plot.id === chosen : undefined}
              aria-hidden={pickable ? undefined : true}
              aria-label={pickable ? (labels[plot.id] ?? names[plot.id] ?? plotName(plot)) : undefined}
              data-part={plot.id}
              height={0.88}
              key={plot.id}
              onClick={pickable ? () => onChoose(plot.id) : undefined}
              role={pickable ? 'radio' : undefined}
              rx={0.16}
              tabIndex={tabIndex(plot)}
              width={0.88}
              x={plot.x - left + 0.06}
              y={plot.y - top + 0.06}
            />
          );
        })}
        {picked && (
          <S.PlotChosen aria-hidden data-chosen={picked.id}>
            <rect height={1.16} rx={0.3} width={1.16} x={picked.x - left - 0.08} y={picked.y - top - 0.08} />
            <rect height={0.86} rx={0.15} width={0.86} x={picked.x - left + 0.07} y={picked.y - top + 0.07} />
            <rect height={1} rx={0.22} width={1} x={picked.x - left} y={picked.y - top} />
          </S.PlotChosen>
        )}
        {plots
          .filter((plot) => names[plot.id] === 'Capital')
          .map((plot) => (
            <S.PlotCapital aria-hidden cx={plot.x - left + 0.5} cy={plot.y - top + 0.5} key={plot.id} r={0.17} />
          ))}
      </svg>
      {tip.renderTip(renderTip)}
    </S.PlotMap>
  );
};

export default PlotPicker;
