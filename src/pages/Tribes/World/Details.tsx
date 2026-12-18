// What the side of the plot map says about the selection: a building, defense or weapon with what it holds, the work
// on it and what can be done with it, or a bare tile and what its ground is good for. Everything here is also
// reachable without the map, through the list of what stands on the plot. Whatever is still being built or upgraded
// can be finished at once for TNB by any citizen of the country: Finish now opens the price on the card, and nothing
// is paid until it is confirmed there.

import {KeyboardEvent, MouseEvent, useEffect, useId, useRef, useState} from 'react';
import {
  CircleAlert,
  Crosshair,
  Grid3x3,
  Hammer,
  PackageOpen,
  Shield,
  SquareDashedMousePointer,
  Truck,
  X,
} from 'lucide-react';

import {
  Tribe,
  TribesAccount,
  TribesBuilding,
  TribesPanelProps,
  TribesPlot,
  TribesPlotDetail,
  TribesState,
} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {canDemolish, workAt} from '../Bulk/model';
import Attack from '../Combat/Attack';
import {isCapital} from '../Combat/capital';
import Category from '../Combat/Category';
import Health from '../Combat/Health';
import Recovery from '../Combat/Recovery';
import {count, duration, hasLevels, isFacility, isTown, label, memberAvatar, memberName, storeOf} from '../common';
import PlayerAvatar from '../components/PlayerAvatar';
import TnbButton from '../components/TnbButton';
import {goodsName, pluralName} from '../Inventory/model';
import {VEIN_TERRAINS} from '../IsoMap/placement';
import {Cell} from '../mapGeometry';
import {haulReach, namesOf, servedFrom, WAGON_YARD} from '../PlotMap/layout';
import {entityKind, footprintLabel, jobFraction, workOn} from '../PlotMap/model';
import {knowsRecipe, researchLevel} from '../Research/model';
import * as S from '../Styles';
import CancelWork from '../Workers/CancelWork';
import Finish from '../Workers/Finish';
import {canSpeedUp, clock, dueText, isWaiting, speedUpPrice, workQueue, workText} from '../Workers/model';

import StockMeter from './StockMeter';
import * as W from './Styles';
import UpgradeOffer from './UpgradeOffer';

type Catalog = TribesState['catalog'];

// Why each of the country's own buildings cannot be demolished
const TOWN_NOTES: Record<string, string> = {
  food_store:
    'Every country has one food store, on its capital since kickoff. It cannot be demolished, and it grows only by upgrading.',
  marketplace: 'Every country has one marketplace, on its capital since kickoff. It cannot be upgraded or demolished.',
  shipping_depot:
    'Every country has one shipping depot, on its capital since kickoff. It cannot be upgraded or demolished.',
  town_hall: 'Every country has one town hall, on its capital since kickoff. It cannot be upgraded or demolished.',
  treasury: 'Every country has one treasury, on its capital since kickoff. It cannot be upgraded or demolished.',
  warehouse:
    'Every country has one warehouse, on its capital since kickoff. It cannot be demolished, and it grows only by upgrading.',
};

// Only buildings have levels, and the treasury, the shipping depot, the marketplace and the town hall have just the one
const statusText = (catalog: Catalog, building: TribesBuilding) => {
  if (building.item === 'school')
    return building.status === 'ready' ? researchLevel(building.level, catalog) : label(building.status);
  if (building.status === 'constructing') return 'Under construction';
  if (building.health === 0) return 'Knocked out';
  if (building.status === 'upgrading') return `Upgrading to level ${building.level + 1}`;
  return hasLevels(catalog, building.item) ? `Level ${building.level}` : 'Ready';
};

// A production rate to one decimal place: 12.93 an hour reads as 12.9
const rate = (value: number) => count(Math.round(value * 10) / 10);

