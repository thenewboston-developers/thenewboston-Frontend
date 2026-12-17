import {CSSProperties, FormEvent, ReactNode, RefObject, useEffect, useId, useRef, useState} from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Info,
  Minus,
  Plus,
  Send,
  Store,
  X,
} from 'lucide-react';

import {Tribe, TribesState, TribesStore} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, label, plural, wholeNumber} from '../common';
import useBlockerTracking from '../useBlockerTracking';

import About from './About';
import {Good, goodsName, listText, ownMove, PLACE_NAMES, Stack, stackCounts} from './model';
import * as S from './Styles';

type Tone = 'error' | 'info' | 'success' | 'warning';

export interface Anchor {
  // Where the panel's arrow points, measured from the panel's left edge
  arrow: number;
  left: number;
  top: number;
}

const FAILED = 'Nothing moved. The reason is shown at the bottom of the screen.';

const TONE_ICONS: Record<Tone, ReactNode> = {
  error: <AlertCircle aria-hidden size={15} />,
  info: <Info aria-hidden size={15} />,
  success: <CheckCircle2 aria-hidden size={15} />,
  warning: <AlertCircle aria-hidden size={15} />,
};

const capitalize = (text: string) => text.replace(/^./, (char) => char.toUpperCase());
const verb = (amount: number) => (amount === 1 ? 'is' : 'are');

