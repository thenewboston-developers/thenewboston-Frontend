import {ReactNode, useState} from 'react';
import {ArrowRight, Check, CircleCheck, Clock, Hammer, Info, Lock, Target, TriangleAlert, X} from 'lucide-react';

import {TribesAccount, TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {
  AccountField,
  ActionForm,
  count,
  duration,
  ITEM_NOTES,
  ItemKind,
  itemKind,
  label,
  memberName,
  ownedPlots,
  plotName,
  plural,
  time,
  tribeLabel,
  wholeNumber,
} from '../common';

import {Book} from './book';
import {spotsFor, suggestedSpot, TOOL_GOODS, tribesInRange, underway} from './rules';
import * as S from './Styles';

const CATEGORIES: [ItemKind, string][] = [
  ['material', 'Materials'],
  ['tool', 'Tools'],
  ['unit', 'Military'],
  ['defense', 'Defenses'],
  ['building', 'Buildings'],
];

interface Callout {
  action?: {run: () => void; text: string};
  text: string;
  title: string;
  tone: 'gold' | 'green' | 'neutral';
}

const a = (word: string) => `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`;
const list = (words: string[], joiner: string) =>
  words.length > 1 ? `${words.slice(0, -1).join(', ')} ${joiner} ${words[words.length - 1]}` : (words[0] ?? '');
const sentence = (text: string) => text.replace(/^./, (char) => char.toUpperCase());

// One recipe: what it is, what it takes, and the order form. It is mounted afresh for every recipe, so a quantity or
// a plot chosen for one recipe never carries over to the next.
const Order = ({
  act,
  busy,
  canPlay,
  go,
  now,
  onOpen,
  recipe,
  state,
  tribe,
}: TribesPanelProps & {onOpen: (item: string) => void; recipe: string}) => {
  const [extra, setExtra] = useState(false);
  const [plotId, setPlotId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState('');
  const [source, setSource] = useState<TribesAccount>('tribe');
  const {catalog} = state;
  const definition = catalog.recipes[recipe];
  const {facility} = definition;
  const kind = itemKind(catalog, recipe);
  const name = label(recipe).toLowerCase();
  const owned = ownedPlots(state, tribe);
  const pack = state.viewer?.inventory ?? {};
  const unit = catalog.units[recipe];
  const warehouse = tribe?.inventory ?? {};
  const building = kind === 'building';
  const goods = kind === 'material' || kind === 'tool';
  const tool = kind === 'tool';

  // A tool works for the whole tribe from the warehouse and one is as good as many, so the tribe needs it only once
  const bonus = `+5 ${TOOL_GOODS[recipe] ?? 'resources'} an hour`;
  const shared = tool && (warehouse[recipe] ?? 0) > 0;
  const coming = tool && !shared ? underway(state, tribe, recipe, 'tribe') : undefined;
  const carried = tool && (pack[recipe] ?? 0) > 0;
  const lacking = tool && !shared && !coming && !carried;
  const single = lacking && !extra;

  // A furnace or a workshop serves every member from any plot, so a second one has no use either
  const serving = building && !catalog.buildings[recipe].resource;
  const standing = serving ? owned.find((plot) => plot.buildings.includes(recipe)) : undefined;
  const rising = serving && !standing ? underway(state, tribe, recipe) : undefined;

  const amount = building || single ? 1 : Number(quantity) || 0;
  // Until a quantity is entered the recipe is shown for a single item
  const basis = Math.max(1, amount);
  const inputs = Object.entries(definition.inputs);
  const stock = source === 'tribe' ? warehouse : pack;
  const other = source === 'tribe' ? pack : warehouse;
  const missing = inputs
    .filter(([item, each]) => (stock[item] ?? 0) < each * basis)
    .map(([item, each]) => `${count(each * basis - (stock[item] ?? 0))} ${label(item).toLowerCase()}`);
  const otherCovers = inputs.every(([item, each]) => (other[item] ?? 0) >= each * basis);

  const spots = spotsFor(state, tribe, recipe);
  const {best, better} = suggestedSpot(spots);
  const spot = spots.find((entry) => entry.plot.id === plotId && !entry.blocked) ?? best;
  // The best plots lead and the ones that cannot be used close the list
  const ordered = [...spots].sort(
    (first, second) => Number(!!first.blocked) - Number(!!second.blocked) || second.score - first.score,
  );
  const workplace = facility ? owned.find((plot) => plot.buildings.includes(facility)) : undefined;
  // Goods are not tied to a plot, but every order names one: the plot of the facility, or the tribe's first plot
  const plot = goods ? (workplace ?? owned[0]) : spot?.plot;
  const targets = unit && plot ? tribesInRange(state, tribe, plot, unit.range) : [];

  const queueEnd = Math.max(
    now,
    ...state.jobs
      .filter((job) => job.user_id === state.viewer?.id && ['working', 'queued'].includes(job.status))
      .map((job) => new Date(job.end_at).getTime()),
  );
  const seconds = definition.seconds * amount;
  const finish = queueEnd + seconds * 1000;
  const maximum = Math.max(1, Math.floor(catalog.queue_seconds / definition.seconds));
  const terrains = building ? catalog.buildings[recipe].land.map((terrain) => label(terrain).toLowerCase()) : [];
  const world = {run: () => go?.('world'), text: 'Open the world map'};
  const worker = (userId: number) => (userId === state.viewer?.id ? 'You are' : `${memberName(state, userId)} is`);

  // Everything that stops this recipe from being ordered at all is said in words, with the way out where there is
  // one. Controls that cannot be used are left off the page instead of being shown greyed out.
  let blocker: Omit<Callout, 'tone'> | null = null;
  if (!tribe)
    blocker = {
      text: 'Only players in a tribe have a worker. The organizer assigns players to tribes.',
      title: 'You need a tribe to make this',
    };
  else if (!canPlay)
    blocker = {
      text: 'No new work can be queued once the final battle cutoff has passed.',
      title: 'Production has closed',
    };
  else if (facility && !workplace) {
    const site = underway(state, tribe, facility);
    blocker = site
      ? {
          text: `${worker(site.user_id)} building one, ready around ${time(site.end_at)}. ${sentence(a(name))} can be made as soon as it stands.`,
          title: `${sentence(a(label(facility).toLowerCase()))} is on its way`,
        }
      : {
          action: {run: () => onOpen(facility), text: `Show the ${label(facility).toLowerCase()} recipe`},
          text: `${sentence(a(name))} is made in ${a(label(facility).toLowerCase())}, and your tribe does not have one yet. One ${label(facility).toLowerCase()} serves every member, wherever it stands.`,
          title: `Build ${a(label(facility).toLowerCase())} first`,
        };
  } else if (!owned.length)
    blocker = {action: world, text: 'Work is queued on land your tribe owns.', title: 'Your tribe has no land yet'};
  else if (building && !spots.length)
    blocker = {
      action: world,
      text: `${sentence(a(name))} can only stand on ${list(terrains, 'or')}, and your tribe owns none. Buy that land first.`,
      title: `No ${list(terrains, 'or')} to build on`,
    };
  else if (building && !best)
    blocker = {
      action: world,
      text: `Every ${list(terrains, 'and')} plot your tribe owns already has ${a(name)} or one on the way. Buy more land to build another.`,
      title: 'Nowhere left to build this',
    };
  else if (!goods && !best)
    blocker = {
      text: `Each plot holds ${count(catalog.unit_capacity)} soldiers and defenses, and all of yours are full. Buy more land or sell units to make room.`,
      title: 'No room on your land',
    };

  let status: Callout | null = null;
  if (shared)
    status = {
      text: `It is in the warehouse, so every member gathers ${bonus}. More of them add nothing to that: make extra only to sell or give away.`,
      title: `Your tribe already has ${a(name)}`,
      tone: 'green',
    };
  else if (coming)
    status = {
      text: `${worker(coming.user_id)} making one, ready around ${time(coming.end_at)}. One is all your tribe needs.`,
      title: `${sentence(a(name))} is on its way to the warehouse`,
      tone: 'gold',
    };
  else if (carried)
    status = {
      action: canPlay
        ? {
            run: () => act('transfer_items', {destination: 'tribe', item: recipe, quantity: 1, source: 'personal'}),
            text: 'Move it to the warehouse',
          }
        : undefined,
      text: `Your ${name} is in your pack. In the warehouse it gives every member ${bonus}.`,
      title: 'Only you get the bonus right now',
      tone: 'gold',
    };
  else if (tool)
    status = {
      text: `In the warehouse it gives every member ${bonus}. In your pack it would help only you, and a second one adds nothing.`,
      title: `One ${name} is enough for the whole tribe`,
      tone: 'neutral',
    };
  else if (standing)
    status = {
      text: `It stands on ${plotName(standing)} and serves every member. A second one adds nothing.`,
      title: `Your tribe already has ${a(name)}`,
      tone: 'green',
    };
  else if (rising)
    status = {
      text: `${worker(rising.user_id)} building it, ready around ${time(rising.end_at)}. One serves every member, so a second adds nothing.`,
      title: `${sentence(a(name))} is already on its way`,
      tone: 'gold',
    };

  let place = {hint: '', title: ''};
  if (building) {
    const {resource} = catalog.buildings[recipe];
    const gathered = resource === 'mining' ? 'ore or coal' : label(resource ?? '').toLowerCase();
    place = {
      hint: resource
        ? `It adds +10 ${gathered} an hour to gathering on the plot it stands on, and only there.`
        : `Any plot will do: ${a(name)} serves the whole tribe wherever it stands.`,
      title: 'Build on',
    };
  } else if (unit)
    place = {
      hint: `It attacks from the plot it stands on and reaches ${plural(unit.range, 'plot')}, so station it where enemy land is in range. You can move it later in Military.`,
      title: 'Station at',
    };
  else if (!goods)
    place = {
      hint: `Defenses protect the whole tribe from any plot. The plot only gives up room: each holds ${count(catalog.unit_capacity)} soldiers and defenses, so keep space free where your weapons need to stand.`,
      title: 'Place on',
    };

  let warning: ReactNode = '';
  if (finish > now + catalog.queue_seconds * 1000)
    warning = `This would push your worker past ${Math.round(catalog.queue_seconds / 3600)} hours of queued work.`;
  else if (amount && finish > new Date(state.tournament.ends_at).getTime())
    warning = 'This would finish after the final battle.';
  else if (missing.length)
    warning = (
      <>
        {source === 'tribe' ? 'The warehouse' : 'Your pack'} is short {list(missing, 'and')}.
        {otherCovers && (
          <>
            {' '}
            {source === 'tribe' ? 'Your pack' : 'The warehouse'} has enough.{' '}
            <S.TextButton onClick={() => setSource(source === 'tribe' ? 'personal' : 'tribe')} type="button">
              Use {source === 'tribe' ? 'my pack' : 'the warehouse'}
            </S.TextButton>
          </>
        )}
      </>
    );

  let submit = building ? 'Queue construction' : 'Queue production';
  if (single) submit = `Make ${a(name)} for the tribe`;

  const renderCallout = ({action, text, title, tone}: Callout, locked = false) => {
    let icon = <Info size={18} />;
    if (locked) icon = <Lock size={18} />;
    else if (tone === 'green') icon = <CircleCheck size={18} />;
    return (
      <S.Callout $tone={tone}>
        {icon}
        <div>
          <strong>{title}</strong>
          <p>{text}</p>
          {action && (
            <S.Button
              $secondary={!locked}
              $size="small"
              $variant={locked ? 'accent' : undefined}
              disabled={busy}
              onClick={action.run}
              type="button"
            >
              {action.text} <ArrowRight size={14} />
            </S.Button>
          )}
        </div>
      </S.Callout>
    );
  };

  return (
    <S.Detail>
      <S.DetailHead>
        <span>
          <ItemIcon item={recipe} size={52} />
        </span>
        <div>
          <h3>{label(recipe)}</h3>
          <p>{ITEM_NOTES[recipe] ?? 'Made by your worker.'}</p>
        </div>
      </S.DetailHead>
      <S.Facts>
        <S.Badge $tone="neutral">
          <Clock size={12} /> {duration(definition.seconds)} {building ? 'to build' : 'each'}
        </S.Badge>
        {facility && (
          <S.Badge $tone={workplace ? 'green' : 'ember'}>
            {workplace ? <Check size={12} strokeWidth={3} /> : <X size={12} strokeWidth={3} />}
            {workplace ? `Made in your ${label(facility).toLowerCase()}` : `Needs ${a(label(facility).toLowerCase())}`}
          </S.Badge>
        )}
        {unit && (
          <S.Badge $tone="ember">
            {unit.damage} damage · range {unit.range}
          </S.Badge>
        )}
        {catalog.defenses[recipe] && <S.Badge $tone="sky">Absorbs {catalog.defenses[recipe]} damage</S.Badge>}
      </S.Facts>
      {tribe && status && renderCallout(status)}
      <S.FieldGroup as="div" style={{marginTop: 14}}>
        {basis > 1 ? `Ingredients for ${count(basis)}` : 'Ingredients'}
        <S.Ingredients>
          {inputs.map(([item, each]) => {
            const need = each * basis;
            // With no form to choose a store in, an ingredient is only missing when neither store can cover it
            const short = blocker ? Math.max(pack[item] ?? 0, warehouse[item] ?? 0) < need : (stock[item] ?? 0) < need;
            return (
              <S.Ingredient $short={short} key={item}>
                <ItemIcon item={item} size={26} />
                <span>
                  {count(need)} {label(item)}
                  {tribe && (
                    <small>
                      <S.Stock $used={!blocker && source === 'personal'}>Pack {count(pack[item])}</S.Stock>
                      {' · '}
                      <S.Stock $used={!blocker && source === 'tribe'}>Warehouse {count(warehouse[item])}</S.Stock>
                    </small>
                  )}
                </span>
              </S.Ingredient>
            );
          })}
        </S.Ingredients>
      </S.FieldGroup>
      {blocker && renderCallout({...blocker, tone: 'gold'}, true)}
      {!blocker && !standing && !rising && (
        <ActionForm
          act={act}
          action="queue"
          disabled={busy}
          fixed={{
            item: recipe,
            kind: building ? 'build' : 'craft',
            ...(building || single ? {quantity: 1} : {}),
            ...(single ? {destination: 'tribe'} : {}),
            ...(goods && plot ? {plot_id: plot.id} : {}),
          }}
          icon={<Hammer size={16} />}
          onSuccess={() => setQuantity('')}
          resetOnSuccess={false}
          submit={submit}
        >
          <S.InlineFields>
            {!building && !single && (
              <S.Field>
                {tool ? 'How many' : 'Quantity'}
                <input
                  inputMode="numeric"
                  max={maximum}
                  min={1}
                  name="quantity"
                  onChange={(event) => setQuantity(wholeNumber(event.target.value, maximum))}
                  required
                  step="1"
                  type="number"
                  value={quantity}
                />
              </S.Field>
            )}
            <AccountField label="Use materials from" mode="goods" name="source" onChange={setSource} value={source} />
            {goods && !single && <AccountField label="Deposit output into" mode="goods" name="destination" />}
          </S.InlineFields>
          {lacking && (
            <S.Option>
              <input checked={extra} onChange={(event) => setExtra(event.target.checked)} type="checkbox" />
              <span>
                Make more than one, to sell or give away
                <small>
                  {single
                    ? `As it is, this makes one ${name} and puts it in the warehouse for every member.`
                    : 'Put at least one in the warehouse so every member gets the bonus.'}
                </small>
              </span>
            </S.Option>
          )}
          {!goods && (
            <S.FieldGroup aria-label={place.title} role="radiogroup">
              {place.title}
              <S.Hint>{place.hint}</S.Hint>
              <S.Choices $min={210} style={{maxHeight: 276, overflowY: 'auto', padding: 3}}>
                {ordered.map((entry) => (
                  <S.Choice $block key={entry.plot.id}>
                    <input
                      checked={entry.plot.id === spot?.plot.id}
                      disabled={!!entry.blocked}
                      name="plot_id"
                      onChange={() => setPlotId(entry.plot.id)}
                      required
                      type="radio"
                      value={entry.plot.id}
                    />
                    <S.ChoiceBody>
                      <ItemIcon item={entry.plot.terrain} size={30} />
                      <span>
                        {plotName(entry.plot)}
                        {entry === best && better && !serving && <S.Tag>Suggested</S.Tag>}
                        <small>{entry.blocked ?? entry.note}</small>
                      </span>
                    </S.ChoiceBody>
                  </S.Choice>
                ))}
              </S.Choices>
            </S.FieldGroup>
          )}
          {unit && (
            <S.Field>
              <span>
                <Target size={12} style={{verticalAlign: '-1px'}} /> Initial secret target
              </span>
              <select key={plot?.id} name="target_id">
                <option value="">Unassigned · choose later</option>
                {targets.map((team) => (
                  <option key={team.id} value={team.id}>
                    {tribeLabel(team)}
                  </option>
                ))}
              </select>
            </S.Field>
          )}
          <S.Estimate $warning={!!warning}>
            {warning ? <TriangleAlert size={18} /> : <Clock size={18} />}
            <span>
              {warning ||
                (amount ? (
                  <>
                    Takes <strong>{duration(seconds)}</strong> of worker time. Done around{' '}
                    <strong>{time(new Date(finish).toISOString())}</strong>.
                  </>
                ) : (
                  'Enter a quantity to see how long it takes.'
                ))}
            </span>
          </S.Estimate>
        </ActionForm>
      )}
    </S.Detail>
  );
};

// The recipe book. Which page is open and which recipe was last looked at on each page are kept by the caller, so
// they outlive this section being taken off the page.
const Workshop = ({
  book,
  onBook,
  onOpen,
  ...props
}: TribesPanelProps & {book: Book; onBook: (book: Book) => void; onOpen: (item: string) => void}) => {
  const {state, tribe} = props;
  const {catalog} = state;
  const recipes = Object.keys(catalog.recipes);
  const pages = CATEGORIES.filter(([kind]) => recipes.some((item) => itemKind(catalog, item) === kind));
  const page = pages.find(([kind]) => kind === book.page)?.[0] ?? pages[0]?.[0];
  const options = recipes.filter((item) => itemKind(catalog, item) === page);
  // A page opens on the recipe last looked at there, or on its first recipe the first time
  const recipe = options.find((item) => item === book.items[page]) ?? options[0];
  const owned = ownedPlots(state, tribe);
  const locked = (item: string) => {
    const {facility} = catalog.recipes[item];
    return !!tribe && !!facility && !owned.some((plot) => plot.buildings.includes(facility));
  };

  return (
    <S.Card id="workshop">
      <S.Eyebrow>
        <Hammer size={14} /> The workshop
      </S.Eyebrow>
      <h2>Craft, build, and manufacture</h2>
      <S.Muted>Pick a recipe to see what it takes. Materials are set aside the moment you queue the work.</S.Muted>
      <S.Segmented aria-label="Recipe category" role="tablist">
        {pages.map(([kind, text]) => (
          <S.Segment key={kind}>
            <input
              checked={kind === page}
              name="recipe-category"
              onChange={() => onBook({...book, page: kind})}
              type="radio"
              value={kind}
            />
            <span>{text}</span>
          </S.Segment>
        ))}
      </S.Segmented>
      <S.Recipes>
        {options.map((item) => (
          <S.Recipe
            $selected={item === recipe}
            aria-pressed={item === recipe}
            key={item}
            onClick={() => onBook({items: {...book.items, [page]: item}, page})}
            type="button"
          >
            {locked(item) && (
              <S.RecipeLock title={`Needs ${a(label(catalog.recipes[item].facility ?? '').toLowerCase())}`}>
                <Lock size={11} strokeWidth={2.6} />
              </S.RecipeLock>
            )}
            <ItemIcon item={item} size={38} />
            {label(item)}
            <small>{duration(catalog.recipes[item].seconds)}</small>
          </S.Recipe>
        ))}
      </S.Recipes>
      {recipe && <Order {...props} key={recipe} onOpen={onOpen} recipe={recipe} />}
    </S.Card>
  );
};

export default Workshop;
