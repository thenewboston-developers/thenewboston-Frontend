import {useEffect, useId, useMemo, useRef, useState} from 'react';
import {useLocation, useNavigate} from 'react-router-dom';
import {Hourglass, LoaderCircle, MapPin, RefreshCw} from 'lucide-react';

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
import {prefersReducedMotion} from '../IsoMap/support';
import {Cell} from '../mapGeometry';
import PlotMap, {PlotSelection} from '../PlotMap';
import {footprintSize, suggestSpot, terrainAt} from '../PlotMap/model';
import * as S from '../Styles';
import {errorMessage} from '../useTribes';
import WorldMap, {MapRange} from '../WorldMap';
import {capitalOf} from '../WorldMap/terrain';

import Build, {buildBlocker, buildChoices, listWords, schedule, workBlocker} from './Build';
import {EntityCard, EntityList, TileCard} from './Details';
import * as W from './Styles';

// The bar along the top of the page, which hides what scrolls under it
const HEADER = 88;
const NONE: never[] = [];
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

// The plot a player starts on without a link: their country's capital, or else its first plot. Spectators and players
// without a country start with none.
const homePlot = (state: TribesState, tribe?: Tribe) => {
  if (!tribe) return null;
  return capitalOf(state.plots, tribe.id)?.id ?? ownedPlots(state, tribe)[0]?.id ?? null;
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

// The plot with a construction site the server has accepted but the plot's next reading has yet to show, so the
// building never blinks out between the two
const withSite = (detail: TribesPlotDetail, site: Cell & {item: string; size: number}): TribesPlotDetail => ({
  ...detail,
  buildings: [
    ...detail.buildings,
    {capacity: 0, id: -1 - detail.buildings.length, level: 1, rate: 0, status: 'constructing', ...site},
  ],
});

const World = ({act, busy, canPlay, go, now, state, tribe}: TribesPanelProps) => {
  // A plot opened from a link, such as from the overview's map. Without one, a player starts on their capital.
  const location = useLocation();
  const linked = Number(new URLSearchParams(location.search).get('plot')) || null;
  // Where the building in hand is pinned on the plot: where a finger put it, or where an order on its way builds it
  const [anchor, setAnchor] = useState<Cell | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [detail, setDetail] = useState<TribesPlotDetail | null>(null);
  const [error, setError] = useState('');
  const [focusId] = useState(linked);
  // What the player picked from the build menu and has yet to place
  const [inHand, setInHand] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [plotId, setPlotId] = useState<number | null>(() => linked ?? homePlot(state, tribe));
  const [selection, setSelection] = useState<PlotSelection | null>(null);
  // An order to build is on its way to the server
  const [sending, setSending] = useState(false);
  const [source, setSource] = useState<TribesAccount>('tribe');
  const {catalog} = state;
  const claimReasonId = useId();
  const leader = !!tribe && tribe.leader_id === state.viewer?.id;
  // Where the focus goes once a demolished building's card goes away
  const listHeading = useRef<HTMLHeadingElement>(null);
  const mapStage = useRef<HTMLDivElement>(null);
  // A new minute reads the open plot again
  const minute = Math.floor(Date.parse(state.server_time) / REFRESH);
  const navigate = useNavigate();
  // A finger pinned the building in hand, so the pin outlasts an order the server refuses
  const pinned = useRef(false);
  const plot = state.plots.find((entry) => entry.id === plotId);
  const adjacent =
    !!plot &&
    !plot.tribe_id &&
    state.plots.some((entry) => entry.tribe_id === tribe?.id && distance(entry, plot) === 1);
  const choices = useMemo(() => buildChoices(catalog, plot?.terrain), [catalog, plot?.terrain]);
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
  // The player picked a plot on the world map, so its card should come into view
  const reveal = useRef(false);
  // The selected plot's detail. Until it arrives, the plot map keeps showing the plot that was open before, faded.
  const shown = detail && detail.plot.id === plotId ? detail : null;
  // What is being placed on the plot map
  const item = building && shown && inHand && choices.includes(inHand) ? inHand : null;
  // Why the building in hand can no longer be built, as after the last of a material went into the one before it
  const refused = item ? buildBlocker({item, now, source, state}) : null;
  const selected =
    selection?.kind === 'entity' ? shown?.buildings.find((entry) => entry.id === selection.id) : undefined;
  const selectedTerrain = selection?.kind === 'tile' && shown ? terrainAt(shown, selection) : undefined;
  const signature = useMemo(
    () => plotSignature(plotId, state.plots, state.jobs, state.units),
    [plotId, state.jobs, state.plots, state.units],
  );
  // The construction site just ordered, which is selected once the plot's next reading shows it
  const site = useRef<(Cell & {item: string; plotId: number}) | null>(null);
  const stale = !!detail && !shown;
  // A selected weapon shows its reach and its target on the world map
  const weapon = selected && catalog.units[selected.item];
  const ranges: MapRange[] = useMemo(
    () => (weapon && plotId !== null ? [{plotId, radius: weapon.range}] : NONE),
    [plotId, weapon],
  );
  const target = weapon ? state.units.find((unit) => unit.id === selected?.id)?.target_id : undefined;
  const targets = useMemo(() => (target ? [target] : NONE), [target]);

  // A finger pinned the building in hand to a spot, or dragged it to another
  const handleAnchor = (cell: Cell) => {
    pinned.current = true;
    setAnchor(cell);
  };

  // Sends the order to build what is in hand. It stays where it was put while the order is on its way, and the
  // construction site takes its place the moment the server accepts it. `more` keeps the same building in hand for the
  // next one, as holding Shift does in most building games.
  const handleBuild = async (cell: Cell, more: boolean) => {
    if (!item || !plot || busy || sending) return;
    setAnchor(cell);
    setSending(true);
    const success = await act('queue_job', {
      destination: 'tribe',
      item,
      kind: catalog.buildings[item] ? 'build' : 'craft',
      plot_id: plot.id,
      quantity: 1,
      source,
      tile_x: cell.x,
      tile_y: cell.y,
    });
    setSending(false);
    // A refused order leaves a finger's pin where it was, and hands a mouse its building back
    if (!success && pinned.current) return;
    setAnchor(null);
    if (!success) return;
    pinned.current = false;
    site.current = more ? null : {...cell, item, plotId: plot.id};
    setDetail((current) =>
      current?.plot.id === plot.id ? withSite(current, {...cell, item, size: footprintSize(catalog, item)}) : current,
    );
    if (!more) setInHand(null);
    setAttempt((value) => value + 1);
  };

  const handleCancel = () => {
    if (item) handleStopPlacing();
    else setSelection(null);
  };

  // Picking a card puts that building in hand, and picking the card in hand puts it back. A mouse then carries it over
  // the plot map and the keyboard moves it with the arrow keys, so the map takes the focus. A finger has no pointer to
  // carry it with, so it is pinned to a spot that suits it, ready to be dragged and built.
  const handlePickItem = (next: string, input: string) => {
    if (!shown) return;
    if (next === item) {
      handleStopPlacing();
      return;
    }
    pinned.current = input === 'touch';
    site.current = null;
    setAnchor(
      input === 'touch'
        ? suggestSpot({catalog, detail: shown, item: next, near: anchor, size: footprintSize(catalog, next)})
        : null,
    );
    setInHand(next);
    setSelection(null);
    const stage = mapStage.current;
    if (!stage) return;
    if (input === 'key') stage.querySelector<HTMLElement>('[role="application"]')?.focus({preventScroll: true});
    // The map comes into view unless most of it already is
    const box = stage.getBoundingClientRect();
    const seen = Math.min(box.bottom, window.innerHeight) - Math.max(box.top, HEADER);
    if (seen < box.height * 0.8) {
      stage.scrollIntoView?.({behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest'});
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
    site.current = null;
    setSelection({id, kind: 'entity'});
  };

  const handleSelectPlot = (id: number) => {
    reveal.current = true;
    setPlotId(id);
    navigate({search: `?plot=${id}`}, {replace: true});
  };

  const handleStopPlacing = () => {
    pinned.current = false;
    setAnchor(null);
    setInHand(null);
  };

  useEffect(() => {
    if (linked) setPlotId(linked);
  }, [linked]);

  // Another plot starts with nothing selected or in hand
  useEffect(() => {
    pinned.current = false;
    site.current = null;
    setAnchor(null);
    setInHand(null);
    setSelection(null);
  }, [plotId]);

  // The building in hand is put back once it can no longer be built, and its card says why
  useEffect(() => {
    if (refused && !sending) handleStopPlacing();
  }, [refused, sending]);

  // Escape puts the building in hand back from anywhere on the page, as it does on the plot map
  useEffect(() => {
    if (!item) return undefined;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handleStopPlacing();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [item]);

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
        if (controller.signal.aborted) return;
        setDetail(result);
        // The site just ordered opens, with its progress and the button that cancels it, unless the player has
        // opened something else since
        const wanted = site.current;
        const ordered =
          wanted?.plotId === result.plot.id &&
          result.buildings.find((entry) => entry.item === wanted.item && entry.x === wanted.x && entry.y === wanted.y);
        if (!ordered) return;
        site.current = null;
        setSelection((current) => current ?? {id: ordered.id, kind: 'entity'});
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(errorMessage(failure));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt, known, minute, plotId, signature, state.tournament.id]);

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
      </S.Card>
      {plotId !== null && !plot && (
        <S.Banner $tone="neutral" role="status">
          <MapPin size={18} />
          <div>The linked plot is not on this world’s map. Choose a plot on the map.</div>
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
            <>
              <W.MapStage ref={mapStage}>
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
                    busy={sending}
                    detail={detail}
                    now={now}
                    onAnchor={stale ? undefined : handleAnchor}
                    onBuild={stale ? undefined : handleBuild}
                    onCancel={stale ? undefined : handleCancel}
                    onSelect={stale ? undefined : setSelection}
                    owner={stale ? state.tribes.find((entry) => entry.id === detail.plot.tribe_id) : owner}
                    placing={!stale && item ? {item} : null}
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
              {shown && (
                <W.Below $split={building}>
                  {building && (
                    <Build
                      choices={choices}
                      item={item}
                      now={now}
                      onPick={handlePickItem}
                      onSource={setSource}
                      source={source}
                      state={state}
                    />
                  )}
                  <S.Stack>
                    {adjacent && canPlay && renderExpand()}
                    {!item && selected && (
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
                    {!item && selection?.kind === 'tile' && selectedTerrain && (
                      <TileCard catalog={catalog} terrain={selectedTerrain} tile={selection} />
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
                </W.Below>
              )}
            </>
          )}
          {renderClaim()}
        </S.Card>
      )}
    </S.Stack>
  );
};
export default World;