// Opens under the stack the player picked. Beside a country store it moves the stack to the other side of the
// player's own storage: out of the pack into the warehouse or food store, or out of them into the pack. Left empty,
// the amount is the whole stack, or as much of it as the other side has room for, so two clicks move everything. Where
// the pack stands on its own it leads to the building that takes the stack instead. Either way it says what the good
// is for, and leads to the shipping depot, where goods are sent to another country.
const MovePanel = ({
  aboutOpen,
  anchor,
  busy,
  closed: unavailable,
  good,
  onAbout,
  onClose,
  onMarket,
  onMove,
  onOpen,
  onSend,
  panel,
  screen,
  stack,
  state,
  tribe,
}: {
  aboutOpen: boolean;
  anchor: Anchor | null;
  busy: boolean;
  closed: string | null;
  good: Good;
  onAbout: () => void;
  onClose: () => void;
  onMarket?: () => void;
  onMove: (stack: Stack, quantity: number) => Promise<boolean>;
  // Opens the country store that keeps this good, on the map. Given where the page shows the pack alone, so the
  // stack is moved there rather than here.
  onOpen?: (store: TribesStore) => void;
  onSend?: (stack: Stack) => void;
  panel: RefObject<HTMLDivElement | null>;
  screen: 'inventory' | 'world';
  stack: Stack;
  state: TribesState;
  tribe?: Tribe;
}) => {
  const [quantity, setQuantity] = useState('');
  const [result, setResult] = useState<{text: string; tone: Tone} | null>(null);
  const id = useId();
  const submit = useRef<HTMLButtonElement>(null);

  const {item} = good;
  const {available, limit, room} = ownMove(state, tribe, good, stack.side);
  const {listed, reserved} = stackCounts(good, stack.side);
  const empty = available + listed + reserved === 0;
  const name = label(item);
  const placed = !!anchor;
  const storeName = PLACE_NAMES[good.store].toLowerCase();
  const toPack = stack.side === 'country';
  const restricted = state.viewer?.has_asset_access === false;
  const closed =
    unavailable ?? (toPack && restricted ? 'Ask your leader for access to take goods from shared storage.' : null);
  const destination = toPack ? 'your pack' : `the ${storeName}`;
  const source = toPack ? `the ${storeName}` : 'your pack';
  const typed = Number(quantity) || 0;
  // Left empty, the amount is everything that can move
  const amount = quantity ? typed : limit;
  const what = amount ? goodsName(item, amount) : goodsName(item);
  const whole = !quantity && limit > 1 && limit === available;

  // Goods of this stack that cannot move: in sell listings, or set aside for work
  const stuck = [
    listed > 0 && `${count(listed)} ${verb(listed)} listed for sale`,
    reserved > 0 && `${count(reserved)} ${verb(reserved)} set aside for work`,
  ].filter(Boolean) as string[];

  // What the panel says under the amount, from the first thing in the way to what will happen
  let ready = false;
  let status: {text: string; tone: Tone};
  if (closed) status = {text: closed, tone: 'warning'};
  else if (!available)
    status = {
      text: `${capitalize(source)} has no ${goodsName(item)} free to move.${stuck.length ? ` ${capitalize(listText(stuck))}.` : ''}`,
      tone: 'warning',
    };
  else if (room === 0)
    status = {text: `${capitalize(destination)} is full. Make room there first.`, tone: typed ? 'error' : 'warning'};
  else if (typed > available)
    status = {text: `Only ${count(available)} ${goodsName(item)} ${verb(available)} free in ${source}.`, tone: 'error'};
  else if (typed > room)
    status = {text: `${capitalize(destination)} has room for only ${count(room)} more.`, tone: 'error'};
  else {
    ready = true;
    status = {
      text:
        !quantity && limit < available
          ? `${capitalize(destination)} has room for ${count(limit)} of the ${count(available)}.`
          : `${capitalize(destination)} will have ${plural(room - amount, 'free space')} left.`,
      tone: 'info',
    };
  }
  const shown = closed ? status : (result ?? status);
  const invalid = !result && status.tone === 'error';
  const submitText = toPack
    ? `Take ${whole ? 'all ' : ''}${what} into my pack`
    : `Store ${whole ? 'all ' : ''}${what} in the ${storeName}`;

  let materialsBlocked: boolean | undefined = false;
  if (available === 0) materialsBlocked = true;
  else if (typed > available) materialsBlocked = room > 0 ? true : undefined;
  let packBlocked: boolean | undefined = false;
  if (toPack && room === 0) packBlocked = available > 0 ? true : undefined;
  const trackRemedy = useBlockerTracking({
    action: 'transfer_items',
    conditions: {
      insufficient_materials: materialsBlocked,
      pack_full: packBlocked,
    },
    screen,
    scope: `${state.viewer?.id}:${stack.side}:${item}`,
    tournamentId: state.tournament.id,
    visible: placed && !closed && !empty && !onOpen && !result,
  });

  const handleMarket = () => {
    trackRemedy('pack_full', 'open_market');
    trackRemedy('insufficient_materials', 'open_market');
    onMarket?.();
  };

  // The player goes on from the stack they picked straight to what moves it. The panel is hidden until it has its
  // place, and nothing hidden can take the focus.
  useEffect(() => {
    if (!placed) return;
    (submit.current?.disabled === false ? submit.current : panel.current)?.focus({preventScroll: true});
  }, [panel, placed]);

  const handleAmount = (value: string) => {
    setQuantity(value);
    setResult(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!ready || busy || !amount) return;
    const done = toPack ? `Took ${what} into your pack.` : `Stored ${what} in the ${storeName}.`;
    const last = amount >= available;
    const success = await onMove(stack, amount);
    if (success && last) {
      onClose();
      return;
    }
    setResult(success ? {text: done, tone: 'success'} : {text: FAILED, tone: 'error'});
    if (success) setQuantity('');
  };

  const renderForm = () => (
    <S.MoverForm noValidate onSubmit={handleSubmit}>
      <div>
        <S.GroupLabel as="label" htmlFor={`${id}-amount`}>
          {toPack ? 'How many to take into your pack' : `How many to store in the ${storeName}`}
        </S.GroupLabel>
        <S.Stepper $invalid={invalid}>
          <button
            aria-label="One less"
            disabled={!!closed || amount <= 1}
            onClick={() => handleAmount(String(amount - 1))}
            type="button"
          >
            <Minus aria-hidden size={16} />
          </button>
          <input
            aria-describedby={`${id}-status`}
            aria-invalid={invalid}
            autoComplete="off"
            disabled={!!closed || !limit}
            id={`${id}-amount`}
            inputMode="numeric"
            onChange={(event) => handleAmount(wholeNumber(event.target.value))}
            placeholder={limit ? `All ${count(limit)}` : 'Amount'}
            value={quantity}
          />
          <button
            aria-label="One more"
            disabled={!!closed || amount >= limit}
            onClick={() => handleAmount(String(amount + 1))}
            type="button"
          >
            <Plus aria-hidden size={16} />
          </button>
        </S.Stepper>
      </div>
      <S.Picks aria-label="Quick amounts" role="group">
        {[
          {text: '1', value: 1},
          {text: '10', value: 10},
          {text: 'Half', value: Math.floor(limit / 2)},
          {text: limit ? `All ${count(limit)}` : 'All', value: limit},
        ].map((pick) => (
          <S.Pick
            $active={!!amount && amount === pick.value}
            disabled={!!closed || pick.value < 1 || pick.value > limit}
            key={pick.text}
            onClick={() => handleAmount(String(pick.value))}
            type="button"
          >
            {pick.text}
          </S.Pick>
        ))}
      </S.Picks>
      <S.Status $tone={shown.tone} id={`${id}-status`} role="status">
        {TONE_ICONS[shown.tone]}
        <span>{shown.text}</span>
      </S.Status>
      <S.Button $block disabled={!ready || busy || !amount} ref={submit} type="submit">
        {busy && <S.Spinner aria-hidden />}
        {!busy && toPack && <ArrowLeft aria-hidden size={16} />}
        {submitText}
        {!busy && !toPack && <ArrowRight aria-hidden size={16} />}
      </S.Button>
    </S.MoverForm>
  );

  return (
    <S.Mover
      aria-labelledby={`${id}-title`}
      data-panel
      ref={panel}
      role="dialog"
      style={
        {
          '--arrow': anchor ? `${anchor.arrow}px` : undefined,
          left: anchor?.left,
          top: anchor?.top,
          visibility: anchor ? undefined : 'hidden',
        } as CSSProperties
      }
      tabIndex={-1}
    >
      <S.MoverArrow aria-hidden />
      <S.MoverHead>
        <ItemIcon item={item} size={40} />
        <S.MoverTitle>
          <strong id={`${id}-title`}>{name}</strong>
          <small>
            {empty
              ? `None in ${source}`
              : [
                  `${count(available)} free in ${source}`,
                  listed > 0 && `${count(listed)} listed`,
                  reserved > 0 && `${count(reserved)} for work`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
          </small>
        </S.MoverTitle>
        <S.MoverClose aria-label="Close" onClick={onClose} type="button">
          <X aria-hidden size={17} />
        </S.MoverClose>
      </S.MoverHead>
      {empty && (
        <S.Reason>
          <Info aria-hidden size={14} />
          {closed ?? `Gather or craft ${goodsName(item)} on the Work tab, or buy it at the marketplace.`}
        </S.Reason>
      )}
      {!empty && !onOpen && renderForm()}
      {!empty && onOpen && tribe && (
        <S.MoverForm as="div">
          <S.Status $tone="info">
            {TONE_ICONS.info}
            <span>
              Your country keeps this in the {storeName}. Open it on the map to store yours there
              {restricted ? '.' : ', or to take more into your pack.'}
            </span>
          </S.Status>
          <S.Button $block onClick={() => onOpen(good.store)} ref={submit} type="button">
            Open the {storeName}
            <ArrowRight aria-hidden size={16} />
          </S.Button>
        </S.MoverForm>
      )}
      <S.MoverLinks>
        {onSend && tribe && !closed && available > 0 && (
          <S.TextButton onClick={() => onSend(stack)} type="button">
            <Send aria-hidden size={14} />
            Send to another country
          </S.TextButton>
        )}
        {onMarket && (
          <S.TextButton onClick={handleMarket} type="button">
            <Store aria-hidden size={14} />
            Buy or sell at the marketplace
          </S.TextButton>
        )}
        <S.TextButton aria-controls={`${id}-about`} aria-expanded={aboutOpen} onClick={onAbout} type="button">
          <ChevronDown aria-hidden size={15} style={{rotate: aboutOpen ? '180deg' : '0deg'}} />
          About {goodsName(item)}
        </S.TextButton>
        {aboutOpen && (
          <div aria-label={`${name} details`} id={`${id}-about`} role="region">
            <About good={good} state={state} tribe={tribe} />
          </div>
        )}
      </S.MoverLinks>
    </S.Mover>
  );
};

export default MovePanel;
