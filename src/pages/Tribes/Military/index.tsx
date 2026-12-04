// The country's weapons and defenses. The page opens on whether the country is ready for the final battle: what its
// attack and its defense add up to, and the one thing still to do. Every member can make weapons and see where they
// stand. The elected leader places them the way buildings are placed on the World page: a weapon picked from the
// armory, or picked up from where it stands, is in hand; the world map shows how far it would reach from the open
// plot; and the plot map takes it from there.

import {useEffect, useMemo, useRef, useState} from 'react';
import {RefreshCw, Swords} from 'lucide-react';

import {Tribe, TribesPanelProps, TribesUnit} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, label, memberName} from '../common';
import {pluralName} from '../Inventory/model';
import {SEA_ITEMS} from '../IsoMap/placement';
import {prefersReducedMotion} from '../IsoMap/support';
import {Cell} from '../mapGeometry';
import {useAlert} from '../notices';
import {placeName, plotSpot} from '../places';
import PlotMap, {PlotSelection} from '../PlotMap';
import {suggestSpot} from '../PlotMap/model';
import {usePlotDetail} from '../PlotMap/usePlotDetail';
import * as S from '../Styles';
import {listWords} from '../World/Build';
import PlotStage, {revealStage} from '../World/PlotStage';
import * as W from '../World/Styles';
import WorldMap, {MapRange} from '../WorldMap';
import {capitalOf} from '../WorldMap/terrain';

import Armory from './Armory';
import {Carrying, Deployed, UnitCard} from './Details';
import Manufacture from './Manufacture';
import {armoryGroups, countriesInRange, forceGroups, suits, withoutUnit, withUnit} from './model';
import Readiness from './Readiness';
import * as M from './Styles';

const NONE: never[] = [];

