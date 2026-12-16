// Buying a weapon from the market. It never enters storage: it stands on one of the buyer's plots from the moment it
// is paid for. So the leader chooses that spot the way a weapon is moved on the Military page: the world map opens one
// of the country's plots and shows how far the weapon would reach from it, and the plot map takes the weapon from
// there, with the mouse, the keyboard or a finger. The bar underneath says what is bought, where it will stand and
// what the treasury pays, and nothing is sent before the leader has read that and pressed Buy. If the order is refused,
// or the spot is taken in the meantime, everything stays as it was and only a new spot is asked for.

import {KeyboardEvent, MouseEvent, useEffect, useId, useMemo, useRef, useState} from 'react';
import {CircleCheck, Crosshair, LoaderCircle, Move, Radar, RefreshCw, Undo2, X} from 'lucide-react';

import {Tribe, TribesListing, TribesPanelProps} from 'types/tribes';

import ItemIcon from '../../art/ItemIcon';
import {count, label, plural} from '../../common';
import Flag from '../../components/Flag';
import {SEA_ITEMS} from '../../IsoMap/placement';
import {Cell} from '../../mapGeometry';
import {countriesInRange, suits, withUnit} from '../../Military/model';
import {useAlert} from '../../notices';
import {placeName} from '../../places';
import PlotMap from '../../PlotMap';
import {checkPlotPlacement, footprintLabel, footprintSize, suggestSpot} from '../../PlotMap/model';
import {usePickInput} from '../../PlotMap/usePickInput';
import {usePlotDetail} from '../../PlotMap/usePlotDetail';
import * as T from '../../Styles';
import {listWords} from '../../World/Build';
import PlotStage from '../../World/PlotStage';
import * as W from '../../World/Styles';
import WorldMap, {MapRange} from '../../WorldMap';
import {party, weaponFacts} from '../market';

import Dialog from './Dialog';
import {firstPlot, Spot, standing} from './model';
import * as S from './Styles';

// The plot map takes what the dialog's head and its review bar leave of the screen's height
const MAP_HEIGHT = 'clamp(300px, calc(100dvh - 330px), 520px)';
// One empty list for every render, so the world map's marks only change when something on the map does
const NONE: never[] = [];

interface WeaponPurchaseProps extends Pick<TribesPanelProps, 'act' | 'busy' | 'go' | 'now' | 'state'> {
  // What picked the listing: 'key', 'mouse', 'pen' or 'touch'. The plot map treats each differently.
  input: string;
  // The listing as it was when it was picked. A sold listing leaves the market, and this still says what was bought.
  listing: TribesListing;
  onClose: () => void;
  // Where the focus goes afterwards when the listing's own button has left the page with the listing
  returnTo?: () => HTMLElement | null;
  // The buyer's country
  tribe: Tribe;
}

