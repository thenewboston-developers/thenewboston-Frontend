import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useLocation, useNavigate} from 'react-router-dom';
import {Hammer, Move, RefreshCw, SquareDashedMousePointer, Swords} from 'lucide-react';

import {Tribe, TribesPanelProps, TribesUnit} from 'types/tribes';

import {BulkBar, selectedText} from '../Bulk';
import {bulkLimit, canMove, mixesSeaAndLand} from '../Bulk/model';
import * as B from '../Bulk/Styles';
import Flights from '../Combat/Flights';
import Recovery from '../Combat/Recovery';
import {count, label, marketLink, memberName, plural} from '../common';
import EmptyState from '../components/EmptyState';
import {SEA_ITEMS} from '../IsoMap/placement';
import {prefersReducedMotion} from '../IsoMap/support';
import {Cell} from '../mapGeometry';
import {useAlert} from '../notices';
import {placeName, plotSpot} from '../places';
import PlotMap, {PlotSelection} from '../PlotMap';
import {cornerAt, extentOf, formationOf, Landed} from '../PlotMap/bulk';
import {suggestSpot} from '../PlotMap/model';
import {usePickInput} from '../PlotMap/usePickInput';
import {usePlotDetail} from '../PlotMap/usePlotDetail';
import * as S from '../Styles';
import useBlockerTracking from '../useBlockerTracking';
import {clock} from '../Workers/model';
import PlotStage, {revealStage} from '../World/PlotStage';
import WorldMap, {MapRange, MapWeapon} from '../WorldMap';

import Capitals from './Capitals';
import Catalog from './Catalog';
import Defenses from './Defenses';
import {Carrying, moveOutlook, WeaponCard, Weapons} from './Details';
import {isOperational, sitesUnderWay, suits, weaponMarks, weaponsOf, withoutUnits, withUnit} from './model';
import * as M from './Styles';

const NONE: never[] = [];
// The height the section bar takes at the top of the screen, which nothing brought into view may slip under
const BAR = 88;

