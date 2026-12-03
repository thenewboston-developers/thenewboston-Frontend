import {useEffect, useId, useMemo, useRef, useState} from 'react';
import {useLocation, useNavigate} from 'react-router-dom';
import {ChevronDown, ChevronUp, Hourglass, LoaderCircle, MapPin, Mountain, RefreshCw, Waves} from 'lucide-react';

import {getTribesPlot} from 'api/tribes';
import {
  Tribe,
  TribesAccount,
  TribesJob,
  TribesPanelProps,
  TribesPlot,
  TribesPlotDetail,
  TribesState,
  TribesUnit,
} from 'types/tribes';

import {count, date, distance, duration, label, memberName, ownedPlots, plotName} from '../common';
import Flag from '../components/Flag';
import {goodsName} from '../Inventory/model';
import {PLOT_TILES} from '../IsoMap/placement';
import {prefersReducedMotion} from '../IsoMap/support';
import {Cell} from '../mapGeometry';
import PlotMap, {PlotSelection} from '../PlotMap';
import {checkPlotPlacement, footprintSize, terrainAt} from '../PlotMap/model';
import * as S from '../Styles';
import {errorMessage} from '../useTribes';
import WorldMap, {MapRange} from '../WorldMap';
import {capitalOf} from '../WorldMap/terrain';

import Build, {buildChoices, listWords, schedule, workBlocker} from './Build';
import {EntityCard, EntityList, TileCard} from './Details';
import * as W from './Styles';

const NONE: never[] = [];
// How many of the viewer's plots the list shows until the player asks for all of them
const OWNED_PREVIEW = 6;
// How often the open plot is read again when the snapshot shows no change there. Goods pile up in its buildings, and
// other countries' sites finish, without a sign in the snapshot.
const REFRESH = 60000;

// Why the viewer cannot claim a neighbouring plot right now, checked in the server's order: the treasury, then whether
// settling fits before the tournament ends and within the viewer's work queue, then country storage. Null when nothing
// stands in the way.
const claimBlocker = (state: TribesState, tribe: Tribe, plot: TribesPlot, now: number) => {
  if ((tribe.treasury ?? 0) < plot.price)
    return `The treasury holds ${count(tribe.treasury)} TNB, and claiming costs ${count(plot.price)} TNB.`;
  return workBlocker({
    needs: plot.claim_costs ?? {},
    now,
    seconds: plot.settlement_seconds ?? 0,
    source: 'tribe',
    state,
    what: 'claim',
  });
};

// Keeps a footprint whose size changed inside the plot
const fitInside = (cell: Cell, size: number) => ({
  x: Math.min(cell.x, PLOT_TILES - size),
  y: Math.min(cell.y, PLOT_TILES - size),
});

// The plot a player starts on without a link: their country's capital, or else its first plot. Spectators and players
// without a country start with none.
const homePlot = (state: TribesState, tribe?: Tribe) => {
  if (!tribe) return null;
  return capitalOf(state.plots, tribe.id)?.id ?? ownedPlots(state, tribe)[0]?.id ?? null;
};

// The country's plots in the order their list usually shows them: the capital, then the rest as the world lists them
const plotListOrder = (state: TribesState, tribe?: Tribe) => {
  if (!tribe) return [];
  const capital = capitalOf(state.plots, tribe.id)?.id;
  return ownedPlots(state, tribe)
    .map((entry) => entry.id)
    .sort((first, second) => Number(second === capital) - Number(first === capital));
};

// What the snapshot says about one plot: its owner and claim, what stands on it, the country's work there and the
// weapons deployed on it. Between snapshots that agree on all of this, only time changes the plot's detail.
const plotSignature = (plotId: number | null, plots: TribesPlot[], jobs: TribesJob[], units: TribesUnit[]) => {
  const plot = plots.find((entry) => entry.id === plotId);
  return JSON.stringify([
    plot ? [plot.tribe_id, plot.claim?.id ?? null, plot.buildings] : null,
    jobs.filter((job) => job.plot_id === plotId).map((job) => [job.id, job.status, job.end_at]),
    units.filter((unit) => unit.plot_id === plotId).map((unit) => [unit.id, unit.x, unit.y]),
  ]);
};

// The Build list starts on a house wherever one can stand, and otherwise on the first thing that can
const startingItem = (choices: string[]) => (choices.includes('house') ? 'house' : choices[0]);

