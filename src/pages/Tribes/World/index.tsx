import {ComponentProps, useCallback, useEffect, useId, useMemo, useRef, useState} from 'react';
import {useLocation, useNavigate} from 'react-router-dom';
import {Hourglass, MapPin, RefreshCw, SquareDashedMousePointer} from 'lucide-react';

import {
  Tribe,
  TribesAccount,
  TribesBuilding,
  TribesPanelProps,
  TribesPlot,
  TribesPlotDetail,
  TribesSiteName,
  TribesState,
} from 'types/tribes';

import {GroupBar, PlanBar} from '../Bulk';
import {bulkLimit} from '../Bulk/model';
import Flights from '../Combat/Flights';
import {count, date, distance, duration, isFacility, label, memberName, ownedPlots, storesOf} from '../common';
import Flag from '../components/Flag';
import {goodsName, Selection} from '../Inventory/model';
import {prefersReducedMotion} from '../IsoMap/support';
import {Cell} from '../mapGeometry';
import {countriesInRange} from '../Military/model';
import {placeName, plotSpot} from '../places';
import PlotMap, {PlotSelection} from '../PlotMap';
import {extendPlan} from '../PlotMap/bulk';
import {footprintSize, groundProblems, suggestSpot, terrainAt} from '../PlotMap/model';
import {usePlotDetail} from '../PlotMap/usePlotDetail';
import * as S from '../Styles';
import useBlockerTracking from '../useBlockerTracking';
import WorldMap, {MapRange} from '../WorldMap';
import FilterBar from '../WorldMap/FilterBar';
import {MapFilter} from '../WorldMap/filters';
import {capitalOf} from '../WorldMap/terrain';

import Build, {buildBlocker, buildChoices, BuildGroup, listWords, planRoom, schedule, workBlocker} from './Build';
import {EntityCard, EntityList, TileCard} from './Details';
import {WorldMemory, worldMemory} from './memory';
import Place, {isPage, opensPlace} from './Place';
import PlotStage, {revealStage} from './PlotStage';
import * as W from './Styles';
import WorkBar from './WorkBar';
import WorkPanel, {WorkAsk, workAsk} from './WorkPanel';

const NONE: never[] = [];

// Why the viewer cannot claim a neighbouring plot right now, checked in the server's order: the treasury, then whether
// settling fits before the tournament ends and within the viewer's work queue, then the warehouse. Null when nothing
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
  return (
    capitalOf(state.plots, tribe.id, tribe.country_code, tribe.capital_id)?.id ??
    ownedPlots(state, tribe)[0]?.id ??
    null
  );
};

// The plot to open without a link: the one the player had open when they left the map, or else their capital. The build
// menu opens only on the country's own land, so a link that asks for it takes them back only to a plot of theirs.
const startPlot = (state: TribesState, tribe: Tribe | undefined, left: number | null, toBuild: boolean) => {
  const plot = state.plots.find((entry) => entry.id === left);
  return plot && (!toBuild || plot.tribe_id === tribe?.id) ? plot.id : homePlot(state, tribe);
};

// The plot with construction sites the server has accepted but the plot's next reading has yet to show, so the
// buildings never blink out between the two
const withSites = (detail: TribesPlotDetail, sites: (Cell & {item: string; size: number})[]): TribesPlotDetail => ({
  ...detail,
  buildings: [
    ...detail.buildings,
    ...sites.map((site, index) => ({
      capacity: 0,
      id: -1 - detail.buildings.length - index,
      level: 1,
      rate: 0,
      status: 'constructing',
      ...site,
    })),
  ],
});

// A filter changes only the world map. Keep the open plot and its build menu out of that update.
const FilteredMap = ({
  memory,
  ...props
}: Omit<ComponentProps<typeof WorldMap>, 'filter' | 'memory'> & {memory: WorldMemory}) => {
  const [filter, setFilter] = useState(memory.filter);
  const handleFilter = useCallback(
    (next: MapFilter | null) => {
      memory.filter = next;
      setFilter(next);
    },
    [memory],
  );

  return (
    <>
      <FilterBar filter={filter} onFilter={handleFilter} state={props.state} tribe={props.tribe} />
      <WorldMap {...props} filter={filter} memory={memory.world} />
    </>
  );
};

