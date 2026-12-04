import {useState} from 'react';
import {CircleCheck, Clock, Info, MapPin, TriangleAlert} from 'lucide-react';

import {TribesAccount, TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {ACCOUNTS, ActionForm, count, label, ownedPlots, plural} from '../common';
import {placeName, placeNames} from '../places';
import {palette} from '../theme';

import Amount from './Amount';
import {
  clock,
  defaultPlace,
  delivery,
  gatherItems,
  gatherRate,
  knowsResources,
  MAX_HOURS,
  maxHours,
  plotsFor,
  safeRoom,
  workQueue,
} from './model';
import Overflow, {fits, reason, Remedy} from './Overflow';
import PlaceField, {roomNotes} from './PlaceField';
import PlotPicker from './PlotPicker';
import * as S from './Styles';
import {useAsked} from './useAsked';

const HOUR = 3600000;
const PICKS = [1, 2, 4, 8];

const hoursUnit = (amount: number) => (amount === 1 ? 'hour' : 'hours');

// Gathering by hand, chosen the way a player thinks of it: what is needed, where the country has it, and for how long
const Gather = ({act, busy, canPlay, go, now, state, tribe}: TribesPanelProps) => {
  const items = gatherItems(state.catalog);
  // A link from the build menu can ask for the resource it is short of
  const asked = useAsked('gather', items);
  const [hours, setHours] = useState('');
  const [item, setItem] = useState<string | null>(asked.item);
  // Where the haul goes, once the player has said. A link from the build menu says so for them.
  const [place, setPlace] = useState<TribesAccount | null>(asked.place);
  const [plotId, setPlotId] = useState<number | null>(null);
  const plots = ownedPlots(state, tribe);
  const chosen = item ?? items.find((entry) => plotsFor(plots, entry).length > 0) ?? items[0];
  const known = knowsResources(plots);
  const name = label(chosen).toLowerCase();
  const places = plotsFor(plots, chosen);
  const plot = places.find((entry) => entry.id === plotId) ?? places[0];
  const queue = workQueue(state, now);
  const most = maxHours(queue);
  const rate = gatherRate(state, tribe, chosen);
  const amount = Number(hours) || 0;
  const expected = amount * rate.perHour;
  // Until the player chooses, the haul goes where there is room for it, so that nobody fills a full warehouse or silo
  // by default
  const destination = place ?? defaultPlace(state, tribe, {item: chosen});
  const other: TribesAccount = destination === 'personal' ? 'tribe' : 'personal';
  // With no hours chosen yet, an hour's haul shows whether the place it is sent to has any room at all
  const haul = {amount: expected || rate.perHour, endsAt: queue.endsAt + (amount || 1) * HOUR, item: chosen};
  const forecast = delivery(state, tribe, {...haul, destination});
  const elsewhere = delivery(state, tribe, {...haul, destination: other});
  const blocked = !plot || most < 1 || amount > most;
  const losing = !blocked && amount > 0 && forecast.lost > 0;

  // The ways to lose less: send the haul to the other place, or gather only for as long as there is room
  const remedies = () => {
    const found: Remedy[] = [];
    const fitting = Math.floor(safeRoom(forecast) / rate.perHour);
    if (elsewhere.lost < forecast.lost)
      found.push({
        icon: <ItemIcon item={ACCOUNTS.goods[other].icon} size={24} />,
        key: 'place',
        onChoose: () => setPlace(other),
        result: fits(elsewhere, true),
        text: `Deliver to ${ACCOUNTS.goods[other].text.toLowerCase()}`,
      });
    if (fitting >= 1)
      found.push({
        icon: <Clock size={18} />,
        key: 'amount',
        onChoose: () => setHours(String(fitting)),
        result: `About ${count(fitting * rate.perHour)} ${name}, all of it fits`,
        text: `Gather ${plural(fitting, 'hour')}`,
      });
    return found;
  };

  const renderNote = () => {
    if (!plot)
      return (
        <S.Note $tone="alert" role="status">
          <TriangleAlert size={14} />
          None of your country’s plots holds {name}. Claim land that does, or buy it on the marketplace.
        </S.Note>
      );
    if (most < 1)
      return (
        <S.Note $tone="alert" role="status">
          <TriangleAlert size={14} />
          Your queue has no room for another hour of work.
        </S.Note>
      );
    if (amount > most)
      return (
        <S.Note $tone="alert" role="status">
          <TriangleAlert size={14} />
          Only {plural(most, 'hour')} still {most === 1 ? 'fits' : 'fit'} in your queue.
        </S.Note>
      );
    // A warehouse or silo with too little room passes the rest on to the player's own pack
    if (amount > 0 && forecast.over > 0)
      return (
        <S.Note $tone="warn" role="status">
          <TriangleAlert size={14} />
          {reason(forecast)} {forecast.over < expected ? `About ${count(forecast.over)} of it goes` : 'All of it goes'}{' '}
          to your pack instead.
        </S.Note>
      );
    if (!amount && forecast.room < 1)
      return (
        <S.Note $tone="warn" role="status">
          <TriangleAlert size={14} />
          {reason(forecast)}{' '}
          {forecast.pack && forecast.pack.room >= 1
            ? 'What you gather goes to your pack instead.'
            : `${forecast.pack ? 'So is your pack. ' : ''}What you gather is lost unless space opens up before it arrives.`}
        </S.Note>
      );
    if (rate.halved)
      return (
        <S.Note $tone="warn">
          <TriangleAlert size={14} />
          Your country is hungry, so {name} comes in at half speed. Wheat and fish are not slowed.
        </S.Note>
      );
    if (rate.boosted)
      return (
        <S.Note $tone="good">
          <CircleCheck size={14} />
          The {rate.tool} in your pack doubles what you gather.
        </S.Note>
      );
    if (rate.tool)
      return (
        <S.Note>
          <Info color={palette.faint} size={14} />
          Carry {rate.tool === 'axe' ? 'an axe' : 'a pickaxe'} in your pack to gather twice as much.
        </S.Note>
      );
    return (
      <S.Note>
        <Info color={palette.faint} size={14} />
        An estimate. A deposit shared with others can run low while you work.
      </S.Note>
    );
  };

  const renderOption = (entry: string) => {
    const entryRate = gatherRate(state, tribe, entry);
    const found = plotsFor(plots, entry).length > 0;
    return (
      <S.Option $off={!found} key={entry}>
        <input
          checked={entry === chosen}
          disabled={!found}
          name="item"
          onChange={() => setItem(entry)}
          type="radio"
          value={entry}
        />
        <span>
          <ItemIcon item={entry} size={34} />
          <strong>{label(entry)}</strong>
          <small>{found ? `${count(entryRate.perHour)} an hour` : 'Not on your land'}</small>
          {found && entryRate.halved && (
            <S.OptionMark $tone="slow" title="Half speed while your country is hungry">
              ½
            </S.OptionMark>
          )}
          {found && !entryRate.halved && entryRate.boosted && (
            <S.OptionMark $tone="boost" title={`Doubled by the ${entryRate.tool} in your pack`}>
              2×
            </S.OptionMark>
          )}
        </span>
      </S.Option>
    );
  };

  const renderWhere = () => {
    if (!plot) return null;
    return (
      <S.Step>
        <S.StepLabel>
          Where
          <span>
            {known
              ? `${places.length} of ${plural(plots.length, 'plot')} ${places.length === 1 ? 'has' : 'have'} ${name}`
              : plural(places.length, 'plot')}
          </span>
        </S.StepLabel>
        <S.Field>
          <S.VisuallyHidden>Plot to gather on</S.VisuallyHidden>
          <S.IconControl>
            <MapPin color={palette.moss} size={18} />
            <select name="plot_id" onChange={(event) => setPlotId(Number(event.target.value))} required value={plot.id}>
              {places.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {placeName(state, entry)}
                </option>
              ))}
            </select>
          </S.IconControl>
        </S.Field>
        {plots.length > 1 && (
          <>
            <PlotPicker
              chosen={plot.id}
              names={placeNames(state)}
              onChoose={setPlotId}
              open={places.map((entry) => entry.id)}
              plots={plots}
            />
            <S.Legend aria-hidden>
              <span>
                <i style={{background: palette.gold}} />
                Chosen
              </span>
              <span>
                <i style={{background: chosen === 'fish' ? palette.sky : palette.leaf}} />
                {known ? `Has ${name}` : 'Can be chosen'}
              </span>
              {places.length < plots.length && (
                <span>
                  <i style={{background: '#e3ddcc'}} />
                  {known ? `No ${name}` : 'Cannot be chosen'}
                </span>
              )}
              <span>
                <i style={{background: palette.ink, borderRadius: 999, height: 8, width: 8}} />
                Capital
              </span>
            </S.Legend>
          </>
        )}
      </S.Step>
    );
  };

  return (
    <S.Card ref={asked.card} style={{scrollMarginTop: 88}}>
      <S.Head>
        <S.Eyebrow>By hand</S.Eyebrow>
        <h2>Gather resources</h2>
        <S.Muted>Work a plot of your country for raw resources. Any number of citizens can gather at once.</S.Muted>
      </S.Head>
      <ActionForm
        act={act}
        action="queue_job"
        disabled={!canPlay || busy}
        fixed={{kind: 'gather'}}
        onSuccess={() => setHours('')}
        resetOnSuccess={false}
        submit={losing ? 'Queue anyway' : 'Queue gathering'}
        submitDisabled={blocked}
        variant={losing ? 'danger' : undefined}
      >
        <S.Step aria-label="Resource to gather" role="radiogroup">
          <S.StepLabel>What to gather</S.StepLabel>
          <S.Options>{items.map(renderOption)}</S.Options>
        </S.Step>
        {renderWhere()}
        <S.Step>
          <S.StepLabel>
            How long
            <span>{most >= 1 ? `up to ${plural(most, 'hour')}` : 'queue is full'}</span>
          </S.StepLabel>
          <Amount
            cap={MAX_HOURS}
            label="Hours to gather"
            most={most}
            name="hours"
            onChange={setHours}
            picks={[
              ...PICKS.map((value) => ({text: `${value}h`, value})),
              {text: most > PICKS[PICKS.length - 1] ? `Max · ${most}h` : 'Max', value: most},
            ]}
            unit={hoursUnit}
            value={hours}
          />
        </S.Step>
        <PlaceField
          label="Deliver to"
          name="destination"
          notes={roomNotes(state, tribe, chosen)}
          onChange={setPlace}
          value={destination}
        />
        <S.Summary>
          <S.SummaryMain>
            <ItemIcon item={chosen} size={34} />
            <div>
              <strong>{amount ? `About ${count(expected)} ${name}` : `${count(rate.perHour)} ${name} an hour`}</strong>
              <small>
                {amount
                  ? `${plural(amount, 'hour')} of work · ready ${clock(queue.endsAt + amount * HOUR, now)}`
                  : 'Choose how long to gather'}
              </small>
            </div>
          </S.SummaryMain>
          {losing ? (
            <Overflow
              about
              forecast={forecast}
              name={name}
              onMakeRoom={go && (() => go('inventory'))}
              remedies={remedies()}
            />
          ) : (
            renderNote()
          )}
        </S.Summary>
      </ActionForm>
    </S.Card>
  );
};

export default Gather;
