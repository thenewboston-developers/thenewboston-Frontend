import {useState} from 'react';
import {CircleCheck, Info, MapPin, TriangleAlert} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {ActionForm, count, label, ownedPlots, plural} from '../common';
import {packStep} from '../Inventory/model';
import {placeName, placeNames} from '../places';
import {palette} from '../theme';

import Amount from './Amount';
import {
  clock,
  gatheringDescription,
  gatherItems,
  gatherRate,
  haul,
  knowsResources,
  MAX_HOURS,
  maxHours,
  mealNames,
  packRoom,
  plotsFor,
  span,
  supplyShades,
  workQueue,
} from './model';
import PlotPicker from './PlotPicker';
import * as S from './Styles';
import {useAsked} from './useAsked';

const PICKS = [1, 2, 4, 8];

const hoursUnit = (amount: number) => (amount === 1 ? 'hour' : 'hours');

// Gathering by hand, chosen the way a player thinks of it: what is needed, where the country has it, and for how
// long. What is gathered goes into the gatherer's own pack and nowhere else, and a gather ends the moment the pack is
// full. So the form says how much the pack still takes, in goods and in hours, next to the hours it limits.
const Gather = ({act, busy, canPlay, go, now, state, tribe}: TribesPanelProps) => {
  const items = gatherItems(state.catalog);
  // A link from the build menu can ask for the resource it is short of
  const asked = useAsked('gather', items);
  const [hours, setHours] = useState('');
  const [item, setItem] = useState<string | null>(asked.item);
  const [plotId, setPlotId] = useState<number | null>(null);
  const plots = ownedPlots(state, tribe);
  const chosen = item ?? items.find((entry) => plotsFor(plots, entry).length > 0) ?? items[0];
  const known = knowsResources(plots);
  const name = label(chosen).toLowerCase();
  const places = plotsFor(plots, chosen);
  const plot = places.find((entry) => entry.id === plotId) ?? places[0];
  const gathering = plot?.gathering?.[chosen];
  const recommended = places[0]?.gathering?.[chosen] ? places[0] : undefined;
  // How much of the resource each plot holds, for the map
  const shades = known ? supplyShades(plots, chosen) : null;
  const shaded = S.SUPPLY_COLORS[chosen === 'fish' ? 'sea' : 'land'];
  const queue = workQueue(state, now);
  const most = maxHours(queue);
  const rate = gatherRate(state, tribe, chosen);
  const room = packRoom(state, tribe, now);
  const amount = Number(hours) || 0;
  const plan = haul(room.ahead, rate.perHour, amount);
  // The pack is full and nothing queued makes room in it, so a gather would end the moment it starts. One queued
  // behind work that fills the pack can still be worth queueing: there is time to make room before it starts.
  const full = room.now < 1 && room.ahead < 1;
  const blocked = !plot || most < 1 || amount > most || full;
  // The hours chosen are counted only while the pack is due to have room for any of the haul
  const planned = amount > 0 && room.ahead >= 1;
  // Work ahead may gather less than its usual rate, or make space before this job starts. The current snapshot
  // cannot promise how much space will remain, so only the pack's full capacity bounds that later gather.
  const potential = Math.min(
    rate.perHour * amount,
    queue.jobs.length ? (state.viewer?.storage.capacity ?? room.ahead) : room.now,
  );
  const upperBound = gathering && !gathering.renewable ? Math.min(potential, gathering.remaining) : potential;

  const describePlot = (entry: (typeof places)[number]) =>
    `${placeName(state, entry)}${entry.id === recommended?.id ? ' · Best estimate' : ''} · ${gatheringDescription(entry, chosen)}`;

  // Room is made in a pack at the country's store that takes its goods, which opens on the map
  const renderRoomLink = (text: string) =>
    go ? (
      <S.TextButton onClick={() => go(packStep(state, tribe).section)} type="button">
        {text}
      </S.TextButton>
    ) : (
      text
    );

  const renderNote = () => {
    if (!plot)
      return (
        <S.Note $tone="alert" role="status">
          <TriangleAlert size={14} />
          None of your country’s plots holds {name}. Claim land that does, or buy it at the marketplace.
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
    // Raw food in a pack is easy to take for the country's food, which it is not
    if (state.catalog.food_items.includes(chosen))
      return (
        <S.Note>
          <Info color={palette.faint} size={14} />
          {label(chosen)} in your pack feeds no one. Citizens eat only {mealNames(state.catalog)}, and only from the
          food store.
        </S.Note>
      );
    return (
      <S.Note>
        <Info color={palette.faint} size={14} />
        An estimate. A plot's supply is shared, and can run low while you work.
      </S.Note>
    );
  };

  const renderOption = (entry: string) => {
    const entryRate = gatherRate(state, tribe, entry);
    const entryPlots = plotsFor(plots, entry);
    const found = entryPlots.length > 0;
    const estimated = entryPlots.some((entryPlot) => entryPlot.gathering?.[entry]);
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
          <small>
            {found ? `${estimated ? 'Up to ' : ''}${count(entryRate.perHour)} an hour` : 'Not on your land'}
          </small>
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

  // How much the pack still takes, which decides how long a gather can run. Work already queued is named only when
  // it changes the answer.
  const renderRoom = () => {
    const lasting = plan.fitHours >= 1 ? `about ${plural(plan.fitHours, 'hour')}` : 'less than an hour';
    if (full)
      return (
        <S.PackRoom $tone="alert" role="status">
          <TriangleAlert size={14} />
          <span>
            Your pack is full, so a gather would end at once.{' '}
            {renderRoomLink('Move goods into the warehouse or the food store')} to make room.
          </span>
        </S.PackRoom>
      );
    if (room.ahead < 1)
      return (
        <S.PackRoom $tone="warn" role="status">
          <TriangleAlert size={14} />
          <span>
            {gathering
              ? 'At the usual rate, the work already queued would fill your pack. This gather could end as it starts.'
              : 'The work already queued will fill your pack, so this gather would end as it starts.'}{' '}
            {renderRoomLink('Make room in your pack')} before then.
          </span>
        </S.PackRoom>
      );
    if (gathering)
      return (
        <S.PackRoom $tone={plan.stops ? 'warn' : undefined}>
          <Info color={palette.faint} size={14} />
          <span>
            {room.ahead === room.now
              ? `Your pack has room for ${count(room.ahead)} more ${name}.`
              : `Estimated room after queued work: ${count(room.ahead)} more ${name}, at the usual gathering rate.`}{' '}
            Gathering stops when your pack fills. Limited supply can make it take longer.
          </span>
        </S.PackRoom>
      );
    if (plan.stops)
      return (
        <S.PackRoom $tone="warn" role="status">
          <TriangleAlert size={14} />
          This gather will stop when your pack is full, after about {span(plan.seconds)}. It will bring about{' '}
          {count(plan.amount)} {name}, and the rest of your queue then moves up.
        </S.PackRoom>
      );
    return (
      <S.PackRoom>
        <Info color={palette.faint} size={14} />
        {room.ahead === room.now
          ? `Your pack has room for ${count(room.ahead)} more ${name}: ${lasting}.`
          : `After the work already queued, your pack will have room for ${count(room.ahead)} more ${name}: ${lasting}.`}
      </S.PackRoom>
    );
  };

  const renderWhen = () => {
    if (!amount) return 'Choose how long to gather';
    if (!planned) return gathering ? 'May stop at once if your pack is full' : 'Ends at once in a full pack';
    if (gathering)
      return `${plural(amount, 'hour')} of work · ends by ${clock(queue.endsAt + amount * 3600 * 1000, now)}`;
    const ready = clock(queue.endsAt + plan.seconds * 1000, now);
    return plan.stops
      ? `Stops after about ${span(plan.seconds)} · around ${ready}`
      : `${plural(amount, 'hour')} of work · ready ${ready}`;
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
                  {recommended ? describePlot(entry) : placeName(state, entry)}
                </option>
              ))}
            </select>
          </S.IconControl>
        </S.Field>
        {recommended && (
          <S.PlotRecommendation>
            <span>
              {plot.id === recommended.id
                ? 'Best estimate selected'
                : `Best estimate: ${placeName(state, recommended)}`}
            </span>
            {plot.id !== recommended.id && (
              <S.TextButton onClick={() => setPlotId(recommended.id)} type="button">
                Choose best plot
              </S.TextButton>
            )}
          </S.PlotRecommendation>
        )}
        {gathering && (
          <S.PlotDetails aria-label="Supply on the selected plot">
            <div>
              <dt>Remaining supply</dt>
              <dd>
                {count(gathering.remaining)} {name}
                <small>{gathering.renewable ? 'Grows back over time' : 'A fixed amount'}</small>
              </dd>
            </div>
            <div>
              <dt>Competing workers</dt>
              <dd>
                {plural(gathering.workers, 'other worker')}
                <small>{plural(gathering.buildings, 'building')} drawing here</small>
              </dd>
            </div>
            <div>
              <dt>Expected next hour</dt>
              <dd>
                ~{count(gathering.estimated_hour_yield)} {name}
                <small>If you started now</small>
              </dd>
            </div>
          </S.PlotDetails>
        )}
        {!gathering && recommended && <S.Note>Supply and yield are unavailable for this plot.</S.Note>}
        {recommended && (
          <S.PlotEstimateNote>
            Supply and competition are for this resource across the whole plot. Estimates use your current tools and
            pack space. Queued work, food and other activity can change the result.
          </S.PlotEstimateNote>
        )}
        {plots.length > 1 && (
          <>
            <PlotPicker
              chosen={plot.id}
              item={chosen}
              known={known}
              names={placeNames(state)}
              onChoose={setPlotId}
              open={places.map((entry) => entry.id)}
              plots={plots}
              recommended={recommended?.id}
              shades={shades}
            />
            <S.Legend aria-hidden>
              <span>
                <i
                  style={{
                    background: shaded[2],
                    boxShadow: `inset 0 0 0 1.5px ${palette.paper}`,
                    outline: `2px solid ${palette.ink}`,
                  }}
                />
                Chosen
              </span>
              {shades ? (
                <span>
                  Less
                  <S.LegendShades>
                    {shaded.map((color) => (
                      <i key={color} style={{background: color}} />
                    ))}
                  </S.LegendShades>
                  More {name}
                </span>
              ) : (
                <span>
                  <i style={{background: chosen === 'fish' ? palette.sky : palette.leaf}} />
                  {known ? `Has ${name}` : 'Can be chosen'}
                </span>
              )}
              {places.length < plots.length && (
                <span>
                  <i style={{background: S.PLOT_EMPTY.land}} />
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

  const renderYield = () => {
    if (gathering)
      return planned
        ? `Up to ${count(upperBound)} ${name}`
        : `About ${count(gathering.estimated_hour_yield)} ${name} in the next hour`;
    return planned ? `About ${count(plan.amount)} ${name}` : `${count(rate.perHour)} ${name} an hour`;
  };

  return (
    <S.Card ref={asked.card} style={{scrollMarginTop: 88}}>
      <S.Head>
        <S.Eyebrow>By hand</S.Eyebrow>
        <h2>Gather resources</h2>
        <S.Muted>
          Work a plot of your country for raw resources. What you gather goes into your own pack. Any number of citizens
          can gather at once.
        </S.Muted>
      </S.Head>
      <ActionForm
        act={act}
        action="queue_job"
        disabled={!canPlay || busy}
        fixed={{kind: 'gather'}}
        onSuccess={() => setHours('')}
        resetOnSuccess={false}
        submit="Queue gathering"
        submitDisabled={blocked}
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
          {renderRoom()}
        </S.Step>
        <S.Summary>
          <S.SummaryMain>
            <ItemIcon item={chosen} size={34} />
            <div>
              <strong>{renderYield()}</strong>
              <small>{renderWhen()}</small>
            </div>
          </S.SummaryMain>
          {gathering && planned && (
            <S.Note>Maximum with enough supply and pack space; actual yield may be lower.</S.Note>
          )}
          {renderNote()}
        </S.Summary>
      </ActionForm>
    </S.Card>
  );
};

export default Gather;