// How much the country's warehouse or food store holds of what it has room for
const storeRoom = (tribe: Tribe | undefined, item: string) => {
  if (item !== 'food_store' && item !== 'warehouse') return null;
  return tribe?.storage?.[item === 'food_store' ? 'food' : 'materials'] ?? null;
};

export const EntityCard = ({
  act,
  building,
  busy,
  canPlay,
  detail,
  go,
  leader,
  now,
  onChanged,
  onClose,
  onRemoved,
  onSelectAll,
  onSource,
  own,
  plot,
  source,
  state,
  tribe,
}: Pick<TribesPanelProps, 'act' | 'busy' | 'canPlay' | 'go' | 'now' | 'state' | 'tribe'> & {
  building: TribesBuilding;
  // The plot the building stands on, as the map shows it: what else stands there says what a wagon yard serves
  detail?: TribesPlotDetail | null;
  leader: boolean;
  onChanged: () => void;
  // Puts the player back on the plot. Left out where the place opened above this card has the button for it.
  onClose?: () => void;
  // After a demolition or a cancelled construction, which takes the building's card away: the focus moves to the
  // list of what is left on the plot
  onRemoved: (id: number) => void;
  // Selects everything of this kind on the plot together. Left out where that cannot be done.
  onSelectAll?: () => void;
  // Chooses where an upgrade takes its materials from
  onSource: (source: TribesAccount) => void;
  own: boolean;
  plot: TribesPlot;
  source: TribesAccount;
}) => {
  // The job whose cancelling is open on the card: what would come back, before anything is cancelled
  const [cancelledJob, setCancelledJob] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false);
  // The job whose price is open on the card: what finishing the work on this site at once costs. Held by the job, so
  // the price of one piece of work never opens by itself on the next.
  const [pricedJob, setPricedJob] = useState<number | null>(null);
  const [payFrom, setPayFrom] = useState<TribesAccount>('personal');
  // Null once the card is gone, as when the player opened something else while a demolition was on its way
  const card = useRef<HTMLDivElement>(null);
  const {catalog} = state;
  const kind = entityKind(catalog, building.item);
  const town = isTown(catalog, building.item);
  const weapon = catalog.units[building.item];
  const unit = weapon ? state.units.find((entry) => entry.id === building.id) : undefined;
  const listed = unit?.listing_id !== undefined;
  // Crafting queued or under way at this furnace or workshop, the soonest to finish first
  const crafts = own && isFacility(catalog, building.item) ? workAt(state, building.id) : [];
  // Only the leader demolishes
  const demolishable = own && canPlay && leader && canDemolish(state, building);
  const demolishBlocker = crafts.length
    ? 'Work is queued or running here. It can be demolished once that work is finished or cancelled.'
    : null;
  const demolishButton = useRef<HTMLButtonElement>(null);
  const demolishReasonId = useId();
  const full = own && building.stored !== undefined && building.capacity > 0 && building.stored >= building.capacity;
  const job = own ? workOn(state.jobs, building.id) : undefined;
  const makes = catalog.buildings[building.item]?.resource ?? null;
  const room = own && town ? storeRoom(tribe, building.item) : null;
  // Work is cancelled only by the player who queued it. Everything it set aside comes back.
  const cancellable = !!job && canPlay && job.user_id === state.viewer?.id;
  const cancelling = cancellable && cancelledJob === job?.id;
  const cancelButton = useRef<HTMLButtonElement>(null);
  // Any citizen may pay to finish the country's construction, whoever is doing the work. The server prices what can
  // be finished this way.
  const finishable = !!job && own && canPlay && canSpeedUp(job);
  const finishing = finishable && pricedJob === job?.id;
  const finishButton = useRef<HTMLButtonElement>(null);
  const collectable = !!makes && building.status !== 'constructing';
  // The store what it makes is collected into, and how much room that store has left
  const store = makes ? storeOf(catalog, makes) : null;
  const storeSpace = store && own ? storeRoom(tribe, store) : null;
  // How many of this kind stand on the plot, which can be selected together
  const alike = onSelectAll ? (detail?.buildings.filter((entry) => entry.item === building.item).length ?? 0) : 0;
  // The row of buttons is left out when it would be empty, so whatever ends the card ends it flush. Collecting has its
  // own place, beside what the building holds.
  const actionable =
    own && canPlay && ((!!weapon && !!unit && !!go) || finishable || cancellable || demolishable || alike > 1);
  const fraction = job ? jobFraction(job, now) : null;
  const cancelText = job?.kind === 'repair' ? 'Cancel repair' : 'Cancel re-arm';
  const cancelBuildText = building.status === 'upgrading' ? 'Cancel upgrade' : 'Cancel construction';
  const keepButton = useRef<HTMLButtonElement>(null);
  const name = label(building.item).toLowerCase();
  // Houses, the treasury and the shipping depot stay as they are
  const upgradable =
    hasLevels(catalog, building.item) &&
    building.status === 'ready' &&
    building.health !== 0 &&
    !building.recovery_job_id &&
    building.item !== 'house' &&
    building.level < catalog.max_building_level;
  // The upgrade is offered, or shown on its way, or the top level shown as reached, to the country's own citizens. Only
  // a finished building is upgraded.
  const offered =
    own &&
    canPlay &&
    hasLevels(catalog, building.item) &&
    building.item !== 'house' &&
    building.item !== 'school' &&
    (upgradable || building.status === 'upgrading' || building.level >= catalog.max_building_level);

  // Cancelling a construction takes the site away, as a demolition takes a building. A cancelled upgrade leaves the
  // building standing.
  const handleCancelled = () => {
    setCancelledJob(null);
    if (building.status === 'constructing') leave();
    else onChanged();
  };

  const handleCollect = async () => {
    if (await act('collect_building', {building_id: building.id, plot_id: plot.id})) onChanged();
  };

  const handleConfirmKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Escape') handleKeep();
  };

  // The price closes without a payment, and the focus goes back to the button that opened it
  const handleCloseFinish = () => {
    setPricedJob(null);
    finishButton.current?.focus();
  };

  const handleDemolish = async () => {
    if (await act('demolish_building', {building_id: building.id, plot_id: plot.id})) leave();
  };

  const handleKeepWork = () => {
    setCancelledJob(null);
    cancelButton.current?.focus();
  };

  // The question closes and the focus goes back to the button that asked it, rather than to the top of the page
  const handleKeep = () => {
    setConfirming(false);
    demolishButton.current?.focus();
  };

  // The site is a finished building now. Its card stays and takes the focus the payment's button held.
  const handlePaid = () => {
    card.current?.focus({preventScroll: true});
    onChanged();
  };

  // The card goes away with the building, and so does the building's entry in the list of what stands on the plot,
  // which a player who closed the card meanwhile is back on. Focus in either, or left on the page while the card still
  // shows, moves to that list. A player who moved on while the order was on its way keeps their place, and the plot is
  // only read again.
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

  // The ground a production building works, and the wagon yard that would save collecting from it: the two things
  // its place on the plot decides
  const renderGround = (resource: string) => {
    const worked = building.worked !== undefined && building.work_area !== undefined;
    const byHand = building.hauled === false && building.status !== 'constructing';
    if (!worked && !byHand) return null;
    return (
      <W.Layout>
        {worked && (
          <li>
            <Grid3x3 aria-hidden size={14} />
            <span>
              Works <b>{count(building.worked)}</b> of the {count(building.work_area)} tiles within a tile of its walls.
              A tile gives nothing while something else stands on it, another building works it, or it is not{' '}
              {label(resource).toLowerCase()} ground.
            </span>
          </li>
        )}
        {byHand && (
          <li>
            <Truck aria-hidden size={14} />
            <span>
              No wagons reach it. A wagon yard within {count(haulReach(catalog))} tiles would collect its{' '}
              {pluralName(catalog, resource)} for you.
            </span>
          </li>
        )}
      </W.Layout>
    );
  };

  // What a production building holds of what it makes, how fast that rises and when it fills, with the button that
  // collects it into the country's store
  const renderProduce = (resource: string) => {
    const stored = building.stored ?? 0;
    const storeName = label(store ?? storeOf(catalog, resource)).toLowerCase();
    const free = storeSpace ? Math.max(0, storeSpace.capacity - storeSpace.used) : null;
    const left = building.capacity - stored;
    let pace = `${rate(building.rate)} an hour`;
    if (building.health === 0) pace = 'Knocked out · repair to resume production';
    else if (building.chance_based)
      pace = `${count((building.chance_per_hour ?? 0.1) * 100)}% chance per hour of 1 ore${full ? ' · stopped until collected' : ''}`;
    else if (full) pace = `Stopped · ${rate(building.rate)} an hour again once collected`;
    else if (building.hauled && building.status === 'ready') pace += ' · wagons collect it';
    else if (building.rate > 0 && building.status === 'ready')
      pace += ` · full in about ${duration((left / building.rate) * 3600)}`;
    return (
      <StockMeter
        action={
          canPlay && (
            <S.Button disabled={busy || stored < 1 || free === 0} onClick={handleCollect} type="button">
              <PackageOpen aria-hidden size={16} /> Collect what fits
            </S.Button>
          )
        }
        filling={building.health !== 0 && building.rate > 0 && !full}
        icon={resource}
        label={`${label(resource)} stored`}
        max={building.capacity}
        note={
          <>
            {building.health === 0 && (
              <span>Production has stopped. Stored goods can still be collected; repair it to produce again.</span>
            )}
            {building.health !== 0 && full && (
              <span>
                <CircleAlert aria-hidden size={13} /> Full, so it has stopped. It starts again once its{' '}
                {label(resource).toLowerCase()} is collected into the {storeName}.
              </span>
            )}
            {building.health !== 0 && !full && (
              <span>
                {building.chance_based &&
                  `Base odds ${count((building.base_chance_per_hour ?? 0.1) * 100)}% an hour, about one every ${count(building.expected_hours ?? 10)} hours before the bonus. Each empty hour adds 1 percentage point; a find resets it. `}
                {building.hauled
                  ? `A wagon yard’s wagons bring what it makes into the ${storeName}, so nobody has to collect it. It fills up only while the ${storeName} has no room.`
                  : `It keeps what it makes until a citizen collects it into the ${storeName}, and stops when it is full.`}
                {free !== null &&
                  (free > 0
                    ? ` The ${storeName} has room for ${count(free)} more.`
                    : ` The ${storeName} is full, so nothing can be collected until it has room.`)}
              </span>
            )}
          </>
        }
        of={pluralName(catalog, resource)}
        pace={pace}
        value={stored}
      />
    );
  };

  // How far a wagon yard's wagons go and what they collect from on this plot
  const renderWagons = () => {
    const reach = haulReach(catalog, building.level);
    const served = detail ? servedFrom(catalog, detail, building, building.level) : [];
    return (
      <W.Layout>
        <li>
          <Truck aria-hidden size={14} />
          <span>
            {building.status === 'constructing' ? 'Once it is built, its' : 'Its'} wagons bring what every farm, camp,
            mine and dock within <b>{count(reach)} tiles</b> of its walls makes into the warehouse and the food store.
            They take what there is room for, and they cross onto your country’s neighbouring plots.
          </span>
        </li>
        {detail && (
          <li>
            <PackageOpen aria-hidden size={14} />
            <span>
              {served.length
                ? `On this plot it collects from ${namesOf(served.map((entry) => entry.item))}.`
                : 'Nothing on this plot makes goods within its reach yet.'}
            </span>
          </li>
        )}
      </W.Layout>
    );
  };

  return (
    <S.Card ref={card} tabIndex={-1}>
      <S.Row>
        <S.RowMain>
          <ItemIcon item={building.item} size={30} />
          <strong>{label(building.item)}</strong>
        </S.RowMain>
        <W.CardEnd>
          <S.Badge $tone={building.status === 'ready' ? 'green' : 'gold'}>{statusText(catalog, building)}</S.Badge>
          {onClose && (
            <S.Button $secondary $size="small" onClick={onClose} type="button">
              <X size={14} /> Close
            </S.Button>
          )}
        </W.CardEnd>
      </S.Row>
      <Category catalog={catalog} item={building.item} />
      {building.item === 'school' && (
        <S.Hint>
          This school cannot be demolished. Open it to research recipes or upgrade to the next school or university
          level.
        </S.Hint>
      )}
      {own &&
        canPlay &&
        building.item === 'workshop' &&
        building.status === 'ready' &&
        knowsRecipe(catalog, tribe, 'factory') &&
        catalog.buildings.factory && (
          <S.Card>
            <h3>Grow into a factory</h3>
            <S.Hint>
              A factory also handles workshop recipes. Upgrade costs:{' '}
              {Object.entries(catalog.recipes.factory?.inputs ?? {})
                .map(([item, amount]) => `${count(amount)} ${label(item).toLowerCase()}`)
                .join(' + ')}
              .
            </S.Hint>
            <S.Button
              disabled={busy}
              onClick={async () => {
                if (
                  await act('queue_job', {
                    building_id: building.id,
                    item: 'factory',
                    kind: 'upgrade',
                    plot_id: plot.id,
                    source,
                  })
                )
                  onChanged();
              }}
              type="button"
            >
              Upgrade workshop to factory
            </S.Button>
          </S.Card>
        )}
      <S.Hint>
        Tile {building.x + 1}, {building.y + 1} · {footprintLabel(building.size)}
      </S.Hint>
      <Health entity={building} name={label(building.item)} />
      {building.targeted && (
        <S.Hint>
          An incoming attack pins this target here. It cannot be moved, demolished or listed for sale until the attack
          lands.
        </S.Hint>
      )}
      {own && (
        <Recovery
          act={act}
          busy={busy}
          canPlay={canPlay}
          entity={building}
          now={now}
          onChanged={onChanged}
          plotId={plot.id}
          state={state}
          tribe={tribe}
        />
      )}
      {!own && (
        <Attack
          act={act}
          busy={busy}
          canPlay={canPlay}
          now={now}
          plot={plot}
          state={state}
          target={building}
          tribe={tribe}
        />
      )}
      {job && fraction !== null && (
        <div>
          <W.Who>
            <PlayerAvatar avatar={memberAvatar(state, job.user_id)} name={memberName(state, job.user_id)} size={26} />
            <span>
              Queued by <b>{job.user_id === state.viewer?.id ? 'you' : memberName(state, job.user_id)}</b>
              <small>{dueText(job, now).replace(/^./, (char) => char.toUpperCase())}</small>
            </span>
          </W.Who>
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
            {isWaiting(job, now) ? 'Waiting in the work queue · ' : `${Math.floor(fraction * 100)}% · `}
            {duration(Math.max(0, Date.parse(job.end_at) - now) / 1000)} left
          </S.Hint>
        </div>
      )}
      {building.status !== 'ready' && !job && (
        <S.Hint>
          <Hammer size={12} /> Work on this site is under way.
        </S.Hint>
      )}
      {collectable && own && makes && renderProduce(makes)}
      {own && makes && renderGround(makes)}
      {own && building.item === WAGON_YARD && renderWagons()}
      {!own && building.rate > 0 && <p>{rate(building.rate)} an hour</p>}
      {room && (
        <StockMeter
          icon={building.item}
          label={`${label(building.item)} space`}
          max={room.capacity}
          of="spaces used"
          pace={`${count(Math.max(0, room.capacity - room.used))} free`}
          value={room.used}
        />
      )}
      {own && building.item === 'treasury' && <p>{count(tribe?.treasury)} TNB</p>}
      {crafts.length > 0 && (
        <W.Works aria-label={`Work at the ${name}`}>
          {crafts.map((entry) => (
            <li key={entry.id}>
              <ItemIcon item={entry.item} size={18} />
              <span>
                {memberName(state, entry.user_id)} · {goodsName(entry.item, entry.quantity)}
              </span>
              <small>
                {isWaiting(entry, now) ? 'Queued, done' : 'Done'} {clock(Date.parse(entry.end_at), now)}
              </small>
            </li>
          ))}
        </W.Works>
      )}
      {building.remaining_seconds !== null && building.remaining_seconds !== undefined && (
        <S.Hint>
          This plot's ground holds enough for about {duration(building.remaining_seconds)} at this rate. Upgrading digs
          faster, without adding any.
        </S.Hint>
      )}
      {weapon && (
        <S.Hint>
          <Crosshair size={12} /> {count(weapon.damage)} damage · range {weapon.range} plots
          {unit && (
            <>
              {' · '}
              {unit.armed === false ? 'Needs ammunition' : 'Armed'}
            </>
          )}
        </S.Hint>
      )}
      {weapon && unit && own && (
        <S.Hint>
          {listed
            ? 'It stays here and cannot fire while listed for sale.'
            : 'It belongs to the country. Only the leader launches attacks, moves or sells it.'}
        </S.Hint>
      )}
      {kind === 'defense' && (
        <S.Hint>
          <Shield size={12} /> Protects only this plot. Incoming damage wears down its health before reaching the
          target, weakest defense first. A defense is never moved or sold.
        </S.Hint>
      )}
      {offered && (
        <UpgradeOffer
          act={act}
          building={building}
          busy={busy}
          go={go}
          now={now}
          onChanged={onChanged}
          onSource={onSource}
          plot={plot}
          source={source}
          state={state}
          tribe={tribe}
        />
      )}
      {actionable && (
        <S.Actions>
          {weapon && unit && go && (
            <S.Button $secondary onClick={() => go(`military?weapon=${unit.id}`)}>
              {leader && !listed ? 'Move or re-arm in Military' : 'See it in Military'}
            </S.Button>
          )}
          {finishable && job && (
            <TnbButton
              aria-expanded={finishing}
              onClick={() => {
                setCancelledJob(null);
                setPricedJob(finishing ? null : job.id);
              }}
              price={speedUpPrice(job, now)}
              ref={finishButton}
              title="See what the price covers before you pay"
            >
              Finish now
            </TnbButton>
          )}
          {cancellable && (
            <S.Button
              $secondary
              aria-expanded={cancelling}
              disabled={busy}
              onClick={() => {
                setPricedJob(null);
                setCancelledJob(cancelling ? null : (job?.id ?? null));
              }}
              ref={cancelButton}
            >
              <X size={16} /> {job?.kind === 'repair' || job?.kind === 'rearm' ? cancelText : cancelBuildText}
            </S.Button>
          )}
          {demolishable && (
            <S.Button
              $variant="danger"
              aria-describedby={demolishBlocker ? demolishReasonId : undefined}
              aria-expanded={confirming}
              disabled={busy || !!demolishBlocker}
              onClick={() => setConfirming((value) => !value)}
              ref={demolishButton}
            >
              Demolish · no refund
            </S.Button>
          )}
          {alike > 1 && (
            <S.Button $secondary onClick={onSelectAll} type="button">
              <SquareDashedMousePointer size={16} /> Select all {count(alike)} {pluralName(catalog, building.item)}
            </S.Button>
          )}
        </S.Actions>
      )}
      {finishing && job && (
        <W.Price>
          <Finish
            account={payFrom}
            act={act}
            busy={busy}
            job={job}
            now={now}
            onAccount={setPayFrom}
            onClose={handleCloseFinish}
            onPaid={handlePaid}
            queue={workQueue(state, now, job.user_id)}
            state={state}
            tribe={tribe}
          />
        </W.Price>
      )}
      {cancelling && job && (
        <CancelWork
          act={act}
          busy={busy}
          job={job}
          now={now}
          onCancelled={handleCancelled}
          onKeep={handleKeepWork}
          queue={workQueue(state, now, job.user_id)}
          state={state}
        />
      )}
      {demolishable && demolishBlocker && <S.Hint id={demolishReasonId}>{demolishBlocker}</S.Hint>}
      {confirming && demolishable && !demolishBlocker && (
        <W.Confirm aria-label="Confirm demolition" role="group">
          <p>
            <strong>
              Demolish this {name}
              {kind === 'building' ? ` (level ${building.level})` : ''}?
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
        <S.Hint>A permanent home. This house cannot be demolished.</S.Hint>
      )}
      {town && <S.Hint>{TOWN_NOTES[building.item]}</S.Hint>}
    </S.Card>
  );
};