const Military = ({act, busy, canPlay, go, now, state, tribe}: TribesPanelProps) => {
  // A weapon opened from a link, such as from its card on the World page. Without one, the first in the list is open.
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const linked = Number(params.get('weapon')) || null;
  // Weapons selected together on the World page, which come here to be moved
  const linkedGroup = params.get('move');
  // Where the weapon in hand is pinned on the plot: where a finger put it, or where an order on its way moves it
  const [anchor, setAnchor] = useState<Cell | null>(null);
  // The weapons selected together, or null while one is open at a time
  const [together, setGroup] = useState<number[] | null>(null);
  // The weapons the leader picked up and has yet to put down
  const [inHand, setInHand] = useState<number[]>(NONE);
  // The plot the leader opened for the weapon in hand. Without one, the plot it stands on is open.
  const [plotId, setPlotId] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(linked);
  // An order to move is on its way to the server
  const [sending, setSending] = useState(false);
  const {catalog} = state;
  const alert = useAlert();
  // The keyboard picked a weapon up while its plot was yet to be read, so the plot map takes the focus once it is
  const keyPick = useRef(false);
  const leader = !!tribe && tribe.leader_id === state.viewer?.id;
  // Only the elected leader can move weapons during a tournament.
  const commanding = leader && canPlay;
  useBlockerTracking({
    action: 'deploy',
    conditions: {permission_denied: !leader},
    screen: 'military',
    scope: `${state.viewer?.id}:${tribe?.id}`,
    tournamentId: state.tournament.id,
    visible: !!tribe,
  });
  // The world map with the open weapon's orders under it
  const deck = useRef<HTMLDivElement>(null);
  const mapStage = useRef<HTMLDivElement>(null);
  const marks: MapWeapon[] = useMemo(() => (tribe ? weaponMarks(state, tribe) : NONE), [state, tribe]);
  const navigate = useNavigate();
  // The open weapon's orders, under the world map
  const orders = useRef<HTMLDivElement>(null);
  const pickInput = usePickInput();
  // A finger picked the weapon in hand, so it is pinned to a spot, and the pin outlasts an order the server refuses
  const pinned = useRef(false);
  const plotCard = useRef<HTMLDivElement>(null);
  const plots = useMemo(() => state.plots.filter((entry) => entry.tribe_id === tribe?.id), [state.plots, tribe?.id]);
  // The leader opened another plot on the world map, so its card should come into view
  const reveal = useRef(false);
  // Weapons arrived in hand from the World page, so their plot should come into view
  const toStage = useRef(false);
  // What is still being built, the weapons apart from the defenses
  const sites = useMemo(() => sitesUnderWay(state, tribe), [state, tribe]);
  const defenseSites = useMemo(() => sites.filter((job) => !catalog.units[job.item]), [catalog.units, sites]);
  const weaponSites = useMemo(() => sites.filter((job) => !!catalog.units[job.item]), [catalog.units, sites]);
  const weapons = useMemo(() => weaponsOf(state, tribe), [state, tribe]);
  // One weapon is always open while the country has any, so its plot and its card never come and go
  const chosen = weapons.find((unit) => unit.id === selected) ?? weapons[0];
  const groupMost = bulkLimit(catalog);
  const grouping = commanding && groupMost > 1 && weapons.filter(canMove).length > 1;
  const group = grouping ? together : null;
  const members = group ? weapons.filter((unit) => group.includes(unit.id) && canMove(unit)) : NONE;
  // A weapon listed for sale stays where it stands
  const units = useMemo(
    () => (commanding ? weapons.filter((unit) => inHand.includes(unit.id) && canMove(unit)) : NONE),
    [commanding, inHand, weapons],
  );
  // The weapon in hand, or the first of several
  const held: TribesUnit | undefined = units[0];
  const many = units.length > 1;
  // Several weapons in hand stand beside one another as they did on their plot
  const formation = useMemo(() => (many ? formationOf(units) : null), [many, units]);
  const openId = held ? (plotId ?? held.plot_id) : chosen?.plot_id;
  const plot = plots.find((entry) => entry.id === openId);
  const {detail, error, loading, reload, setDetail} = usePlotDetail({plotId: plot?.id ?? null, state});
  // The open plot's detail. Until it arrives, the plot map keeps showing the plot that was open before, faded.
  const shown = detail && detail.plot.id === plot?.id ? detail : null;
  // What the plot map draws: the open plot, without the weapons in hand that were picked up from there
  const lifted = units.some((unit) => unit.plot_id === shown?.plot.id);
  const ground = useMemo(
    () =>
      shown && lifted
        ? withoutUnits(
            shown,
            units.map((unit) => unit.id),
          )
        : shown,
    [lifted, shown, units],
  );
  // What is being moved on the plot map
  const carried = shown ? held : undefined;
  // The world map shows how far the weapon in hand would reach from the open plot, or how far the selected one reaches
  // from where it stands
  const reaching = held ?? chosen;
  const reachFrom = plot?.id;
  const reachingWeapon = reaching ? catalog.units[reaching.item] : undefined;
  const reachRadius =
    reachingWeapon?.unlimited_range && plot
      ? Math.max(0, ...state.plots.map((entry) => Math.max(Math.abs(entry.x - plot.x), Math.abs(entry.y - plot.y))))
      : reachingWeapon?.range;
  const ranges: MapRange[] = useMemo(
    () => (reachFrom !== undefined && reachRadius !== undefined ? [{plotId: reachFrom, radius: reachRadius}] : NONE),
    [reachFrom, reachRadius],
  );
  const stale = !!detail && !shown;
  // A finger pinned the weapon in hand to a spot, or dragged it to another
  const handleAnchor = (cell: Cell) => {
    pinned.current = true;
    setAnchor(cell);
  };

  const handleCancel = () => {
    if (held) handleStopPlacing();
    else setGroup(null);
  };

  // Choosing several weapons together closes nothing: the open weapon stays open behind them
  const handleGroup = (ids: number[] | null) =>
    setGroup(ids && ids.filter((id) => weapons.some((unit) => unit.id === id && canMove(unit))));

  // The weapons selected together are picked up at once, and stay beside one another while they are carried
  const handleMoveGroup = (ids: number[], input: string) => {
    if (!ids.length) return;
    const first = weapons.find((unit) => ids.includes(unit.id));
    keyPick.current = input === 'key' && first?.plot_id !== shown?.plot.id;
    pinned.current = input === 'touch';
    setAnchor(null);
    setGroup(null);
    setInHand(ids);
    setPlotId(null);
    if (first) setSelected(first.id);
    revealStage(mapStage.current, keyPick.current ? 'mouse' : input);
  };

  // Move puts a weapon in hand, on the plot it stands on; Move on the one in hand puts it back. A mouse then carries
  // it over the plot map and the keyboard moves it with the arrow keys.
  const handlePickUp = (unit: TribesUnit, input: string) => {
    if (unit.id === held?.id) {
      handleStopPlacing();
      return;
    }
    // A map about to show another plot is out of reach until that plot is read, so the keyboard is handed the map then
    keyPick.current = input === 'key' && unit.plot_id !== shown?.plot.id;
    pinned.current = input === 'touch';
    setAnchor(null);
    setGroup(null);
    setInHand([unit.id]);
    setPlotId(null);
    setSelected(unit.id);
    revealStage(mapStage.current, keyPick.current ? 'mouse' : input);
  };

  // Keep the weapon on the chosen tile while the server processes the move.
  const handlePlace = async (cell: Cell) => {
    if (!carried || !plot || busy || sending) return;
    const unit = carried;
    setAnchor(cell);
    setSending(true);
    const success = await act('deploy', {plot_id: plot.id, tile_x: cell.x, tile_y: cell.y, unit_id: unit.id});
    setSending(false);
    // A refused order leaves a finger's pin where it was, and hands a mouse its weapon back. One picked up from this
    // plot goes back to where it stood.
    if (!success && pinned.current) return;
    setAnchor(null);
    if (!success) return;
    pinned.current = false;
    setDetail((current) => (current?.plot.id === plot.id ? withUnit(current, unit, cell) : current));
    setInHand(NONE);
    setPlotId(null);
    setSelected(unit.id);
  };

  // Puts several weapons down in one order, each where the map showed it. The server moves all of them or none.
  const handlePlaceGroup = async (landed: Landed[], at: Cell) => {
    if (!carried || !plot || busy || sending) return;
    const moving = units;
    setAnchor(at);
    setSending(true);
    const success = await act('move_units', {
      moves: landed.map((piece) => ({tile_x: piece.x, tile_y: piece.y, unit_id: piece.id})),
      plot_id: plot.id,
    });
    setSending(false);
    if (!success && pinned.current) return;
    setAnchor(null);
    if (!success) return;
    pinned.current = false;
    setDetail((current) =>
      current?.plot.id === plot.id
        ? landed.reduce((next, piece) => {
            const unit = moving.find((entry) => entry.id === piece.id);
            return unit ? withUnit(next, unit, {x: piece.x, y: piece.y}) : next;
          }, current)
        : current,
    );
    setInHand(NONE);
    setPlotId(null);
    setSelected(moving[0].id);
  };

  // A weapon picked on the plot map is opened. Anything else there is left to the World page.
  const handleSelectOnPlot = (selection: PlotSelection) => {
    if (selection.kind === 'entity' && weapons.some((unit) => unit.id === selection.id)) setSelected(selection.id);
  };

  // A plot picked on the world map. With a weapon in hand, the leader opens one of the country's plots to put it down
  // on. Otherwise a plot that holds one of the country's weapons opens that weapon.
  const handleSelectPlot = useCallback(
    (id: number) => {
      const picked = plots.find((entry) => entry.id === id);
      if (!held) {
        const standing = chosen?.plot_id === id ? chosen : weapons.find((unit) => unit.plot_id === id);
        if (standing) setSelected(standing.id);
        else go?.(`world?plot=${id}`);
        return;
      }
      const name = label(held.item).toLowerCase();
      if (!picked) {
        alert(`The ${many ? 'weapons' : name} can only stand on one of your own country’s plots.`);
        return;
      }
      if (!suits(picked, held.item)) {
        const afloat = SEA_ITEMS.includes(held.item);
        if (many) alert(afloat ? 'These ships stand on a sea plot.' : 'These weapons stand on land, not on the sea.');
        else alert(afloat ? `A ${name} stands on a sea plot.` : `A ${name} stands on land, not on the sea.`);
        return;
      }
      if (id === plot?.id) return;
      reveal.current = true;
      setAnchor(null);
      setPlotId(id);
    },
    [alert, chosen, go, held, many, plot?.id, plots, weapons],
  );

  // A row of the list opens its weapon. While several are selected together, or with Shift held, it adds the weapon to
  // them or takes it away.
  const handleSelectUnit = (unit: TribesUnit, more: boolean) => {
    handleStopPlacing();
    if (group || (more && grouping)) {
      const before = group ?? (chosen && chosen.id !== unit.id ? [chosen.id] : []);
      handleGroup(
        before.includes(unit.id) ? before.filter((id) => id !== unit.id) : [...before, unit.id].slice(0, groupMost),
      );
      return;
    }
    setSelected(unit.id);
  };

  const handleStopPlacing = () => {
    keyPick.current = false;
    pinned.current = false;
    setAnchor(null);
    setInHand(NONE);
    setPlotId(null);
  };

  // Brings a weapon's orders into view and hands them back. Orders already on the screen stay where they are. The
  // world map comes with them where both fit on the screen, as it shows the range the orders are about.
  const revealOrders = (id: number) => {
    const card = orders.current?.querySelector<HTMLElement>(`[data-unit-card="${id}"]`);
    if (!card) return null;
    const behavior = prefersReducedMotion() ? 'auto' : 'smooth';
    const {bottom, top} = card.getBoundingClientRect();
    const start = deck.current?.getBoundingClientRect().top ?? top;
    if (top >= BAR && bottom <= window.innerHeight) return card;
    if (deck.current && bottom - start <= window.innerHeight - BAR) {
      deck.current.scrollIntoView?.({behavior, block: 'start'});
    } else card.scrollIntoView?.({behavior, block: 'center'});
    return card;
  };

  // Escape puts the weapon in hand back from anywhere on the page, as it does on the plot map, and lets go of what is
  // selected together
  useEffect(() => {
    if (!held && !group) return undefined;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (held) handleStopPlacing();
      else setGroup(null);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [group, held]);

  // A weapon picked up with the keyboard before its plot was read: the plot is on the map now, which takes the focus
  useEffect(() => {
    if (!carried || !keyPick.current) return;
    keyPick.current = false;
    mapStage.current?.querySelector<HTMLElement>('[role="application"]')?.focus({preventScroll: true});
  }, [carried]);

  // A weapon picked up from the open plot stays pinned where it stood until it is carried elsewhere, so it never
  // vanishes from the map. On another plot a finger has no pointer to carry it with, so it is pinned to a free spot,
  // ready to be dragged and put down.
  useEffect(() => {
    if (!carried || !ground || anchor || sending) return;
    const grid = ground.tile_size;
    if (formation) {
      // Weapons from one plot stay where they stood on it. From several, they wait in the middle.
      const home = units.every((unit) => unit.plot_id === ground.plot.id);
      if (home) setAnchor({x: Math.min(...units.map((unit) => unit.x)), y: Math.min(...units.map((unit) => unit.y))});
      else if (pinned.current) setAnchor(cornerAt({x: grid / 2, y: grid / 2}, extentOf(formation), grid));
    } else if (lifted) setAnchor({x: carried.x, y: carried.y});
    else if (pinned.current) {
      setAnchor(suggestSpot({catalog, detail: ground, item: carried.item, size: carried.size}));
    }
  }, [anchor, carried, catalog, formation, ground, lifted, sending, units]);

  // A plot opened from the world map for the weapon in hand comes into view when it lies far down the page
  useEffect(() => {
    const card = plotCard.current;
    if (!reveal.current || !card) return;
    reveal.current = false;
    if (card.getBoundingClientRect().top > window.innerHeight * 0.7) {
      card.scrollIntoView?.({behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start'});
    }
  }, [plot?.id]);

  // A link names a weapon: it is opened, and its orders come into view, as they sit below the world map
  useEffect(() => {
    if (!linked) return undefined;
    setGroup(null);
    setInHand(NONE);
    setPlotId(null);
    setSelected(linked);
    // After the page has put its own top in view, which it does when a section opens
    const frame = window.requestAnimationFrame(() => revealOrders(linked));
    return () => window.cancelAnimationFrame(frame);
  }, [linked]);

  // Weapons selected together on the World page arrive in hand, with their plot in view once it is read
  useEffect(() => {
    const ids = (linkedGroup ?? '').split(',').map(Number).filter(Boolean);
    if (!ids.length) return;
    // A screen without a mouse has no pointer to carry them with, so they can be dragged and put down with buttons
    handleMoveGroup(ids, window.matchMedia?.('(hover: none)').matches ? 'touch' : 'mouse');
    toStage.current = true;
    // They are picked up once, so opening the page again leaves them where they stand
    navigate({search: ''}, {replace: true});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkedGroup, location.key]);

  useEffect(() => {
    if (!carried || !toStage.current) return undefined;
    toStage.current = false;
    // After the page has put its own top in view, which it does when a section opens
    const frame = window.requestAnimationFrame(() => revealStage(mapStage.current, 'mouse'));
    return () => window.cancelAnimationFrame(frame);
  }, [carried]);

  // The world map beside the list of the country's weapons, with the orders of the open weapon under the map. A
  // country without weapons sees the map and what to do about it. Someone without a country sees the map alone.
  const renderDeck = () => {
    const worldMap = (
      <WorldMap
        countries={false}
        // The map opens on the open weapon's plot and follows it, as everything a weapon reaches lies within a few
        // plots of it. A country without weapons sees its capital and what lies around it.
        focusId={plot?.id ?? tribe?.capital_id}
        now={now}
        onSelect={handleSelectPlot}
        ranges={ranges}
        selectedId={plot?.id}
        state={state}
        tribe={tribe}
        weapons={marks}
      />
    );
    if (!tribe) return <S.Card>{worldMap}</S.Card>;
    const building = canPlay && !!go;
    const fighting = weapons.filter(isOperational).length;
    return (
      <S.Card>
        <M.Deck ref={deck}>
          <M.DeckMap>{worldMap}</M.DeckMap>
          <M.DeckList>
            <M.DeckHead>
              <h2>Weapons</h2>
              <M.DeckTools>
                {grouping && (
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
                {building && weapons.length + weaponSites.length > 0 && (
                  <S.Button $secondary $size="small" onClick={() => go('world?build=weapons')} type="button">
                    <Hammer size={14} /> Build a weapon
                  </S.Button>
                )}
              </M.DeckTools>
            </M.DeckHead>
            {(weapons.length > 0 || !commanding) && <S.Hint>{renderOrders(tribe)}</S.Hint>}
            {weapons.length + weaponSites.length > 0 ? (
              <Weapons
                group={group}
                now={now}
                onSelect={handleSelectUnit}
                selectedId={(held ?? chosen)?.id ?? null}
                sites={weaponSites}
                state={state}
                weapons={weapons}
              />
            ) : (
              <>
                <EmptyState scene="range" title="No weapons yet">
                  Citizens with shared access can build one on the country&apos;s land. The leader chooses a rival
                  capital, weapon or production building on the world map to attack.
                </EmptyState>
                {building && (
                  <S.Button $block onClick={() => go('world?build=weapons')} type="button">
                    <Hammer size={16} /> Build a weapon
                  </S.Button>
                )}
              </>
            )}
            {weapons.length > 0 && (
              <M.DeckSum>
                {count(fighting)} of {plural(weapons.length, 'weapon')} armed and operational. Open a rival plot on the
                map to choose a target.
              </M.DeckSum>
            )}
          </M.DeckList>
          {chosen && plot && (
            <M.DeckOrders ref={orders}>
              {held ? (
                <Carrying onCancel={handleStopPlacing} plot={plot} state={state} units={units} />
              ) : (
                <WeaponCard
                  busy={busy}
                  key={chosen.id}
                  onMove={commanding ? handlePickUp : undefined}
                  onSell={commanding && go ? () => go(marketLink(state, tribe)) : undefined}
                  state={state}
                  unit={chosen}
                />
              )}
            </M.DeckOrders>
          )}
        </M.Deck>
      </S.Card>
    );
  };

  // What is selected together, and why it could not move together
  const renderGroupNote = () => {
    if (!members.length) return 'Choose weapons in the list, or drag a box round them on their plot.';
    if (mixesSeaAndLand(members)) return 'Ships and land weapons move separately.';
    return members.length >= groupMost ? `${count(groupMost)} is the most at a time.` : '';
  };

  // Who gives the orders, for the leader and for everyone else
  const renderOrders = (country: Tribe) => {
    if (commanding) return 'Open a rival plot to attack, or open your weapon to move it or sell it.';
    if (leader) return 'Attacks and weapon movements are available while the tournament runs.';
    if (country.leader_id === null) {
      return 'Only the leader launches attacks, moves and sells weapons, and your country has no leader yet.';
    }
    return `Only the leader, ${memberName(state, country.leader_id)}, launches attacks, moves and sells weapons.`;
  };

  // The plot of the open weapon, or the one the leader opened for the weapon in hand
  const renderPlot = () => {
    if (!tribe || !chosen || !plot) return null;
    const name = many ? 'weapons' : label((held ?? chosen).item).toLowerCase();
    return (
      <S.Card ref={plotCard} style={{scrollMarginTop: BAR}}>
        <S.PanelTitle>
          <div>
            <S.Eyebrow>Plot {plotSpot(plot)}</S.Eyebrow>
            <h2>{placeName(state, plot)}</h2>
          </div>
        </S.PanelTitle>
        <S.Hint>{renderPlotNote(name)}</S.Hint>
        {loading && !detail && <S.Hint role="status">Opening plot…</S.Hint>}
        {error && !detail && (
          <S.Error role="alert">
            {error}
            <S.Button onClick={reload}>
              <RefreshCw size={14} /> Retry
            </S.Button>
          </S.Error>
        )}
        {detail && (
          <PlotStage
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
              detail={ground ?? detail}
              ground={false}
              group={group}
              groupMost={groupMost}
              now={now}
              onAnchor={stale ? undefined : handleAnchor}
              onBuild={stale ? undefined : handlePlace}
              onCancel={stale ? undefined : handleCancel}
              onGroup={grouping && !stale ? handleGroup : undefined}
              onPlace={stale ? undefined : handlePlaceGroup}
              onSelect={stale ? undefined : handleSelectOnPlot}
              owner={tribe}
              placing={
                carried
                  ? {
                      item: carried.item,
                      note: many ? undefined : moveOutlook(state, plot, carried),
                      pieces: formation ?? undefined,
                      verb: 'place',
                    }
                  : null
              }
              selection={!stale && !held && chosen.plot_id === plot.id ? {id: chosen.id, kind: 'entity'} : null}
              state={state}
            />
          </PlotStage>
        )}
      </S.Card>
    );
  };

  // What the plot map is for, for the leader with or without a weapon in hand and for everyone else
  const renderPlotNote = (name: string) => {
    if (held) {
      return many
        ? 'Choose where the weapons stand, or open another of your plots on the world map and put them down there.'
        : `Choose a tile for the ${name}, or open another of your plots on the world map and put it down there.`;
    }
    if (commanding) {
      return `Where the ${name} stands. Move picks it up, to be put down on another tile here or on any of your plots.`;
    }
    return `Where the ${name} stands.`;
  };

  return (
    <S.Stack>
      <S.Card>
        <S.Eyebrow>
          <Swords size={14} /> Country arsenal
        </S.Eyebrow>
        <h2>Build together. Strike when ready.</h2>
        <M.Lead>
          Citizens with shared access can build, repair and re-arm. The leader chooses one rival capital, weapon or
          production building and sees the exact forecast before launching. Attacks take two hours per plot.
        </M.Lead>
      </S.Card>
      {!!state.nuclear_projects?.length && (
        <S.Card aria-label="Public nuclear projects">
          <h2>Nuclear projects</h2>
          <S.Hint>Every country can see these projects in progress.</S.Hint>
          {state.nuclear_projects.map((project) => (
            <S.Row key={project.id}>
              <span>
                {state.tribes.find((country) => country.id === project.tribe_id)?.name ?? 'Country'}:{' '}
                {label(project.item)}
              </span>
              <span>Ready {clock(Date.parse(project.end_at), now)}</span>
            </S.Row>
          ))}
        </S.Card>
      )}
      <Flights go={go} now={now} state={state} tribe={tribe} />
      {renderDeck()}
      {chosen && tribe && (chosen.repair || chosen.rearm || chosen.recovery_job_id) && (
        <S.Card>
          <Recovery
            act={act}
            busy={busy}
            canPlay={canPlay}
            entity={chosen}
            now={now}
            plotId={chosen.plot_id}
            state={state}
            tribe={tribe}
          />
        </S.Card>
      )}
      {renderPlot()}
      {group && !held && (
        <BulkBar
          label="Weapons selected together"
          note={renderGroupNote()}
          text={selectedText(
            catalog,
            members.map((unit) => unit.item),
          )}
        >
          <B.BarButton
            $tone="go"
            disabled={busy || !members.length || mixesSeaAndLand(members)}
            onClick={(event) =>
              handleMoveGroup(
                members.map((unit) => unit.id),
                pickInput.inputOf(event),
              )
            }
            onPointerDownCapture={pickInput.onPointerDownCapture}
            type="button"
          >
            <Move aria-hidden size={16} /> Move {members.length ? plural(members.length, 'weapon') : 'weapons'}
          </B.BarButton>
          <B.BarButton onClick={() => setGroup(null)} type="button">
            Done
          </B.BarButton>
        </BulkBar>
      )}
      <Capitals go={go} state={state} tribe={tribe} />
      {tribe && <Defenses canPlay={canPlay} go={go} now={now} sites={defenseSites} state={state} tribe={tribe} />}
      <Catalog canPlay={canPlay} go={go} state={state} tribe={tribe} />
    </S.Stack>
  );
};
export default Military;
