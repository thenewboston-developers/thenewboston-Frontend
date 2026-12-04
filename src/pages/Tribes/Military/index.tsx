// The country's weapons and defenses, and what they mean for the final battle. The page opens on the two sums that
// count, attack and defense, and the one thing still to do. The world map marks every plot one of the country's
// weapons stands on and every plot from which another country's weapon could reach the country. Under it the plot of
// the selected weapon is open, with the list of weapons beside the selected one's card. Every citizen sees all of
// this. Only the elected leader gives the orders: a weapon is aimed with one press, and moved by picking it up and
// putting it down on a tile of any of the country's plots, the way buildings are placed on the World page. Weapons
// and defenses are built on the World page, on the tile they will stand on.

import {useEffect, useMemo, useRef, useState} from 'react';
import {useLocation} from 'react-router-dom';
import {Hammer, RefreshCw, Swords} from 'lucide-react';

import {Tribe, TribesPanelProps, TribesUnit} from 'types/tribes';

import {label, memberName} from '../common';
import {SEA_ITEMS} from '../IsoMap/placement';
import {prefersReducedMotion} from '../IsoMap/support';
import {Cell} from '../mapGeometry';
import {useAlert} from '../notices';
import {placeName, plotSpot} from '../places';
import PlotMap, {PlotSelection} from '../PlotMap';
import {suggestSpot} from '../PlotMap/model';
import {usePlotDetail} from '../PlotMap/usePlotDetail';
import * as S from '../Styles';
import PlotStage, {revealStage} from '../World/PlotStage';
import WorldMap, {MapRange, MapWeapon} from '../WorldMap';

import Building from './Building';
import Defenses from './Defenses';
import {Carrying, moveOutlook, WeaponCard, Weapons} from './Details';
import {aimed, suits, weaponMarks, weaponsOf, withoutUnit, withUnit} from './model';
import Readiness from './Readiness';
import * as M from './Styles';
import Threats from './Threats';

const NONE: never[] = [];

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
  const mapStage = useRef<HTMLDivElement>(null);
  const marks: MapWeapon[] = useMemo(() => (tribe ? weaponMarks(state, tribe) : NONE), [state, tribe]);
  // A finger picked the weapon in hand, so it is pinned to a spot, and the pin outlasts an order the server refuses
  const pinned = useRef(false);
  const plotCard = useRef<HTMLDivElement>(null);
  const plots = useMemo(() => state.plots.filter((entry) => entry.tribe_id === tribe?.id), [state.plots, tribe?.id]);
  // The leader opened another plot on the world map, so its card should come into view
  const reveal = useRef(false);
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

  // After Choose target: the weapon's card is in view, and the first country it can be aimed at has the focus
  useEffect(() => {
    if (!aiming) return;
    const card = plotCard.current?.querySelector<HTMLElement>(`[data-unit-card="${aiming.id}"]`);
    card?.scrollIntoView?.({behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center'});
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

  // A link names a weapon: it is opened, and its card comes into view, as it sits below both maps
  useEffect(() => {
    if (!linked) return undefined;
    setInHand(null);
    setPlotId(null);
    setSelected(linked);
    // After the page has put its own top in view, which it does when a section opens
    const frame = window.requestAnimationFrame(() =>
      plotCard.current
        ?.querySelector<HTMLElement>(`[data-unit-card="${linked}"]`)
        ?.scrollIntoView?.({behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center'}),
    );
    return () => window.cancelAnimationFrame(frame);
  }, [linked]);

  // The open plot, with the list of the country's weapons beside the card of the one that is open
  const renderCommand = () => {
    if (!tribe || !chosen || !plot) return null;
    return (
      <S.Card ref={plotCard} style={{scrollMarginTop: 88}}>
        <S.PanelTitle>
          <div>
            <S.Eyebrow>Plot {plotSpot(plot)}</S.Eyebrow>
            <h2>{placeName(state, plot)}</h2>
          </div>
        </S.PanelTitle>
        <S.Hint>{renderOrders(tribe)}</S.Hint>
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
        <M.Command>
          <div>
            <h3>Weapons</h3>
            <Weapons
              busy={busy}
              onAim={commanding ? handleAim : undefined}
              onChoose={commanding ? handleChoose : undefined}
              onMove={commanding ? handlePickUp : undefined}
              onSelect={handleSelectUnit}
              selectedId={(held ?? chosen).id}
              state={state}
              weapons={weapons}
            />
          </div>
          {held ? (
            <Carrying onCancel={handleStopPlacing} plot={plot} state={state} unit={held} />
          ) : (
            <WeaponCard
              busy={busy}
              key={chosen.id}
              onAim={commanding ? handleAim : undefined}
              onMove={commanding ? handlePickUp : undefined}
              onSell={commanding && go ? () => go('market') : undefined}
              state={state}
              unit={chosen}
            />
          )}
        </M.Command>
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
    if (commanding) {
      return 'Open a weapon to aim it, move it or sell it. A weapon you pick up can be put down on any of your plots.';
    }
    if (leader) return 'Weapons are moved and aimed only while the tournament runs.';
    if (country.leader_id === null) {
      return 'Only the leader moves, aims and sells weapons, and your country has no leader yet.';
    }
    return `Only the leader, ${memberName(state, country.leader_id)}, moves, aims and sells weapons.`;
  };

  return (
    <S.Stack>
      <S.Card>
        <S.PanelTitle>
          <div>
            <S.Eyebrow>
              <Swords size={14} /> Country arsenal
            </S.Eyebrow>
            <h2>Build together. The leader aims.</h2>
          </div>
          {tribe && canPlay && go && (
            <S.Button onClick={() => go('world?build=weapons')} type="button">
              <Hammer size={16} /> Build a weapon
            </S.Button>
          )}
        </S.PanelTitle>
        <S.Muted>
          Weapons and defenses are built where they stand, by any citizen, and belong to the country. The leader moves,
          aims and sells the weapons. A weapon fights only while it is aimed at a country in its range, which counts
          whole plots across land and sea. Land cannot be captured.
        </S.Muted>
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
      <S.Card>
        <M.MapNote>
          The map marks your weapons and the weapons that could reach you. The open weapon shows its range and its
          target.
        </M.MapNote>
        <WorldMap
          onSelect={handleSelectPlot}
          ranges={ranges}
          selectedId={plot?.id}
          state={state}
          targets={targets}
          tribe={tribe}
          weapons={marks}
        />
      </S.Card>
      {renderCommand()}
      {tribe && (
        <>
          <S.Grid $even>
            <Threats state={state} tribe={tribe} />
            <Defenses canPlay={canPlay} go={go} state={state} tribe={tribe} />
          </S.Grid>
          <Building now={now} state={state} tribe={tribe} />
        </>
      )}
      <S.Card>
        <h2>Weapon catalog</h2>
        <S.TableScroll>
          <S.Table>
            <thead>
              <tr>
                <th>Weapon</th>
                <th>Damage</th>
                <th>Range in plots</th>
                <th>Build cost</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(catalog.units).map(([item, stats]) => (
                <tr key={item}>
                  <td>{label(item)}</td>
                  <td>{stats.damage}</td>
                  <td>{stats.range}</td>
                  <td>
                    {Object.entries(catalog.recipes[item]?.inputs ?? {})
                      .map(([good, amount]) => `${amount} ${label(good)}`)
                      .join(', ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </S.Table>
        </S.TableScroll>
      </S.Card>
    </S.Stack>
  );
};
export default Military;
