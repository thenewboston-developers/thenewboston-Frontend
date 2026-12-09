// The country's weapons and defenses, and what they mean for the final battle. The page opens on the three sums that
// count: the attack, the defense and what other countries could send, with the one thing still to do. Under them the
// world map stands beside the list of the country's weapons. It marks every plot one of them stands on and every plot
// from which another country's weapon could reach the country, and shows the range and the target of the weapon that
// is open, whose orders are under the map. Below that the open weapon's plot is on show. Every citizen sees all of
// this. Only the elected leader gives the orders: a weapon is aimed with one press, and moved by picking it up and
// putting it down on a tile of any of the country's plots, the way buildings are placed on the World page. Weapons
// and defenses are built on the World page, on the tile they will stand on.

import {useEffect, useMemo, useRef, useState} from 'react';
import {useLocation} from 'react-router-dom';
import {Hammer, RefreshCw, Swords} from 'lucide-react';

import {Tribe, TribesPanelProps, TribesUnit} from 'types/tribes';

import {count, label, marketLink, memberName, plural} from '../common';
import EmptyState from '../components/EmptyState';
import {SEA_ITEMS} from '../IsoMap/placement';
import {prefersReducedMotion} from '../IsoMap/support';
import {Cell} from '../mapGeometry';
import {useAlert} from '../notices';
import {placeName, plotSpot} from '../places';
import PlotMap, {PlotSelection} from '../PlotMap';
import {suggestSpot} from '../PlotMap/model';
import {usePlotDetail} from '../PlotMap/usePlotDetail';
import * as S from '../Styles';
import useBlockerTracking from '../useBlockerTracking';
import PlotStage, {revealStage} from '../World/PlotStage';
import WorldMap, {MapRange, MapWeapon} from '../WorldMap';

import Catalog from './Catalog';
import Defenses from './Defenses';
import {Carrying, moveOutlook, WeaponCard, Weapons} from './Details';
import {aimed, sitesUnderWay, suits, weaponMarks, weaponsOf, withoutUnit, withUnit} from './model';
import Readiness from './Readiness';
import * as M from './Styles';
import Threats from './Threats';

const NONE: never[] = [];
// The height the section bar takes at the top of the screen, which nothing brought into view may slip under
const BAR = 88;

