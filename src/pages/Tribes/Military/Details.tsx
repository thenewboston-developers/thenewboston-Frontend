import {Move, Store, Undo2} from 'lucide-react';

import {TribesJob, TribesPlot, TribesState, TribesUnit} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {canMove} from '../Bulk/model';
import Category from '../Combat/Category';
import Health from '../Combat/Health';
import {count, label, memberName, plural} from '../common';
import {tally} from '../Inventory/model';
import {Cell} from '../mapGeometry';
import {placeName} from '../places';
import {usePickInput} from '../PlotMap/usePickInput';
import * as S from '../Styles';
import {clock} from '../Workers/model';
import {listWords} from '../World/Build';

import {countriesInRange, strength} from './model';
import * as M from './Styles';

const plotOf = (state: TribesState, plotId: number | null | undefined) => {
  const plot = state.plots.find((entry) => entry.id === plotId);
  return plot ? placeName(state, plot) : `Plot #${plotId}`;
};

const placeOf = (state: TribesState, unit: TribesUnit) =>
  `${plotOf(state, unit.plot_id)} · tile ${unit.x + 1}, ${unit.y + 1}`;

export const moveOutlook = (state: TribesState, plot: Cell, unit: TribesUnit) => {
  const reach = countriesInRange(state, plot, unit.item, unit.tribe_id);
  return reach.length
    ? `From this plot it reaches plots in ${listWords(reach.map((entry) => entry.name))}. Choose a target on the world map to check its exact range.`
    : 'From this plot it reaches no rival plots. Move closer before attacking.';
};

const statusOf = (unit: TribesUnit) => {
  if (unit.health === 0) return 'Knocked out';
  if (unit.listing_id != null) return 'For sale';
  if (unit.armed === false) return 'Needs ammunition';
  return 'Armed';
};

// What the leader has in hand: one weapon, or several that move together
export const Carrying = ({
  onCancel,
  plot,
  state,
  units,
}: {
  onCancel: () => void;
  plot: TribesPlot;
  state: TribesState;
  units: TribesUnit[];
}) => {
  const [unit] = units;
  const many = units.length > 1;
  const from = Array.from(new Set(units.map((entry) => entry.plot_id)));
  return (
    <M.Orders $held $tall>
      <M.OrdersHead>
        <ItemIcon item={unit.item} size={38} />
        <M.OrdersName>
          <strong>
            {many ? `Moving ${plural(units.length, 'weapon')}` : `Moving the ${label(unit.item).toLowerCase()}`}
          </strong>
          <small>From {from.length > 1 ? plural(from.length, 'plot') : plotOf(state, unit.plot_id)}</small>
        </M.OrdersName>
        <S.Badge $tone="gold">In hand</S.Badge>
      </M.OrdersHead>
      <M.Notes>
        <S.Hint>
          {many
            ? `Choose where they stand on ${placeName(state, plot)}, or open another of your plots. Each takes its place beside the others, or the nearest free spot to it.`
            : `Choose its tile on ${placeName(state, plot)}, or open another of your plots.`}
        </S.Hint>
        <M.Outlook role="status">
          {many
            ? tally(
                state.catalog,
                units.map((entry) => entry.item),
              )
            : moveOutlook(state, plot, unit)}
        </M.Outlook>
      </M.Notes>
      <M.CardActions>
        <S.Button $secondary onClick={onCancel} type="button">
          <Undo2 size={16} /> Leave {many ? 'them where they are' : 'it where it is'}
        </S.Button>
      </M.CardActions>
    </M.Orders>
  );
};

