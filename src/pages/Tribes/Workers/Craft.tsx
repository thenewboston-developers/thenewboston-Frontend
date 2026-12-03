import {useState} from 'react';
import {Info, Lock, TriangleAlert} from 'lucide-react';

import {TribesAccount, TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {ACCOUNTS, ActionForm, count, label, ownedPlots, plural} from '../common';
import {availableRoom} from '../economy';
import {palette} from '../theme';

import Amount from './Amount';
import {
  clock,
  craftItems,
  craftLimit,
  craftOverflows,
  facilityReady,
  ingredients,
  MAX_CRAFT,
  span,
  storeFor,
  workQueue,
} from './model';
import PlaceField, {roomNotes} from './PlaceField';
import * as S from './Styles';

const PICKS = [1, 5, 10, 25];

// Crafting goods and food from materials. Each recipe shows what it uses against what the chosen store holds, so a
// player sees what can be made before trying it.
const Craft = ({act, busy, canPlay, now, state, tribe}: TribesPanelProps) => {
  const [destination, setDestination] = useState<TribesAccount>('tribe');
  const [item, setItem] = useState<string | null>(null);
  const [quantity, setQuantity] = useState('');
  const [source, setSource] = useState<TribesAccount>('tribe');
  const items = craftItems(state.catalog);
  // Feeding the country comes first, so the form opens on a meal
  const first = items.find((entry) => state.catalog.food_items.includes(entry)) ?? items[0];
  const chosen = item && items.includes(item) ? item : first;
  const queue = workQueue(state, now);
  const recipe = state.catalog.recipes[chosen];
  const amount = Number(quantity) || 0;
  const limit = craftLimit(state, tribe, chosen, source, queue);
  const name = label(chosen).toLowerCase();
  const parts = ingredients(state, tribe, chosen, source, amount);
  // Goods are made at a plot of the country, though which one makes no difference to them
  const plot = ownedPlots(state, tribe)[0];
  const ready = facilityReady(state, tribe, recipe?.facility ?? null);
  const room = availableRoom(state, tribe, destination, chosen);
  const short = parts.filter((entry) => entry.short);
  const sourceName = ACCOUNTS.goods[source].text.toLowerCase();
  const store = storeFor(state.catalog, destination, chosen);

  if (!recipe) return null;

  const renderNote = () => {
    if (!plot)
      return (
        <S.Note $tone="alert" role="status">
          <TriangleAlert size={14} />
          Your country needs a plot to work on.
        </S.Note>
      );
    if (!ready)
      return (
        <S.Note $tone="alert" role="status">
          <Lock size={14} />
          Needs a finished {label(recipe.facility!).toLowerCase()}. Build one on the world map.
        </S.Note>
      );
    if (short.length)
      return (
        <S.Note $tone="alert" role="status">
          <TriangleAlert size={14} />
          Not enough {short.map((entry) => label(entry.item).toLowerCase()).join(' or ')} in{' '}
          {source === 'personal' ? 'your pack' : 'country storage'}
          {amount > 1 && limit.materials > 0 ? `. There is enough for ${count(limit.materials)}.` : '.'}
        </S.Note>
      );
    if (amount > limit.time)
      return (
        <S.Note $tone="alert" role="status">
          <TriangleAlert size={14} />
          {limit.time ? `Only ${count(limit.time)} still fit in your queue.` : 'Your queue has no room for this.'}
        </S.Note>
      );
    if (craftOverflows(state, tribe, chosen, amount, source, destination))
      return (
        <S.Note $tone="warn" role="status">
          <TriangleAlert size={14} />
          {room ? `Only ${plural(room, 'space')} free` : 'No space left'} in {store === 'pack' ? 'your' : 'the'} {store}
          . What does not fit is lost.
        </S.Note>
      );
    return (
      <S.Note>
        <Info color={palette.faint} size={14} />
        {recipe.facility
          ? `Made in your country’s ${label(recipe.facility).toLowerCase()}. Each one is delivered as it is finished.`
          : 'Each one is delivered as soon as it is finished.'}
      </S.Note>
    );
  };

  const renderOption = (entry: string) => {
    const entryRecipe = state.catalog.recipes[entry];
    const locked = !facilityReady(state, tribe, entryRecipe.facility);
    const makes = craftLimit(state, tribe, entry, source, queue).materials;
    const renderDetail = () => {
      if (locked) return `Needs ${label(entryRecipe.facility!).toLowerCase()}`;
      return makes > 0 ? `${span(entryRecipe.seconds)} each` : 'No materials';
    };
    return (
      <S.Option $locked={locked} $off={locked || makes < 1} key={entry}>
        <input checked={entry === chosen} name="item" onChange={() => setItem(entry)} type="radio" value={entry} />
        <span>
          <ItemIcon item={entry} size={34} />
          <strong>{label(entry)}</strong>
          <small>{renderDetail()}</small>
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
        <S.Eyebrow>Recipes</S.Eyebrow>
        <h2>Craft goods and food</h2>
        <S.Muted>Turn raw resources into materials, tools and meals. Some recipes need a furnace or workshop.</S.Muted>
      </S.Head>
      <ActionForm
        act={act}
        action="queue_job"
        disabled={!canPlay || busy}
        fixed={{kind: 'craft'}}
        onSuccess={() => setQuantity('')}
        resetOnSuccess={false}
        submit="Queue crafting"
        submitDisabled={!plot || !ready || (amount > 0 && (short.length > 0 || amount > limit.time))}
      >
        <S.Step aria-label="Recipe to craft" role="radiogroup">
          <S.StepLabel>What to craft</S.StepLabel>
          <S.Options>{items.map(renderOption)}</S.Options>
        </S.Step>
        {plot && <input name="plot_id" type="hidden" value={plot.id} />}
        <PlaceField
          label="Take materials from"
          name="source"
          notes={{
            personal: `Enough for ${count(craftLimit(state, tribe, chosen, 'personal', queue).materials)}`,
            tribe: `Enough for ${count(craftLimit(state, tribe, chosen, 'tribe', queue).materials)}`,
          }}
          onChange={setSource}
          value={source}
        />
        <S.Step>
          <S.StepLabel>
            {amount > 1 ? `Uses for ${count(amount)}` : 'Uses for each one'}
            <span>{span(recipe.seconds)} each</span>
          </S.StepLabel>
          <S.Ingredients>
            {parts.map((entry) => (
              <S.Ingredient $short={entry.short} key={entry.item}>
                <ItemIcon item={entry.item} size={28} />
                <div>
                  <strong>{label(entry.item)}</strong>
                  <small>
                    {count(entry.have)} in {sourceName}
                  </small>
                </div>
                <span>{count(entry.need)}</span>
              </S.Ingredient>
            ))}
          </S.Ingredients>
        </S.Step>
        <S.Step>
          <S.StepLabel>
            How many
            <span>{limit.most > 0 ? `up to ${count(limit.most)}` : ''}</span>
          </S.StepLabel>
          <Amount
            cap={MAX_CRAFT}
            label={`${label(chosen)} to craft`}
            most={limit.most}
            name="quantity"
            onChange={setQuantity}
            picks={[
              ...PICKS.map((value) => ({text: String(value), value})),
              {
                text: limit.most > PICKS[PICKS.length - 1] ? `Max · ${count(limit.most)}` : 'Max',
                value: limit.most,
              },
            ]}
            value={quantity}
          />
        </S.Step>
        <PlaceField
          label="Deliver to"
          name="destination"
          notes={roomNotes(state, tribe, chosen)}
          onChange={setDestination}
          value={destination}
        />
        <S.Summary>
          <S.SummaryMain>
            <ItemIcon item={chosen} size={34} />
            <div>
              <strong>{amount ? `${count(amount)} ${name}` : label(chosen)}</strong>
              <small>
                {amount
                  ? `${span(recipe.seconds * amount)} of work · ready ${clock(
                      queue.endsAt + recipe.seconds * amount * 1000,
                      now,
                    )}`
                  : 'Choose how many to craft'}
              </small>
            </div>
          </S.SummaryMain>
          {renderNote()}
        </S.Summary>
      </ActionForm>
    </S.Card>
  );
};

export default Craft;
