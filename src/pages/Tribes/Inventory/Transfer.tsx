import {FormEvent, ReactNode, useEffect, useId, useRef, useState} from 'react';
import {AlertCircle, ArrowRight, CheckCircle2, Globe, Info, Minus, Plus, Send} from 'lucide-react';

import {Tribe, TribesAction, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, label, wholeNumber} from '../common';
import Flag from '../components/Flag';
import {palette} from '../theme';

import {
  Good,
  goodsName,
  KIND_ORDER,
  KIND_TITLES,
  listText,
  Place,
  PLACE_NAMES,
  Selection,
  Side,
  transferData,
} from './model';
import * as S from './Styles';
import {useTransferCheck} from './useTransferCheck';

type Tone = 'error' | 'info' | 'success' | 'warning';

const FAILED = 'Nothing moved. The reason is shown at the bottom of the screen.';

const TONE_ICONS: Record<Tone, ReactNode> = {
  error: <AlertCircle aria-hidden size={15} />,
  info: <Info aria-hidden size={15} />,
  success: <CheckCircle2 aria-hidden size={15} />,
  warning: <AlertCircle aria-hidden size={15} />,
};

const byName =
  <T,>(name: (entry: T) => string) =>
  (a: T, b: T) =>
    name(a).localeCompare(name(b));
const capitalize = (text: string) => text.replace(/^./, (char) => char.toUpperCase());
const possessive = (name: string) => (name.endsWith('s') ? `${name}'` : `${name}'s`);
const verb = (amount: number) => (amount === 1 ? 'is' : 'are');

