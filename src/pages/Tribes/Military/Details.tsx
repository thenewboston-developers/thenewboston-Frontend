// What stands beside and under the world map: the list of the country's weapons with the ones that do not fight
// first, the orders of the open weapon with the leader's ways to aim, move and sell it, and the note for a weapon the
// leader has picked up, which says what putting it down on the open plot would mean.

import {ReactNode} from 'react';
import {CircleCheck, Crosshair, Move, Store, TriangleAlert, Undo2} from 'lucide-react';

import {Tribe, TribesJob, TribesPlot, TribesState, TribesUnit} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, label, memberName, plural} from '../common';
import Flag from '../components/Flag';
import {Cell} from '../mapGeometry';
import {placeName} from '../places';
import {usePickInput} from '../PlotMap/usePickInput';
import * as S from '../Styles';
import {clock} from '../Workers/model';
import {listWords} from '../World/Build';
import * as W from '../World/Styles';

import {countriesInRange, strength, weaponStatus} from './model';
import * as M from './Styles';

// What keeps a weapon from fighting, in the two words its row has room for
const STANDINGS = {idle: 'No target', listed: 'For sale', stranded: 'Out of range'};

// The plot a weapon stands on, by name
const plotOf = (state: TribesState, plotId: number | null | undefined) => {
  const plot = state.plots.find((entry) => entry.id === plotId);
  return plot ? placeName(state, plot) : `Plot #${plotId}`;
};

// Where a weapon stands, in words: the plot by name and the tile
export const placeOf = (state: TribesState, unit: TribesUnit) =>
  `${plotOf(state, unit.plot_id)} · tile ${unit.x + 1}, ${unit.y + 1}`;

// What moving a weapon to a plot would mean: the countries it would reach from there, and what becomes of its aim.
// `clears` says the move would leave it without the target it has. The plot map says both sentences where the weapon
// is carried, and the note under the world map repeats them.
export const moveOutlook = (state: TribesState, plot: Cell, unit: TribesUnit) => {
  const reach = countriesInRange(state, plot, unit.item, unit.tribe_id);
  const target = state.tribes.find((entry) => entry.id === unit.target_id);
  const clears = !!target && !reach.includes(target);
  let aim = '';
  if (target) {
    aim = clears
      ? `${target.name} is out of range from here, so moving it here clears its target.`
      : `It stays aimed at ${target.name}.`;
  }
  return {
    aim,
    clears,
    reach: reach.length
      ? `From this plot it reaches ${listWords(reach.map((entry) => entry.name))}.`
      : 'From this plot it reaches no other country, so it would have no target.',
  };
};

// The countries a weapon reaches from where it stands, which the server works out
const reachOf = (state: TribesState, unit: TribesUnit) =>
  state.tribes.filter((entry) => unit.valid_target_ids.includes(entry.id));

// The weapon in the leader's hand: where it is going, which countries it would reach from there, and what becomes of
// its aim
export const Carrying = ({
  onCancel,
  plot,
  state,
  unit,
}: {
  onCancel: () => void;
  // The open plot, where it would be put down
  plot: TribesPlot;
  state: TribesState;
  unit: TribesUnit;
}) => {
  const name = label(unit.item).toLowerCase();
  const outlook = moveOutlook(state, plot, unit);

  return (
    <M.Orders $held $tall>
      <M.OrdersHead>
        <ItemIcon item={unit.item} size={38} />
        <M.OrdersName>
          <strong>Moving the {name}</strong>
          <small>From {plotOf(state, unit.plot_id)}</small>
        </M.OrdersName>
        <S.Badge $tone="gold">In hand</S.Badge>
      </M.OrdersHead>
      <M.Notes>
        <S.Hint>
          Choose its tile on {placeName(state, plot)}, or open another of your plots on the world map and put it down
          there.
        </S.Hint>
        <M.Outlook role="status">
          {outlook.reach} {outlook.clears ? <W.Problem>{outlook.aim}</W.Problem> : outlook.aim}
        </M.Outlook>
      </M.Notes>
      <M.CardActions>
        <S.Button $secondary onClick={onCancel} type="button">
          <Undo2 size={16} /> Leave it where it is
        </S.Button>
      </M.CardActions>
    </M.Orders>
  );
};

