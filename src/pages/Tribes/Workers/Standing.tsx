// Standing work: what a furnace, a workshop or a plant keeps making by itself. A citizen tells it what to make and
// how many the country wants to keep. It then makes one at a time out of the warehouse, in nobody's work queue, rests
// once the warehouse holds that many, and starts again when the country has used some. While a material is missing
// it waits, and the panel says for what. Any citizen can set it, change it or stop it.

import {Fragment, useState} from 'react';
import {CircleCheck, Clock, Hammer, Lock, Repeat2, Square, TriangleAlert} from 'lucide-react';

import {TribesBuilding, TribesPanelProps, TribesStandingWork} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {ActionForm, count, label, memberName, storeOf} from '../common';
import {goodsName, listText, pluralName} from '../Inventory/model';
import {knowsRecipe, researchLabel} from '../Research/model';

import Amount from './Amount';
import {itemSpan} from './model';
import * as S from './Styles';

// The most a building can be told to keep, which is also the most the server takes
const MAX_KEEP = 1000000;
const PICKS = [10, 25, 50, 100];

// How far along the one under way is, from 0 to 1
export const standingProgress = (order: Pick<TribesStandingWork, 'progress' | 'seconds_each' | 'state'>) =>
  order.state === 'working' && order.seconds_each > 0 ? Math.min(1, order.progress / order.seconds_each) : 0;

// What a building's standing work is doing right now, in a few words: for the panel and for the Work page
export const standingStatus = (order: TribesStandingWork, store: string) => {
  if (order.state === 'working')
    return `Making one now · ${Math.floor(standingProgress(order) * 100)}% · ${itemSpan(order.seconds_each)} each`;
  if (order.state === 'kept')
    return `Resting: the ${store} holds ${count(order.held)}. It starts again below ${count(order.keep)}.`;
  const missing = Object.entries(order.missing).map(([good, amount]) => goodsName(good, amount));
  return missing.length
    ? `Waiting for ${listText(missing)} in the ${store}.`
    : `Waiting for materials in the ${store}.`;
};

