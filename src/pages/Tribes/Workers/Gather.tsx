import {useMemo, useState} from 'react';
import {CircleCheck, Info, TriangleAlert} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {ActionForm, count, label, ownedPlots, plural, whole} from '../common';
import {packStep} from '../Inventory/model';
import {placeName, placeNames} from '../places';
import {palette} from '../theme';
import useBarTip, {BarPointer} from '../useBarTip';
import useBlockerTracking from '../useBlockerTracking';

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
const Gather = ({
  act,
  asked: given,
  busy,
  canPlay,
  go,
  now,
  state,
  tribe,
}: TribesPanelProps & {
  // The resource to start on, where the form is opened without a link
  asked?: string;
}) => {
  const items = gatherItems(state.catalog);
  // A link from the build menu can ask for the resource it is short of
  const asked = useAsked('gather', items, given);
  const [hours, setHours] = useState('');
  const [item, setItem] = useState<string | null>(asked.item);
  const [plotId, setPlotId] = useState<number | null>(null);
  const plots = useMemo(() => ownedPlots(state, tribe), [state, tribe]);
  const chosen = item ?? items.find((entry) => plotsFor(plots, entry).length > 0) ?? items[0];
  const known = knowsResources(plots);
  const name = label(chosen).toLowerCase();
  const places = useMemo(() => plotsFor(plots, chosen), [chosen, plots]);
  const plot = places.find((entry) => entry.id === plotId) ?? places[0];
  const gathering = plot?.gathering?.[chosen];
  const recommended = places[0]?.gathering?.[chosen] ? places[0] : undefined;
  // How much of the resource each plot holds, for the map
  const shades = useMemo(() => (known ? supplyShades(plots, chosen) : null), [chosen, known, plots]);
  const shaded = S.supplyColors(chosen);
  const queue = workQueue(state, now);
  // Says what a resource's 2× or ½ mark means, for the one pointed at
  const tip = useBarTip({anchor: 'part'});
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

  const remedy = useBlockerTracking({
    action: 'queue_job',
    conditions: {pack_full: full, queue_full: most < 1 || amount > most, permission_denied: !canPlay},
    screen: 'work',
    scope: `${state.viewer?.id}:${chosen}:${plot?.id}`,
    tournamentId: state.tournament.id,
    workKind: 'gather',
  });

  // Queue countdowns update every second, but the resource map only changes on a selection or a new snapshot.
  const picker = useMemo(() => {
    const describePlot = (entry: (typeof places)[number]) =>
      `${placeName(state, entry)}${entry.id === recommended?.id ? ' · Best estimate' : ''} · ${gatheringDescription(entry, chosen)}`;
    return (
      <PlotPicker
        chosen={plot?.id}
        item={chosen}
        known={known}
        labels={Object.fromEntries(
          places.map((entry) => [entry.id, recommended ? describePlot(entry) : placeName(state, entry)]),
        )}
        names={placeNames(state)}
        onChoose={setPlotId}
        open={places.map((entry) => entry.id)}
        plots={plots}
        recommended={recommended?.id}
        shades={shades}
      />
    );
  }, [chosen, known, places, plot?.id, plots, recommended, shades, state]);

  // Room is made in a pack at the country's store that takes its goods, which opens on the map
  const renderRoomLink = (text: string) =>
    go ? (
      <S.TextButton
        onClick={() => {
          remedy('pack_full', 'open_storage');
          go(packStep(state, tribe).section);
        }}
        type="button"
      >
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
    if (gathering?.chance_based)
      return (
        <S.Note>
          <Info size={14} />
          One roll per full hour; a find yields 1 uranium ore. Base chance{' '}
          {count((gathering.base_chance_per_hour ?? 0.05) * 100)}% an hour, about one every{' '}
          {count(gathering.expected_hours ?? 20)} hours before the bonus. Each empty hour adds 1 percentage point to the
          next roll; a find resets the bonus. No find is guaranteed.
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
    const pace =
      entry === 'uranium_ore'
        ? '5% base chance an hour'
        : `${estimated ? 'Up to ' : ''}${count(entryRate.perHour)} an hour`;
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
          <small>{found ? pace : 'Not on your land'}</small>
          {found && (entryRate.boosted || entryRate.halved) && (
            <S.RateMarks>
              {entryRate.boosted && entryRate.tool && (
                <S.RateMark $tone="boost" data-part={`boost ${entry}`}>
                  <ItemIcon item={entryRate.tool} size={12} />
                  2×
                  <S.VisuallyHidden>, doubled by the {entryRate.tool} in your pack</S.VisuallyHidden>
                </S.RateMark>
              )}
              {entryRate.halved && (
                <S.RateMark $tone="slow" data-part={`slow ${entry}`}>
                  ½<S.VisuallyHidden>, half speed while your country is hungry</S.VisuallyHidden>
                </S.RateMark>
              )}
            </S.RateMarks>
          )}
        </span>
      </S.Option>
    );
  };

  // What the marks on the resources mean, said once under them so nobody has to point at one to find out. The marks
  // depend on the pack and on hunger, never on what is chosen in the form, so the line does not come and go while the
  // form is filled in.
  const renderRateKey = () => {
    const shown = items
      .filter((entry) => plotsFor(plots, entry).length > 0)
      .map((entry) => gatherRate(state, tribe, entry));
    const tools = Array.from(new Set(shown.filter((entry) => entry.boosted && entry.tool).map((entry) => entry.tool!)));
    const slowed = shown.some((entry) => entry.halved);
    if (!tools.length && !slowed) return null;
    return (
      <S.RateKey>
        {!!tools.length && (
          <span>
            <S.RateMark $tone="boost" aria-hidden>
              2×
            </S.RateMark>
            Doubled by the {tools.join(' and the ')} in your pack
          </span>
        )}
        {slowed && (
          <span>
            <S.RateMark $tone="slow" aria-hidden>
              ½
            </S.RateMark>
            Half speed while your country is hungry
          </span>
        )}
      </S.RateKey>
    );
  };

  // The numbers behind a mark: what it does to the rate, and what keeps it so. Each mark speaks of its own effect, so
  // a tool and hunger together do not read as nothing changing.
  const renderRateTip = ({part = ''}: BarPointer) => {
    const [kind, entry] = part.split(' ');
    const {boosted, halved, tool} = gatherRate(state, tribe, entry);
    const usual = state.catalog.gather_rate;
    const resource = label(entry);
    if (kind === 'boost' && tool)
      return (
        <>
          <S.TipTitle>
            <ItemIcon item={tool} size={18} />
            2× with your {tool}
          </S.TipTitle>
          <S.TipLine>
            {resource} comes in at {count(usual * 2)} an hour instead of {count(usual)}.
          </S.TipLine>
          <S.TipLine>It stays doubled while the {tool} is in your pack. Gathering does not use it up.</S.TipLine>
          {halved && <S.TipLine>Hunger halves it for now, to {count(usual)} an hour.</S.TipLine>}
        </>
      );
    const fed = usual * (boosted ? 2 : 1);
    return (
      <>
        <S.TipTitle>Half speed while hungry</S.TipTitle>
        <S.TipLine>
          {resource} comes in at {count(fed / 2)} an hour instead of {count(fed)}.
        </S.TipLine>
        <S.TipLine>
          Your citizens are hungry: the food store ran short of {mealNames(state.catalog)}. Wheat and fish are not
          slowed, and full speed comes back once everyone is fed.
        </S.TipLine>
      </>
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

  // The country's plots, where the plot to gather on is chosen, and the key to the map
  const renderMap = () => (
    <>
      {picker}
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
            <i style={{background: shaded[2]}} />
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
  );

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
        <input name="plot_id" type="hidden" value={plot.id} />
        {plots.length > 1 && renderMap()}
        <S.PlotRecommendation>
          <span>
            <strong>{placeName(state, plot)}</strong>
            {plot.id === recommended?.id ? ' · Best estimate' : ''}
          </span>
          {recommended && plot.id !== recommended.id && (
            <span>
              Best estimate: {placeName(state, recommended)}{' '}
              <S.TextButton onClick={() => setPlotId(recommended.id)} type="button">
                Choose best plot
              </S.TextButton>
            </span>
          )}
        </S.PlotRecommendation>
        {gathering && (
          <S.PlotDetails aria-label="Supply on the selected plot">
            <div>
              <dt>Remaining supply</dt>
              <dd>
                {whole(gathering.remaining)} {name}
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
              <dt>{gathering.chance_based ? 'Chance next hour' : 'Expected next hour'}</dt>
              <dd>
                {gathering.chance_based
                  ? `${count((gathering.chance_per_hour ?? 0.05) * 100)}% for 1 ore`
                  : `~${whole(gathering.estimated_hour_yield)} ${name}`}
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
      </S.Step>
    );
  };

  const renderYield = () => {
    if (gathering?.chance_based || chosen === 'uranium_ore')
      return `${count((gathering?.chance_per_hour ?? 0.05) * 100)}% chance per hour of 1 uranium ore`;
    if (gathering)
      return planned
        ? `Up to ${whole(upperBound)} ${name}`
        : `About ${whole(gathering.estimated_hour_yield)} ${name} in the next hour`;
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
        submit="Queue gathering"
        submitDisabled={blocked}
      >
        <S.Step aria-label="Resource to gather" role="radiogroup">
          <S.StepLabel>What to gather</S.StepLabel>
          <S.Options {...tip.bar}>{items.map(renderOption)}</S.Options>
          {renderRateKey()}
          {tip.renderTip(renderRateTip)}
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
          {gathering && !gathering.chance_based && planned && (
            <S.Note>Maximum with enough supply and pack space; actual yield may be lower.</S.Note>
          )}
          {renderNote()}
        </S.Summary>
      </ActionForm>
    </S.Card>
  );
};

export default Gather;
