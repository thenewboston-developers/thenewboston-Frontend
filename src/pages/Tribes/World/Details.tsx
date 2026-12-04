// What the side of the plot map says about the selection: a building, defense or weapon with its production, work in
// progress and actions, or a bare tile and what its ground is good for. Everything here is also reachable without the
// map, through the list of what stands on the plot.

import {KeyboardEvent, useEffect, useId, useRef, useState} from 'react';
import {Crosshair, Hammer, Lock, X} from 'lucide-react';

import {TribesAccount, TribesBuilding, TribesPanelProps, TribesPlot, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, date, duration, label} from '../common';
import Flag from '../components/Flag';
import {goodsName} from '../Inventory/model';
import {VEIN_TERRAINS} from '../IsoMap/placement';
import {Cell} from '../mapGeometry';
import {entityKind, footprintLabel, jobFraction, workOn} from '../PlotMap/model';
import * as S from '../Styles';

import {schedule, workBlocker} from './Build';
import * as W from './Styles';

type Catalog = TribesState['catalog'];

const statusText = (catalog: Catalog, building: TribesBuilding) => {
  if (building.status === 'constructing') return 'Under construction';
  if (building.status === 'upgrading') return `Upgrading to level ${building.level + 1}`;
  return entityKind(catalog, building.item) === 'building' ? `Level ${building.level}` : 'Ready';
};