const Standing = ({
  act,
  building,
  busy,
  canPlay,
  plotId,
  state,
  tribe,
}: Pick<TribesPanelProps, 'act' | 'busy' | 'canPlay' | 'state' | 'tribe'> & {
  building: TribesBuilding;
  plotId: number;
}) => {
  const [item, setItem] = useState<string | null>(null);
  const [keep, setKeep] = useState('');
  const {catalog} = state;
  const makes = catalog.standing_orders?.[building.item] ?? [];
  // The country's own snapshot is newer than the plot's, which is read again only now and then
  const order =
    (tribe?.orders ? tribe.orders.find((entry) => entry.building_id === building.id) : building.order) ?? null;
  const known = makes.filter((entry) => knowsRecipe(catalog, tribe, entry));
  const chosen = item && makes.includes(item) ? item : (order?.item ?? known[0] ?? makes[0]);
  if (!chosen) return null;

  const amount = Number(keep) || 0;
  const name = label(building.item).toLowerCase();
  const recipe = catalog.recipes[chosen];
  const researched = knowsRecipe(catalog, tribe, chosen);
  const seconds = Math.ceil(
    (recipe?.seconds ?? 0) / (catalog.faster_by_level?.includes(building.item) ? Math.max(1, building.level) : 1),
  );
  const store = label(storeOf(catalog, chosen)).toLowerCase();
  const same = order?.item === chosen;
  let submit = `Keep making ${pluralName(catalog, chosen)}`;
  if (order) submit = same ? 'Change how many to keep' : `Switch to ${pluralName(catalog, chosen)}`;

  const handleStop = () => act('set_order', {building_id: building.id, item: null, plot_id: plotId});

  const renderNow = () => {
    if (!order)
      return (
        <S.Standing>
          <S.StandingIcon aria-hidden>
            <Repeat2 size={20} />
          </S.StandingIcon>
          <S.StandingText>
            <strong>Not making anything by itself yet</strong>
            <small>Choose what the {name} should keep making, and how many the country wants to keep.</small>
          </S.StandingText>
        </S.Standing>
      );
    const kept = label(storeOf(catalog, order.item)).toLowerCase();
    const fraction = standingProgress(order);
    return (
      <S.Standing>
        <ItemIcon item={order.item} size={38} />
        <S.StandingText>
          <strong>
            Keeps making {pluralName(catalog, order.item)} until the {kept} holds {count(order.keep)}
          </strong>
          <S.Note $tone={order.state === 'waiting' ? 'alert' : 'plain'} role="status">
            {order.state === 'working' && <Hammer size={14} />}
            {order.state === 'kept' && <CircleCheck size={14} />}
            {order.state === 'waiting' && <TriangleAlert size={14} />}
            {standingStatus(order, kept)}
          </S.Note>
          <S.ProgressTrack
            aria-label={`${label(order.item)} under way`}
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={Math.floor(fraction * 100)}
            role="progressbar"
          >
            <S.ProgressFill $active={order.state === 'working'} style={{width: `${fraction * 100}%`}} />
          </S.ProgressTrack>
          <small>
            {count(order.made)} made so far · the {kept} holds {count(order.held)} · set by{' '}
            {memberName(state, order.user_id)}
          </small>
        </S.StandingText>
        <S.Button $secondary $size="small" disabled={!canPlay || busy} onClick={handleStop} type="button">
          <Square size={13} /> Stop
        </S.Button>
      </S.Standing>
    );
  };

  const renderOption = (entry: string) => {
    const locked = !knowsRecipe(catalog, tribe, entry);
    const each = Math.ceil(
      (catalog.recipes[entry]?.seconds ?? 0) /
        (catalog.faster_by_level?.includes(building.item) ? Math.max(1, building.level) : 1),
    );
    return (
      <S.Option $locked={locked} $off={locked} key={entry}>
        <input checked={entry === chosen} name="item" onChange={() => setItem(entry)} type="radio" value={entry} />
        <span>
          <ItemIcon item={entry} size={34} />
          <strong>{label(entry)}</strong>
          <small>{locked ? researchLabel(catalog, tribe, entry) : `${itemSpan(each)} each`}</small>
          {locked && (
            <S.OptionMark $tone="lock">
              <Lock size={10} strokeWidth={3} />
            </S.OptionMark>
          )}
        </span>
      </S.Option>
    );
  };

  return (
    <S.Card>
      <S.Head>
        <S.Eyebrow>
          <Repeat2 size={14} /> Standing work
        </S.Eyebrow>
        <h2>Keep the {name} working by itself</h2>
        <S.Muted>
          It makes one at a time out of the country’s stores, in nobody’s work queue. It rests once the country holds as
          many as you ask for, and starts again when some are used.
        </S.Muted>
      </S.Head>
      {renderNow()}
      <ActionForm
        act={act}
        action="set_order"
        disabled={!canPlay || busy}
        fixed={{building_id: building.id, item: chosen, plot_id: plotId}}
        onSuccess={() => setKeep('')}
        resetOnSuccess={false}
        submit={submit}
        submitDisabled={!researched}
        transform={(data) => ({...data, keep: Number(data.keep)})}
      >
        <S.Step aria-label="What to keep making" role="radiogroup">
          <S.StepLabel>What to keep making</S.StepLabel>
          <S.Options>{makes.map(renderOption)}</S.Options>
        </S.Step>
        <S.Step>
          <S.StepLabel>Each {label(chosen).toLowerCase()} takes</S.StepLabel>
          <S.Recipe>
            {Object.entries(recipe?.inputs ?? {}).map(([good, each], index) => (
              <Fragment key={good}>
                {index > 0 && <S.RecipeJoin aria-hidden>+</S.RecipeJoin>}
                <S.RecipePart>
                  <ItemIcon item={good} size={26} />
                  <span>
                    <b>{count(each)}</b> {label(good).toLowerCase()}
                  </span>
                </S.RecipePart>
              </Fragment>
            ))}
            <S.RecipeTime>
              <Clock aria-hidden size={15} />
              <span>
                <b>{itemSpan(seconds)}</b> of work
              </span>
            </S.RecipeTime>
          </S.Recipe>
        </S.Step>
        <S.Step>
          <S.StepLabel>
            How many to keep in the {store}
            <span>{same && order ? `now ${count(order.keep)}` : ''}</span>
          </S.StepLabel>
          <Amount
            cap={MAX_KEEP}
            label={`${label(chosen)} to keep in the ${store}`}
            most={MAX_KEEP}
            name="keep"
            onChange={setKeep}
            picks={PICKS.map((value) => ({text: String(value), value}))}
            value={keep}
          />
        </S.Step>
        <S.Note $tone={researched ? 'plain' : 'alert'}>
          {!researched && <Lock size={14} />}
          {researched
            ? `${amount ? `The ${name} stops at ${count(amount)} in the ${store}` : `The ${name} stops at the number you choose`}, so it never fills the ${store} or uses up materials the country needs for something else.`
            : `${researchLabel(catalog, tribe, chosen)}. The ${name} can keep making it once the country knows the recipe.`}
        </S.Note>
      </ActionForm>
    </S.Card>
  );
};

export default Standing;
