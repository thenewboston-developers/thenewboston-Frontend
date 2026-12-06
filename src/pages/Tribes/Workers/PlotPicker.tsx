import {TribesPlot} from 'types/tribes';

import {count, label, plotName, plural} from '../common';
import {palette} from '../theme';
import useBarTip, {BarPointer} from '../useBarTip';

import * as S from './Styles';

const CELL = 28;
const HEIGHT = 168;

// The country's plots drawn where they lie on the world map. Plots that hold the chosen resource are shaded by how
// much of it they hold, darkest where there is most, and can be picked with a click. Pointing at a plot says what it
// holds. The capital carries a dot, which is what the other plots are named from. It is a shortcut for a pointer: the
// list above it offers the same plots, with the same figures, to everyone.
const PlotPicker = ({
  chosen,
  item,
  known = true,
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
    <S.PlotMap $width={columns * cell} {...tip.bar} aria-hidden>
      <svg viewBox={`0 0 ${columns} ${rows}`}>
        {plots.map((plot) => {
          const pickable = open.includes(plot.id);
          return (
            <S.PlotCell
              $fill={fill(plot)}
              $open={pickable}
              data-part={plot.id}
              height={0.88}
              key={plot.id}
              onClick={pickable ? () => onChoose(plot.id) : undefined}
              rx={0.16}
              width={0.88}
              x={plot.x - left + 0.06}
              y={plot.y - top + 0.06}
            />
          );
        })}
        {picked && (
          <S.PlotChosen data-chosen={picked.id}>
            <rect height={0.86} rx={0.15} width={0.86} x={picked.x - left + 0.07} y={picked.y - top + 0.07} />
            <rect height={1} rx={0.22} width={1} x={picked.x - left} y={picked.y - top} />
          </S.PlotChosen>
        )}
        {plots
          .filter((plot) => names[plot.id] === 'Capital')
          .map((plot) => (
            <S.PlotCapital cx={plot.x - left + 0.5} cy={plot.y - top + 0.5} key={plot.id} r={0.17} />
          ))}
      </svg>
      {tip.renderTip(renderTip)}
    </S.PlotMap>
  );
};

export default PlotPicker;