export const WeaponCard = ({
  busy,
  onMove,
  onSell,
  state,
  unit,
}: {
  busy: boolean;
  onMove?: (unit: TribesUnit, input: string) => void;
  onSell?: () => void;
  state: TribesState;
  unit: TribesUnit;
}) => {
  const pickInput = usePickInput();
  const pinned = unit.targeted || !!unit.recovery_job_id;
  return (
    <M.Orders $tall={!!onMove} data-unit-card={unit.id}>
      <M.OrdersHead>
        <ItemIcon item={unit.item} size={38} />
        <M.OrdersName>
          <strong>{label(unit.item)}</strong>
          <Category catalog={state.catalog} item={unit.item} />
          <small>{placeOf(state, unit)}</small>
        </M.OrdersName>
        <S.Badge $tone="neutral">{strength(state.catalog, unit.item)}</S.Badge>
      </M.OrdersHead>
      <M.Notes>
        <strong>{statusOf(unit)}</strong>
        <Health entity={unit} name={label(unit.item)} />
        <S.Hint>
          A weapon works at full strength while it has health. Firing spends its ammunition. Citizens with shared access
          can re-arm it.
        </S.Hint>
        {unit.targeted && (
          <S.Hint>
            An incoming attack pins this weapon here until it lands. It cannot be moved, demolished or listed for sale.
          </S.Hint>
        )}
        {unit.recovery_job_id && <S.Hint>Recovery work is queued or under way.</S.Hint>}
      </M.Notes>
      {(onMove || onSell) && (
        <M.CardActions onPointerDownCapture={pickInput.onPointerDownCapture}>
          {onMove && unit.listing_id == null && (
            <S.Button
              $secondary
              disabled={busy || pinned}
              onClick={(event) => onMove(unit, pickInput.inputOf(event))}
              type="button"
            >
              <Move size={16} /> Move
            </S.Button>
          )}
          {onSell && (
            <S.Button $secondary disabled={pinned} onClick={onSell} type="button">
              <Store size={16} /> {unit.listing_id != null ? 'See its listing' : 'Sell on the market'}
            </S.Button>
          )}
        </M.CardActions>
      )}
    </M.Orders>
  );
};

export const Weapons = ({
  group = null,
  now,
  onSelect,
  selectedId,
  sites,
  state,
  weapons,
}: {
  // The weapons selected together, or null while one is open at a time. One that cannot move now cannot join them.
  group?: number[] | null;
  now: number;
  // A weapon was chosen. `more` says Shift, Ctrl or ⌘ was held, which selects it with the rest.
  onSelect: (unit: TribesUnit, more: boolean) => void;
  selectedId: number | null;
  sites: TribesJob[];
  state: TribesState;
  weapons: TribesUnit[];
}) => (
  <M.Forces>
    {weapons.map((unit) => (
      <M.Force $selected={group ? group.includes(unit.id) : unit.id === selectedId} key={unit.id}>
        <M.ForceMain
          aria-disabled={!!group && !canMove(unit)}
          aria-pressed={group ? group.includes(unit.id) : unit.id === selectedId}
          data-unit-id={unit.id}
          onClick={(event) => onSelect(unit, event.shiftKey || event.ctrlKey || event.metaKey)}
          type="button"
        >
          <ItemIcon item={unit.item} size={28} />
          <M.ForceText>
            {label(unit.item)}
            <small>
              {plotOf(state, unit.plot_id)} · {count(state.catalog.units[unit.item]?.damage)} damage
            </small>
          </M.ForceText>
          <M.Standing $tone={unit.armed !== false && unit.health !== 0 ? 'good' : 'alert'}>{statusOf(unit)}</M.Standing>
        </M.ForceMain>
        <Health compact entity={unit} name={label(unit.item)} />
      </M.Force>
    ))}
    {sites.length > 0 && (
      <M.ForcesLabel>
        Being built<span>Cannot fire until finished</span>
      </M.ForcesLabel>
    )}
    {sites.map((job) => (
      <M.Force $waiting data-site={job.id} key={job.id}>
        <M.ForceBody>
          <ItemIcon item={job.item} size={28} />
          <M.ForceText>
            {label(job.item)}
            <small>
              {job.user_id === state.viewer?.id ? 'You' : memberName(state, job.user_id)} · {plotOf(state, job.plot_id)}
            </small>
          </M.ForceText>
          <M.Standing $tone="plain">Done {clock(Date.parse(job.end_at), now)}</M.Standing>
        </M.ForceBody>
      </M.Force>
    ))}
  </M.Forces>
);