export const EntityCard = ({
  act,
  building,
  busy,
  canPlay,
  go,
  leader,
  now,
  onChanged,
  onRemoved,
  own,
  plot,
  source,
  state,
}: Pick<TribesPanelProps, 'act' | 'busy' | 'canPlay' | 'go' | 'now' | 'state'> & {
  building: TribesBuilding;
  leader: boolean;
  onChanged: () => void;
  // After a demolition or a cancelled construction, which takes the building's card and its entry in the list away:
  // the focus moves to the list
  onRemoved: (id: number) => void;
  own: boolean;
  plot: TribesPlot;
  source: TribesAccount;
}) => {
  const [confirming, setConfirming] = useState(false);
  // Null once the card is gone, as when the player opened something else while a demolition was on its way
  const card = useRef<HTMLDivElement>(null);
  const {catalog} = state;
  const kind = entityKind(catalog, building.item);
  // Only the leader demolishes, and never a house or a site still being worked on
  const demolishable =
    own && canPlay && leader && kind === 'building' && building.item !== 'house' && building.status === 'ready';
  const demolishButton = useRef<HTMLButtonElement>(null);
  const job = own ? workOn(state.jobs, building.id) : undefined;
  // Work is cancelled only by the player who queued it. Everything it set aside comes back.
  const cancellable = !!job && canPlay && job.user_id === state.viewer?.id;
  const fraction = job ? jobFraction(job, now) : null;
  const keepButton = useRef<HTMLButtonElement>(null);
  const name = label(building.item).toLowerCase();
  const weapon = catalog.units[building.item];
  const unit = weapon ? state.units.find((entry) => entry.id === building.id) : undefined;
  const target = state.tribes.find((entry) => entry.id === unit?.target_id);
  const upgradable =
    kind === 'building' &&
    building.status === 'ready' &&
    building.item !== 'house' &&
    building.level < catalog.max_building_level;
  // An upgrade costs the building's recipe and an hour of work for each level it already has
  const upgradeNeeds = Object.fromEntries(
    Object.entries(catalog.recipes[building.item]?.inputs ?? {}).map(([good, amount]) => [
      good,
      amount * building.level,
    ]),
  );
  const upgradeSeconds = 3600 * building.level;
  const upgradeBlocker =
    own && canPlay && upgradable
      ? workBlocker({needs: upgradeNeeds, now, seconds: upgradeSeconds, source, state, what: 'upgrade'})
      : null;
  const upgradeFinish = schedule(state, now, upgradeSeconds).finish;
  const upgradeReasonId = useId();

  // Cancelling a construction takes the site away, as a demolition takes a building. A cancelled upgrade leaves the
  // building standing.
  const handleCancelWork = async () => {
    if (!job || !(await act('cancel_job', {job_id: job.id}))) return;
    if (building.status === 'constructing') leave();
    else onChanged();
  };

  const handleCollect = async () => {
    if (await act('collect_building', {building_id: building.id, plot_id: plot.id})) onChanged();
  };

  const handleConfirmKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Escape') handleKeep();
  };

  const handleDemolish = async () => {
    if (await act('demolish_building', {building_id: building.id, plot_id: plot.id})) leave();
  };

  // The question closes and the focus goes back to the button that asked it, rather than to the top of the page
  const handleKeep = () => {
    setConfirming(false);
    demolishButton.current?.focus();
  };

  const handleUpgrade = async () => {
    if (await act('queue_job', {building_id: building.id, kind: 'upgrade', plot_id: plot.id, source})) onChanged();
  };

  // The card goes away with the building, and so does the building's entry in the list of what stands on the plot. Focus
  // in either, or left on the page while the card still shows, moves to that list. A player who moved on while the
  // order was on its way keeps their place, and the plot is only read again.
  const leave = () => {
    const active = document.activeElement;
    const onEntry = !!active?.closest(`[data-building-id="${building.id}"]`);
    const stranded = !active || active === document.body || !!card.current?.contains(active);
    if (onEntry || (card.current && stranded)) onRemoved(building.id);
    else onChanged();
  };

  // The question takes the focus, so a keyboard player answers it straight away, and the safe answer comes first
  useEffect(() => {
    if (confirming) keepButton.current?.focus();
  }, [confirming]);

  // Another country's aim stays secret during the tournament: the server leaves the target out rather than sending none
  const renderTarget = () => {
    if (unit?.target_id === undefined)
      return (
        <>
          <Lock size={12} /> Target classified
        </>
      );
    if (!target) return 'No target';
    return (
      <>
        Aimed at <Flag code={target.country_code} decorative name={target.name} size={14} /> {target.name}
      </>
    );
  };

  return (
    <S.Card ref={card}>
      <S.Row>
        <S.RowMain>
          <ItemIcon item={building.item} size={30} />
          <strong>{label(building.item)}</strong>
        </S.RowMain>
        <S.Badge $tone={building.status === 'ready' ? 'green' : 'gold'}>{statusText(catalog, building)}</S.Badge>
      </S.Row>
      <S.Hint>
        Tile {building.x + 1}, {building.y + 1} · {footprintLabel(building.size)}
      </S.Hint>
      {job && fraction !== null && (
        <div>
          <S.ProgressTrack
            aria-label={`${label(building.item)} work progress`}
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={Math.floor(fraction * 100)}
            role="progressbar"
          >
            <S.ProgressFill $active={job.status === 'working'} style={{width: `${fraction * 100}%`}} />
          </S.ProgressTrack>
          <S.Hint>
            {job.status === 'queued' ? 'Waiting in the work queue · ' : `${Math.floor(fraction * 100)}% · `}
            {duration(Math.max(0, Date.parse(job.end_at) - now) / 1000)} left
          </S.Hint>
        </div>
      )}
      {building.status !== 'ready' && !job && (
        <S.Hint>
          <Hammer size={12} /> Work on this site is under way.
        </S.Hint>
      )}
      {cancellable && <S.Hint>Cancelling returns its materials to where they came from.</S.Hint>}
      {building.rate > 0 && (
        <p>
          {own ? `${count(building.stored)} / ${count(building.capacity)} stored · ` : ''}
          {count(building.rate)} / hour
        </p>
      )}
      {building.remaining_seconds !== null && building.remaining_seconds !== undefined && (
        <S.Hint>
          Deposit lasts about {duration(building.remaining_seconds)} at this rate. Upgrading digs faster, without adding
          resources.
        </S.Hint>
      )}
      {weapon && (
        <S.Hint>
          <Crosshair size={12} /> {count(weapon.damage)} damage · range {weapon.range} plots
          {unit && (
            <>
              {' · '}
              {renderTarget()}
            </>
          )}
        </S.Hint>
      )}
      {kind === 'defense' && (
        <S.Hint>
          Adds {count(catalog.defenses[building.item])} to the country&apos;s defense, which blocks that much incoming
          damage in the Great War.
        </S.Hint>
      )}
      {own && canPlay && upgradable && (
        <>
          <S.Hint>
            Upgrade: {duration(upgradeSeconds)} ·{' '}
            {Object.entries(upgradeNeeds)
              .map(([good, amount]) => goodsName(good, amount))
              .join(', ')}{' '}
            from {source === 'tribe' ? 'country storage' : 'your pack'}.
          </S.Hint>
          <W.Outlook>
            <W.Problem aria-live="polite" id={upgradeReasonId}>
              {upgradeBlocker}
            </W.Problem>
            {!upgradeBlocker &&
              Number.isFinite(upgradeFinish) &&
              `Done around ${date(new Date(upgradeFinish).toISOString())} if queued now.`}
          </W.Outlook>
        </>
      )}
      {own && canPlay && (
        <S.Actions>
          {building.rate > 0 && (
            <S.Button disabled={busy || (building.stored ?? 0) <= 0} onClick={handleCollect}>
              Collect what fits
            </S.Button>
          )}
          {upgradable && (
            <S.Button
              $secondary
              aria-describedby={upgradeBlocker ? upgradeReasonId : undefined}
              disabled={busy || !!upgradeBlocker}
              onClick={handleUpgrade}
            >
              Upgrade
            </S.Button>
          )}
          {weapon && go && (
            <S.Button $secondary onClick={() => go('military')}>
              Aim or move in Military
            </S.Button>
          )}
          {cancellable && (
            <S.Button $secondary disabled={busy} onClick={handleCancelWork}>
              <X size={16} /> {building.status === 'upgrading' ? 'Cancel upgrade' : 'Cancel construction'}
            </S.Button>
          )}
          {demolishable && (
            <S.Button
              $variant="danger"
              aria-expanded={confirming}
              disabled={busy}
              onClick={() => setConfirming((value) => !value)}
              ref={demolishButton}
            >
              Demolish · no refund
            </S.Button>
          )}
        </S.Actions>
      )}
      {confirming && demolishable && (
        <W.Confirm aria-label="Confirm demolition" role="group">
          <p>
            <strong>
              Demolish this {name} (level {building.level})?
            </strong>{' '}
            This cannot be undone, and nothing is refunded.
          </p>
          <S.Actions>
            <S.Button $secondary $size="small" onClick={handleKeep} onKeyDown={handleConfirmKeyDown} ref={keepButton}>
              Keep it
            </S.Button>
            <S.Button
              $size="small"
              $variant="danger"
              disabled={busy}
              onClick={handleDemolish}
              onKeyDown={handleConfirmKeyDown}
            >
              Demolish {name}
            </S.Button>
          </S.Actions>
        </W.Confirm>
      )}
      {building.item === 'house' && building.status === 'ready' && (
        <S.Hint>A permanent home for one citizen. This house cannot be demolished.</S.Hint>
      )}
    </S.Card>
  );
};