// What stands on the open plot. An entry opens its building, which then takes the list's place under the plot map. While
// several things are selected together, an entry adds its building or takes it away.
export const EntityList = ({
  buildings,
  group = null,
  now,
  onSelect,
  state,
}: {
  buildings: TribesBuilding[];
  // Everything selected together, or null while one thing is opened at a time
  group?: number[] | null;
  now: number;
  // An entry was chosen. `more` says Shift, Ctrl or ⌘ was held, which selects it with the rest.
  onSelect: (id: number, more: boolean) => void;
  state: TribesState;
}) => (
  <W.Entities>
    {buildings.map((building) => {
      const job = workOn(state.jobs, building.id);
      return (
        <W.Entity
          $selected={!!group?.includes(building.id)}
          aria-pressed={group ? group.includes(building.id) : undefined}
          data-building-id={building.id}
          key={building.id}
          onClick={(event: MouseEvent) => onSelect(building.id, event.shiftKey || event.ctrlKey || event.metaKey)}
          type="button"
        >
          <ItemIcon item={building.item} size={26} />
          <W.EntityMain>
            {label(building.item)}
            <small>
              Tile {building.x + 1}, {building.y + 1} · {statusText(state.catalog, building)}
              {job ? ` · ${Math.floor(jobFraction(job, now) * 100)}%` : ''}
            </small>
            {job && (
              <W.EntityWho>
                <PlayerAvatar
                  avatar={memberAvatar(state, job.user_id)}
                  name={memberName(state, job.user_id)}
                  size={16}
                />
                {workText(state, job, now)}
              </W.EntityWho>
            )}
          </W.EntityMain>
          <Health
            compact
            down={isCapital(state.catalog, building.item) ? 'Fallen' : undefined}
            entity={building}
            name={label(building.item)}
          />
        </W.Entity>
      );
    })}
  </W.Entities>
);

export const TileCard = ({
  catalog,
  reach,
  terrain,
  tile,
}: {
  catalog: Catalog;
  // How many tiles past its walls a production building works on this plot. Left out or null where a building makes
  // the same wherever on its ground it stands.
  reach?: number | null;
  terrain: string;
  tile: Cell;
}) => {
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
          {reach != null
            ? `A ${label(harvester).toLowerCase()} built on this ground draws ${label(resource).toLowerCase()} from it, and works every free tile of it within ${reach === 1 ? 'a tile' : `${reach} tiles`} of its walls. The more of this ground around it, the more it makes.`
            : `A ${label(harvester).toLowerCase()} on or beside this ground draws ${label(resource).toLowerCase()} from it. How rich it is shows once something is built.`}
        </S.Muted>
      )}
      {VEIN_TERRAINS.includes(terrain) && <S.Hint>A mineral vein: a house cannot be built over it.</S.Hint>}
    </S.Card>
  );
};
