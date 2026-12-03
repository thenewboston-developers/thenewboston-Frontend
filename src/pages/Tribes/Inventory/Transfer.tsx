import {FormEvent, ReactNode, useEffect, useId, useRef, useState} from 'react';
import {AlertCircle, ArrowRight, ArrowRightLeft, CheckCircle2, Globe, Info, Minus, Plus, Users} from 'lucide-react';

import {Tribe, TribesAction, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, label, plural, wholeNumber} from '../common';
import Flag from '../components/Flag';
import PlayerAvatar from '../components/PlayerAvatar';
import {availableRoom} from '../economy';
import {palette} from '../theme';

import {
  Destination,
  destinations,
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

// Moves goods between the player's pack and their country's warehouse or silo, to a teammate's pack, or to another
// country's warehouse or silo. Every choice names whose storage it is, and the form checks what it can before sending:
// the amount free at the source and the room at the destination. Another country's room is private, so the server is
// asked whether the chosen amount fits.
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
  const [quantity, setQuantity] = useState('');
  const [recipients, setRecipients] = useState<{abroad: number | null; teammate: number | null}>({
    abroad: null,
    teammate: null,
  });
  const [result, setResult] = useState<{text: string; tone: Tone} | null>(null);
  const [to, setTo] = useState<Destination>('country');
  const amountInput = useRef<HTMLInputElement>(null);
  const formId = useId();

  const {from, item} = selection;
  const amount = Number(quantity) || 0;
  const countries = state.tribes.filter((entry) => entry.id !== tribe?.id).sort(byName((entry) => entry.name));
  const country = countries.find((entry) => entry.id === recipients.abroad);
  const good = goods.find((entry) => entry.item === item) ?? goods[0];
  const available = (from === 'pack' ? good?.pack : good?.country) ?? 0;
  const listed = (from === 'pack' ? good?.packListed : good?.countryListed) ?? 0;
  const reserved = (from === 'pack' ? good?.packReserved : good?.countryReserved) ?? 0;
  const store = good?.store ?? 'warehouse';
  const storeName = PLACE_NAMES[store].toLowerCase();
  const target = destinations(from).includes(to) ? to : destinations(from)[0];
  const teammates = (tribe?.members ?? [])
    .filter((member) => member.id !== state.viewer?.id)
    .sort(byName((member) => member.username));
  const teammate = teammates.find((member) => member.id === recipients.teammate);
  const what = amount ? goodsName(item, amount) : goodsName(item);

  let room: number | null = null;
  if (target === 'pack') room = availableRoom(state, tribe, 'personal', item);
  if (target === 'country') room = availableRoom(state, tribe, 'tribe', item);
  // Members see the room left in each other's packs
  if (target === 'teammate' && teammate?.pack_room !== undefined) room = teammate.pack_room;
  const limit = room === null ? available : Math.min(available, room);
  const check = useTransferCheck(
    !closed && target === 'abroad' && country && amount > 0 && amount <= available
      ? {
          ...transferData({from, item, quantity: amount, recipient: country.id, to: target}),
          tournament_id: state.tournament.id,
        }
      : null,
  );

  const places: Record<Destination, string> = {
    abroad: country ? `${possessive(country.name)} ${storeName}` : `another country's ${storeName}`,
    country: `the ${storeName}`,
    pack: 'your pack',
    teammate: teammate ? `${possessive(teammate.username)} pack` : "a teammate's pack",
  };
  const source = from === 'pack' ? 'your pack' : `the ${storeName}`;
  const submit: Record<Destination, string> = {
    abroad: `Send ${what} to ${country ? country.name : 'another country'}`,
    country: `Store ${what} in the ${storeName}`,
    pack: `Take ${what} into my pack`,
    teammate: `Give ${what} to ${teammate ? teammate.username : 'a teammate'}`,
  };
  const outcome: Record<Destination, string> = {
    abroad: `Sent ${what} to ${country?.name}.`,
    country: `Stored ${what} in the ${storeName}.`,
    pack: `Took ${what} into your pack.`,
    teammate: `Gave ${what} to ${teammate?.username}.`,
  };

  // Goods at the source that cannot move: in sell listings, or set aside for work
  const held = [
    listed > 0 && `${count(listed)} ${verb(listed)} listed for sale`,
    reserved > 0 && `${count(reserved)} ${verb(reserved)} set aside for work`,
  ].filter(Boolean) as string[];
  // Sentences open with the destination. A teammate's name keeps the case they chose.
  const opening = target === 'teammate' && teammate ? places.teammate : capitalize(places[target]);

  // What the form says under the amount, from the first thing in the way to what will happen
  let ready = false;
  let status: {text: string; tone: Tone};
  if (closed) status = {text: closed, tone: 'warning'};
  else if (!available)
    status = {
      text: `${capitalize(source)} has no ${goodsName(item)} free to move.${held.length ? ` ${capitalize(listText(held))}.` : ''}`,
      tone: 'warning',
    };
  else if (target === 'teammate' && !teammates.length)
    status = {text: `You are the only member of ${tribe?.name}. Packs go only to members.`, tone: 'warning'};
  else if (target === 'abroad' && !countries.length) status = {text: 'There is no other country yet.', tone: 'warning'};
  else if (target === 'teammate' && !teammate) status = {text: 'Choose the teammate who receives them.', tone: 'info'};
  else if (target === 'abroad' && !country) status = {text: 'Choose the country that receives them.', tone: 'info'};
  else if (room === 0)
    status = {
      text: `${opening} is full. ${target === 'teammate' ? 'Choose another teammate or destination.' : 'Make room or choose another destination.'}`,
      tone: amount ? 'error' : 'warning',
    };
  else if (amount > available)
    status = {text: `Only ${count(available)} ${goodsName(item)} ${verb(available)} free in ${source}.`, tone: 'error'};
  else if (room !== null && amount > room)
    status = {text: `${opening} has room for only ${count(room)} more.`, tone: 'error'};
  else if (!amount && room !== null)
    status = {
      text:
        room < available
          ? `Up to ${count(limit)} can move. ${opening} has room for ${count(room)}.`
          : `Up to ${count(limit)} can move.`,
      tone: 'info',
    };
  else if (!amount)
    status = {text: `Up to ${count(available)} can move if ${places[target]} has room for them.`, tone: 'info'};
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
    let text = `If ${places[target]} ${amount === 1 ? 'is full' : `lacks room for all ${count(amount)}`}, nothing moves.`;
    if (room !== null) text = `${opening} will have ${plural(room - amount, 'free space')} left.`;
    else if (check?.state === 'checking') text = `Checking that ${places[target]} has room…`;
    else if (check?.state === 'answered') text = `${opening} has room for ${what}.`;
    status = {text, tone: 'info'};
  }
  const shown = result ?? status;
  const invalid = !result && status.tone === 'error';

  // A row of the goods list asked to move one of its goods. Start a fresh amount bound for the other side of the
  // player's own storage, never a destination left over from an earlier move, and take the player there.
  useEffect(() => {
    if (!request) return;
    setQuantity('');
    setResult(null);
    setTo(destinations(request.from)[0]);
    const input = amountInput.current;
    input?.scrollIntoView?.({behavior: 'smooth', block: 'center'});
    input?.focus({preventScroll: true});
  }, [request]);

  const handleAmount = (value: string) => {
    setQuantity(value);
    setResult(null);
  };

  const handleDestination = (destination: Destination) => {
    setTo(destination);
    setResult(null);
  };

  const handleRecipient = (key: 'abroad' | 'teammate', id: number | null) => {
    setRecipients((value) => ({...value, [key]: id}));
    setResult(null);
  };

  const handleSelect = (next: Selection) => {
    onSelect(next);
    setResult(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!ready || busy) return;
    const done = outcome[target];
    const recipient = target === 'abroad' ? country?.id : teammate?.id;
    const success = await act('transfer_items', transferData({from, item, quantity: amount, recipient, to: target}));
    setResult(success ? {text: done, tone: 'success'} : {text: FAILED, tone: 'error'});
    if (success) setQuantity('');
  };

  const renderDestination = (destination: Destination) => {
    let icon: ReactNode = <ItemIcon item={store} size={26} />;
    let name = PLACE_NAMES[store];
    let note = `${count(availableRoom(state, tribe, 'tribe', item))} free`;
    let place: Place | undefined = store;
    if (destination === 'pack') {
      icon = <ItemIcon item="pack" size={26} />;
      name = 'My pack';
      note = `${count(availableRoom(state, tribe, 'personal', item))} free`;
      place = 'pack';
    }
    if (destination === 'teammate') {
      icon = <Users aria-hidden color={palette.muted} size={22} />;
      name = 'A teammate';
      note = 'Their pack';
      place = 'pack';
    }
    if (destination === 'abroad') {
      icon = <Globe aria-hidden color={palette.muted} size={22} />;
      name = 'Another country';
      note = `Their ${storeName}`;
      place = undefined;
    }
    return (
      <S.Option $place={place} key={destination}>
        <input
          checked={target === destination}
          disabled={!!closed}
          name={`${formId}-to`}
          onChange={() => handleDestination(destination)}
          type="radio"
          value={destination}
        />
        <span>
          {icon}
          <span>
            {name}
            <small>{note}</small>
          </span>
        </span>
      </S.Option>
    );
  };

  const renderEnd = (end: Destination | 'source') => {
    let place: Place = store;
    let icon: ReactNode = tribe ? <Flag code={tribe.country_code} decorative size={18} /> : null;
    let text = `${tribe?.name ?? 'Country'} ${storeName}`;
    if ((end === 'source' && from === 'pack') || end === 'pack') {
      place = 'pack';
      icon = <ItemIcon item="pack" size={20} />;
      text = 'My pack';
    }
    if (end === 'teammate') {
      icon = teammate ? (
        <PlayerAvatar avatar={teammate.avatar} name={teammate.username} size={20} />
      ) : (
        <Users aria-hidden size={15} />
      );
      place = 'pack';
      text = teammate ? `${possessive(teammate.username)} pack` : "A teammate's pack";
    }
    if (end === 'abroad') {
      icon = country ? (
        <Flag code={country.country_code} decorative size={18} />
      ) : (
        <Globe aria-hidden color={palette.faint} size={15} />
      );
      text = country ? `${country.name} ${storeName}` : `Another country's ${storeName}`;
    }
    return (
      <S.RouteEnd $place={end === 'abroad' ? undefined : place}>
        {icon}
        <span>{text}</span>
      </S.RouteEnd>
    );
  };

  const renderRecipient = () => {
    if (target === 'teammate')
      return (
        <div>
          <S.GroupLabel id={`${formId}-teammate`}>Teammate</S.GroupLabel>
          {teammates.length ? (
            <S.People $min={132} aria-labelledby={`${formId}-teammate`} role="radiogroup">
              {teammates.map((member) => (
                <S.Option key={member.id}>
                  <input
                    checked={recipients.teammate === member.id}
                    disabled={!!closed}
                    name={`${formId}-teammate`}
                    onChange={() => handleRecipient('teammate', member.id)}
                    type="radio"
                    value={member.id}
                  />
                  <span>
                    <PlayerAvatar avatar={member.avatar} name={member.username} size={24} />
                    <span>
                      {member.username}
                      {member.pack_room !== undefined && <small>{count(member.pack_room)} free</small>}
                    </span>
                  </span>
                </S.Option>
              ))}
            </S.People>
          ) : (
            <S.Reason>
              <Info aria-hidden size={14} />
              Nobody else is in {tribe?.name ?? 'your country'} yet.
            </S.Reason>
          )}
        </div>
      );
    if (target === 'abroad')
      return (
        <S.Field>
          Country
          <S.IconControl>
            {country ? (
              <Flag code={country.country_code} decorative name={country.name} size={24} />
            ) : (
              <Globe aria-hidden color={palette.faint} size={20} />
            )}
            <select
              disabled={!!closed || !countries.length}
              onChange={(event) => handleRecipient('abroad', Number(event.target.value) || null)}
              value={recipients.abroad ?? ''}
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
      );
    return null;
  };

  return (
    <S.Card aria-labelledby={`${formId}-title`}>
      <h2 id={`${formId}-title`}>Move goods</h2>
      <S.Muted>
        Between your pack and {tribe ? `${possessive(tribe.name)} storage` : 'your country'}, to a teammate, or to
        another country.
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
                    disabled={!!closed || !tribe}
                    name={`${formId}-from`}
                    onChange={() => handleSelect({from: 'country', item})}
                    type="radio"
                    value="country"
                  />
                  <span>
                    <ItemIcon item={store} size={26} />
                    <span>
                      {PLACE_NAMES[store]}
                      <small>{tribe ? `${count(good?.country)} free` : 'No country'}</small>
                    </span>
                  </span>
                </S.Option>
              </S.Options>
            </div>
          </S.ComposerColumn>
          <S.ComposerColumn>
            <div>
              <S.GroupLabel id={`${formId}-to`}>Send to</S.GroupLabel>
              <S.Options $min={120} aria-labelledby={`${formId}-to`} role="radiogroup">
                {destinations(from).map(renderDestination)}
              </S.Options>
            </div>
            {renderRecipient()}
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
                  placeholder={limit ? `Up to ${count(limit)}` : 'Amount'}
                  ref={amountInput}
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
                {text: limit ? `Max ${count(limit)}` : 'Max', value: limit},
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
            <S.Status $tone={shown.tone} id={`${formId}-status`}>
              {TONE_ICONS[shown.tone]}
              <span>{shown.text}</span>
            </S.Status>
          </S.ComposerColumn>
        </S.ComposerGrid>
        <S.Route aria-hidden>
          {renderEnd('source')}
          <ArrowRight size={15} />
          {renderEnd(target)}
        </S.Route>
        <S.Button $block disabled={!ready || busy} type="submit">
          {busy ? <S.Spinner aria-hidden /> : <ArrowRightLeft aria-hidden size={16} />}
          {submit[target]}
        </S.Button>
      </S.Composer>
    </S.Card>
  );
};

export default Transfer;