export const EntityList = ({
  buildings,
  now,
  onSelect,
  selectedId,
  state,
}: {
  buildings: TribesBuilding[];
  now: number;
  onSelect: (id: number) => void;
  selectedId: number | null;
  state: TribesState;
}) => (
  <W.Entities>
    {buildings.map((building) => {
      const job = workOn(state.jobs, building.id);
      return (
        <W.Entity
          $selected={building.id === selectedId}
          aria-pressed={building.id === selectedId}
          data-building-id={building.id}
          key={building.id}
          onClick={() => onSelect(building.id)}
          type="button"
        >
          <ItemIcon item={building.item} size={26} />
          <W.EntityMain>
            {label(building.item)}
            <small>
              Tile {building.x + 1}, {building.y + 1} · {statusText(state.catalog, building)}
              {job ? ` · ${Math.floor(jobFraction(job, now) * 100)}%` : ''}
            </small>
          </W.EntityMain>
        </W.Entity>
      );
    })}
  </W.Entities>
);

export const TileCard = ({catalog, terrain, tile}: {catalog: Catalog; terrain: string; tile: Cell}) => {
  const resource = catalog.land[terrain]?.resource;
  const harvester = Object.keys(catalog.buildings).find(
    (key) => resource && catalog.buildings[key].resource === resource,
  );
  return (
    <S.Card>
      <S.Eyebrow>
        Tile {tile.x + 1}, {tile.y + 1}
      </S.Eyebrow>
      <h3>{label(terrain)}</h3>
      {harvester && resource && (
        <S.Muted>
          A {label(harvester).toLowerCase()} on or beside this ground draws {label(resource).toLowerCase()} from it. How
          rich it is shows once something is built.
        </S.Muted>
      )}
      {VEIN_TERRAINS.includes(terrain) && <S.Hint>A mineral vein: a house cannot be built over it.</S.Hint>}
    </S.Card>
  );
};
