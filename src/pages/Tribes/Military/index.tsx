// The country's weapons and defenses. Every member can make them and see where they stand. The elected leader places
// them the way buildings are placed on the World page: a weapon picked from the armory, or picked up from where it
// stands, is in hand; the world map shows how far it would reach from the open plot; and the plot map takes it from
// there.

import {useEffect, useMemo, useRef, useState} from 'react';
import {RefreshCw, Swords} from 'lucide-react';

import {TribesPanelProps, TribesUnit} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {AccountField, ActionForm, count, duration, label, plotName} from '../common';
import Flag from '../components/Flag';
import {SEA_ITEMS} from '../IsoMap/placement';
import {prefersReducedMotion} from '../IsoMap/support';
import {Cell} from '../mapGeometry';
import {useAlert} from '../notices';
import PlotMap, {PlotSelection} from '../PlotMap';
import {suggestSpot} from '../PlotMap/model';
import {usePlotDetail} from '../PlotMap/usePlotDetail';
import * as S from '../Styles';
import PlotStage, {revealStage} from '../World/PlotStage';
import * as W from '../World/Styles';
import WorldMap, {MapRange} from '../WorldMap';
import {capitalOf} from '../WorldMap/terrain';

import Armory from './Armory';
import {Carrying, UnitCard, UnitList} from './Details';
import {armoryGroups, countriesInRange, suits, withoutUnit, withUnit} from './model';

const NONE: never[] = [];

const Military = ({act, busy, canPlay, now, state, tribe}: TribesPanelProps) => {
  // Where the weapon in hand is pinned on the plot: where a finger put it, or where an order on its way places it
  const [anchor, setAnchor] = useState<Cell | null>(null);
  const [craftedItem, setCraftedItem] = useState(Object.keys(state.catalog.units)[0] ?? '');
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
  const recipe = catalog.recipes[craftedItem];
  // The leader opened a plot on the world map, so its card should come into view
  const reveal = useRef(false);
  const units = useMemo(() => state.units.filter((unit) => unit.tribe_id === tribe?.id), [state.units, tribe?.id]);
  const chosen = units.find((unit) => unit.id === selected);
  // Only the elected leader of a country in play places and aims what the country has
  const commanding = !!tribe && leader && canPlay && units.length > 0;
  // The server lists them in no settled order, so the list keeps its own: plot by plot, the oldest first. A row never
  // moves under a hand reaching for it.
  const deployed = units
    .filter((unit) => unit.plot_id !== null)
    .sort((a, b) => (a.plot_id ?? 0) - (b.plot_id ?? 0) || a.id - b.id);
  const groups = useMemo(() => armoryGroups(units), [units]);
  const held = commanding ? units.find((unit) => unit.id === inHand) : undefined;
  const capital = tribe ? capitalOf(state.plots, tribe.id) : undefined;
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
            <S.Eyebrow>
              Plot {plot.x + 1}, {plot.y + 1}
            </S.Eyebrow>
            <h2>{plotName(plot)}</h2>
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
              name={plotName(plot)}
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
                  {deployed.length ? (
                    <UnitList onSelect={handleSelectUnit} selectedId={selected} state={state} units={deployed} />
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

  const renderTarget = (id: number | null | undefined) => {
    const country = state.tribes.find((entry) => entry.id === id);
    if (!country) return 'No target selected';
    return (
      <>
        Aimed at <Flag code={country.country_code} decorative name={country.name} size={16} /> {country.name}
      </>
    );
  };

  // What the country has, for those who do not place it: where each stands and what it is aimed at
  const renderUnits = () => (
    <>
      <S.Cards $min={320}>
        {units.map((unit) => (
          <S.Card key={unit.id}>
            <S.Row>
              <S.RowMain>
                <ItemIcon item={unit.item} size={36} />
                <div>
                  <h3>{label(unit.item)}</h3>
                  <S.Hint>
                    {unit.plot_id === null
                      ? 'In the country armory · awaiting leader placement'
                      : `Plot #${unit.plot_id} · Tile ${(unit.x ?? 0) + 1}, ${(unit.y ?? 0) + 1}`}
                  </S.Hint>
                </div>
              </S.RowMain>
              <S.Badge>
                {catalog.defenses[unit.item]
                  ? `${count(catalog.defenses[unit.item])} defense`
                  : `${count(catalog.units[unit.item]?.damage)} damage`}
              </S.Badge>
            </S.Row>
            {unit.plot_id !== null && (
              <S.Button $secondary onClick={() => setSelected(unit.id)}>
                Show range
              </S.Button>
            )}
            {catalog.units[unit.item] && (
              <S.Hint>
                Range {catalog.units[unit.item].range} plots · {renderTarget(unit.target_id)}
              </S.Hint>
            )}
          </S.Card>
        ))}
      </S.Cards>
      {!units.length && (
        <S.Card>
          <S.Muted>
            No finished weapons or defenses yet. Battering rams and scorpions can be made without a workshop.
          </S.Muted>
        </S.Card>
      )}
    </>
  );

  return (
    <S.Stack>
      <S.Card>
        <S.Eyebrow>
          <Swords size={14} /> Country arsenal
        </S.Eyebrow>
        <h2>Build together. The leader aims.</h2>
        <S.Muted>
          Every member can make weapons. The elected leader controls their placement, targets and market listings. Range
          counts whole plots across both land and sea. Land cannot be captured.
        </S.Muted>
        <S.Hint>
          Finished weapons wait in the country armory until the leader deploys them. They do not fight while unplaced.
        </S.Hint>
      </S.Card>
      <S.Card>
        <h2>Manufacture a weapon</h2>
        <ActionForm
          act={act}
          action="queue_job"
          disabled={!canPlay || busy}
          fixed={{kind: 'craft', item: craftedItem, quantity: 1}}
          resetOnSuccess={false}
          submit="Queue weapon"
        >
          <S.Field>
            Weapon
            <select onChange={(event) => setCraftedItem(event.target.value)} value={craftedItem}>
              {Object.keys(catalog.units).map((entry) => (
                <option key={entry} value={entry}>
                  {label(entry)}
                </option>
              ))}
            </select>
          </S.Field>
          <S.Hint>
            {duration(recipe?.seconds ?? 0)} ·{' '}
            {Object.entries(recipe?.inputs ?? {})
              .map(([good, amount]) => `${amount} ${label(good).toLowerCase()}`)
              .join(', ')}
            {recipe?.facility ? ` · Requires a country ${label(recipe.facility).toLowerCase()}` : ''}
          </S.Hint>
          <AccountField label="Materials from" mode="goods" name="source" />
        </ActionForm>
      </S.Card>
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