const World = ({act, busy, canPlay, go, now, state, tribe}: TribesPanelProps) => {
  // A plot opened from a link, such as from the overview's map. Without one, a player starts on their capital.
  const location = useLocation();
  const linked = Number(new URLSearchParams(location.search).get('plot')) || null;
  const [anchor, setAnchor] = useState<Cell | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [chosenItem, setChosenItem] = useState('house');
  const [detail, setDetail] = useState<TribesPlotDetail | null>(null);
  const [error, setError] = useState('');
  const [focusId] = useState(linked);
  // Goes up with each "Build here", which hands the keyboard focus to the Build panel
  const [focusRequest, setFocusRequest] = useState(0);
  const [loading, setLoading] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [plotId, setPlotId] = useState<number | null>(() => linked ?? homePlot(state, tribe));
  const [plotOrder, setPlotOrder] = useState(() => plotListOrder(state, tribe));
  const [selection, setSelection] = useState<PlotSelection | null>(null);
  const [showAllPlots, setShowAllPlots] = useState(false);
  const [source, setSource] = useState<TribesAccount>('tribe');
  const {catalog} = state;
  const claimReasonId = useId();
  const leader = !!tribe && tribe.leader_id === state.viewer?.id;
  // Where the focus goes once a demolished building's card goes away
  const listHeading = useRef<HTMLHeadingElement>(null);
  // A new minute reads the open plot again
  const minute = Math.floor(Date.parse(state.server_time) / REFRESH);
  const navigate = useNavigate();
  const ownedHeading = useId();
  const plot = state.plots.find((entry) => entry.id === plotId);
  const adjacent =
    !!plot &&
    !plot.tribe_id &&
    state.plots.some((entry) => entry.tribe_id === tribe?.id && distance(entry, plot) === 1);
  const choices = useMemo(() => buildChoices(catalog, plot?.terrain), [catalog, plot?.terrain]);
  const item = choices.includes(chosenItem) ? chosenItem : (startingItem(choices) ?? chosenItem);
  // A link can name a plot this world does not have. It is never asked for.
  const known = !!plot;
  const own = !!plot && !!tribe && plot.tribe_id === tribe.id;
  const building = own && canPlay;
  const owner = state.tribes.find((entry) => entry.id === plot?.tribe_id);
  // The open plot's error, whose Retry button goes away with it
  const plotAlert = useRef<HTMLDivElement>(null);
  const plotCard = useRef<HTMLDivElement>(null);
  // Where the focus goes when Retry takes the error away
  const plotHeading = useRef<HTMLHeadingElement>(null);
  // The buttons that open the country's plots, which a new snapshot must not take from under the focus
  const plotList = useRef<HTMLDivElement>(null);
  // The player picked a plot on the world map or in the list of their plots, so its card should come into view
  const reveal = useRef(false);
  // The selected plot's detail. Until it arrives, the plot map keeps showing the plot that was open before, faded.
  const shown = detail && detail.plot.id === plotId ? detail : null;
  const selected =
    selection?.kind === 'entity' ? shown?.buildings.find((entry) => entry.id === selection.id) : undefined;
  const selectedTerrain = selection?.kind === 'tile' && shown ? terrainAt(shown, selection) : undefined;
  const signature = useMemo(
    () => plotSignature(plotId, state.plots, state.jobs, state.units),
    [plotId, state.jobs, state.plots, state.units],
  );
  const size = footprintSize(catalog, item);
  const check = useMemo(
    () => (placing && anchor && shown ? checkPlotPlacement({anchor, detail: shown, item, size}) : null),
    [anchor, item, placing, shown, size],
  );
  const stale = !!detail && !shown;
  // A selected weapon shows its reach and its target on the world map
  const weapon = selected && catalog.units[selected.item];
  const ranges: MapRange[] = useMemo(
    () => (weapon && plotId !== null ? [{plotId, radius: weapon.range}] : NONE),
    [plotId, weapon],
  );
  const target = weapon ? state.units.find((unit) => unit.id === selected?.id)?.target_id : undefined;
  const targets = useMemo(() => (target ? [target] : NONE), [target]);

  const handleAnchor = (cell: Cell) => {
    setAnchor(cell);
    setPlacing(true);
  };

  const handleBuildHere = (tile: Cell) => {
    setAnchor(fitInside(tile, size));
    setPlacing(true);
    setFocusRequest((value) => value + 1);
  };

  const handleCancel = () => {
    if (placing) handleStopPlacing();
    else setSelection(null);
  };

  // A larger footprint moves the chosen spot only as far as it must to stay inside the plot. A spot that need not move
  // stays the same spot, so the tile fields keep whatever was typed into them.
  const handleItem = (next: string) => {
    setChosenItem(next);
    setPlacing(true);
    setAnchor((current) => {
      if (!current) return current;
      const fitted = fitInside(current, footprintSize(catalog, next));
      return fitted.x === current.x && fitted.y === current.y ? current : fitted;
    });
  };

  const handleQueue = async () => {
    if (!anchor || !plot || !check?.valid) return;
    const success = await act('queue_job', {
      destination: 'tribe',
      item,
      kind: catalog.buildings[item] ? 'build' : 'craft',
      plot_id: plot.id,
      quantity: 1,
      source,
      tile_x: anchor.x,
      tile_y: anchor.y,
    });
    if (success) {
      setAnchor(null);
      setPlacing(false);
      setAttempt((value) => value + 1);
    }
  };

  // A demolished building's card and entry go away, and the focus with them, so the focus moves to the list of what is
  // left. The selection clears if it was that building, and stays on what the player opened since.
  const handleRemoved = (id: number) => {
    listHeading.current?.focus({preventScroll: true});
    setSelection((current) => (current?.kind === 'entity' && current.id === id ? null : current));
    setAttempt((value) => value + 1);
  };

  const handleSelectEntity = (id: number) => {
    handleStopPlacing();
    setSelection({id, kind: 'entity'});
  };

  const handleSelectPlot = (id: number) => {
    reveal.current = true;
    setPlotId(id);
    navigate({search: `?plot=${id}`}, {replace: true});
  };

  const handleStopPlacing = () => {
    setAnchor(null);
    setPlacing(false);
  };

  useEffect(() => {
    if (linked) setPlotId(linked);
  }, [linked]);

  // Another plot starts with nothing selected or being placed, and its Build list starts over
  useEffect(() => {
    setAnchor(null);
    setChosenItem('house');
    setPlacing(false);
    setSelection(null);
  }, [plotId]);

  // Read the plot when it is opened, after an action here changes it, when the snapshot shows a change there, and
  // once a minute. The plot on screen stays while its next version loads, so the map does not blink or lose the
  // selection.
  useEffect(() => {
    if (plotId === null || !known) {
      setLoading(false);
      return undefined;
    }
    const controller = new AbortController();
    if (plotAlert.current?.contains(document.activeElement)) plotHeading.current?.focus({preventScroll: true});
    setLoading(true);
    setError('');
    getTribesPlot(state.tournament.id, plotId, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setDetail(result);
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(errorMessage(failure));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt, known, minute, plotId, signature, state.tournament.id]);

  // While the focus is in the list of the country's plots, a snapshot never moves or takes away its buttons: plots the
  // country gains join the end, and only plots it lost leave. Otherwise the list keeps its usual order.
  useEffect(() => {
    const usual = plotListOrder(state, tribe);
    const holding = !!plotList.current?.contains(document.activeElement);
    setPlotOrder((current) => {
      const kept = holding ? current.filter((id) => usual.includes(id)) : [];
      const next = holding ? [...kept, ...usual.filter((id) => !kept.includes(id))] : usual;
      return next.length === current.length && next.every((id, index) => id === current[index]) ? current : next;
    });
  }, [state, tribe]);

  useEffect(() => {
    const card = plotCard.current;
    if (!reveal.current || !card) return;
    reveal.current = false;
    if (card.getBoundingClientRect().top > window.innerHeight * 0.7) {
      card.scrollIntoView?.({behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start'});
    }
  }, [plotId]);

  // A claim under way: which country is claiming the plot, how long settling takes and when it is done. The world
  // map's tooltip says so too, but touch screens never show it.
  const renderClaim = () => {
    if (!plot?.claim) return null;
    const {claim} = plot;
    const claimant = state.tribes.find((entry) => entry.id === claim.tribe_id);
    const who = claim.tribe_id === tribe?.id ? 'Your country' : (claimant?.name ?? 'Another country');
    return (
      <S.Banner $tone="gold" style={{marginTop: 18}}>
        <Hourglass size={18} />
        <div>
          <strong>{who} is claiming this plot.</strong>{' '}
          {plot.settlement_seconds ? `Settling takes ${duration(plot.settlement_seconds)}. ` : ''}
          {memberName(state, claim.user_id)}’s claim ends around {date(claim.end_at)},{' '}
          {duration(Math.max(0, Date.parse(claim.end_at) - now) / 1000)} from now.
        </div>
      </S.Banner>
    );
  };

  // Claiming a plot next to the country: what it costs, what the country holds, and why it cannot be claimed yet
  const renderExpand = () => {
    if (!plot || !tribe) return null;
    const blocker = plot.claim ? null : claimBlocker(state, tribe, plot, now);
    const costs = Object.entries(plot.claim_costs ?? {});
    const seconds = plot.settlement_seconds ?? 0;
    const {finish} = schedule(state, now, seconds);
    return (
      <div>
        <h3>Expand your country</h3>
        <S.Muted>
          Costs {count(plot.price)} TNB from the treasury
          {costs.length > 0 &&
            ` plus ${listWords(costs.map(([good, quantity]) => goodsName(good, quantity)))} from country storage`}
          , set aside until the claim completes.
          {seconds > 0 && ` Settling takes ${duration(seconds)} of your work queue.`}
        </S.Muted>
        <S.Hint>
          Treasury: {count(tribe.treasury)} TNB
          {costs.map(
            ([good, quantity]) => ` · ${label(good)}: ${count(tribe.inventory?.[good] ?? 0)} of ${count(quantity)}`,
          )}
        </S.Hint>
        <W.Outlook>
          <W.Problem aria-live="polite" id={claimReasonId}>
            {blocker}
          </W.Problem>
          {!plot.claim &&
            !blocker &&
            Number.isFinite(finish) &&
            `Settled around ${date(new Date(finish).toISOString())} if claimed now.`}
        </W.Outlook>
        <S.Button
          aria-describedby={blocker ? claimReasonId : undefined}
          disabled={busy || !!plot.claim || !!blocker}
          onClick={() => act('purchase_land', {plot_id: plot.id})}
        >
          {plot.claim ? 'Claim in progress' : 'Claim this plot'}
        </S.Button>
      </div>
    );
  };

  // The viewer's own plots as buttons: a way to open one without the map, for screen readers on touch screens. The
  // capital comes first, and a large country lists its first few until the player asks for the rest. Opening a plot
  // never reorders the list, and while the focus is in it, neither does a snapshot.
  const renderOwned = () => {
    if (!tribe) return null;
    const capital = capitalOf(state.plots, tribe.id)?.id;
    const owned = ownedPlots(state, tribe);
    const plots = plotOrder.flatMap((id) => owned.filter((entry) => entry.id === id));
    if (!plots.length) return null;
    const listed = showAllPlots ? plots : plots.slice(0, OWNED_PREVIEW);
    return (
      <W.Owned>
        <h3 id={ownedHeading}>Your country’s plots</h3>
        <W.Plots aria-labelledby={ownedHeading} ref={plotList} role="group">
          {listed.map((entry) => (
            <W.PlotButton
              aria-pressed={entry.id === plotId}
              key={entry.id}
              onClick={() => handleSelectPlot(entry.id)}
              type="button"
            >
              {entry.terrain === 'sea' ? <Waves aria-hidden size={15} /> : <Mountain aria-hidden size={15} />}
              {plotName(entry)}
              {entry.id === capital && <small> Capital</small>}
            </W.PlotButton>
          ))}
          {plots.length > OWNED_PREVIEW && (
            <W.PlotButton aria-expanded={showAllPlots} onClick={() => setShowAllPlots((value) => !value)} type="button">
              {showAllPlots ? 'Show fewer plots' : `Show all ${plots.length} plots`}
              {showAllPlots ? <ChevronUp aria-hidden size={15} /> : <ChevronDown aria-hidden size={15} />}
            </W.PlotButton>
          )}
        </W.Plots>
      </W.Owned>
    );
  };

  // Who holds the plot, or that a country is claiming it
  const renderOwner = () => {
    if (owner)
      return (
        <S.Badge>
          <Flag code={owner.country_code} decorative name={owner.name} size={18} />
          {owner.name}
        </S.Badge>
      );
    const claimant = state.tribes.find((entry) => entry.id === plot?.claim?.tribe_id);
    if (plot?.claim)
      return (
        <S.Badge $tone="gold">
          {claimant && <Flag code={claimant.country_code} decorative name={claimant.name} size={18} />}
          Being claimed
        </S.Badge>
      );
    return <S.Badge>Unclaimed</S.Badge>;
  };

  return (
    <S.Stack>
      <S.Card>
        <S.Eyebrow>
          <MapPin size={14} /> The connected world
        </S.Eyebrow>
        <h2>Countries, coastlines and open water</h2>
        <S.Muted>
          Claim a neighboring plot to grow. Land is never captured. Sea supports fishing and war galleys; houses need
          land.
        </S.Muted>
        <WorldMap
          available
          focusId={focusId}
          onSelect={handleSelectPlot}
          ranges={ranges}
          selectedId={plotId}
          state={state}
          targets={targets}
          tribe={tribe}
        />
        {renderOwned()}
      </S.Card>
      {plotId !== null && !plot && (
        <S.Banner $tone="neutral" role="status">
          <MapPin size={18} />
          <div>
            The linked plot is not on this world’s map. Choose a plot on the map
            {ownedPlots(state, tribe).length ? ' or from your country’s plots' : ''}.
          </div>
        </S.Banner>
      )}
      {plot && (
        <S.Card ref={plotCard} style={{scrollMarginTop: 88}}>
          <S.PanelTitle>
            <div>
              <S.Eyebrow>
                Plot {plot.x + 1}, {plot.y + 1}
              </S.Eyebrow>
              <h2 ref={plotHeading} tabIndex={-1}>
                {plotName(plot)}
              </h2>
            </div>
            {renderOwner()}
          </S.PanelTitle>
          {loading && !detail && <S.Hint role="status">Opening plot…</S.Hint>}
          {error && !detail && (
            <S.Error ref={plotAlert} role="alert">
              {error}
              <S.Button onClick={() => setAttempt((value) => value + 1)}>
                <RefreshCw size={14} /> Retry
              </S.Button>
            </S.Error>
          )}
          {detail && (
            <S.Grid>
              <div>
                <W.MapStage>
                  {/* First in the page's order, as it sits over the map's top left, so Tab reaches Retry first */}
                  {error && !loading && (
                    <W.LoadError ref={plotAlert} role="alert">
                      {error}
                      <S.Button $size="small" onClick={() => setAttempt((value) => value + 1)}>
                        <RefreshCw size={14} /> Retry
                      </S.Button>
                    </W.LoadError>
                  )}
                  <W.MapSurface $stale={stale} aria-busy={stale} inert={stale}>
                    <PlotMap
                      anchor={stale ? null : anchor}
                      detail={detail}
                      now={now}
                      onAnchor={stale ? undefined : handleAnchor}
                      onCancel={stale ? undefined : handleCancel}
                      onSelect={stale ? undefined : setSelection}
                      owner={stale ? state.tribes.find((entry) => entry.id === detail.plot.tribe_id) : owner}
                      placing={!stale && building && placing ? {item} : null}
                      selection={stale ? null : selection}
                      state={state}
                    />
                  </W.MapSurface>
                  {stale && loading && (
                    <W.Opening role="status">
                      <S.Spinner aria-hidden>
                        <LoaderCircle size={14} />
                      </S.Spinner>
                      Opening {plotName(plot)}…
                    </W.Opening>
                  )}
                </W.MapStage>
                <S.Hint>
                  Terrain is visible; deposit richness is discovered only by building. Finished buildings cannot be
                  moved.
                </S.Hint>
              </div>
              {shown && (
                <S.Stack>
                  {building && (
                    <Build
                      anchor={anchor}
                      busy={busy}
                      check={check}
                      choices={choices}
                      focusRequest={focusRequest}
                      item={item}
                      now={now}
                      onAnchor={handleAnchor}
                      onCancel={handleStopPlacing}
                      onChoose={() => setPlacing(true)}
                      onItem={handleItem}
                      onQueue={handleQueue}
                      onSource={setSource}
                      placing={placing}
                      size={size}
                      source={source}
                      state={state}
                    />
                  )}
                  {adjacent && canPlay && renderExpand()}
                  {!placing && selected && (
                    <EntityCard
                      act={act}
                      building={selected}
                      busy={busy}
                      canPlay={canPlay}
                      go={go}
                      key={selected.id}
                      leader={leader}
                      now={now}
                      onChanged={() => setAttempt((value) => value + 1)}
                      onRemoved={handleRemoved}
                      own={own}
                      plot={plot}
                      source={source}
                      state={state}
                    />
                  )}
                  {!placing && selection?.kind === 'tile' && selectedTerrain && (
                    <TileCard
                      catalog={catalog}
                      onBuild={building ? () => handleBuildHere(selection) : undefined}
                      terrain={selectedTerrain}
                      tile={selection}
                    />
                  )}
                  <div>
                    <h3 ref={listHeading} tabIndex={-1}>
                      On this plot
                    </h3>
                    {shown.buildings.length ? (
                      <EntityList
                        buildings={shown.buildings}
                        now={now}
                        onSelect={handleSelectEntity}
                        selectedId={selection?.kind === 'entity' ? selection.id : null}
                        state={state}
                      />
                    ) : (
                      <S.Muted>Nothing built yet.</S.Muted>
                    )}
                  </div>
                </S.Stack>
              )}
            </S.Grid>
          )}
          {renderClaim()}
        </S.Card>
      )}
    </S.Stack>
  );
};
export default World;