// The open weapon: where it stands, what it does, whether it fights and which countries it reaches. The leader of a
// country in play aims it with one press, picks it up to move it, or goes to sell it.
export const WeaponCard = ({
  busy,
  onAim,
  onMove,
  onSell,
  state,
  unit,
}: {
  busy: boolean;
  // Aim it at a country, or at none. Left out, with the other orders, for those who cannot give them.
  onAim?: (unit: TribesUnit, target: Tribe | null) => void;
  // Pick it up, with what asked for it: 'key', 'mouse', 'pen' or 'touch'
  onMove?: (unit: TribesUnit, input: string) => void;
  // Open the market, where the leader lists it or sees its listing
  onSell?: () => void;
  state: TribesState;
  unit: TribesUnit;
}) => {
  const {catalog} = state;
  const name = label(unit.item).toLowerCase();
  const pickInput = usePickInput();
  const reach = reachOf(state, unit);
  const status = weaponStatus(unit);
  const target = status === 'aimed' ? state.tribes.find((entry) => entry.id === unit.target_id) : undefined;

  const renderAim = (): ReactNode => {
    if (status === 'listed') {
      return 'Listed for sale. It stays where it stands, has no target and does not fight until it is bought or the listing is cancelled.';
    }
    if (target) {
      return (
        <>
          Aimed at <Flag code={target.country_code} decorative name={target.name} size={14} /> {target.name}. Its{' '}
          {count(catalog.units[unit.item]?.damage)} damage counts.
        </>
      );
    }
    return 'No target. It does not fight until it is aimed.';
  };

  const renderChoice = (country: Tribe | null) => {
    const pressed = (country?.id ?? null) === (target?.id ?? null);
    return (
      <M.AimChoice
        aria-pressed={pressed}
        disabled={busy}
        key={country?.id ?? 'none'}
        // Pressing the choice in force sends nothing
        onClick={() => !pressed && onAim?.(unit, country)}
        type="button"
      >
        {country && <Flag code={country.country_code} decorative name={country.name} size={14} />}
        {country?.name ?? 'No target'}
      </M.AimChoice>
    );
  };

  const renderReach = () => {
    if (status === 'listed') return null;
    if (!reach.length) {
      return (
        <S.Hint>
          No other country is within {plural(catalog.units[unit.item]?.range ?? 0, 'plot')} of this plot. It must be
          moved closer to one before it can fight.
        </S.Hint>
      );
    }
    return <S.Hint>From here it can reach {listWords(reach.map((entry) => entry.name))}.</S.Hint>;
  };

  const renderStatusIcon = () => {
    if (status === 'aimed') return <CircleCheck size={15} />;
    return status === 'listed' ? <Store size={15} /> : <TriangleAlert size={15} />;
  };

  return (
    <M.Orders $tall={!!onAim || !!onMove} data-unit-card={unit.id}>
      <M.OrdersHead>
        <ItemIcon item={unit.item} size={38} />
        <M.OrdersName>
          <strong>{label(unit.item)}</strong>
          <small>{placeOf(state, unit)}</small>
        </M.OrdersName>
        <S.Badge $tone="neutral">{strength(catalog, unit.item)}</S.Badge>
      </M.OrdersHead>
      <M.Notes>
        <M.OrdersStatus $status={status}>
          {renderStatusIcon()}
          <span>{renderAim()}</span>
        </M.OrdersStatus>
        {renderReach()}
      </M.Notes>
      {onAim && status !== 'listed' && reach.length > 0 && (
        <M.Aim aria-label={`Target of the ${name}`} role="group">
          <M.AimLabel>
            <Crosshair size={12} /> Target
          </M.AimLabel>
          {renderChoice(null)}
          {reach.map(renderChoice)}
        </M.Aim>
      )}
      {(onMove || onSell) && (
        <M.CardActions onPointerDownCapture={pickInput.onPointerDownCapture}>
          {onMove && status !== 'listed' && (
            <S.Button
              $secondary
              disabled={busy}
              onClick={(event) => onMove(unit, pickInput.inputOf(event))}
              type="button"
            >
              <Move size={16} /> Move
            </S.Button>
          )}
          {onSell && (
            <S.Button $secondary onClick={onSell} type="button">
              <Store size={16} /> {status === 'listed' ? 'See its listing' : 'Sell on the market'}
            </S.Button>
          )}
        </M.CardActions>
      )}
    </M.Orders>
  );
};

