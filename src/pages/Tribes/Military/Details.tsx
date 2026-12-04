// What the leader sees beside the plot map: the weapon or defense in hand and what placing it on the open plot would
// mean, the deployed one that is selected with its aim, and the list of everything the country has deployed, kind by
// kind.

import {useId, useState} from 'react';
import {ChevronDown, Crosshair, Move, Undo2} from 'lucide-react';

import {Tribe, TribesPanelProps, TribesPlot, TribesState, TribesUnit} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {ActionForm, count, CountryField, label, plural} from '../common';
import Flag from '../components/Flag';
import {placeName} from '../places';
import {usePickInput} from '../PlotMap/usePickInput';
import * as S from '../Styles';
import {listWords} from '../World/Build';
import * as W from '../World/Styles';

import {strength} from './Armory';
import {aimed, countriesInRange, ForceGroup} from './model';
import * as M from './Styles';

// The plot a deployed weapon or defense stands on, by name
const plotOf = (state: TribesState, unit: TribesUnit) => {
  const plot = state.plots.find((entry) => entry.id === unit.plot_id);
  return plot ? placeName(state, plot) : `Plot #${unit.plot_id}`;
};

// Where a deployed weapon or defense stands, in words
export const placeOf = (state: TribesState, unit: TribesUnit) =>
  `${plotOf(state, unit)} · tile ${(unit.x ?? 0) + 1}, ${(unit.y ?? 0) + 1}`;

// The plots a kind stands on: the names of one or two, or how many
const plotsOf = (state: TribesState, units: TribesUnit[]) => {
  const names = Array.from(new Set(units.map((unit) => plotOf(state, unit))));
  return names.length > 2 ? plural(names.length, 'plot') : listWords(names);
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
          Choose its spot on {placeName(state, plot)}, or open another of your plots on the world map and place it
          there.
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
    <S.Card data-unit-card={unit.id} style={{scrollMarginTop: 96}}>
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

// Everything the country has deployed, on any of its plots: weapons before defenses, one row for each kind. A kind
// with several pieces opens to show where each stands. A weapon without a target is marked, with the button that
// aims it. Selecting a piece opens its plot.
export const Deployed = ({
  groups,
  onAim,
  onSelect,
  selectedId,
  state,
}: {
  groups: ForceGroup[];
  // Aim a weapon that has no target. Left out for those who cannot aim.
  onAim?: (unit: TribesUnit) => void;
  onSelect: (unit: TribesUnit) => void;
  selectedId: number | null;
  state: TribesState;
}) => {
  // The kinds the viewer opened or closed by hand. A kind opens by itself while one of its pieces is selected.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const listId = useId();

  const renderAim = (unit: TribesUnit, name: string) =>
    onAim && (
      <S.Button
        $size="small"
        $variant="accent"
        aria-label={`Aim the ${name}`}
        onClick={() => onAim(unit)}
        type="button"
      >
        Aim
      </S.Button>
    );

  // What a weapon is aimed at, as the end of a row's facts
  const renderTarget = (unit: TribesUnit) => {
    const target = aimed(unit) ? state.tribes.find((entry) => entry.id === unit.target_id) : undefined;
    return target ? ` · aimed at ${target.name}` : '';
  };

  // One piece: by its kind when it is the only one of it, by where it stands when it is listed under its kind
  const renderUnit = (unit: TribesUnit, group: ForceGroup, alone: boolean) => {
    const name = label(unit.item);
    const open = group.kind === 'weapon' && !aimed(unit);
    return (
      <M.Force $selected={unit.id === selectedId} key={unit.id}>
        <M.ForceMain
          aria-pressed={unit.id === selectedId}
          data-unit-id={unit.id}
          onClick={() => onSelect(unit)}
          type="button"
        >
          {alone && <ItemIcon item={unit.item} size={26} />}
          <M.ForceText>
            {alone ? name : plotOf(state, unit)}
            <small>
              {alone ? placeOf(state, unit) : `Tile ${(unit.x ?? 0) + 1}, ${(unit.y ?? 0) + 1}`}
              {renderTarget(unit)}
            </small>
          </M.ForceText>
          {open && <M.NoTarget>No target</M.NoTarget>}
        </M.ForceMain>
        {open && renderAim(unit, name.toLowerCase())}
      </M.Force>
    );
  };

  const renderGroup = (group: ForceGroup) => {
    const {item, units} = group;
    if (units.length === 1) return renderUnit(units[0], group, true);
    const name = label(item);
    const open = toggled[item] ?? units.some((unit) => unit.id === selectedId);
    const targets = Array.from(new Set(units.filter(aimed).map((unit) => unit.target_id)));
    const target = targets.length === 1 ? state.tribes.find((entry) => entry.id === targets[0]) : undefined;
    let aim = '';
    if (target && !group.unaimed) aim = ` · aimed at ${target.name}`;
    else if (targets.length > 1) aim = ` · aimed at ${count(targets.length)} countries`;
    const first = group.unaimed ? units.find((unit) => !aimed(unit)) : undefined;
    return (
      <div key={item}>
        <M.Force>
          <M.ForceMain
            aria-controls={`${listId}-${item}`}
            aria-expanded={open}
            onClick={() => setToggled((current) => ({...current, [item]: !open}))}
            type="button"
          >
            <ItemIcon item={item} size={26} />
            <M.ForceText>
              {name} × {count(units.length)}
              <small>
                {count(group.strength)} {group.kind === 'weapon' ? 'damage' : 'defense'} · {plotsOf(state, units)}
                {aim}
              </small>
            </M.ForceText>
            {group.unaimed > 0 && (
              <M.NoTarget>
                {group.unaimed === units.length ? 'No target' : `${count(group.unaimed)} no target`}
              </M.NoTarget>
            )}
            <M.ForceToggle $open={open}>
              {open ? 'Hide' : 'Show'} tiles
              <ChevronDown size={14} />
            </M.ForceToggle>
          </M.ForceMain>
          {first && !open && renderAim(first, name.toLowerCase())}
        </M.Force>
        <M.ForceUnits hidden={!open} id={`${listId}-${item}`}>
          {open && units.map((unit) => renderUnit(unit, group, false))}
        </M.ForceUnits>
      </div>
    );
  };

  const renderPart = (kind: ForceGroup['kind'], title: string, unit: string) => {
    const part = groups.filter((group) => group.kind === kind);
    if (!part.length) return null;
    return (
      <>
        <M.ForcesLabel>
          {title}
          <span>
            {count(part.reduce((total, group) => total + group.strength, 0))} {unit}
          </span>
        </M.ForcesLabel>
        {part.map(renderGroup)}
      </>
    );
  };

  return (
    <M.Forces>
      {renderPart('weapon', 'Weapons', 'damage')}
      {renderPart('defense', 'Defenses', 'defense')}
    </M.Forces>
  );
};