const WeaponPurchase = ({act, busy, go, input, listing, now, onClose, returnTo, state, tribe}: WeaponPurchaseProps) => {
  // Where the weapon in hand is pinned on the plot: where a finger put it, or the spot it is being moved away from
  const [anchor, setAnchor] = useState<Cell | null>(null);
  // Where it stands, once it is paid for
  const [bought, setBought] = useState<Spot | null>(null);
  // In hand and looking for a spot. It starts there, and goes back there to be moved.
  const [placing, setPlacing] = useState(true);
  // The plot the leader opened. Without one the capital is open, or the first plot whose ground can hold the weapon.
  const [plotId, setPlotId] = useState<number | null>(null);
  // Why the order could not be completed as it stood: the server refused it, or something now stands on its spot
  const [problem, setProblem] = useState<'refused' | 'taken' | null>(null);
  const [sending, setSending] = useState(false);
  // The spot chosen for it
  const [spot, setSpot] = useState<Spot | null>(null);
  const {catalog} = state;
  const {item, price} = listing;
  const alert = useAlert();
  const first = useMemo(() => firstPlot(state.plots, tribe, item), [item, state.plots, tribe]);
  // The world map opens on the country's own ground and stays there while other plots are opened
  const home = useRef(first?.id);
  // The keyboard picked the listing, so the plot map takes the focus once its plot is read
  const keyPick = useRef(input === 'key');
  // The plot map was last worked with the keyboard, not with a pointer
  const keyed = useRef(false);
  const name = label(item).toLowerCase();
  const pickInput = usePickInput();
  // A finger has no pointer to carry the weapon with, so it is pinned to a spot and dragged from there
  const pinned = useRef(input === 'touch');
  const plot = state.plots.find((entry) => entry.id === plotId && entry.tribe_id === tribe.id) ?? first;
  const {detail, error, loading, reload} = usePlotDetail({plotId: plot?.id ?? null, state});
  // The button that carries the purchase on: Buy, and Done once it is bought
  const primary = useRef<HTMLButtonElement>(null);
  // The focus was on Buy when its order was sent. A button that is switched off cannot keep it.
  const resume = useRef(false);
  const reviewId = useId();
  const seller = party(state, listing);
  // The open plot's detail. Until it arrives, the plot map keeps showing the plot that was open before, faded.
  const shown = detail && detail.plot.id === plot?.id ? detail : null;
  const size = footprintSize(catalog, item);
  const stage = useRef<HTMLDivElement>(null);
  const stale = !!detail && !shown;
  const titleId = useId();
  // A spot was just chosen with the keyboard, so the focus follows the purchase down to the way to pay for it
  const toBuy = useRef(false);
  const treasury = tribe.treasury ?? 0;
  // Sold to someone else or withdrawn while the leader was deciding
  const attacked = !bought && !!state.units.find((unit) => unit.id === listing.unit_id)?.targeted;
  const gone = !bought && !sending && !state.listings.some((entry) => entry.id === listing.id && entry.quantity > 0);
  // The weapon as the plot map draws it before the server has placed it. It keeps its own number.
  const pending = useMemo(
    () => ({id: listing.unit_id ?? -listing.id, item, size}),
    [item, listing.id, listing.unit_id, size],
  );
  const unlimitedRange = catalog.units[item]?.unlimited_range;
  const range =
    unlimitedRange && plot
      ? Math.max(0, ...state.plots.map((entry) => Math.max(Math.abs(entry.x - plot.x), Math.abs(entry.y - plot.y))))
      : catalog.units[item]?.range;
  const ranges: MapRange[] = useMemo(
    () => (range !== undefined && plot ? [{plotId: plot.id, radius: range}] : NONE),
    // The plot is a new object in every snapshot; its number says whether another one is open
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [plot?.id, range],
  );
  const reach = plot ? countriesInRange(state, plot, item, tribe.id) : NONE;
  const short = Math.max(0, price - treasury);
  // Where it is drawn standing: where it was bought, or the spot chosen for it while it is not in hand
  const where = bought ?? (placing ? null : spot);
  const here = shown && where && where.plotId === shown.plot.id ? where : null;
  // The same thing once the server has placed it and the plot was read again
  const real = shown && here ? standing(shown, item, here) : undefined;
  const scene = useMemo(
    () => (shown && here && !real ? withUnit(shown, pending, here) : shown),
    [here, pending, real, shown],
  );
  // Something was built or deployed on the chosen spot while the leader was deciding
  const taken =
    !!spot &&
    !bought &&
    !sending &&
    !!shown &&
    spot.plotId === shown.plot.id &&
    !checkPlotPlacement({anchor: spot, catalog, detail: shown, item, size}).valid;
  const carried = placing && !bought && !gone && !attacked && !!shown;

  // The plot of a listing picked with the keyboard is on the map now, which takes the focus so the arrow keys move
  // the thing straight away
  useEffect(() => {
    if (!shown || !keyPick.current) return;
    keyPick.current = false;
    stage.current?.querySelector<HTMLElement>('[role="application"]')?.focus({preventScroll: true});
  }, [shown]);

  // A weapon lifted from its spot stays pinned there until it is carried elsewhere, so it never vanishes from the map.
  // A finger has no pointer to carry one with, so there it is pinned to a free spot, ready to be dragged and placed.
  useEffect(() => {
    if (!carried || !shown || anchor) return;
    if (spot && spot.plotId === shown.plot.id) setAnchor({x: spot.x, y: spot.y});
    else if (pinned.current) setAnchor(suggestSpot({catalog, detail: shown, item, size}));
  }, [anchor, carried, catalog, item, shown, size, spot]);

  // Enter chose the spot. The next thing to do is under the maps, past every control on both of them, so the focus
  // goes there: to Buy, or to Move it while the treasury cannot pay.
  useEffect(() => {
    if (placing || !spot || !toBuy.current) return;
    toBuy.current = false;
    const button = primary.current;
    const next = button?.disabled ? button.previousElementSibling : button;
    if (next instanceof HTMLElement) next.focus({preventScroll: true});
  }, [placing, spot]);

  // The order has been answered. The focus returns to what comes next: Done, or Buy again after a refusal.
  useEffect(() => {
    if (busy || sending || !resume.current) return;
    resume.current = false;
    primary.current?.focus({preventScroll: true});
  }, [busy, sending]);

  // The chosen spot was taken. The weapon is back in hand, left where it was so the map shows what is in the way.
  useEffect(() => {
    if (!taken || !spot) return;
    setAnchor({x: spot.x, y: spot.y});
    setPlacing(true);
    setProblem('taken');
    setSpot(null);
  }, [spot, taken]);

  // A finger pinned the weapon in hand to a spot, or dragged it to another
  const handleAnchor = (cell: Cell) => {
    pinned.current = true;
    setAnchor(cell);
  };

  // Escape, a right click on the plot map or its own stop button. A weapon being moved goes back to the spot it had.
  // One that has no spot yet has nothing to go back to, so that ends the purchase, as it does once nothing is in hand.
  const handleBack = () => {
    if (sending) return;
    if (bought || gone || !placing || !spot) {
      onClose();
      return;
    }
    pinned.current = false;
    setAnchor(null);
    setPlacing(false);
    setPlotId(spot.plotId);
    setProblem(null);
  };

  // One order with one line, paid by the treasury. When it is refused nothing was paid, and the order stays here as it
  // was. The plot is read again, which shows whether its spot was taken in the meantime.
  const handleBuy = async () => {
    if (!spot || placing || sending || busy || bought || gone || attacked || short) return;
    const chosen = spot;
    resume.current = document.activeElement === primary.current;
    setProblem(null);
    setSending(true);
    const success = await act('fill_listings', {
      account: 'tribe',
      orders: [{listing_id: listing.id, plot_id: chosen.plotId, quantity: 1, tile_x: chosen.x, tile_y: chosen.y}],
    });
    setSending(false);
    if (success) {
      setBought(chosen);
      return;
    }
    setProblem('refused');
    reload();
  };

  const handleClose = () => {
    if (!sending) onClose();
  };

  // A key held down a moment too long must not press the button the focus has just been moved to: Enter that chose the
  // spot must not also buy, and Enter that bought must not also put the receipt away
  const handleHeldKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.repeat) event.preventDefault();
  };

  // The Military page opens on the bought weapon, ready to move, repair or re-arm.
  const handleMilitary = () => {
    onClose();
    go?.(listing.unit_id ? `military?weapon=${listing.unit_id}` : 'military');
  };

  // Lifts the weapon from the spot chosen for it. It stays pinned there until it is carried elsewhere.
  const handleMove = (event: MouseEvent<HTMLButtonElement>) => {
    const how = pickInput.inputOf(event);
    pinned.current = how === 'touch';
    setAnchor(null);
    setPlacing(true);
    setProblem(null);
    if (how === 'key') stage.current?.querySelector<HTMLElement>('[role="application"]')?.focus({preventScroll: true});
  };

  // A click, Enter or the Place button beside a finger's pin chose a spot. Nothing is bought yet.
  const handlePlace = (cell: Cell) => {
    if (!plot || !carried) return;
    pinned.current = false;
    setAnchor(null);
    setPlacing(false);
    setProblem(null);
    setSpot({plotId: plot.id, x: cell.x, y: cell.y});
    toBuy.current = keyed.current;
  };

  // The leader opens another of the country's plots on the world map. The weapon goes back in hand, to be placed there.
  const handleSelectPlot = (id: number) => {
    const next = state.plots.find((entry) => entry.id === id);
    if (!next || sending) return;
    if (next.tribe_id !== tribe.id) {
      alert(`The ${name} can only stand on one of your own country’s plots.`);
      return;
    }
    if (!suits(next, item)) {
      alert(SEA_ITEMS.includes(item) ? `A ${name} stands on a sea plot.` : `A ${name} stands on land, not on the sea.`);
      return;
    }
    if (next.id === plot?.id) return;
    setAnchor(null);
    setPlotId(next.id);
    setProblem(null);
    if (!bought && !gone) setPlacing(true);
  };

  const renderPlace = (at: Spot) => {
    const entry = state.plots.find((candidate) => candidate.id === at.plotId);
    return `${entry ? placeName(state, entry) : 'your plot'}, tile ${at.x + 1}, ${at.y + 1}`;
  };

  // What the open plot means for the weapon: the countries it would reach from there
  const renderReach = () => {
    if (!plot || range === undefined) return null;
    if (!reach.length) {
      return (
        <S.Reach $warning>
          <Radar aria-hidden size={15} />
          <span>
            No other country is within {plural(range, 'plot')} of <strong>{placeName(state, plot)}</strong>. From here
            no rival plot is in range.
          </span>
        </S.Reach>
      );
    }
    return (
      <S.Reach>
        <Radar aria-hidden size={15} />
        <span>
          From <strong>{placeName(state, plot)}</strong> it reaches {listWords(reach.map((entry) => entry.name))}.
        </span>
      </S.Reach>
    );
  };

  const renderReview = () => {
    // The treasury cannot pay. Said from the start, before the leader takes the trouble of choosing a spot.
    const lacking = short ? (
      <W.Problem>
        The {tribe.name} treasury holds {count(treasury)} TNB, {count(short)} TNB short of the price.
      </W.Problem>
    ) : null;
    if (bought) {
      return (
        <S.Review>
          <S.ReviewText $tone="done" aria-live="polite">
            <strong>
              <CircleCheck aria-hidden size={16} />
              Bought for {count(price)} TNB from the treasury
            </strong>
            <span>
              The {name} stands on {renderPlace(bought)}. It keeps its health and ammunition. Open Military to repair,
              re-arm or prepare an attack.
            </span>
          </S.ReviewText>
          <S.Actions>
            {go && (
              <T.Button $secondary onClick={handleMilitary} type="button">
                <Crosshair size={16} /> Open Military
              </T.Button>
            )}
            <T.Button onClick={onClose} onKeyDown={handleHeldKey} ref={primary} type="button">
              Done
            </T.Button>
          </S.Actions>
        </S.Review>
      );
    }
    if (gone) {
      return (
        <S.Review>
          <S.ReviewText $tone="problem" role="alert">
            <strong>This {name} is no longer for sale</strong>
            <span>Another leader bought it, or its listing was withdrawn. Nothing was paid.</span>
          </S.ReviewText>
          <S.Actions>
            <T.Button onClick={onClose} type="button">
              Close
            </T.Button>
          </S.Actions>
        </S.Review>
      );
    }
    if (attacked) {
      return (
        <S.Review>
          <S.ReviewText $tone="problem" role="alert">
            <strong>An incoming attack pins this weapon</strong>
            <span>
              It can change countries after the attack lands. Your chosen spot is kept; nothing has been paid.
            </span>
          </S.ReviewText>
          <S.Actions>
            <T.Button $secondary onClick={onClose} type="button">
              Close
            </T.Button>
            <T.Button disabled type="button">
              Buy for {count(price)} TNB
            </T.Button>
          </S.Actions>
        </S.Review>
      );
    }
    if (!spot || placing) {
      return (
        <S.Review>
          {problem === 'taken' ? (
            <S.ReviewText $tone="problem" role="alert">
              <strong>That spot is no longer free</strong>
              <span>
                Something was put there while you were deciding. Your order is kept, and nothing was paid: choose
                another spot for the {name}.
              </span>
            </S.ReviewText>
          ) : (
            <S.ReviewText aria-live="polite">
              <strong>Choose where the {name} stands</strong>
              <span>
                {lacking ?? (
                  <>
                    Pick a free spot on the plot map. Nothing is bought until you press Buy:{' '}
                    <strong>{count(price)} TNB</strong> from the treasury, which holds{' '}
                    <strong>{count(treasury)} TNB</strong>.
                  </>
                )}
              </span>
            </S.ReviewText>
          )}
          <S.Actions>
            {spot ? (
              <T.Button $secondary onClick={handleBack} type="button">
                <Undo2 size={16} /> Leave it where it was
              </T.Button>
            ) : (
              <T.Button $secondary onClick={handleClose} type="button">
                Cancel
              </T.Button>
            )}
            <T.Button disabled type="button">
              Buy for {count(price)} TNB
            </T.Button>
          </S.Actions>
        </S.Review>
      );
    }
    let charge = (
      <span>
        <strong>{count(price)} TNB</strong> from the {tribe.name} treasury, which keeps{' '}
        <strong>{count(treasury - price)} TNB</strong>.
      </span>
    );
    if (lacking) charge = <span>{lacking}</span>;
    else if (problem === 'refused') {
      charge = (
        <span>
          <W.Problem>The order did not go through, and nothing was paid.</W.Problem> It is still here as you left it:{' '}
          {count(price)} TNB from the {tribe.name} treasury.
        </span>
      );
    }
    return (
      <S.Review>
        <S.ReviewText aria-live="polite" id={reviewId}>
          <strong>
            {label(item)} from {seller.name}, standing on {renderPlace(spot)}
          </strong>
          {charge}
        </S.ReviewText>
        <S.Actions onPointerDownCapture={pickInput.onPointerDownCapture}>
          <T.Button $secondary disabled={sending} onClick={handleMove} type="button">
            <Move size={16} /> Move it
          </T.Button>
          <T.Button
            aria-describedby={reviewId}
            disabled={busy || sending || !!short}
            onClick={handleBuy}
            onKeyDown={handleHeldKey}
            ref={primary}
            type="button"
          >
            {sending && (
              <T.Spinner aria-hidden style={{color: 'inherit'}}>
                <LoaderCircle size={16} />
              </T.Spinner>
            )}
            {sending ? 'Buying…' : `Buy for ${count(price)} TNB`}
          </T.Button>
        </S.Actions>
      </S.Review>
    );
  };

  const renderSteps = () => {
    if (!plot) {
      return (
        <S.Body>
          <T.Hint>
            Your country holds no {SEA_ITEMS.includes(item) ? 'sea' : 'land'} plot, and a {name} needs one to stand on.
          </T.Hint>
        </S.Body>
      );
    }
    let task = `Its spot on ${placeName(state, plot)}`;
    if (carried) task = `Choose its spot on ${placeName(state, plot)}`;
    return (
      <S.Body>
        <S.Column aria-label="Your plots">
          <h3>
            <S.StepNumber aria-hidden>1</S.StepNumber>
            Open one of your plots
          </h3>
          <T.Hint>
            The ring shows how far the {name} reaches from the open plot:{' '}
            {unlimitedRange ? 'anywhere' : plural(range ?? 0, 'plot')} over land and sea. Its health and ammunition stay
            with it.
          </T.Hint>
          <WorldMap
            countries={false}
            focusId={home.current}
            onSelect={handleSelectPlot}
            ranges={ranges}
            selectedId={plot.id}
            state={state}
            tribe={tribe}
          />
          {renderReach()}
        </S.Column>
        <S.Column
          aria-label={placeName(state, plot)}
          onKeyDownCapture={() => {
            keyed.current = true;
          }}
          onPointerDownCapture={() => {
            keyed.current = false;
          }}
        >
          <h3>
            <S.StepNumber aria-hidden>2</S.StepNumber>
            {task}
          </h3>
          {loading && !detail && <T.Hint role="status">Opening plot…</T.Hint>}
          {error && !detail && (
            <T.Error role="alert">
              {error}
              <T.Button onClick={reload} type="button">
                <RefreshCw size={14} /> Retry
              </T.Button>
            </T.Error>
          )}
          {detail && (
            <PlotStage
              error={error}
              loading={loading}
              name={placeName(state, plot)}
              onRetry={reload}
              stageRef={stage}
              stale={stale}
            >
              <PlotMap
                anchor={stale ? null : anchor}
                detail={scene ?? detail}
                ground={false}
                height={MAP_HEIGHT}
                now={now}
                onAnchor={stale ? undefined : handleAnchor}
                onBuild={stale ? undefined : handlePlace}
                onCancel={handleBack}
                owner={tribe}
                placing={carried ? {item, repeat: false, verb: 'place'} : null}
                selection={!stale && here ? {id: real?.id ?? pending.id, kind: 'entity'} : null}
                state={state}
              />
            </PlotStage>
          )}
        </S.Column>
      </S.Body>
    );
  };

  return (
    <Dialog labelledBy={titleId} onDismiss={handleClose} onEscape={handleBack} returnTo={returnTo}>
      <S.Head>
        <ItemIcon item={item} size={44} />
        <S.HeadText>
          <h2 id={titleId}>Buy and place the {name}</h2>
          <S.Facts>
            Sold by
            {seller.country && (
              <Flag code={seller.country.country_code} decorative name={seller.country.name} size={16} />
            )}
            <strong>{seller.name}</strong>
            <span aria-hidden>·</span>
            {footprintLabel(size)}
            <span aria-hidden>·</span>
            {weaponFacts(state, tribe, listing)}
          </S.Facts>
        </S.HeadText>
        <S.Close aria-label="Close" disabled={sending} onClick={handleClose} type="button">
          <X aria-hidden size={20} />
        </S.Close>
      </S.Head>
      {renderSteps()}
      {renderReview()}
    </Dialog>
  );
};

export default WeaponPurchase;