// Every weapon the country has, in the order the model keeps: the ones that do not fight first, each with what keeps
// it from fighting and, for the leader, the button that settles it, then the ones that fight, each with its target,
// then the ones still being built. Selecting a weapon opens the plot it stands on and shows its reach on the world
// map.
export const Weapons = ({
  busy,
  now,
  onAim,
  onChoose,
  onMove,
  onSelect,
  selectedId,
  sites,
  state,
  weapons,
}: {
  busy: boolean;
  now: number;
  // Aim a weapon at the only country it reaches. Left out, with the other orders, for those who cannot give them.
  onAim?: (unit: TribesUnit, target: Tribe) => void;
  // Bring up the choice of target of a weapon that reaches several countries
  onChoose?: (unit: TribesUnit) => void;
  // Pick a weapon up, with what asked for it: 'key', 'mouse', 'pen' or 'touch'
  onMove?: (unit: TribesUnit, input: string) => void;
  onSelect: (unit: TribesUnit) => void;
  selectedId: number | null;
  // The weapons still being built, the first to be finished first
  sites: TribesJob[];
  state: TribesState;
  weapons: TribesUnit[];
}) => {
  const {catalog} = state;
  const fighting = weapons.filter((unit) => weaponStatus(unit) === 'aimed');
  const pickInput = usePickInput();
  const resting = weapons.filter((unit) => weaponStatus(unit) !== 'aimed');

  const damageOf = (units: TribesUnit[]) =>
    units.reduce((total, unit) => total + (catalog.units[unit.item]?.damage ?? 0) * unit.quantity, 0);

  // What a row says under the weapon's name: where it stands, and what it reaches when it does not fight
  const renderFacts = (unit: TribesUnit) => {
    const status = weaponStatus(unit);
    const place = plotOf(state, unit.plot_id);
    if (status === 'stranded') return `${place} · reaches no country`;
    if (status === 'idle') return `${place} · can reach ${listWords(reachOf(state, unit).map((entry) => entry.name))}`;
    return place;
  };

  // The step that lets a weapon fight, for the one who can take it
  const renderOrder = (unit: TribesUnit, name: string) => {
    const status = weaponStatus(unit);
    const reach = reachOf(state, unit);
    if (status === 'idle' && reach.length === 1 && onAim) {
      const [only] = reach;
      return (
        <S.Button
          $size="small"
          $variant="accent"
          aria-label={`Aim the ${name} at ${only.name}`}
          disabled={busy}
          onClick={() => onAim(unit, only)}
          type="button"
        >
          Aim at {only.name}
        </S.Button>
      );
    }
    if (status === 'idle' && onChoose) {
      return (
        <S.Button
          $size="small"
          $variant="accent"
          aria-label={`Choose a target for the ${name}`}
          onClick={() => onChoose(unit)}
          type="button"
        >
          Choose target
        </S.Button>
      );
    }
    if (status === 'stranded' && onMove) {
      return (
        <S.Button
          $size="small"
          $variant="accent"
          aria-label={`Move the ${name}`}
          disabled={busy}
          onClick={(event) => onMove(unit, pickInput.inputOf(event))}
          type="button"
        >
          Move
        </S.Button>
      );
    }
    return null;
  };

  const renderPart = (title: string, note: string, rows: ReactNode[]) => {
    if (!rows.length) return null;
    return (
      <>
        <M.ForcesLabel>
          {title}
          <span>{note}</span>
        </M.ForcesLabel>
        {rows}
      </>
    );
  };

  // A weapon someone is building: who builds it, where it will stand and when it is done. It cannot be opened yet.
  const renderSite = (job: TribesJob) => (
    <M.Force $waiting data-site={job.id} key={job.id}>
      <M.ForceBody>
        <ItemIcon item={job.item} size={28} />
        <M.ForceText>
          {label(job.item)}
          <small>
            {job.user_id === state.viewer?.id ? 'You' : memberName(state, job.user_id)} ·{' '}
            {job.plot_id == null ? 'One of your plots' : plotOf(state, job.plot_id)}
            {job.status === 'queued' && ' · waits its turn'}
          </small>
        </M.ForceText>
        <M.Standing $tone="plain">Done {clock(Date.parse(job.end_at), now)}</M.Standing>
      </M.ForceBody>
    </M.Force>
  );

  // What a row says on its right: the target of a weapon that fights, or what keeps one from fighting. The leader
  // sees the button that settles it there instead.
  const renderStanding = (unit: TribesUnit, order: ReactNode) => {
    const status = weaponStatus(unit);
    if (status === 'aimed') {
      const target = state.tribes.find((entry) => entry.id === unit.target_id);
      return (
        <M.Standing $tone="good">
          {target && <Flag code={target.country_code} decorative name={target.name} size={14} />}
          <span className="sr-only">aimed at </span>
          {target?.name ?? 'A country'}
        </M.Standing>
      );
    }
    if (order) return <span className="sr-only">{STANDINGS[status]}</span>;
    return <M.Standing $tone={status === 'listed' ? 'plain' : 'alert'}>{STANDINGS[status]}</M.Standing>;
  };

  const renderUnit = (unit: TribesUnit) => {
    const order = renderOrder(unit, label(unit.item).toLowerCase());
    return (
      <M.Force $selected={unit.id === selectedId} key={unit.id}>
        <M.ForceMain
          aria-pressed={unit.id === selectedId}
          data-unit-id={unit.id}
          onClick={() => onSelect(unit)}
          type="button"
        >
          <ItemIcon item={unit.item} size={28} />
          <M.ForceText>
            {label(unit.item)}
            <small>{renderFacts(unit)}</small>
          </M.ForceText>
          {renderStanding(unit, order)}
        </M.ForceMain>
        {order}
      </M.Force>
    );
  };

  return (
    <M.Forces onPointerDownCapture={pickInput.onPointerDownCapture}>
      {renderPart('Not fighting', `${count(damageOf(resting))} damage does not count`, resting.map(renderUnit))}
      {renderPart('Fighting', `${count(damageOf(fighting))} damage counts`, fighting.map(renderUnit))}
      {renderPart('Being built', 'counts once it is finished and aimed', sites.map(renderSite))}
    </M.Forces>
  );
};