const Military = (props: TribesPanelProps) => {
  const {act, busy, canPlay, now, state, tribe} = props;
  // The weapon whose card should come into view with its target field ready, after Aim was pressed. `press` tells two
  // presses for the same weapon apart.
  const [aiming, setAiming] = useState<{id: number; press: number} | null>(null);
  // Where the weapon in hand is pinned on the plot: where a finger put it, or where an order on its way places it
  const [anchor, setAnchor] = useState<Cell | null>(null);
  // The weapon or defense the leader picked up and has yet to put down
  const [inHand, setInHand] = useState<number | null>(null);
  // The plot the leader opened. Without one, the capital is open.
  const [plotId, setPlotId] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  // An order to place is on its way to the server
  const [sending, setSending] = useState(false);
  const {catalog} = state;
  const alert = useAlert();
  // The keyboard picked what is in hand while another plot was open, so the plot map takes the focus once its plot is
  const keyPick = useRef(false);
  const leader = tribe?.leader_id === state.viewer?.id;
  const mapStage = useRef<HTMLDivElement>(null);
  // A finger picked the weapon in hand, so it is pinned to a spot, and the pin outlasts an order the server refuses
  const pinned = useRef(false);
  const plotCard = useRef<HTMLDivElement>(null);
  const plots = useMemo(() => state.plots.filter((entry) => entry.tribe_id === tribe?.id), [state.plots, tribe?.id]);
  // The leader opened a plot on the world map, so its card should come into view
  const reveal = useRef(false);
  const units = useMemo(() => state.units.filter((unit) => unit.tribe_id === tribe?.id), [state.units, tribe?.id]);
  const chosen = units.find((unit) => unit.id === selected);
  // Only the elected leader of a country in play places and aims what the country has
  const commanding = !!tribe && leader && canPlay && units.length > 0;
  // What is deployed, kind by kind
  const forces = useMemo(() => forceGroups(state, units), [state, units]);
  const groups = useMemo(() => armoryGroups(units), [units]);
  const held = commanding ? units.find((unit) => unit.id === inHand) : undefined;
  const capital = tribe ? capitalOf(state.plots, tribe.id, tribe.country_code) : undefined;
  const plot = commanding ? (plots.find((entry) => entry.id === plotId) ?? capital ?? plots[0]) : undefined;
  const {detail, error, loading, reload, setDetail} = usePlotDetail({plotId: plot?.id ?? null, state});
  // The open plot's detail. Until it arrives, the plot map keeps showing the plot that was open before, faded.
  const shown = detail && detail.plot.id === plot?.id ? detail : null;
  // What the plot map draws: the open plot, without the weapon in hand if it was picked up from there
  const lifted = held && held.plot_id === shown?.plot.id ? held.id : null;
  const ground = useMemo(() => (shown && lifted !== null ? withoutUnit(shown, lifted) : shown), [lifted, shown]);
  // What is being placed on the plot map
  const carried = shown ? held : undefined;
  // Why a kind in the armory can stand nowhere: the country holds no ground of the sort it needs
  const blockers = useMemo(() => {
    const result: Record<string, string> = {};
    groups.forEach(({item}) => {
      if (plots.some((entry) => suits(entry, item))) return;
      result[item] = `Needs a ${SEA_ITEMS.includes(item) ? 'sea' : 'land'} plot, and your country holds none.`;
    });
    return result;
  }, [groups, plots]);
  // The world map shows how far the weapon in hand would reach from the open plot, or how far the selected one reaches
  // from where it stands
  const heldRange = held ? catalog.units[held.item]?.range : undefined;
  const chosenRange = chosen ? catalog.units[chosen.item]?.range : undefined;
  let reachFrom: number | null = null;
  if (held) reachFrom = heldRange !== undefined && plot ? plot.id : null;
  else if (chosenRange !== undefined) reachFrom = chosen?.plot_id ?? null;
  const reachRadius = held ? heldRange : chosenRange;
  const ranges: MapRange[] = useMemo(
    () => (reachFrom !== null && reachRadius !== undefined ? [{plotId: reachFrom, radius: reachRadius}] : NONE),
    [reachFrom, reachRadius],
  );
  const stale = !!detail && !shown;
  const target = (held ?? chosen)?.target_id;
  const targets = useMemo(() => (target ? [target] : NONE), [target]);

  // Aims a weapon that has no target. Given the one country it reaches, it is aimed there at once. Otherwise its plot
  // opens and its card comes into view, where the target is chosen.
  const handleAim = (unit: TribesUnit, country?: Tribe) => {
    if (country) {
      act('deploy', {target_id: country.id, unit_id: unit.id});
      return;
    }
    handleSelectUnit(unit);
    setAiming((current) => ({id: unit.id, press: (current?.press ?? 0) + 1}));
  };

  // A finger pinned the weapon in hand to a spot, or dragged it to another
  const handleAnchor = (cell: Cell) => {
    pinned.current = true;
    setAnchor(cell);
  };

  const handleCancel = () => {
    if (held) handleStopPlacing();
    else setSelected(null);
  };

  // Picking a card in the armory, or Move on a deployed weapon, puts it in hand; picking the one in hand puts it back.
  // A mouse then carries it over the plot map and the keyboard moves it with the arrow keys. The plot it stands on
  // opens. For one from the armory that the open plot's ground cannot hold, the capital opens, or else the country's
  // first plot that can hold it.
  const handlePickUp = (unit: TribesUnit, input: string) => {
    if (unit.id === held?.id) {
      handleStopPlacing();
      return;
    }
    let next = plot;
    if (unit.plot_id !== null) next = plots.find((entry) => entry.id === unit.plot_id) ?? plot;
    else if (plot && !suits(plot, unit.item)) {
      next = [...plots]
        .sort((a, b) => Number(b.id === capital?.id) - Number(a.id === capital?.id))
        .find((entry) => suits(entry, unit.item));
    }
    if (!next) return;
    // A map about to show another plot is out of reach until that plot is read, so the keyboard is handed the map then
    keyPick.current = input === 'key' && next.id !== plot?.id;
    pinned.current = input === 'touch';
    setAnchor(null);
    setInHand(unit.id);
    setPlotId(next.id);
    setSelected(null);
    revealStage(mapStage.current, keyPick.current ? 'mouse' : input);
  };

  // Sends the order to place what is in hand. It stays where it was put while the order is on its way, and stands
  // there the moment the server accepts it. `more` takes the next of its kind from the armory.
  const handlePlace = async (cell: Cell, more: boolean) => {
    if (!carried || !plot || busy || sending) return;
    const unit = carried;
    setAnchor(cell);
    setSending(true);
    // It stays aimed at a country that is still in range from here. Any other target would be refused.
    const aim = countriesInRange(state, plot, unit.item, unit.tribe_id).some((entry) => entry.id === unit.target_id);
    const success = await act('deploy', {
      plot_id: plot.id,
      target_id: aim ? (unit.target_id ?? null) : null,
      tile_x: cell.x,
      tile_y: cell.y,
      unit_id: unit.id,
    });
    setSending(false);
    // A refused order leaves a finger's pin where it was, and hands a mouse its weapon back. One picked up from this
    // plot goes back to where it stood.
    if (!success && pinned.current) return;
    setAnchor(null);
    if (!success) return;
    const next = more
      ? units.find((entry) => entry.plot_id === null && entry.item === unit.item && entry.id !== unit.id)
      : undefined;
    if (!next) pinned.current = false;
    setDetail((current) => (current?.plot.id === plot.id ? withUnit(current, unit, cell) : current));
    setInHand(next?.id ?? null);
    setSelected(next ? null : unit.id);
  };

  // Brings the armory into view, with its first card that can be placed in focus
  const handleShowArmory = () => {
    const card = plotCard.current;
    const first = card?.querySelector<HTMLElement>('[data-armory] button:not([aria-disabled="true"])');
    (first ?? card)?.scrollIntoView?.({behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center'});
    first?.focus({preventScroll: true});
  };

  // A weapon or defense picked on the plot map is selected. Anything else there clears the selection.
  const handleSelectOnPlot = (selection: PlotSelection) =>
    setSelected(selection.kind === 'entity' && units.some((unit) => unit.id === selection.id) ? selection.id : null);

  // The leader opens one of the country's plots on the world map. What is in hand stays in hand, and what was selected
  // on the plot left behind is not.
  const handleSelectPlot = (id: number) => {
    if (!plots.some((entry) => entry.id === id)) {
      if (held) alert('Weapons and defenses stand on your own country’s plots.');
      return;
    }
    if (id === plot?.id) return;
    reveal.current = true;
    setAnchor(null);
    setPlotId(id);
    setSelected(null);
  };

  // Selecting a deployed weapon opens the plot it stands on and shows its reach
  const handleSelectUnit = (unit: TribesUnit) => {
    handleStopPlacing();
    setSelected(unit.id);
    if (unit.plot_id !== null) setPlotId(unit.plot_id);
  };

  const handleStopPlacing = () => {
    keyPick.current = false;
    pinned.current = false;
    setAnchor(null);
    setInHand(null);
  };

  // After Aim: the weapon's card is in view, and its target field, or else its Move button, has the focus
  useEffect(() => {
    if (!aiming) return;
    const card = plotCard.current?.querySelector<HTMLElement>(`[data-unit-card="${aiming.id}"]`);
    card?.scrollIntoView?.({behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center'});
    card?.querySelector<HTMLElement>('select, button')?.focus({preventScroll: true});
  }, [aiming]);

  // Escape puts what is in hand back from anywhere on the page, as it does on the plot map
  useEffect(() => {
    if (!held) return undefined;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handleStopPlacing();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [held]);

  // A weapon picked with the keyboard while another plot was open: its plot is on the map now, which takes the focus
  useEffect(() => {
    if (!carried || !keyPick.current) return;
    keyPick.current = false;
    mapStage.current?.querySelector<HTMLElement>('[role="application"]')?.focus({preventScroll: true});
  }, [carried]);

  // A weapon picked up from the open plot stays pinned where it stood until it is carried elsewhere, so it never
  // vanishes from the map. A finger has no pointer to carry one from the armory with, so that one is pinned to a free
  // spot, ready to be dragged and placed.
  useEffect(() => {
    if (!carried || !ground || anchor || sending) return;
    if (lifted !== null && carried.x !== null && carried.y !== null) setAnchor({x: carried.x, y: carried.y});
    else if (pinned.current) {
      setAnchor(suggestSpot({catalog, detail: ground, item: carried.item, size: carried.size}));
    }
  }, [anchor, carried, catalog, ground, lifted, sending]);

  useEffect(() => {
    const card = plotCard.current;
    if (!reveal.current || !card) return;
    reveal.current = false;
    if (card.getBoundingClientRect().top > window.innerHeight * 0.7) {
      card.scrollIntoView?.({behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start'});
    }
  }, [plot?.id]);

  // The open plot, with the armory beside what is deployed
  const renderCommand = () => {
    if (!plot) return null;
    return (
      <S.Card ref={plotCard} style={{scrollMarginTop: 88}}>
        <S.PanelTitle>
          <div>
            <S.Eyebrow>Plot {plotSpot(plot)}</S.Eyebrow>
            <h2>{placeName(state, plot)}</h2>
          </div>
        </S.PanelTitle>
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
          <>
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
                onCancel={stale ? undefined : handleCancel}
                onSelect={stale ? undefined : handleSelectOnPlot}
                owner={tribe}
                placing={
                  carried
                    ? {
                        item: carried.item,
                        repeat:
                          carried.plot_id === null &&
                          units.some(
                            (unit) => unit.plot_id === null && unit.item === carried.item && unit.id !== carried.id,
                          ),
                        verb: 'place',
                      }
                    : null
                }
                selection={!stale && chosen && chosen.plot_id === plot.id ? {id: chosen.id, kind: 'entity'} : null}
                state={state}
              />
            </PlotStage>
            <W.Below $split={groups.length > 0}>
              {groups.length > 0 && (
                <Armory blockers={blockers} groups={groups} held={held} onPick={handlePickUp} state={state} />
              )}
              <S.Stack>
                {held && <Carrying onCancel={handleStopPlacing} plot={plot} state={state} unit={held} />}
                {!held && chosen && chosen.plot_id !== null && (
                  <UnitCard act={act} busy={busy} key={chosen.id} onMove={handlePickUp} state={state} unit={chosen} />
                )}
                <div>
                  <h3>Deployed</h3>
                  {forces.length ? (
                    <Deployed
                      groups={forces}
                      onAim={handleAim}
                      onSelect={handleSelectUnit}
                      selectedId={selected}
                      state={state}
                    />
                  ) : (
                    <S.Muted>Nothing is deployed yet.</S.Muted>
                  )}
                </div>
                {!groups.length && (
                  <S.Hint>The armory is empty. Finished weapons and defenses wait there for a spot.</S.Hint>
                )}
              </S.Stack>
            </W.Below>
          </>
        )}
      </S.Card>
    );
  };

  // What the country has, for those who do not place it: what is deployed, kind by kind, and what waits in the armory
  const renderUnits = () => {
    const placer = tribe && tribe.leader_id !== null ? memberName(state, tribe.leader_id) : 'a leader';
    // A single weapon waiting is spoken of as "it"
    const alone = groups.length === 1 && groups[0].units.length === 1;
    return (
      <S.Card>
        <h2>Deployed</h2>
        {forces.length ? (
          <>
            <S.Hint>Select a weapon to see how far it reaches on the map.</S.Hint>
            <M.Listing>
              <Deployed groups={forces} onSelect={(unit) => setSelected(unit.id)} selectedId={selected} state={state} />
            </M.Listing>
          </>
        ) : (
          <S.Muted>
            {units.length
              ? 'Nothing is deployed yet.'
              : 'No finished weapons or defenses yet. Battering rams and scorpions can be made without a workshop.'}
          </S.Muted>
        )}
        {groups.length > 0 && (
          <M.Listing>
            <h3>In the armory</h3>
            <S.Hint>
              {listWords(
                groups.map(({item, units: waiting}) =>
                  waiting.length === 1
                    ? `1 ${label(item).toLowerCase()}`
                    : `${count(waiting.length)} ${pluralName(catalog, item)}`,
                ),
              )}{' '}
              {alone ? 'waits' : 'wait'} for {placer} to place {alone ? 'it' : 'them'}. {alone ? 'It does' : 'They do'}{' '}
              not fight until then.
            </S.Hint>
          </M.Listing>
        )}
      </S.Card>
    );
  };

  return (
    <S.Stack>
      <S.Card>
        <S.Eyebrow>
          <Swords size={14} /> Country arsenal
        </S.Eyebrow>
        <h2>Build together. The leader aims.</h2>
        <S.Muted>
          Every citizen can make weapons. The elected leader places them, aims them and lists them for sale. A weapon
          fights once it stands on a plot and is aimed at a country in its range, which counts whole plots across land
          and sea. Land cannot be captured.
        </S.Muted>
        {tribe && (
          <Readiness
            busy={busy}
            commanding={commanding}
            onAim={handleAim}
            onPlace={handleShowArmory}
            state={state}
            tribe={tribe}
          />
        )}
      </S.Card>
      <Manufacture {...props} />
      <S.Card>
        {commanding && (
          <S.Hint>
            Open one of your plots on the map to place weapons and defenses there. A weapon in hand shows how far it
            would reach from the open plot.
          </S.Hint>
        )}
        <WorldMap
          onSelect={commanding ? handleSelectPlot : undefined}
          ranges={ranges}
          selectedId={commanding ? plot?.id : chosen?.plot_id}
          state={state}
          targets={targets}
          tribe={tribe}
        />
      </S.Card>
      {commanding ? renderCommand() : renderUnits()}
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