const World = (props: TribesPanelProps) => {
  const {act, busy, canPlay, go: onGo, now, state, tribe, uploadEmblem} = props;
  // A plot opened from a link, such as from the overview's map. Without one, a player starts where they left the map,
  // or on their capital.
  const location = useLocation();
  const params = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const linked = Number(params.get('plot')) || null;
  // A group of the build menu a link asked for, as the Military page asks for the weapons, or 'any' for the menu
  // itself, as the overview asks
  const asked = params.get('build') as BuildGroup | 'any' | null;
  // A building a link asked to open under the plot map: one of the country's own, as the Inventory page asks for the
  // warehouse, or the marketplace or town hall of the plot the link names
  const askedPlace = params.get('place') as TribesSiteName | null;
  const askedTarget = Number(params.get('target')) || null;
  // The goods a link hands to the shipping depot to start with, and where they are taken from
  const askedGoods = useMemo<Selection | undefined>(() => {
    const good = params.get('item');
    return good ? {from: params.get('from') === 'country' ? 'country' : 'pack', item: good} : undefined;
  }, [params]);
  // The link whose building has been opened. A link opens its building once, so closing it does not open it again.
  const answered = useRef<string | null>(null);
  // Where the building in hand is pinned on the plot: where a finger put it, or where an order on its way builds it
  const [anchor, setAnchor] = useState<Cell | null>(null);
  // Where the player left the maps, which outlives this page
  const memory = worldMemory(state.tournament.id, state.viewer?.id, tribe?.id);
  const [focusId] = useState(linked);
  // Everything selected together, or null while one thing is selected at a time
  const [together, setGroup] = useState<number[] | null>(null);
  // What the player picked from the build menu and has yet to place
  const [inHand, setInHand] = useState<string | null>(null);
  // The spots chosen for several of what is in hand, or null while one is placed at a time
  const [plan, setPlan] = useState<Cell[] | null>(null);
  const [plotId, setPlotId] = useState<number | null>(() => linked ?? startPlot(state, tribe, memory.plotId, !!asked));
  const [selection, setSelection] = useState<PlotSelection | null>(null);
  // An order to build is on its way to the server
  const [sending, setSending] = useState(false);
  const [source, setSource] = useState<TribesAccount>('tribe');
  // What the work panel over the map shows, or null while it is closed
  const [work, setWork] = useState<WorkAsk | null>(null);
  const {catalog} = state;
  const claimReasonId = useId();
  // Parts of the page that lead somewhere only have a button for it where there is somewhere to lead
  const go = onGo ? (section: string) => handleGo(section) : undefined;
  const groupMost = bulkLimit(catalog);
  const leader = !!tribe && tribe.leader_id === state.viewer?.id;
  // Where the focus goes once an open building is demolished, or closed with its entry gone from the list
  const listHeading = useRef<HTMLHeadingElement>(null);
  const mapStage = useRef<HTMLDivElement>(null);
  // The building that is open under the plot map
  const openedBox = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  // A finger pinned the building in hand, so the pin outlasts an order the server refuses
  const pinned = useRef(false);
  const plot = state.plots.find((entry) => entry.id === plotId);
  const adjacent =
    !!plot &&
    !plot.tribe_id &&
    state.plots.some((entry) => entry.tribe_id === tribe?.id && distance(entry, plot) === 1);
  const choices = useMemo(() => buildChoices(catalog, plot?.terrain), [catalog, plot?.terrain]);
  const own = !!plot && !!tribe && plot.tribe_id === tribe.id;
  const canBuild = canPlay && state.viewer?.has_asset_access !== false;
  const building = own && canBuild;
  const owner = state.tribes.find((entry) => entry.id === plot?.tribe_id);
  // The open plot's error, whose Retry button goes away with it
  const plotAlert = useRef<HTMLDivElement>(null);
  const plotCard = useRef<HTMLDivElement>(null);
  // Where the focus goes when Retry takes the error away
  const plotHeading = useRef<HTMLHeadingElement>(null);
  // The player picked a plot on the world map, so its card should come into view
  const reveal = useRef(false);
  // The focus is owed to the list of what stands on the plot, which comes back once no building is open: to the entry
  // of the building that was closed, or to the list's heading
  const toList = useRef<number | boolean>(false);
  // The plot or building a link in the work panel named, which comes into view once the panel is out of the way
  const toLinked = useRef(false);
  // The focus is owed to the building an entry in the list opened, since the entry goes away with the list
  const toOpened = useRef(false);
  // A link can name a plot this world does not have. It is never asked for.
  const {detail, error, loading, reload, setDetail} = usePlotDetail({
    // Retry goes away with the error it stands in, so the focus leaves it first
    onStart: () => {
      if (plotAlert.current?.contains(document.activeElement)) plotHeading.current?.focus({preventScroll: true});
    },
    plotId,
    state,
  });
  // The selected plot's detail. Until it arrives, the plot map keeps showing the plot that was open before, faded.
  const shown = detail && detail.plot.id === plotId ? detail : null;
  // Why the open plot has no place for some of the menu: a building that draws a resource from the ground needs free
  // ground that holds it
  const ground = useMemo(() => {
    if (!shown) return undefined;
    const problems = groundProblems(catalog, shown, choices);
    const coastal = state.plots.some(
      (entry) =>
        entry.terrain === 'sea' && Math.max(Math.abs(entry.x - shown.plot.x), Math.abs(entry.y - shown.plot.y)) === 1,
    );
    choices.forEach((entry) => {
      if (catalog.buildings[entry]?.coast_only && !coastal) problems[entry] = 'Needs a coastal land plot.';
    });
    return problems;
  }, [catalog, choices, shown, state.plots]);
  // What is being placed on the plot map
  const item = building && shown && inHand && choices.includes(inHand) ? inHand : null;
  // Why the building in hand can no longer be built, as after the last of a material went into the one before it, or
  // on a plot whose ground has no place for it
  const refused = item ? buildBlocker({ground, item, now, source, state}) : null;
  // How many of it can be built now, where a country can have more than one
  const room = item && groupMost > 1 && !isFacility(catalog, item) ? planRoom({item, now, source, state}) : null;
  // The chosen spots that are still free: someone else may have built on one since
  const spots = useMemo(
    () =>
      plan && item && shown && !sending
        ? extendPlan({
            catalog,
            detail: shown,
            item,
            most: Infinity,
            plan: [],
            size: footprintSize(catalog, item),
            spots: plan,
          }).plan
        : plan,
    [catalog, item, plan, sending, shown],
  );
  // What is selected together and still stands on the plot. Only the country's own citizens can do anything with it.
  const grouping = building && !!shown && groupMost > 1;
  const group = grouping ? together : null;
  const members = useMemo(
    () => (group ? (shown?.buildings.filter((entry) => group.includes(entry.id)) ?? []) : null),
    [group, shown],
  );
  const selected =
    selection?.kind === 'entity' ? shown?.buildings.find((entry) => entry.id === selection.id) : undefined;
  const selectedTerrain = selection?.kind === 'tile' && shown ? terrainAt(shown, selection) : undefined;
  const stale = !!detail && !shown;
  // A building, defense or weapon the player picked is open under the map. The player is in it then, so the build
  // menu and the list of what stands on the plot make way until it is closed.
  const inside = !item && !group && selected ? selected : null;
  // A place is open: one of the country's own, with its shelves, its form or what is made there, or any country's
  // marketplace or town hall
  const opened = inside && opensPlace(catalog, inside, own) ? inside : null;
  // The marketplace and the town hall are whole pages, which open below the plot's card instead of inside it
  const page = !!opened && isPage(opened.item);
  const claimSchedule = schedule(state, now, plot?.settlement_seconds ?? 0);
  const claimMaterialsShort = Object.entries(plot?.claim_costs ?? {}).some(
    ([good, quantity]) => (tribe?.inventory?.[good] ?? 0) < quantity,
  );
  const claimTreasuryReady = !!plot && (tribe?.treasury ?? 0) >= plot.price;
  let claimMaterialsBlocked: boolean | undefined = false;
  if (claimMaterialsShort) claimMaterialsBlocked = claimTreasuryReady && !claimSchedule.problem ? true : undefined;
  let claimQueueBlocked: boolean | undefined = false;
  if (claimSchedule.finish - now > catalog.queue_seconds * 1000)
    claimQueueBlocked = claimTreasuryReady && claimSchedule.problem === 'queue' ? true : undefined;
  useBlockerTracking({
    action: 'purchase_land',
    // An earlier check can hide a later blocker without proving that it cleared.
    conditions: {insufficient_materials: claimMaterialsBlocked, queue_full: claimQueueBlocked},
    screen: 'world',
    scope: `${state.viewer?.id}:${plot?.id}`,
    tournamentId: state.tournament.id,
    visible: !!shown && !inside && adjacent && canBuild && !plot?.claim,
    workKind: 'claim',
  });
  // A weapon in hand shows on the world map how far it would reach from this plot and which countries lie within
  // that. A selected weapon shows its reach and its target.
  const held = item ? catalog.units[item] : undefined;
  const weapon = held ?? (selected && catalog.units[selected.item]);
  const ranges: MapRange[] = useMemo(
    () =>
      weapon && plotId !== null
        ? [
            {
              plotId,
              radius:
                weapon.unlimited_range && plot
                  ? Math.max(
                      0,
                      ...state.plots.map((entry) => Math.max(Math.abs(entry.x - plot.x), Math.abs(entry.y - plot.y))),
                    )
                  : weapon.range,
            },
          ]
        : NONE,
    [plot, plotId, state.plots, weapon],
  );
  const reach = useMemo(
    () => (held && item && plot && tribe ? countriesInRange(state, plot, item, tribe.id) : NONE),
    [held, item, plot, state, tribe],
  );
  const targets = useMemo(() => (held && reach.length ? reach.map((entry) => entry.id) : NONE), [held, reach]);
  // What the plot map says about the spot while a weapon is in hand. A weapon aims at one country in its range, so one
  // that reaches none would not fight.
  let reachNote: string | undefined;
  if (held && item)
    reachNote = reach.length
      ? `From this plot it reaches ${listWords(reach.map((entry) => entry.name))}.`
      : 'From this plot it reaches no other country, so it would have no target.';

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
    // Buildings, defenses and weapons alike are built on the tile they are put on
    const success = await act('queue_job', {
      item,
      kind: 'build',
      plot_id: plot.id,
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
    setDetail((current) =>
      current?.plot.id === plot.id
        ? withSites(current, [{...cell, item, size: footprintSize(catalog, item)}])
        : current,
    );
    if (!more) setInHand(null);
    reload();
  };

  // Sends one order to build on every chosen spot, in the order they were chosen. The server takes all of them or none.
  const handleBuildPlan = async () => {
    if (!item || !plot || !spots?.length || !room || spots.length > room.most || busy || sending) return;
    setSending(true);
    const success = await act('queue_builds', {
      item,
      plot_id: plot.id,
      source,
      tiles: spots.map((spot) => ({tile_x: spot.x, tile_y: spot.y})),
    });
    setSending(false);
    // A refused order leaves the chosen spots as they are
    if (!success) return;
    const size = footprintSize(catalog, item);
    setDetail((current) =>
      current?.plot.id === plot.id
        ? withSites(
            current,
            spots.map((spot) => ({...spot, item, size})),
          )
        : current,
    );
    handleStopPlacing();
    reload();
  };

  const handleCancel = () => {
    if (item) handleStopPlacing();
    else if (group) setGroup(null);
    else setSelection(null);
  };

  // Several things are selected together from here on, which closes the one that was open
  const handleGroup = (ids: number[] | null) => {
    setGroup(ids);
    setSelection(null);
  };

  // Cancelled constructions and demolished buildings leave the map at once, and the rest stay selected
  const handleGroupDone = (ids: number[]) => {
    setDetail((current) =>
      current?.plot.id === plotId
        ? {...current, buildings: current.buildings.filter((entry) => !ids.includes(entry.id))}
        : current,
    );
    setGroup((current) => {
      const rest = current?.filter((id) => !ids.includes(id)) ?? [];
      return rest.length ? rest : null;
    });
    reload();
  };

  const handleStopPlacing = useCallback(() => {
    pinned.current = false;
    setAnchor(null);
    setInHand(null);
    setPlan(null);
  }, []);

  // Picking a card puts that building in hand, and picking the card in hand puts it back. A mouse then carries it over
  // the plot map and the keyboard moves it with the arrow keys, so the map takes the focus. A finger has no pointer to
  // carry it with, so it is pinned to a spot that suits it, ready to be dragged and built.
  const handlePickItem = useCallback(
    (next: string, input: string) => {
      if (!shown) return;
      if (next === item) {
        handleStopPlacing();
        return;
      }
      pinned.current = input === 'touch';
      setAnchor(
        input === 'touch'
          ? suggestSpot({catalog, detail: shown, item: next, near: anchor, size: footprintSize(catalog, next)})
          : null,
      );
      setGroup(null);
      setInHand(next);
      setPlan(null);
      setSelection(null);
      revealStage(mapStage.current, input);
    },
    [anchor, catalog, handleStopPlacing, item, shown],
  );

  // Choosing several spots takes the pin away, as each spot shows its own piece. Back to one at a time, a finger gets
  // its pin again.
  const handlePlan = (next: Cell[] | null) => {
    setPlan(next);
    if (next) setAnchor(null);
    else if (pinned.current && item && shown) {
      setAnchor(suggestSpot({catalog, detail: shown, item, near: anchor, size: footprintSize(catalog, item)}));
    }
  };

  // A demolished building's card goes away, and the focus with it, so the focus moves to the list of what is left on
  // the plot. The selection clears if it was that building, and stays on what the player opened since.
  const handleRemoved = (id: number) => {
    // The list is on the page already for a player who closed the building while the order was on its way
    if (listHeading.current) listHeading.current.focus({preventScroll: true});
    else toList.current = true;
    setSelection((current) => (current?.kind === 'entity' && current.id === id ? null : current));
    reload();
  };

  // Closing a building puts the player back on the plot, with its build menu and the list of what stands on it. The
  // close button goes away with the building, so the focus moves to the building's entry in that list.
  const handleLeave = () => {
    toList.current = inside?.id ?? true;
    setSelection(null);
  };

  // Work a player is sent to from here, such as gathering the timber an upgrade is short of, opens over the map, so
  // they never lose their place on it. Everything else opens its own page.
  const handleGo = (section: string) => {
    const ask = workAsk(section);
    if (ask && tribe) setWork(ask);
    else onGo?.(section);
  };

  // A link in the work panel to a plot or a building of this world: the panel is gone by now
  const handleGoFromWork = (section: string) => {
    toLinked.current = section.startsWith('world?');
    onGo?.(section);
  };

  // An entry in the list opens its building, which takes the list's place. While several things are selected together,
  // or with Shift held, it adds the building to them or takes it away.
  const handleSelectEntity = (id: number, more: boolean) => {
    handleStopPlacing();
    if (group || (more && grouping)) {
      const before = group ?? [];
      handleGroup(before.includes(id) ? before.filter((entry) => entry !== id) : [...before, id].slice(0, groupMost));
      return;
    }
    toOpened.current = true;
    setSelection({id, kind: 'entity'});
  };

  const handleSelectPlot = useCallback(
    (id: number) => {
      reveal.current = true;
      setPlotId(id);
      navigate({search: `?plot=${id}`}, {replace: true});
    },
    [navigate],
  );

  useEffect(() => {
    if (linked) setPlotId(linked);
  }, [linked]);

  useEffect(() => {
    memory.plotId = plotId;
  }, [memory, plotId]);

  // Another plot starts with nothing selected or in hand
  useEffect(() => {
    pinned.current = false;
    setAnchor(null);
    setGroup(null);
    setInHand(null);
    setPlan(null);
    setSelection(null);
  }, [plotId]);

  // The list of what stands on the plot takes the focus once the building that had it is gone
  useEffect(() => {
    if (inside || !toList.current) return;
    const heading = listHeading.current;
    const entry =
      typeof toList.current === 'number'
        ? plotCard.current?.querySelector<HTMLElement>(`[data-building-id="${toList.current}"]`)
        : null;
    toList.current = false;
    (entry ?? heading)?.focus({preventScroll: true});
  }, [inside]);

  // The building an entry opened takes the focus, and comes into view when it lies off the screen
  useEffect(() => {
    if (!inside || !toOpened.current) return;
    toOpened.current = false;
    openedBox.current?.focus({preventScroll: true});
    openedBox.current?.scrollIntoView?.({behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest'});
  }, [inside]);

  // A link that names one of the country's own buildings opens it once its plot is shown. A marketplace or a town
  // hall is opened on whichever plot the link names, since those open in any country.
  useEffect(() => {
    if (!askedTarget || !shown || answered.current === location.key) return;
    if (shown.buildings.some((entry) => entry.id === askedTarget)) {
      handleStopPlacing();
      setSelection({id: askedTarget, kind: 'entity'});
      answered.current = location.key;
    }
  }, [askedTarget, handleStopPlacing, location.key, shown]);

  useEffect(() => {
    if (!askedPlace || !shown || answered.current === location.key) return;
    const site = tribe?.sites?.[askedPlace];
    const place =
      site?.plot_id === shown.plot.id
        ? site
        : isPage(askedPlace) && shown.buildings.find((entry) => entry.item === askedPlace);
    if (!place) return;
    answered.current = location.key;
    handleStopPlacing();
    setSelection({id: place.id, kind: 'entity'});
  }, [askedPlace, handleStopPlacing, location.key, shown, tribe]);

  // The building in hand is put back once it can no longer be built, and its card says why
  useEffect(() => {
    if (refused && !sending) handleStopPlacing();
  }, [handleStopPlacing, refused, sending]);

  // Escape puts the building in hand back from anywhere on the page, as it does on the plot map, and lets go of what is
  // selected together. While the work panel is over the map, Escape is the panel's alone.
  useEffect(() => {
    if ((!item && !group) || work) return undefined;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || (event.target as Element).closest?.('[role="dialog"]')) return;
      if (item) handleStopPlacing();
      else setGroup(null);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [group, handleStopPlacing, item, work]);

  useEffect(() => {
    const card = plotCard.current;
    if (!reveal.current || !card) return;
    reveal.current = false;
    if (card.getBoundingClientRect().top > window.innerHeight * 0.7) {
      card.scrollIntoView?.({behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start'});
    }
  }, [plotId]);

  // What a link in the work panel named is on this page, so the page comes to it
  useEffect(() => {
    if (!toLinked.current) return;
    toLinked.current = false;
    plotCard.current?.scrollIntoView?.({behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start'});
    plotHeading.current?.focus({preventScroll: true});
  }, [location.key]);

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
            ` plus ${listWords(costs.map(([good, quantity]) => goodsName(good, quantity)))} from the ${storesOf(
              state.catalog,
              costs.map(([good]) => good),
            )}`}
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
          {plot.claim ? 'Settlement in progress' : 'Claim this plot'}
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

  // The open place, in the plot's card or, for a marketplace or a town hall, below it
  const renderPlace = (place: TribesBuilding) => (
    <Place
      act={act}
      building={place}
      busy={busy}
      canPlay={canPlay}
      choices={choices}
      go={go}
      goods={askedGoods}
      key={place.id}
      now={now}
      onClose={handleLeave}
      onHold={handlePickItem}
      owner={owner}
      plotId={plot?.id ?? 0}
      source={source}
      state={state}
      tribe={tribe}
      uploadEmblem={uploadEmblem}
    />
  );

  return (
    <S.Stack>
      <S.Card>
        <S.Eyebrow>
          <MapPin size={14} /> The connected world
        </S.Eyebrow>
        <h2>Countries, coastlines and open water</h2>
        <S.Muted>
          Click a plot to open it below. Claim a neighboring one to grow; land is never captured. Houses need land, and
          the sea supports fishing and war galleys.
        </S.Muted>
        <FilteredMap
          available
          focusId={focusId}
          memory={memory}
          now={now}
          onSelect={handleSelectPlot}
          ranges={ranges}
          selectedId={plotId}
          sites
          state={state}
          targets={targets}
          tribe={tribe}
        />
      </S.Card>
      {tribe && state.viewer && <WorkBar now={now} onOpen={(tab) => setWork({tab})} state={state} />}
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
              <S.Eyebrow>Plot {plotSpot(plot)}</S.Eyebrow>
              <h2 ref={plotHeading} tabIndex={-1}>
                {placeName(state, plot)}
              </h2>
            </div>
            {renderOwner()}
          </S.PanelTitle>
          {loading && !detail && <S.Hint role="status">Opening plot…</S.Hint>}
          {error && !detail && (
            <S.Error ref={plotAlert} role="alert">
              {error}
              <S.Button onClick={reload}>
                <RefreshCw size={14} /> Retry
              </S.Button>
            </S.Error>
          )}
          {detail && (
            <>
              <PlotStage
                alertRef={plotAlert}
                error={error}
                loading={loading}
                name={placeName(state, plot)}
                onRetry={reload}
                stageRef={mapStage}
                stale={stale}
              >
                <PlotMap
                  anchor={stale ? null : anchor}
                  busy={sending}
                  detail={detail}
                  ground={!inside}
                  group={group}
                  groupMost={groupMost}
                  now={now}
                  onAnchor={stale ? undefined : handleAnchor}
                  onBuild={stale ? undefined : handleBuild}
                  onBuildPlan={stale ? undefined : handleBuildPlan}
                  onCancel={stale ? undefined : handleCancel}
                  onGroup={grouping ? handleGroup : undefined}
                  onPlan={stale ? undefined : handlePlan}
                  onSelect={stale ? undefined : setSelection}
                  owner={stale ? state.tribes.find((entry) => entry.id === detail.plot.tribe_id) : owner}
                  placing={
                    !stale && item
                      ? {item, note: reachNote, several: room ? {most: room.most, plan: spots} : undefined}
                      : null
                  }
                  selection={stale ? null : selection}
                  state={state}
                  views={memory.plots}
                />
              </PlotStage>
              {shown && <Flights go={go} now={now} plotId={shown.plot.id} state={state} tribe={tribe} />}
              {shown && inside && !page && (
                <W.Opened aria-label={label(inside.item)} ref={openedBox} role="group" tabIndex={-1}>
                  {opened && renderPlace(opened)}
                  <W.Inside $alone={!opened}>
                    <EntityCard
                      act={act}
                      building={inside}
                      busy={busy}
                      canPlay={canBuild}
                      detail={shown}
                      go={go}
                      key={inside.id}
                      leader={leader}
                      now={now}
                      onChanged={reload}
                      onClose={opened ? undefined : handleLeave}
                      onRemoved={handleRemoved}
                      onSelectAll={
                        grouping
                          ? () =>
                              handleGroup(
                                shown.buildings
                                  .filter((entry) => entry.item === inside.item)
                                  .map((entry) => entry.id)
                                  .slice(0, groupMost),
                              )
                          : undefined
                      }
                      onSource={setSource}
                      own={own}
                      plot={plot}
                      source={source}
                      state={state}
                      tribe={tribe}
                    />
                  </W.Inside>
                </W.Opened>
              )}
              {shown && !inside && (
                <W.Below $split={building}>
                  {building && (
                    <Build
                      choices={choices}
                      go={go}
                      ground={ground}
                      item={item}
                      now={now}
                      onPick={handlePickItem}
                      onSource={setSource}
                      reveal={asked}
                      source={source}
                      state={state}
                    />
                  )}
                  <S.Stack>
                    {adjacent && canBuild && renderExpand()}
                    {!item && selection?.kind === 'tile' && selectedTerrain && (
                      <TileCard catalog={catalog} reach={shown.work_reach} terrain={selectedTerrain} tile={selection} />
                    )}
                    <div>
                      <W.ListHead>
                        <h3 ref={listHeading} tabIndex={-1}>
                          On this plot
                        </h3>
                        {grouping && shown.buildings.length > 1 && (
                          <S.Button
                            $secondary={!group}
                            $size="small"
                            aria-pressed={!!group}
                            onClick={() => {
                              handleStopPlacing();
                              handleGroup(group ? null : []);
                            }}
                            type="button"
                          >
                            <SquareDashedMousePointer size={14} /> Select several
                          </S.Button>
                        )}
                      </W.ListHead>
                      {shown.buildings.length ? (
                        <EntityList
                          buildings={shown.buildings}
                          group={group}
                          now={now}
                          onSelect={handleSelectEntity}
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
      {plot && item && room && spots && (
        <PlanBar
          busy={busy || sending}
          item={item}
          now={now}
          onBuild={handleBuildPlan}
          onClear={() => setPlan([])}
          plan={spots}
          room={room}
          source={source}
          state={state}
        />
      )}
      {plot && !item && members && (
        <GroupBar
          act={act}
          buildings={members}
          busy={busy}
          leader={leader}
          limit={groupMost}
          onClear={() => setGroup(null)}
          onDone={handleGroupDone}
          onMove={go ? (ids) => go(`military?move=${ids.join(',')}`) : undefined}
          plotId={plot.id}
          state={state}
        />
      )}
      {shown && opened && page && (
        <W.Opened aria-label={label(opened.item)} ref={openedBox} role="group" tabIndex={-1}>
          {renderPlace(opened)}
        </W.Opened>
      )}
      {work && tribe && <WorkPanel {...props} ask={work} go={handleGoFromWork} onClose={() => setWork(null)} />}
    </S.Stack>
  );
};
export default World;
