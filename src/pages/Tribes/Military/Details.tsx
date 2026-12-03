// What the leader sees beside the plot map: the weapon or defense in hand and what placing it on the open plot would
// mean, the deployed one that is selected with its aim, and the list of everything the country has deployed.

import {Crosshair, Move, Undo2} from 'lucide-react';

import {Tribe, TribesPanelProps, TribesPlot, TribesState, TribesUnit} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {ActionForm, count, CountryField, label, plotName, plural} from '../common';
import Flag from '../components/Flag';
import {usePickInput} from '../PlotMap/usePickInput';
import * as S from '../Styles';
import {listWords} from '../World/Build';
import * as W from '../World/Styles';

import {strength} from './Armory';
import {countriesInRange} from './model';
import * as M from './Styles';

// Where a deployed weapon or defense stands, in words
const placeOf = (state: TribesState, unit: TribesUnit) => {
  const plot = state.plots.find((entry) => entry.id === unit.plot_id);
  return `${plot ? plotName(plot) : `Plot #${unit.plot_id}`} · tile ${(unit.x ?? 0) + 1}, ${(unit.y ?? 0) + 1}`;
};

// The weapon or defense in the leader's hand: where it is going, which countries it would reach from there, and what
// becomes of its aim
export const Carrying = ({
  onCancel,
  plot,
  state,
  unit,
}: {
  onCancel: () => void;
  // The open plot, where it would be placed
  plot: TribesPlot;
  state: TribesState;
  unit: TribesUnit;
}) => {
  const name = label(unit.item).toLowerCase();
  const reach = countriesInRange(state, plot, unit.item, unit.tribe_id);
  const target = state.tribes.find((entry) => entry.id === unit.target_id);
  const weapon = state.catalog.units[unit.item];

  const renderReach = () => {
    if (!weapon) return null;
    if (!reach.length) {
      return <S.Hint>No other country is within {plural(weapon.range, 'plot')} of this plot.</S.Hint>;
    }
    return <S.Hint>From this plot it reaches {listWords(reach.map((entry) => entry.name))}.</S.Hint>;
  };

  return (
    <S.Card>
      <S.Row>
        <S.RowMain>
          <ItemIcon item={unit.item} size={30} />
          <strong>Placing the {name}</strong>
        </S.RowMain>
        <S.Badge $tone="gold">In hand</S.Badge>
      </S.Row>
      <M.Notes>
        <S.Hint>
          Choose its spot on {plotName(plot)}, or open another of your plots on the world map and place it there.
        </S.Hint>
        {renderReach()}
        {target && !reach.includes(target) && (
          <S.Hint>
            <W.Problem>
              It is aimed at {target.name}, which is out of range from this plot. Placing it here clears its target.
            </W.Problem>
          </S.Hint>
        )}
      </M.Notes>
      <M.CardActions>
        <S.Button $secondary onClick={onCancel}>
          <Undo2 size={16} /> {unit.plot_id === null ? 'Back to the armory' : 'Leave it where it is'}
        </S.Button>
      </M.CardActions>
    </S.Card>
  );
};

// A deployed weapon or defense: where it stands, what it does and what it is aimed at, with the leader's ways to aim
// it and to move it
export const UnitCard = ({
  act,
  busy,
  onMove,
  state,
  unit,
}: Pick<TribesPanelProps, 'act' | 'busy' | 'state'> & {
  // Pick it up, with what asked for it: 'key', 'mouse', 'pen' or 'touch'
  onMove: (unit: TribesUnit, input: string) => void;
  unit: TribesUnit;
}) => {
  const {catalog} = state;
  // Countries in range of where it stands now, which the server works out
  const countries = state.tribes.filter((entry) => unit.valid_target_ids.includes(entry.id));
  const pickInput = usePickInput();
  const target = state.tribes.find((entry) => entry.id === unit.target_id);
  const weapon = catalog.units[unit.item];

  const renderAim = (aim?: Tribe) => {
    if (!aim) return 'No target';
    return (
      <>
        Aimed at <Flag code={aim.country_code} decorative name={aim.name} size={14} /> {aim.name}
      </>
    );
  };

  return (
    <S.Card>
      <S.Row>
        <S.RowMain>
          <ItemIcon item={unit.item} size={30} />
          <strong>{label(unit.item)}</strong>
        </S.RowMain>
        <S.Badge>{strength(catalog, unit.item)}</S.Badge>
      </S.Row>
      <M.Notes>
        <S.Hint>{placeOf(state, unit)}</S.Hint>
        {weapon ? (
          <S.Hint>
            <Crosshair size={12} /> {renderAim(target)}
          </S.Hint>
        ) : (
          <S.Hint>
            Adds {count(catalog.defenses[unit.item] ?? 0)} to the country&apos;s defense, which blocks that much
            incoming damage in the Great War.
          </S.Hint>
        )}
        {weapon && !countries.length && (
          <S.Hint>
            No other country is within {plural(weapon.range, 'plot')} of this plot. Move it closer to aim it.
          </S.Hint>
        )}
      </M.Notes>
      {weapon && countries.length > 0 && (
        // A new target starts the form again, so the choice shown is always the one in force
        <ActionForm
          act={act}
          action="deploy"
          disabled={busy}
          fixed={{unit_id: unit.id}}
          inline
          key={`${unit.id}:${unit.target_id ?? ''}`}
          resetOnSuccess={false}
          secondary
          submit="Set target"
        >
          <CountryField
            countries={countries}
            initial={unit.target_id}
            label="Target"
            name="target_id"
            placeholder="No target"
          />
        </ActionForm>
      )}
      <M.CardActions onPointerDownCapture={pickInput.onPointerDownCapture}>
        <S.Button $secondary disabled={busy} onClick={(event) => onMove(unit, pickInput.inputOf(event))}>
          <Move size={16} /> Move
        </S.Button>
      </M.CardActions>
    </S.Card>
  );
};

// Everything the country has deployed, on any of its plots. Selecting one opens its plot.
export const UnitList = ({
  onSelect,
  selectedId,
  state,
  units,
}: {
  onSelect: (unit: TribesUnit) => void;
  selectedId: number | null;
  state: TribesState;
  units: TribesUnit[];
}) => (
  <W.Entities>
    {units.map((unit) => {
      const target = state.tribes.find((entry) => entry.id === unit.target_id);
      return (
        <W.Entity
          $selected={unit.id === selectedId}
          aria-pressed={unit.id === selectedId}
          data-unit-id={unit.id}
          key={unit.id}
          onClick={() => onSelect(unit)}
          type="button"
        >
          <ItemIcon item={unit.item} size={26} />
          <W.EntityMain>
            {label(unit.item)}
            <small>
              {placeOf(state, unit)}
              {target ? ` · aimed at ${target.name}` : ''}
            </small>
          </W.EntityMain>
        </W.Entity>
      );
    })}
  </W.Entities>
);
