import {useState} from 'react';
import {Hash, Info, Lock, TriangleAlert} from 'lucide-react';

import {TribesAccount, TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {ACCOUNTS, ActionForm, count, label, ownedPlots} from '../common';
import {palette} from '../theme';

import Amount from './Amount';
import {
  clock,
  craftItems,
  craftLimit,
  defaultPlace,
  delivery,
  facilityReady,
  ingredients,
  MAX_CRAFT,
  safeRoom,
  span,
  workQueue,
} from './model';
import Overflow, {fits, reason, Remedy} from './Overflow';
import PlaceField, {roomNotes} from './PlaceField';
import * as S from './Styles';
import {useAsked} from './useAsked';

const PICKS = [1, 5, 10, 25];

// Crafting goods and food from materials. Each recipe shows what it uses against what the chosen store holds, so a
// player sees what can be made before trying it.
const Craft = ({act, busy, canPlay, go, now, state, tribe}: TribesPanelProps) => {
  const items = craftItems(state.catalog);
  // A link from the build menu can ask for the material it is short of
  const asked = useAsked('craft', items);
  const [item, setItem] = useState<string | null>(asked.item);
  // Where the goods go, once the player has said. A link from the build menu says so for them.
  const [place, setPlace] = useState<TribesAccount | null>(asked.place);
  const [quantity, setQuantity] = useState('');
  const [source, setSource] = useState<TribesAccount>('tribe');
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
  const short = parts.filter((entry) => entry.short);
  const sourceName = ACCOUNTS.goods[source].text.toLowerCase();

  if (!recipe) return null;

  // Until the player chooses, the goods go where there is room for them, so that nobody fills a full warehouse or
  // silo by default. Goods made from a full store's own materials still fit there.
  const destination = place ?? defaultPlace(state, tribe, {item: chosen, source});
  const other: TribesAccount = destination === 'personal' ? 'tribe' : 'personal';
  // With no amount chosen yet, a single one shows whether the place it is sent to has any room at all
  const batch = {
    amount: amount || 1,
    endsAt: queue.endsAt + recipe.seconds * (amount || 1) * 1000,
    item: chosen,
    source,
  };
  const forecast = delivery(state, tribe, {...batch, destination});
  const elsewhere = delivery(state, tribe, {...batch, destination: other});
  const blocked = !plot || !ready || (amount > 0 && (short.length > 0 || amount > limit.time));
  const losing = !blocked && amount > 0 && forecast.lost > 0;

  // The ways to lose less: send the goods to the other place, or make only as many as there is room for
  const remedies = () => {
    const found: Remedy[] = [];
    const fewer = amount - forecast.lost;
    if (elsewhere.lost < forecast.lost)
      found.push({
        icon: <ItemIcon item={ACCOUNTS.goods[other].icon} size={24} />,
        key: 'place',
        onChoose: () => setPlace(other),
        // A store shown as full still takes goods made from what it holds, which is worth saying
        result: !elsewhere.lost && elsewhere.room < amount ? 'Fits where its materials were' : fits(elsewhere),
        text: `Deliver to ${ACCOUNTS.goods[other].text.toLowerCase()}`,
      });
    // Making fewer only helps when each one needs a free space of its own, which the store then runs out of
    if (fewer >= 1 && fewer <= safeRoom(forecast))
      found.push({
        icon: <Hash size={18} />,
        key: 'amount',
        onChoose: () => setQuantity(String(fewer)),
        result: fewer === 1 ? 'It fits' : 'All of them fit',
        text: `Craft ${count(fewer)}`,
      });
    return found;
  };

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
    // A warehouse or silo with too little room passes the rest on to the player's own pack
    if (amount > 0 && forecast.over > 0)
      return (
        <S.Note $tone="warn" role="status">
          <TriangleAlert size={14} />
          {reason(forecast)} {forecast.over < amount ? `${count(forecast.over)} of them go` : 'All of it goes'} to your
          pack instead.
        </S.Note>
      );
    if (!amount && forecast.over > 0)
      return (
        <S.Note $tone="warn" role="status">
          <TriangleAlert size={14} />
          {reason(forecast)}{' '}
          {forecast.pack && !forecast.lost
            ? 'What you craft goes to your pack instead.'
            : `${forecast.pack ? 'So is your pack. ' : ''}What you craft is lost unless space opens up before it arrives.`}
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
    <S.Card ref={asked.card} style={{scrollMarginTop: 88}}>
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
        submit={losing ? 'Queue anyway' : 'Queue crafting'}
        submitDisabled={blocked}
        variant={losing ? 'danger' : undefined}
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
          onChange={setPlace}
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
          {losing ? (
            <Overflow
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

export default Craft;