const Military = ({act, busy, canPlay, go, now, state, tribe}: TribesPanelProps) => {
  // A weapon opened from a link, such as from its card on the World page. Without one, the first in the list is open.
  const location = useLocation();
  const linked = Number(new URLSearchParams(location.search).get('weapon')) || null;
  // The weapon whose choice of target should come into view with the focus on it, after Choose target was pressed.
  // `press` tells two presses for the same weapon apart.
  const [aiming, setAiming] = useState<{id: number; press: number} | null>(null);
  // Where the weapon in hand is pinned on the plot: where a finger put it, or where an order on its way moves it
  const [anchor, setAnchor] = useState<Cell | null>(null);
  // The weapon the leader picked up and has yet to put down
  const [inHand, setInHand] = useState<number | null>(null);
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
  // Only the elected leader of a country in play moves and aims its weapons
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
  // The open weapon's orders, under the world map
  const orders = useRef<HTMLDivElement>(null);
  // A finger picked the weapon in hand, so it is pinned to a spot, and the pin outlasts an order the server refuses
  const pinned = useRef(false);
  const plotCard = useRef<HTMLDivElement>(null);
  const plots = useMemo(() => state.plots.filter((entry) => entry.tribe_id === tribe?.id), [state.plots, tribe?.id]);
  // The leader opened another plot on the world map, so its card should come into view
  const reveal = useRef(false);
  // What is still being built, the weapons apart from the defenses
  const sites = useMemo(() => sitesUnderWay(state, tribe), [state, tribe]);
  const defenseSites = useMemo(() => sites.filter((job) => !catalog.units[job.item]), [catalog.units, sites]);
  const weaponSites = useMemo(() => sites.filter((job) => !!catalog.units[job.item]), [catalog.units, sites]);
  const weapons = useMemo(() => weaponsOf(state, tribe), [state, tribe]);
  // One weapon is always open while the country has any, so its plot and its card never come and go
  const chosen = weapons.find((unit) => unit.id === selected) ?? weapons[0];
  // A weapon listed for sale stays where it stands
  const held = commanding ? weapons.find((unit) => unit.id === inHand && unit.listing_id == null) : undefined;
  const openId = held ? (plotId ?? held.plot_id) : chosen?.plot_id;
  const plot = plots.find((entry) => entry.id === openId);
  const {detail, error, loading, reload, setDetail} = usePlotDetail({plotId: plot?.id ?? null, state});
  // The open plot's detail. Until it arrives, the plot map keeps showing the plot that was open before, faded.
  const shown = detail && detail.plot.id === plot?.id ? detail : null;
  // What the plot map draws: the open plot, without the weapon in hand if it was picked up from there
  const lifted = held && held.plot_id === shown?.plot.id ? held.id : null;
  const ground = useMemo(() => (shown && lifted !== null ? withoutUnit(shown, lifted) : shown), [lifted, shown]);
  // What is being moved on the plot map
  const carried = shown ? held : undefined;
  // The world map shows how far the weapon in hand would reach from the open plot, or how far the selected one reaches
  // from where it stands
  const reaching = held ?? chosen;
  const reachFrom = plot?.id;
  const reachRadius = reaching ? catalog.units[reaching.item]?.range : undefined;
  const ranges: MapRange[] = useMemo(
    () => (reachFrom !== undefined && reachRadius !== undefined ? [{plotId: reachFrom, radius: reachRadius}] : NONE),
    [reachFrom, reachRadius],
  );
  const stale = !!detail && !shown;
  // The country the weapon is aimed at. For one in hand, the map marks it only where it would still be in range.
  let target: number | null = null;
  if (held) target = held.target_id ?? null;
  else if (chosen && aimed(chosen)) target = chosen.target_id ?? null;
  const targets = useMemo(() => (target ? [target] : NONE), [target]);

  // Aims a weapon at a country, or at none, and keeps it open
  const handleAim = (unit: TribesUnit, country: Tribe | null) => {
    setSelected(unit.id);
    act('deploy', {target_id: country?.id ?? null, unit_id: unit.id});
  };

  // A finger pinned the weapon in hand to a spot, or dragged it to another
  const handleAnchor = (cell: Cell) => {
    pinned.current = true;
    setAnchor(cell);
  };

  // Opens a weapon that reaches several countries and brings its choice of target into view, with the focus on it
  const handleChoose = (unit: TribesUnit) => {
    handleSelectUnit(unit);
    setAiming((current) => ({id: unit.id, press: (current?.press ?? 0) + 1}));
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
    setInHand(unit.id);
    setPlotId(null);
    setSelected(unit.id);
    revealStage(mapStage.current, keyPick.current ? 'mouse' : input);
  };

  // Sends the order to move the weapon in hand. It names no target: the server keeps the aim while the target is
  // still in range from the new plot, and clears it otherwise. The weapon stays where it was put while the order is
  // on its way, and stands there the moment the server accepts it.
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
    setInHand(null);
    setPlotId(null);
    setSelected(unit.id);
  };

  // A weapon picked on the plot map is opened. Anything else there is left to the World page.
  const handleSelectOnPlot = (selection: PlotSelection) => {
    if (selection.kind === 'entity' && weapons.some((unit) => unit.id === selection.id)) setSelected(selection.id);
  };

  // A plot picked on the world map. With a weapon in hand, the leader opens one of the country's plots to put it down
  // on. Otherwise a plot that holds one of the country's weapons opens that weapon.
  const handleSelectPlot = (id: number) => {
    const picked = plots.find((entry) => entry.id === id);
    if (!held) {
      const standing = chosen?.plot_id === id ? chosen : weapons.find((unit) => unit.plot_id === id);
      if (standing) setSelected(standing.id);
      return;
    }
    const name = label(held.item).toLowerCase();
    if (!picked) {
      alert(`The ${name} can only stand on one of your own country’s plots.`);
      return;
    }
    if (!suits(picked, held.item)) {
      alert(
        SEA_ITEMS.includes(held.item) ? `A ${name} stands on a sea plot.` : `A ${name} stands on land, not on the sea.`,
      );
      return;
    }
    if (id === plot?.id) return;
    reveal.current = true;
    setAnchor(null);
    setPlotId(id);
  };

  const handleSelectUnit = (unit: TribesUnit) => {
    handleStopPlacing();
    setSelected(unit.id);
  };

  const handleStopPlacing = () => {
    keyPick.current = false;
    pinned.current = false;
    setAnchor(null);
    setInHand(null);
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

  // After Choose target: the weapon's card is in view, and the first country it can be aimed at has the focus
  useEffect(() => {
    if (!aiming) return;
    const card = revealOrders(aiming.id);
    card?.querySelector<HTMLElement>('[role="group"] button[aria-pressed="false"]')?.focus({preventScroll: true});
  }, [aiming]);

  // Escape puts the weapon in hand back from anywhere on the page, as it does on the plot map
  useEffect(() => {
    if (!held) return undefined;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handleStopPlacing();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [held]);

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
    if (lifted !== null) setAnchor({x: carried.x, y: carried.y});
    else if (pinned.current) {
      setAnchor(suggestSpot({catalog, detail: ground, item: carried.item, size: carried.size}));
    }
  }, [anchor, carried, catalog, ground, lifted, sending]);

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
    setInHand(null);
    setPlotId(null);
    setSelected(linked);
    // After the page has put its own top in view, which it does when a section opens
    const frame = window.requestAnimationFrame(() => revealOrders(linked));
    return () => window.cancelAnimationFrame(frame);
  }, [linked]);

  // The world map beside the list of the country's weapons, with the orders of the open weapon under the map. A
  // country without weapons sees the map and what to do about it. Someone without a country sees the map alone.
  const renderDeck = () => {
    const worldMap = (
      <WorldMap
        countries={false}
        // The map opens on the open weapon's plot and follows it, as everything a weapon reaches lies within a few
        // plots of it. A country without weapons sees its capital and what lies around it.
        focusId={plot?.id ?? tribe?.capital_id}
        onSelect={handleSelectPlot}
        ranges={ranges}
        selectedId={plot?.id}
        state={state}
        targets={targets}
        tribe={tribe}
        weapons={marks}
      />
    );
    if (!tribe) return <S.Card>{worldMap}</S.Card>;
    const building = canPlay && !!go;
    const fighting = weapons.filter(aimed).length;
    return (
      <S.Card>
        <M.Deck ref={deck}>
          <M.DeckMap>{worldMap}</M.DeckMap>
          <M.DeckList>
            <M.DeckHead>
              <h2>Weapons</h2>
              {building && weapons.length + weaponSites.length > 0 && (
                <S.Button $secondary $size="small" onClick={() => go('world?build=weapons')} type="button">
                  <Hammer size={14} /> Build a weapon
                </S.Button>
              )}
            </M.DeckHead>
            {(weapons.length > 0 || !commanding) && <S.Hint>{renderOrders(tribe)}</S.Hint>}
            {weapons.length + weaponSites.length > 0 ? (
              <Weapons
                busy={busy}
                now={now}
                onAim={commanding ? handleAim : undefined}
                onChoose={commanding ? handleChoose : undefined}
                onMove={commanding ? handlePickUp : undefined}
                onSelect={handleSelectUnit}
                selectedId={(held ?? chosen)?.id ?? null}
                sites={weaponSites}
                state={state}
                weapons={weapons}
              />
            ) : (
              <>
                <EmptyState scene="range" title="No weapons yet">
                  Any citizen can build one on the country&apos;s land. It counts once the leader aims it at a country
                  in its range.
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
                {fighting === weapons.length
                  ? `All ${count(weapons.length)} fight.`
                  : `${count(fighting)} of ${plural(weapons.length, 'weapon')} ${fighting === 1 ? 'fights' : 'fight'}.`}{' '}
                Open one to see its range and its target on the map.
              </M.DeckSum>
            )}
          </M.DeckList>
          {chosen && plot && (
            <M.DeckOrders ref={orders}>
              {held ? (
                <Carrying onCancel={handleStopPlacing} plot={plot} state={state} unit={held} />
              ) : (
                <WeaponCard
                  busy={busy}
                  key={chosen.id}
                  onAim={commanding ? handleAim : undefined}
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

  // What the plot map says about the open plot while the weapon in hand is carried over it
  const renderMoveNote = (unit: TribesUnit) => {
    if (!plot) return undefined;
    const {aim, reach} = moveOutlook(state, plot, unit);
    return aim ? `${reach} ${aim}` : reach;
  };

  // Who gives the orders, for the leader and for everyone else
  const renderOrders = (country: Tribe) => {
    if (commanding) return 'Open a weapon to aim it, move it or sell it.';
    if (leader) return 'Weapons are moved and aimed only while the tournament runs.';
    if (country.leader_id === null) {
      return 'Only the leader moves, aims and sells weapons, and your country has no leader yet.';
    }
    return `Only the leader, ${memberName(state, country.leader_id)}, moves, aims and sells weapons.`;
  };

  // The plot of the open weapon, or the one the leader opened for the weapon in hand
  const renderPlot = () => {
    if (!tribe || !chosen || !plot) return null;
    const name = label((held ?? chosen).item).toLowerCase();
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
              now={now}
              onAnchor={stale ? undefined : handleAnchor}
              onBuild={stale ? undefined : handlePlace}
              onCancel={stale ? undefined : handleStopPlacing}
              onSelect={stale ? undefined : handleSelectOnPlot}
              owner={tribe}
              placing={carried ? {item: carried.item, note: renderMoveNote(carried), verb: 'place'} : null}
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
      return `Choose a tile for the ${name}, or open another of your plots on the world map and put it down there.`;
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
        <h2>Build together. The leader aims.</h2>
        <M.Lead>
          Weapons and defenses are built where they stand, by any citizen, and belong to the country. A weapon fights
          only while the leader has it aimed at a country in its range.
        </M.Lead>
        {tribe && (
          <Readiness
            busy={busy}
            commanding={commanding}
            onAim={handleAim}
            onChoose={handleChoose}
            onMove={handlePickUp}
            state={state}
            tribe={tribe}
          />
        )}
      </S.Card>
      {renderDeck()}
      {renderPlot()}
      {tribe && (
        <S.Grid $even>
          <Threats state={state} tribe={tribe} />
          <Defenses canPlay={canPlay} go={go} now={now} sites={defenseSites} state={state} tribe={tribe} />
        </S.Grid>
      )}
      <Catalog canPlay={canPlay} go={go} state={state} tribe={tribe} />
    </S.Stack>
  );
};
export default Military;