// Sends goods to another country's warehouse or food store, the only place they can go beyond the player's own pack
// and their country's storage. It is the shipping depot's form: it opens where the depot is opened on the map. Every
// choice names whose storage it is, and the form checks what it can before sending: the amount free at the source,
// and whether the chosen amount fits. Another country's room is private, so the server is asked about that.
const Transfer = ({
  act,
  busy,
  closed,
  goods,
  onSelect,
  request,
  selection,
  state,
  tribe,
}: {
  act: TribesAction;
  busy: boolean;
  closed: string | null;
  goods: Good[];
  onSelect: (selection: Selection) => void;
  request: {from: Side; id: number} | null;
  selection: Selection;
  state: TribesState;
  tribe?: Tribe;
}) => {
  const [countryId, setCountryId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState('');
  const [result, setResult] = useState<{text: string; tone: Tone} | null>(null);
  const amountInput = useRef<HTMLInputElement>(null);
  const formId = useId();

  const {item} = selection;
  // A link from a country stack can outlive the player's access to it.
  const restricted = !!tribe && state.viewer?.has_asset_access === false;
  const unavailable = restricted ? 'Access required' : 'No country';
  const from = restricted ? 'pack' : selection.from;
  const amount = Number(quantity) || 0;
  const countries = state.tribes.filter((entry) => entry.id !== tribe?.id).sort(byName((entry) => entry.name));
  const country = countries.find((entry) => entry.id === countryId);
  const good = goods.find((entry) => entry.item === item) ?? goods[0];
  const available = (from === 'pack' ? good?.pack : good?.country) ?? 0;
  const listed = (from === 'pack' ? good?.packListed : good?.countryListed) ?? 0;
  const reserved = (from === 'pack' ? good?.packReserved : good?.countryReserved) ?? 0;
  const store = good?.store ?? 'warehouse';
  const storeName = PLACE_NAMES[store].toLowerCase();
  const what = amount ? goodsName(item, amount) : goodsName(item);

  const check = useTransferCheck(
    !closed && country && amount > 0 && amount <= available
      ? {
          ...transferData({from, item, quantity: amount, recipient: country.id, to: 'abroad'}),
          tournament_id: state.tournament.id,
        }
      : null,
  );

  // The store the goods arrive in. Sentences that open with it start with a capital.
  const place = country ? `${possessive(country.name)} ${storeName}` : `another country's ${storeName}`;
  const opening = capitalize(place);
  const source = from === 'pack' ? 'your pack' : `the ${storeName}`;

  // Goods at the source that cannot move: in sell listings, or set aside for work
  const held = [
    listed > 0 && `${count(listed)} ${verb(listed)} listed for sale`,
    reserved > 0 && `${count(reserved)} ${verb(reserved)} set aside for work`,
  ].filter(Boolean) as string[];

  // What the form says under the amount, from the first thing in the way to what will happen
  let ready = false;
  let status: {text: string; tone: Tone};
  if (closed) status = {text: closed, tone: 'warning'};
  else if (!available)
    status = {
      text: `${capitalize(source)} has no ${goodsName(item)} free to move.${held.length ? ` ${capitalize(listText(held))}.` : ''}`,
      tone: 'warning',
    };
  else if (!countries.length) status = {text: 'There is no other country yet.', tone: 'warning'};
  else if (!country) status = {text: 'Choose the country that receives them.', tone: 'info'};
  else if (amount > available)
    status = {text: `Only ${count(available)} ${goodsName(item)} ${verb(available)} free in ${source}.`, tone: 'error'};
  else if (!amount) status = {text: `Up to ${count(available)} can move if ${place} has room for them.`, tone: 'info'};
  else if (check?.state === 'answered' && !check.answer.ok) {
    let text = check.answer.detail || 'This move would not go through.';
    if (check.answer.full)
      text =
        amount === 1
          ? `${opening} is full. Choose another country.`
          : `${opening} lacks room for ${what}. Try a smaller amount.`;
    status = {text, tone: 'error'};
  } else {
    ready = true;
    let text = `If ${place} ${amount === 1 ? 'is full' : `lacks room for all ${count(amount)}`}, nothing moves.`;
    if (check?.state === 'checking') text = `Checking that ${place} has room…`;
    else if (check?.state === 'answered') text = `${opening} has room for ${what}.`;
    status = {text, tone: 'info'};
  }
  const shown = result ?? status;
  const invalid = !result && status.tone === 'error';

  // A stack asked to be sent to another country. Start a fresh amount of it and take the player here.
  useEffect(() => {
    if (!request) return;
    setQuantity('');
    setResult(null);
    const input = amountInput.current;
    input?.scrollIntoView?.({behavior: 'smooth', block: 'center'});
    input?.focus({preventScroll: true});
  }, [request]);

  const handleAmount = (value: string) => {
    setQuantity(value);
    setResult(null);
  };

  const handleCountry = (id: number | null) => {
    setCountryId(id);
    setResult(null);
  };

  const handleSelect = (next: Selection) => {
    onSelect(next);
    setResult(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!ready || busy) return;
    const done = `Sent ${what} to ${country?.name}.`;
    const data = transferData({from, item, quantity: amount, recipient: country?.id, to: 'abroad'});
    const success = await act('transfer_items', data);
    setResult(success ? {text: done, tone: 'success'} : {text: FAILED, tone: 'error'});
    if (success) setQuantity('');
  };

  const renderEnd = (end: 'abroad' | 'source') => {
    let holder: Place | undefined = store;
    let icon: ReactNode = tribe ? <Flag code={tribe.country_code} decorative size={18} /> : null;
    let text = `${tribe?.name ?? 'Country'} ${storeName}`;
    if (end === 'source' && from === 'pack') {
      holder = 'pack';
      icon = <ItemIcon item="pack" size={20} />;
      text = 'My pack';
    }
    if (end === 'abroad') {
      holder = undefined;
      icon = country ? (
        <Flag code={country.country_code} decorative size={18} />
      ) : (
        <Globe aria-hidden color={palette.faint} size={15} />
      );
      text = country ? `${country.name} ${storeName}` : `Another country's ${storeName}`;
    }
    return (
      <S.RouteEnd $place={holder}>
        {icon}
        <span>{text}</span>
      </S.RouteEnd>
    );
  };

  return (
    <S.Card aria-labelledby={`${formId}-title`}>
      <h2 id={`${formId}-title`}>Send goods to another country</h2>
      <S.Muted>
        {tribe && !restricted
          ? `From your pack or ${possessive(tribe.name)} storage to another country's warehouse or food store.`
          : "From your pack to another country's warehouse or food store."}
        {restricted && ' Ask your leader for access to send goods from shared storage.'}
      </S.Muted>
      <S.Composer noValidate onSubmit={handleSubmit}>
        <S.ComposerGrid>
          <S.ComposerColumn>
            <S.Field>
              Goods
              <S.IconControl>
                <ItemIcon item={item} size={24} />
                <select
                  disabled={!!closed}
                  onChange={(event) => handleSelect({from, item: event.target.value})}
                  value={item}
                >
                  {KIND_ORDER.map((kind) => (
                    <optgroup key={kind} label={KIND_TITLES[kind]}>
                      {goods
                        .filter((entry) => entry.kind === kind)
                        .map((entry) => (
                          <option key={entry.item} value={entry.item}>
                            {label(entry.item)} ({count(from === 'pack' ? entry.pack : entry.country)} free)
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>
              </S.IconControl>
            </S.Field>
            <div>
              <S.GroupLabel id={`${formId}-from`}>Take from</S.GroupLabel>
              <S.Options $min={128} aria-labelledby={`${formId}-from`} role="radiogroup">
                <S.Option $place="pack">
                  <input
                    checked={from === 'pack'}
                    disabled={!!closed}
                    name={`${formId}-from`}
                    onChange={() => handleSelect({from: 'pack', item})}
                    type="radio"
                    value="pack"
                  />
                  <span>
                    <ItemIcon item="pack" size={26} />
                    <span>
                      My pack
                      <small>{count(good?.pack)} free</small>
                    </span>
                  </span>
                </S.Option>
                <S.Option $place={store}>
                  <input
                    checked={from === 'country'}
                    disabled={!!closed || !tribe || restricted}
                    name={`${formId}-from`}
                    onChange={() => handleSelect({from: 'country', item})}
                    type="radio"
                    value="country"
                  />
                  <span>
                    <ItemIcon item={store} size={26} />
                    <span>
                      {PLACE_NAMES[store]}
                      <small>{tribe && !restricted ? `${count(good?.country)} free` : unavailable}</small>
                    </span>
                  </span>
                </S.Option>
              </S.Options>
            </div>
          </S.ComposerColumn>
          <S.ComposerColumn>
            <S.Field>
              Send to
              <S.IconControl>
                {country ? (
                  <Flag code={country.country_code} decorative name={country.name} size={24} />
                ) : (
                  <Globe aria-hidden color={palette.faint} size={20} />
                )}
                <select
                  disabled={!!closed || !countries.length}
                  onChange={(event) => handleCountry(Number(event.target.value) || null)}
                  value={countryId ?? ''}
                >
                  <option value="">Choose a country</option>
                  {countries.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.name}
                    </option>
                  ))}
                </select>
              </S.IconControl>
            </S.Field>
            <div>
              <S.GroupLabel as="label" htmlFor={`${formId}-amount`}>
                Amount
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
                  aria-describedby={`${formId}-status`}
                  aria-invalid={invalid}
                  autoComplete="off"
                  disabled={!!closed}
                  id={`${formId}-amount`}
                  inputMode="numeric"
                  onChange={(event) => handleAmount(wholeNumber(event.target.value))}
                  placeholder={available ? `Up to ${count(available)}` : 'Amount'}
                  ref={amountInput}
                  value={quantity}
                />
                <button
                  aria-label="One more"
                  disabled={!!closed || amount >= available}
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
                {text: 'Half', value: Math.floor(available / 2)},
                {text: available ? `Max ${count(available)}` : 'Max', value: available},
              ].map((pick) => (
                <S.Pick
                  $active={!!amount && amount === pick.value}
                  disabled={!!closed || pick.value < 1 || pick.value > available}
                  key={pick.text}
                  onClick={() => handleAmount(String(pick.value))}
                  type="button"
                >
                  {pick.text}
                </S.Pick>
              ))}
            </S.Picks>
            <S.Status $tone={shown.tone} id={`${formId}-status`}>
              {TONE_ICONS[shown.tone]}
              <span>{shown.text}</span>
            </S.Status>
          </S.ComposerColumn>
        </S.ComposerGrid>
        <S.Route aria-hidden>
          {renderEnd('source')}
          <ArrowRight size={15} />
          {renderEnd('abroad')}
        </S.Route>
        <S.Button $block disabled={!ready || busy} type="submit">
          {busy ? <S.Spinner aria-hidden /> : <Send aria-hidden size={16} />}
          {`Send ${what} to ${country ? country.name : 'another country'}`}
        </S.Button>
      </S.Composer>
    </S.Card>
  );
};

export default Transfer;
