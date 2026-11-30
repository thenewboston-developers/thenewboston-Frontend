import {Check, Clock, Landmark, X} from 'lucide-react';

import {TribesInventory, TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, duration, label, memberName, ownedPlots, plotName, time} from '../common';

import Build from './Build';
import {buildOrder, facilityGains} from './opening';
import {facilityGoods, facilityNeeds, facilityOrder, facilitySite, facilityStatus, Structure} from './rules';
import * as S from './Styles';
import {a, list} from './words';

const lower = (item: string) => label(item).toLowerCase();

// The buildings a tribe has one of. They are shown before anything else in the section because they decide which
// recipes can be made at all, and each one is built from here, where it can be seen whether the tribe has it. One
// that is not built yet says what it would give the tribe and what it takes, without a form having to be opened.
const Facilities = ({
  onOpen,
  open,
  ...props
}: TribesPanelProps & {onOpen: (item: string | null) => void; open: string | null}) => {
  const {canPlay, go, state, tribe} = props;
  const {catalog} = state;
  const items = facilityOrder(catalog);
  if (!tribe || !items.length) return null;
  const facilities = items.map((item) => facilityStatus(state, tribe, item));
  const built = facilities.filter((facility) => facility.state === 'built').length;
  // A facility can be built while the tribe has none, production is open and the game has a recipe for it
  const buildable = (facility: Structure) => facility.state === 'none' && canPlay && !!catalog.recipes[facility.item];
  const chosen = facilities.find((facility) => facility.item === open && buildable(facility));
  const site = chosen ? facilitySite(state, tribe, chosen.item) : undefined;
  const owned = ownedPlots(state, tribe);
  const pack = state.viewer?.inventory ?? {};
  const warehouse = tribe.inventory ?? {};
  // The facility the tribe does well to build now, and whether it is the very first
  const steps = buildOrder(state, tribe);
  const next = steps.find((step) => step.stage === 'now' && items.includes(step.id))?.id;

  const renderCost = (item: string) => {
    const recipe = catalog.recipes[item];
    if (!recipe) return null;
    const inputs = Object.entries(recipe.inputs);
    const lack = (stock: TribesInventory) =>
      inputs.reduce((total, [input, need]) => total + Math.max(0, need - (stock[input] ?? 0)), 0);
    // One store pays for a building. The one that is nearer to having everything is the one spoken about.
    const fromPack = lack(pack) < lack(warehouse);
    const stock = fromPack ? pack : warehouse;
    const short = inputs.filter(([input, need]) => (stock[input] ?? 0) < need);
    // Where a missing raw material is gathered, for the ones that come from land
    const sources = short
      .map(([input]) => ({
        input,
        terrain: Object.keys(catalog.land).find((land) => catalog.land[land].resource === input),
      }))
      .filter((source): source is {input: string; terrain: string} => !!source.terrain);
    const landless = sources.some(({terrain}) => !owned.some((plot) => plot.terrain === terrain));
    return (
      <S.FacilityCost>
        <h4>What it costs</h4>
        <S.FacilityCostChips>
          {inputs.map(([input, need]) => (
            <S.FacilityCostChip $short={(stock[input] ?? 0) < need} key={input}>
              <ItemIcon item={input} size={20} />
              {count(need)} {lower(input)}
            </S.FacilityCostChip>
          ))}
          <S.FacilityCostChip>
            <Clock size={14} style={{marginLeft: 4}} />
            {duration(recipe.seconds)} of work
          </S.FacilityCostChip>
        </S.FacilityCostChips>
        {short.length ? (
          <p>
            {fromPack ? 'Your pack' : 'The warehouse'} is short{' '}
            {list(
              short.map(([input, need]) => `${count(need - (stock[input] ?? 0))} ${lower(input)}`),
              'and',
            )}
            .{' '}
            {!!sources.length && (
              <>
                {list(
                  sources.map(
                    ({input, terrain}, index) =>
                      `${index ? lower(input) : label(input)} ${index ? '' : 'comes '}from ${a(lower(terrain))}`,
                  ),
                  'and',
                )}
                .{' '}
              </>
            )}
            {landless ? (
              <>
                <S.TextButton onClick={() => go?.('world')} type="button">
                  Buy that land on the map
                </S.TextButton>{' '}
                and gather there, or{' '}
              </>
            ) : (
              'Gather more below, or '
            )}
            <S.TextButton onClick={() => go?.('market')} type="button">
              buy {short.length > 1 ? 'them' : 'it'} on the marketplace
            </S.TextButton>
            .
          </p>
        ) : (
          <p>{fromPack ? 'Your pack' : 'The warehouse'} has all of it. Ready to build.</p>
        )}
      </S.FacilityCost>
    );
  };

  const renderWhere = ({job, plot, state: stage}: Structure) => {
    if (stage === 'built' || !job) return plot ? `Stands on ${plotName(plot)}` : 'Built';
    const mine = job.user_id === state.viewer?.id;
    const who = mine ? 'You' : memberName(state, job.user_id);
    let doing = mine ? 'have it queued' : 'has it queued';
    if (job.status === 'working') doing = mine ? 'are building it' : 'is building it';
    return `${who} ${doing} · ready around ${time(job.end_at)}`;
  };

  return (
    <S.Card id="facilities">
      <S.PanelTitle>
        <div>
          <S.Eyebrow>
            <Landmark size={14} /> Shared by the whole tribe
          </S.Eyebrow>
          <h2>Tribe facilities</h2>
        </div>
        <S.Badge $tone={built === items.length ? 'green' : 'neutral'}>
          {built} of {items.length} built
        </S.Badge>
      </S.PanelTitle>
      <S.Muted>
        Your tribe needs only one of each. It serves every member, wherever it stands, and a second one would add
        nothing.
      </S.Muted>
      <S.Facilities>
        {facilities.map((facility) => {
          const {item, state: stage} = facility;
          const name = lower(item);
          const made = facilityGoods(catalog, item).map(lower);
          const gains = facilityGains(catalog, item);
          const opened = open === item && buildable(facility);
          // A facility whose recipes are made of another facility's goods is of little use before that one stands.
          // One that is already on its way needs no reminder.
          const waits = facilityNeeds(catalog, item).filter(
            (other) => facilities.find((entry) => entry.item === other)?.state === 'none',
          );
          const first = stage === 'none' && next === item;
          return (
            <S.Facility $first={first} $stage={stage} data-facility={item} key={item}>
              <S.FacilityArt $stage={stage}>
                <ItemIcon item={item} size={40} />
              </S.FacilityArt>
              <S.FacilityBody>
                <S.FacilityName>
                  <strong>{label(item)}</strong>
                  {stage === 'built' && (
                    <S.Badge $tone="green">
                      <Check size={11} strokeWidth={3} /> Built
                    </S.Badge>
                  )}
                  {stage === 'rising' && (
                    <S.Badge $tone="gold">
                      <Clock size={11} strokeWidth={2.6} /> On its way
                    </S.Badge>
                  )}
                  {stage === 'none' && (
                    <S.Badge $tone="neutral">
                      <X size={11} strokeWidth={3} /> Not built
                    </S.Badge>
                  )}
                  {first && (
                    <S.Badge $tone="gold">{item === items[0] ? 'Build this first' : 'Build this next'}</S.Badge>
                  )}
                </S.FacilityName>
                {stage === 'built' && !!made.length && <p>Every member can make: {list(made, 'and')}.</p>}
                {stage !== 'built' && !!gains.length && (
                  <S.FacilityGains aria-label={`What ${a(name)} gives your tribe`}>
                    {gains.map((gain) => (
                      <li key={gain}>
                        <Check size={13} strokeWidth={3} />
                        {gain}
                      </li>
                    ))}
                  </S.FacilityGains>
                )}
                {stage === 'none' && !!waits.length && (
                  <p>
                    What is made here is made of{' '}
                    {list(
                      waits.flatMap((other) => facilityGoods(catalog, other)).map((good) => `${lower(good)}s`),
                      'and',
                    )}{' '}
                    from {a(lower(waits[0]))}, so build the {lower(waits[0])} first.
                  </p>
                )}
                {buildable(facility) && renderCost(item)}
                {stage !== 'none' && <small>{renderWhere(facility)}</small>}
              </S.FacilityBody>
              {buildable(facility) && (
                <S.Button
                  $secondary={opened || !first}
                  $size="small"
                  aria-expanded={opened}
                  onClick={() => onOpen(opened ? null : item)}
                  type="button"
                >
                  {opened ? 'Close' : `Build ${a(name)}`}
                </S.Button>
              )}
            </S.Facility>
          );
        })}
      </S.Facilities>
      {chosen && site && (
        <S.BuildPanel key={chosen.item}>
          <h3>Build {a(lower(chosen.item))}</h3>
          <Build
            {...props}
            item={chosen.item}
            note={
              <>
                It will stand on {site.price === 0 ? 'your home plot' : plotName(site)}. Where it stands makes no
                difference: once it is up, every member can use it.
              </>
            }
            onDone={() => onOpen(null)}
            plot={site}
            submit={`Build the ${lower(chosen.item)}`}
          />
        </S.BuildPanel>
      )}
    </S.Card>
  );
};

export default Facilities;
