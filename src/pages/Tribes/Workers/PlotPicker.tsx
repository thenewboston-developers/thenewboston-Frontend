import {TribesPlot} from 'types/tribes';

import {plotName} from '../common';

import * as S from './Styles';

const CELL = 28;
const HEIGHT = 168;

// The country's plots drawn where they lie on the world map. Plots that hold the chosen resource are filled in and
// can be picked with a click. The capital carries a dot, which is what the other plots are named from. It is a
// shortcut for a pointer: the list above it offers the same plots to everyone.
const PlotPicker = ({
  chosen,
  descriptions = {},
  names = {},
  onChoose,
  open,
  plots,
}: {
  chosen?: number;
  // The same supply, competition and yield comparison shown by the native picker.
  descriptions?: Record<number, string>;
  // What the country's plots are called, by plot id
  names?: Record<number, string>;
  onChoose: (plotId: number) => void;
  // The plots that can be picked
  open: number[];
  plots: TribesPlot[];
}) => {
  const left = Math.min(...plots.map((plot) => plot.x));
  const top = Math.min(...plots.map((plot) => plot.y));
  const columns = Math.max(...plots.map((plot) => plot.x)) - left + 1;
  const rows = Math.max(...plots.map((plot) => plot.y)) - top + 1;
  const cell = Math.min(CELL, HEIGHT / rows);

  return (
    <S.PlotMap $width={columns * cell} aria-hidden>
      <svg viewBox={`0 0 ${columns} ${rows}`}>
        {plots.map((plot) => {
          const pickable = open.includes(plot.id);
          return (
            <S.PlotCell
              $chosen={plot.id === chosen}
              $open={pickable}
              $sea={plot.terrain === 'sea'}
              height={0.88}
              key={plot.id}
              onClick={pickable ? () => onChoose(plot.id) : undefined}
              rx={0.16}
              width={0.88}
              x={plot.x - left + 0.06}
              y={plot.y - top + 0.06}
            >
              <title>{descriptions[plot.id] ?? names[plot.id] ?? plotName(plot)}</title>
            </S.PlotCell>
          );
        })}
        {plots
          .filter((plot) => names[plot.id] === 'Capital')
          .map((plot) => (
            <S.PlotCapital cx={plot.x - left + 0.5} cy={plot.y - top + 0.5} key={plot.id} r={0.17} />
          ))}
      </svg>
    </S.PlotMap>
  );
};

export default PlotPicker;
