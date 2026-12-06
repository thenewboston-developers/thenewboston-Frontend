import {useState} from 'react';
import {Info, Lock, TriangleAlert} from 'lucide-react';

import {TribesAccount, TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {ACCOUNTS, ActionForm, count, label, plural} from '../common';
import {palette} from '../theme';

import Amount from './Amount';
import {
  clock,
  CraftGroup,
  craftGroups,
  craftLimit,
  craftRoom,
  defaultSource,
  facilityReady,
  facilitySite,
  ingredients,
  isMeal,
  itemSpan,
  madeAt,
  MAX_CRAFT,
  paceLevel,
  recipeSeconds,
  span,
  storeName,
  workQueue,
} from './model';
import PlaceField from './PlaceField';
import * as S from './Styles';
import {useAsked} from './useAsked';

const PICKS = [1, 5, 10, 25];
const PLACES: TribesAccount[] = ['personal', 'tribe'];

// Crafting goods and food from materials. Each recipe shows what it uses against what the chosen store holds, so a
// player sees what can be made before trying it. The materials come from the player's own pack or from the country's
// stores, and what is made goes back to the same place, where it takes the place of what it used. Given a facility,
// the form lists only what is made there: the map opens it from the country's furnace and from its workshop.
const Craft = ({act, busy, canPlay, facility, go, now, state, tribe}: TribesPanelProps & {facility?: string}) => {
  const groups = craftGroups(state.catalog, facility);
  const items = groups.flatMap((group) => group.items);
  // A link from the build menu can ask for the material it is short of
  const asked = useAsked('craft', items);
  const [item, setItem] = useState<string | null>(asked.item);
  // Where the materials come from, once the player has said
  const [picked, setPicked] = useState<TribesAccount | null>(null);
  const [quantity, setQuantity] = useState('');
  // Feeding the country comes first, so the form opens on a meal
  const first = items.find((entry) => isMeal(state.catalog, entry)) ?? items[0];
  const chosen = item && items.includes(item) ? item : first;
  const recipe = state.catalog.recipes[chosen];

  // A facility that makes no goods has no recipes to show
  if (!recipe) return null;

  const amount = Number(quantity) || 0;
  const queue = workQueue(state, now);
  const seconds = recipeSeconds(state.catalog, tribe, chosen);
  // Until the player chooses, the country's stores supply the materials, unless only the pack holds enough of them
  const source = picked ?? defaultSource(state, tribe, chosen, amount);
  const limit = craftLimit(state, tribe, chosen, source, queue);
  const name = label(chosen).toLowerCase();
  const parts = ingredients(state, tribe, chosen, source, amount);
  const ready = facilityReady(tribe, recipe.facility);
  const room = craftRoom(state, tribe, chosen, source, amount);
  const short = parts.filter((entry) => entry.short);
  const sourceName = ACCOUNTS.goods[source].text.toLowerCase();
  const blocked = !ready || (amount > 0 && (short.length > 0 || amount > limit.time));

  const renderGroup = (group: CraftGroup) => (
    <S.OptionGroup key={group.facility ?? 'hand'}>
      {!facility && (
        <S.OptionGroupLabel>
          {madeAt(group.facility)}
          {group.facility && !facilityReady(tribe, group.facility) && (
            <span>{facilitySite(tribe, group.facility) ? 'Being built' : 'Not built yet'}</span>
          )}
        </S.OptionGroupLabel>
      )}
      <S.Options>{group.items.map(renderOption)}</S.Options>
    </S.OptionGroup>
  );

  const renderNote = () => {
    if (!ready && recipe.facility) {
      const place = label(recipe.facility).toLowerCase();
      return (
        <S.Note $tone="alert" role="status">
          <Lock size={14} />
          {facilitySite(tribe, recipe.facility) ? (
            `Needs a finished ${place}. Your country’s ${place} is still being built.`
          ) : (
            <span>
              Needs a finished {place}, and your country has none.{' '}
              {go ? (
                <S.TextButton onClick={() => go('world')} type="button">
                  Build one from the World tab’s build menu
                </S.TextButton>
              ) : (
                'Build one from the World tab’s build menu'
              )}
              .
            </span>
          )}
        </S.Note>
      );
    }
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
    // Citizens eat from the food store only, and nothing moves a meal there from a pack but its owner
    if (room.store === 'pack' && isMeal(state.catalog, chosen))
      return (
        <S.Note $tone="warn" role="status">
          <TriangleAlert size={14} />
          These meals go to your pack. They will not feed the country until you put them in the food store.
        </S.Note>
      );
    return (
      <S.Note>
        <Info color={palette.faint} size={14} />
        {renderPlace()}
        Each one arrives as it is finished and takes the place of its materials, so it always fits.
      </S.Note>
    );
  };

  const renderOption = (entry: string) => {
    const entryRecipe = state.catalog.recipes[entry];
    const locked = !facilityReady(tribe, entryRecipe.facility);
    // Until the player says where the materials come from, either place may supply them
    const stocked = (picked ? [picked] : PLACES).some(
      (place) => craftLimit(state, tribe, entry, place, queue).materials > 0,
    );
    const renderDetail = () => {
      if (locked) return `Needs ${label(entryRecipe.facility!).toLowerCase()}`;
      return stocked ? `${itemSpan(recipeSeconds(state.catalog, tribe, entry))} each` : 'No materials';
    };
    return (
      <S.Option $locked={locked} $off={locked || !stocked} key={entry}>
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

  // Where the work is done. At a building whose level sets its pace, as the furnace, it also says how fast that is.
  const renderPlace = () => {
    if (!recipe.facility) return '';
    const place = label(recipe.facility).toLowerCase();
    const level = paceLevel(state.catalog, tribe, recipe.facility);
    if (!state.catalog.faster_by_level?.includes(recipe.facility)) return `Worked at your country’s ${place}. `;
    if (level === 1) return `Worked at your country’s ${place}. Upgrading it makes this faster. `;
    const times = level === 2 ? 'twice' : `${count(level)} times`;
    return `Worked at your country’s level ${count(level)} ${place}, ${times} as fast as at level 1. `;
  };

  // The room where the goods go: now, and what the batch leaves there. Until an amount is chosen it says what each
  // one made does to the room, so the line is there from the start.
  const renderRoom = () => {
    const free = room.now ? `${count(room.now)} free now` : 'Full now';
    if (amount)
      return `${free} · ${count(room.then)} free when ${amount === 1 ? 'it is' : `all ${count(amount)} are`} made`;
    return room.each
      ? `${free} · each one made frees ${plural(room.each, 'space')}`
      : `${free} · each one takes the place of its materials`;
  };

  return (
    <S.Card ref={asked.card} style={{scrollMarginTop: 88}}>
      <S.Head>
        <S.Eyebrow>Recipes</S.Eyebrow>
        <h2>{facility ? `Made at the ${label(facility).toLowerCase()}` : 'Craft goods and food'}</h2>
        <S.Muted>
          {facility
            ? `Goods worked at your country’s ${label(facility).toLowerCase()}. Any number of citizens can work there at once.`
            : 'Turn raw resources into materials, tools and meals. What you make goes back to where its materials came from.'}
        </S.Muted>
      </S.Head>
      <ActionForm
        act={act}
        action="queue_job"
        disabled={!canPlay || busy}
        fixed={{kind: 'craft'}}
        onSuccess={() => setQuantity('')}
        resetOnSuccess={false}
        submit="Queue crafting"
        submitDisabled={blocked}
      >
        <S.Step aria-label="Recipe to craft" role="radiogroup">
          <S.StepLabel>What to craft</S.StepLabel>
          {groups.map(renderGroup)}
        </S.Step>
        <PlaceField
          label="Take materials from"
          name="source"
          notes={{
            personal: `Enough for ${count(craftLimit(state, tribe, chosen, 'personal', queue).materials)}`,
            tribe: `Enough for ${count(craftLimit(state, tribe, chosen, 'tribe', queue).materials)}`,
          }}
          onChange={setPicked}
          value={source}
        />
        <S.Step>
          <S.StepLabel>
            {amount > 1 ? `Uses for ${count(amount)}` : 'Uses for each one'}
            <span>{itemSpan(seconds)} each</span>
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
        <S.Step>
          <S.StepLabel>
            Where the goods go
            <span>where their materials came from</span>
          </S.StepLabel>
          <S.Route>
            <ItemIcon item={room.store} size={26} />
            <span>
              <b>Back to {storeName(room.store)}</b>
              <small>{renderRoom()}</small>
            </span>
          </S.Route>
        </S.Step>
        <S.Summary>
          <S.SummaryMain>
            <ItemIcon item={chosen} size={34} />
            <div>
              <strong>{amount ? `${count(amount)} ${name}` : label(chosen)}</strong>
              <small>
                {amount
                  ? `${span(seconds * amount)} of work · ready ${clock(queue.endsAt + seconds * amount * 1000, now)}`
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
