import {useEffect, useMemo, useRef, useState} from 'react';
import {Check, Clock, Eye, Globe, Lock, Pickaxe, Plus} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';
import {captureGameplayEvent} from 'utils/gameplayAnalytics';

import ItemIcon from '../art/ItemIcon';
import {
  count,
  distance,
  duration,
  isFacility,
  label,
  memberName,
  ownedPlots,
  plotName,
  plural,
  time,
  tribeName,
} from '../common';
import Emblem from '../components/Emblem';
import EmptyState from '../components/EmptyState';
import {clearRequestedPlot, requestedPlot, requestPlot} from '../plotRequest';
import {queueTime} from '../Workers/Queue/Teammates';
import {gatherRate, upgradeFor, upgradeStatus} from '../Workers/rules';
import {a} from '../Workers/words';
import WorldMap from '../WorldMap';

import PlotUpgrade from './PlotUpgrade';
import * as S from './Styles';

const World = (props: TribesPanelProps) => {
  // Production can send the player here to upgrade a plot: the map opens on it with the order ready
  const [selected, setSelected] = useState<number | null>(() => requestedPlot('upgrade'));
  const {act, busy, canPlay, go, now, state, tribe} = props;
  const lastBlocker = useRef('');
  const upgrading = useRef(requestedPlot('upgrade'));
  const plot =
    state.plots.find((entry) => entry.id === selected) ??
    state.plots.find((entry) => entry.tribe_id === tribe?.id && entry.price === 0) ??
    state.plots.find((entry) => entry.tribe_id === tribe?.id) ??
    state.plots[0];
  const owner = state.tribes.find((entry) => entry.id === plot?.tribe_id);
  const costs = plot?.claim_costs ?? {};
  const materialsMissing = Object.entries(costs).some(([item, quantity]) => (tribe?.inventory?.[item] ?? 0) < quantity);
  const pendingClaim = state.plots.find((entry) => entry.claim?.tribe_id === tribe?.id && entry.claim);
  const settlementSeconds = plot?.settlement_seconds ?? state.catalog.balance?.settlement_seconds ?? 0;
  const queueEnds = Math.max(
    now,
    ...state.jobs
      .filter((job) => job.user_id === state.viewer?.id && ['working', 'queued'].includes(job.status))
      .map((job) => Date.parse(job.end_at)),
  );
  const settlementEnds = queueEnds + settlementSeconds * 1000;
  const queueFull =
    settlementEnds > Math.min(now + state.catalog.queue_seconds * 1000, Date.parse(state.tournament.ends_at));
  const adjacent = !!plot && state.plots.some((entry) => entry.tribe_id === tribe?.id && distance(entry, plot) === 1);
  const units = state.units.filter((entry) => entry.tribe_id === owner?.id);
  const production = state.jobs.filter(
    (entry) =>
      entry.tribe_id === owner?.id && ['working', 'queued'].includes(entry.status) && state.catalog.units[entry.item],
  );
  // Weapons standing on the selected plot draw their reach on the map
  const reach = Math.max(
    0,
    ...state.units
      .filter((entry) => entry.plot_id === plot?.id)
      .map((entry) => state.catalog.units[entry.item]?.range ?? 0),
  );
  const resource = plot ? state.catalog.land[plot.terrain]?.resource : undefined;
  // A plot carries two sorts of building: the one upgrade its land can take, and any facility of the tribe
  const upgrade = plot ? upgradeFor(state.catalog, plot.terrain) : undefined;
  const built = !!plot && !!upgrade && plot.buildings.includes(upgrade);
  const facilities = plot ? plot.buildings.filter((building) => isFacility(state.catalog, building)) : [];
  // Only the viewer's own tribe is known to be building something
  const ours = !!plot && !!owner && owner.id === tribe?.id;
  const ownUpgrade = plot && ours ? upgradeStatus(state, tribe, plot) : null;
  // The tribe's own land, each plot with the upgrade it has, is getting or could take
  const land = ownedPlots(state, tribe).map((entry) => ({plot: entry, upgrade: upgradeStatus(state, tribe, entry)}));
  const upgradable = land.filter((entry) => entry.upgrade).length;
  const upgraded = land.filter((entry) => entry.upgrade?.state === 'built').length;
  const plotId = plot?.id;
  const ranges = useMemo(
    () => (plotId !== undefined && reach ? [{plotId, radius: reach}] : undefined),
    [plotId, reach],
  );
  const phase = state.tournament.status === 'active' && !canPlay && !!tribe ? 'cutoff_passed' : state.tournament.status;
  let viewerRole = 'member';
  if (!state.viewer) viewerRole = 'guest';
  else if (!state.viewer.is_participant) viewerRole = 'spectator';
  else if (!tribe) viewerRole = 'unassigned';
  let purchaseBlocker: string | null = null;
  if (plot && !owner) {
    if (!state.viewer) purchaseBlocker = 'authentication_required';
    else if (!state.viewer.is_participant) purchaseBlocker = 'spectator';
    else if (!tribe) purchaseBlocker = 'unassigned';
    else if (!canPlay) purchaseBlocker = phase;
    else if (plot.claim) purchaseBlocker = 'land_reserved';
    else if (pendingClaim) purchaseBlocker = 'settlement_in_progress';
    else if (!adjacent) purchaseBlocker = 'non_adjacent_land';
    else if ((tribe.treasury ?? 0) < plot.price) purchaseBlocker = 'treasury_balance';
    else if (materialsMissing) purchaseBlocker = 'warehouse_balance';
    else if (queueFull) purchaseBlocker = 'worker_queue_full';
  }

  useEffect(() => {
    // Only the first card opens with the order ready; choosing the plot again later starts closed
    upgrading.current = null;
    if (requestedPlot('upgrade') === null) return undefined;
    // The section first settles at its own top; on a narrow screen the plot's card is then brought into view
    const timer = window.setTimeout(() => {
      clearRequestedPlot();
      document.getElementById('plot')?.scrollIntoView?.({behavior: 'smooth', block: 'nearest'});
    }, 80);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    // The selected plot and fixed reason define an exposure; fresh polling snapshots do not repeat it.
    const key = `${plotId ?? ''}:${purchaseBlocker ?? ''}:${phase}:${viewerRole}`;
    if (key === lastBlocker.current) return;
    lastBlocker.current = key;
    if (purchaseBlocker)
      captureGameplayEvent('game_action_blocker_viewed', 'tribes', {
        action: 'purchase_land',
        phase,
        viewer_role: viewerRole,
        reason: purchaseBlocker,
        section: 'world',
      });
  }, [phase, plotId, purchaseBlocker, viewerRole]);

  const handleGather = (id: number) => {
    requestPlot(id, 'gather');
    go?.('production');
  };

  const renderBuilder = () => {
    const job = ownUpgrade?.job;
    if (!job) return null;
    const mine = job.user_id === state.viewer?.id;
    let doing = mine ? 'You have it queued' : `${memberName(state, job.user_id)} has it queued`;
    if (job.status === 'working')
      doing = mine ? 'You are building it' : `${memberName(state, job.user_id)} is building it`;
    return `${doing} · ready around ${time(job.end_at)}`;
  };

  return (
    <S.Grid $wide>
      <S.Card $dark $flush>
        <S.MapHead>
          <S.PanelTitle>
            <div>
              <S.Eyebrow $light>
                <Globe size={14} /> Tournament {state.tournament.id}
              </S.Eyebrow>
              <h2>The world</h2>
            </div>
            <S.Actions>
              <S.Badge $tone="dark">{plural(state.plots.length, 'plot')}</S.Badge>
              <S.Badge $tone="dark">{plural(state.tribes.length, 'tribe')}</S.Badge>
            </S.Actions>
          </S.PanelTitle>
          <S.Muted $dark style={{margin: 0}}>
            Select a plot to inspect its resources, owner, and military. Expansion must touch your existing land,
            including diagonals. Reserved land becomes usable only when settlement finishes.
          </S.Muted>
        </S.MapHead>
        {!state.plots.length ? (
          <S.MapFrame style={{paddingBottom: 18}}>
            <EmptyState dark scene="map" title="No land to show yet">
              The world is generated when the tournament starts. Every tribe receives comparable shared plots with
              access to essential resources.
            </EmptyState>
          </S.MapFrame>
        ) : (
          <>
            <S.MapFrame>
              <WorldMap
                canExpand={canPlay}
                onSelect={setSelected}
                ranges={ranges}
                selectedId={plot?.id}
                state={state}
                tribe={tribe}
              />
            </S.MapFrame>
            {!!land.length && (
              <S.Land>
                <S.LandHead>
                  <span id="world-land">Your tribe’s land</span>
                  <small>
                    Outlined in gold on the map
                    {!!upgradable && ` · ${upgraded} of ${upgradable} upgraded`}
                  </small>
                </S.LandHead>
                <S.LandPlots aria-labelledby="world-land" role="group">
                  {land.map(({plot: entry, upgrade: status}) => (
                    <S.LandPlot
                      aria-pressed={entry.id === plot?.id}
                      data-land={entry.id}
                      key={entry.id}
                      onClick={() => setSelected(entry.id)}
                      type="button"
                    >
                      <ItemIcon item={entry.terrain} size={26} />
                      <span>
                        {plotName(entry)}
                        <small>
                          {status?.state === 'built' && (
                            <>
                              <Check size={10} strokeWidth={3.2} /> {label(status.item)}
                            </>
                          )}
                          {status?.state === 'rising' && (
                            <>
                              <Clock size={10} strokeWidth={2.8} /> {label(status.item)} on its way
                            </>
                          )}
                          {status?.state === 'none' && (
                            <>
                              <Plus size={10} strokeWidth={3.2} /> Can take {a(label(status.item).toLowerCase())}
                            </>
                          )}
                          {!status && 'No upgrade for this land'}
                        </small>
                      </span>
                    </S.LandPlot>
                  ))}
                </S.LandPlots>
              </S.Land>
            )}
            <S.Legend>
              {Object.entries(state.catalog.land).map(([terrain, entry]) => (
                <S.LegendItem key={terrain}>
                  <ItemIcon item={terrain} size={26} />
                  <span>
                    {label(terrain)}
                    <small>
                      {label(entry.resource)} · {state.catalog.balance?.land_costs.tnb ?? entry.price} TNB + materials
                    </small>
                  </span>
                </S.LegendItem>
              ))}
            </S.Legend>
          </>
        )}
      </S.Card>
      <S.Stack>
        {plot && (
          <S.Card id="plot" key={plot.id}>
            <S.PlotHead>
              <S.PlotArt $color={owner?.color}>
                <ItemIcon item={plot.terrain} size={52} />
              </S.PlotArt>
              <div>
                <S.Eyebrow style={{marginBottom: 4}}>
                  Plot {plot.x + 1}, {plot.y + 1}
                </S.Eyebrow>
                <h2>{label(plot.terrain)}</h2>
              </div>
              {owner && plot.price === 0 && (
                <S.Badge $tone="gold" style={{marginLeft: 'auto'}}>
                  Home
                </S.Badge>
              )}
            </S.PlotHead>
            <S.Row>
              <span>Owner</span>
              {owner ? (
                <S.RowMain style={{flex: 'none'}}>
                  <Emblem color={owner.color} emblem={owner.emblem} image={owner.emblem_image} size={22} />
                  <strong>{owner.name}</strong>
                </S.RowMain>
              ) : (
                <strong>{plot.claim ? 'Settlement reserved' : 'Unclaimed'}</strong>
              )}
            </S.Row>
            <S.Row>
              <span>Resource</span>
              <S.RowMain style={{flex: 'none'}}>
                {resource && <ItemIcon item={resource} size={22} />}
                <strong>{label(resource ?? '')}</strong>
              </S.RowMain>
            </S.Row>
            {ours && resource && (
              <S.Row>
                <span>You gather</span>
                <S.RowValue>
                  <strong>
                    {count(gatherRate(state, tribe, plot))} {label(resource).toLowerCase()} an hour
                  </strong>
                  {ownUpgrade?.state === 'none' && (
                    <small>
                      {count(gatherRate(state, tribe, plot) + 10)} with {a(label(ownUpgrade.item).toLowerCase())}
                    </small>
                  )}
                </S.RowValue>
              </S.Row>
            )}
            <S.Row>
              <span>Land upgrade</span>
              {upgrade && built && (
                <S.Structures>
                  <span>
                    <ItemIcon item={upgrade} size={20} />
                    {label(upgrade)} · +10 an hour
                  </span>
                </S.Structures>
              )}
              {upgrade && !built && (
                <S.RowValue>
                  <strong>{ownUpgrade?.state === 'rising' ? `${label(upgrade)} on its way` : 'None yet'}</strong>
                  {ownUpgrade?.state === 'rising' && <small>{renderBuilder()}</small>}
                </S.RowValue>
              )}
              {!upgrade && <strong>None for this land</strong>}
            </S.Row>
            {!!facilities.length && (
              <S.Row>
                <span>Tribe facilities</span>
                <S.Structures>
                  {facilities.map((building) => (
                    <span key={building}>
                      <ItemIcon item={building} size={20} />
                      {label(building)}
                    </span>
                  ))}
                </S.Structures>
              </S.Row>
            )}
            {!!reach && (
              <S.Row>
                <span>Weapons here reach</span>
                <strong>{plural(reach, 'plot')}</strong>
              </S.Row>
            )}
            {!owner && plot.claim && (
              <S.Banner $tone="gold" style={{marginTop: 12}}>
                <div>
                  <strong>{tribeName(state, plot.claim.tribe_id)} is settling this plot.</strong>
                  <p>
                    Estimated finish {queueTime(plot.claim.end_at)}. This land cannot be used or extend territory until
                    then.
                  </p>
                  {plot.claim.tribe_id === tribe?.id && (
                    <S.Hint>
                      {memberName(state, plot.claim.user_id)}’s worker is assigned. Cancellation returns the reserved
                      TNB and materials and releases the plot.
                    </S.Hint>
                  )}
                  {canPlay && plot.claim.user_id === state.viewer?.id && (
                    <S.Button
                      $size="small"
                      $variant="danger"
                      disabled={busy}
                      onClick={() => act('cancel_job', {job_id: plot.claim!.job_id})}
                      type="button"
                    >
                      Cancel settlement
                    </S.Button>
                  )}
                </div>
              </S.Banner>
            )}
            {!owner && !plot.claim && (
              <>
                <S.Row>
                  <span>Settlement cost</span>
                  <S.RowMain style={{flex: 'none'}}>
                    <ItemIcon item="tnb" size={20} />
                    <strong>{count(plot.price)} TNB</strong>
                  </S.RowMain>
                </S.Row>
                {Object.entries(costs).map(([item, quantity]) => (
                  <S.Row key={item}>
                    <S.RowMain>
                      <ItemIcon item={item} size={22} />
                      <span>{label(item)}</span>
                    </S.RowMain>
                    <S.RowValue>
                      <strong>{count(quantity)}</strong>
                      <small>{count(tribe?.inventory?.[item])} in warehouse</small>
                    </S.RowValue>
                  </S.Row>
                ))}
                <S.Muted style={{marginTop: 12}}>
                  Reserve TNB from the treasury and materials from the warehouse. Settlement takes{' '}
                  {duration(settlementSeconds)} in your worker queue. The whole tribe can use the plot once it finishes.
                </S.Muted>
                {canPlay && adjacent && !pendingClaim && (
                  <S.Hint style={{marginBottom: 10}}>
                    Estimated finish {queueTime(new Date(settlementEnds).toISOString())}
                  </S.Hint>
                )}
                <S.Button
                  $block
                  disabled={busy || !!purchaseBlocker}
                  onClick={() => act('purchase_land', {plot_id: plot.id})}
                >
                  {adjacent ? 'Queue settlement' : 'Settle connecting plots first'}
                </S.Button>
                {pendingClaim && (
                  <S.Hint style={{marginTop: 8}}>
                    Your tribe already has a settlement underway. Finish or cancel it before claiming another plot.
                  </S.Hint>
                )}
                {!adjacent && (
                  <S.Hint style={{marginTop: 8}}>
                    Your tribe must own a plot touching this one before you can settle it. Diagonal neighbors count.
                    Pending claims do not count as owned land.
                  </S.Hint>
                )}
                {canPlay && materialsMissing && (
                  <S.Hint style={{marginTop: 8}}>
                    The warehouse needs more settlement materials. Gather, craft or deposit them before claiming this
                    plot.
                  </S.Hint>
                )}
                {canPlay && queueFull && (
                  <S.Hint style={{marginTop: 8}}>
                    Settlement must fit within your worker queue and finish before the tournament ends. Complete or
                    cancel some work first.
                  </S.Hint>
                )}
                {canPlay && adjacent && (tribe?.treasury ?? 0) < plot.price && (
                  <S.Hint style={{marginTop: 8}}>
                    The treasury holds {count(tribe?.treasury)} TNB. Deposit more in Inventory to afford this plot.
                  </S.Hint>
                )}
              </>
            )}
            {ours && resource && canPlay && (
              <S.Button $block $secondary onClick={() => handleGather(plot.id)} style={{marginTop: 14}} type="button">
                <Pickaxe aria-hidden size={16} /> Gather {label(resource).toLowerCase()} here
              </S.Button>
            )}
            {ownUpgrade && (
              <PlotUpgrade
                {...props}
                key={`${state.tournament.id}:${state.viewer?.id}:${tribe?.id}:${plot.id}`}
                plot={plot}
                startOpen={upgrading.current === plot.id}
                upgrade={ownUpgrade}
              />
            )}
          </S.Card>
        )}
        {owner && (
          <S.Card key={`intelligence:${owner.id}`}>
            <S.Eyebrow>
              <Eye size={14} /> Public intelligence
            </S.Eyebrow>
            <S.PlotHead style={{marginBottom: 6}}>
              <Emblem color={owner.color} emblem={owner.emblem} image={owner.emblem_image} size={36} />
              <h2>{owner.name}</h2>
            </S.PlotHead>
            <S.Muted>{owner.motto || owner.description}</S.Muted>
            {!units.length && !production.length && (
              <EmptyState scene="watch" title="No army in sight">
                This tribe has no military units or production to report.
              </EmptyState>
            )}
            {units.map((unit) => (
              <S.Row key={unit.id}>
                <S.RowMain>
                  <ItemIcon item={unit.item} size={32} />
                  <div>
                    <strong>
                      {count(unit.quantity)} {label(unit.item)}
                    </strong>
                    <small>
                      {state.catalog.units[unit.item]
                        ? `${count(state.catalog.units[unit.item].damage * unit.quantity)} damage · range ${state.catalog.units[unit.item].range}`
                        : `${count((state.catalog.defenses[unit.item] ?? 0) * unit.quantity)} defense`}
                    </small>
                    <small>
                      <S.ProfileLink to={`/profile/${unit.controller_id}`}>
                        {memberName(state, unit.controller_id)}
                      </S.ProfileLink>{' '}
                      · {plotName(state.plots.find((entry) => entry.id === unit.plot_id) ?? plot!)}
                    </small>
                  </div>
                </S.RowMain>
                {state.catalog.units[unit.item] &&
                  (unit.target_id === undefined ? (
                    <S.Badge $tone="neutral">
                      <Lock size={11} /> Target classified
                    </S.Badge>
                  ) : (
                    <S.Badge $tone="ember">{tribeName(state, unit.target_id)}</S.Badge>
                  ))}
              </S.Row>
            ))}
            {production.map((job) => (
              <S.Row key={job.id}>
                <S.RowMain>
                  <ItemIcon item={job.item} size={32} />
                  <strong>
                    {job.quantity - job.completed} {label(job.item)}
                  </strong>
                </S.RowMain>
                <S.Badge $tone="gold">In production</S.Badge>
              </S.Row>
            ))}
          </S.Card>
        )}
      </S.Stack>
    </S.Grid>
  );
};

export default World;
