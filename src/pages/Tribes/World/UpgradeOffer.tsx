// What the next level of a building is worth and what it takes, on the building's card under the plot map. The offer
// leads with what the level brings, in numbers from now to then, beside a ladder of every level; the price and the
// button come under it. A store that is short says so with the ways to end it: the other store, if it holds enough,
// gathering or crafting what is missing, or the work queue when that is too full. An upgrade on its way shows what it
// will bring, and a building at the top level says so.

import {useId} from 'react';
import {ChevronsUp, CircleCheck, Clock, Crown, Hammer, TriangleAlert} from 'lucide-react';

import {Tribe, TribesAccount, TribesBuilding, TribesPanelProps, TribesPlot} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {AccountField, count, date, duration, label} from '../common';
import {UpgradeGains, UpgradeLadder} from '../components/Upgrade';
import * as U from '../components/Upgrade/Styles';
import {goodsName, pluralName} from '../Inventory/model';
import {workOn} from '../PlotMap/model';
import * as S from '../Styles';
import useBlockerTracking from '../useBlockerTracking';
import {itemSpan} from '../Workers/model';

import {listWords, schedule, workBlocker} from './Build';
import {fetchFor, gainText, upgradeCost, UpgradeGain, upgradePitch} from './upgradePitch';

const HELD: Record<TribesAccount, string> = {personal: 'in your pack', tribe: 'in the warehouse'};
const OTHER: Record<TribesAccount, TribesAccount> = {personal: 'tribe', tribe: 'personal'};
const PLACES: Record<TribesAccount, string> = {personal: 'your pack', tribe: 'the warehouse'};

const UpgradeOffer = ({
  act,
  building,
  busy,
  go,
  now,
  onChanged,
  onSource,
  plot,
  source,
  state,
  tribe,
}: Pick<TribesPanelProps, 'act' | 'busy' | 'go' | 'now' | 'state'> & {
  building: TribesBuilding;
  onChanged: () => void;
  onSource: (source: TribesAccount) => void;
  plot: TribesPlot;
  source: TribesAccount;
  tribe?: Tribe;
}) => {
  const headingId = useId();
  const noteId = useId();
  const {catalog} = state;
  const {level} = building;
  const max = catalog.max_building_level;
  const next = level + 1;
  const coming = building.status === 'upgrading';
  const top = !coming && level >= max;
  const pitch = upgradePitch(catalog, building, tribe);
  const {needs, seconds} = upgradeCost(catalog, building);
  const stockOf = (account: TribesAccount) => (account === 'personal' ? state.viewer?.inventory : tribe?.inventory);
  const stock = stockOf(source);
  const offered = !coming && !top;
  const blocker = offered ? workBlocker({needs, now, seconds, source, state, what: 'upgrade'}) : null;
  const {finish, problem} = schedule(state, now, seconds);
  // Ways out of a shortfall: the other store when it holds the whole price, or going to get what is missing
  const short = !!blocker && !problem;
  const covers =
    short && Object.entries(needs).every(([good, amount]) => (stockOf(OTHER[source])?.[good] ?? 0) >= amount);
  const fetch = short ? fetchFor(catalog, needs, stock) : null;
  const job = coming ? workOn(state.jobs, building.id) : undefined;
  const name = label(building.item).toLowerCase();
  let tone: U.OfferTone = pitch.headline ? 'offer' : 'plain';
  if (coming) tone = 'coming';
  else if (top) tone = 'top';
  const main = pitch.gains[0];
  // Times shrink as the level rises, so a ladder of times is a ladder of speeds
  const ladderWords =
    main?.kind === 'time'
      ? `Speed at each level: ${listWords(pitch.ladder.map((value) => `${count(value)}×`))}.`
      : main && `${main.label} at each level: ${listWords(pitch.ladder.map((value) => gainText(main, value)))}.`;
  const ladderLabel = `Level ${level} of ${max}.${ladderWords ? ` ${ladderWords}` : ''}`;

  const queueObservable = problem === 'queue' || finish - now <= catalog.queue_seconds * 1000;
  const remedy = useBlockerTracking({
    action: 'queue_job',
    conditions: {
      ...(queueObservable ? {queue_full: problem === 'queue'} : {}),
      ...(!problem ? {insufficient_materials: short} : {}),
    },
    screen: 'world',
    scope: `${state.viewer?.id}:${building.id}`,
    tournamentId: state.tournament.id,
    visible: offered,
    workKind: 'upgrade',
  });

  const handleSource = (nextSource: TribesAccount) => {
    remedy('insufficient_materials', 'switch_material_source');
    onSource(nextSource);
  };

  const handleFetch = () => {
    if (fetch) {
      remedy('insufficient_materials', fetch.how === 'gather' ? 'gather_materials' : 'craft_materials');
      go?.(`work?${fetch.how}=${fetch.good}`);
    }
  };

  const handleUpgrade = async () => {
    if (await act('queue_job', {building_id: building.id, kind: 'upgrade', plot_id: plot.id, source})) onChanged();
  };

  const renderEyebrow = () => {
    if (top)
      return (
        <>
          <U.OfferBadge $tone={tone}>
            <Crown aria-hidden size={13} />
          </U.OfferBadge>
          Top level
        </>
      );
    return (
      <>
        <U.OfferBadge $tone={tone}>
          {coming ? <Hammer aria-hidden size={12} /> : <ChevronsUp aria-hidden size={14} />}
        </U.OfferBadge>
        {coming ? 'Upgrading' : 'Upgrade'} to level {count(next)}
        {offered && pitch.fill !== null && pitch.fill >= 0.5 && (
          <U.Pressure $high={pitch.fill >= 0.8}>{Math.round(pitch.fill * 100)}% full</U.Pressure>
        )}
      </>
    );
  };

  const renderHeadline = () => {
    if (top) return 'Fully upgraded';
    return pitch.headline ?? `Level ${count(next)} of ${count(max)}`;
  };

  const renderLead = () => {
    if (top) {
      if (pitch.pace) return `${pitch.pace.verb} ${count(max)} times as fast as it did at level 1.`;
      if (main?.kind === 'rate') return `Makes ${count(max)} times what it made at level 1.`;
      if (main) return `Level ${count(max)} of ${count(max)}, with room for ${gainText(main, main.now)}.`;
      return `Level ${count(max)} of ${count(max)}, as high as a building goes.`;
    }
    if (coming) {
      if (!job) return 'Under way.';
      if (job.status === 'queued') return 'Waiting in the work queue. Here is what it brings once it is done.';
      return `Ready in ${duration(Math.max(0, Date.parse(job.end_at) - now) / 1000)}. Here is what it brings.`;
    }
    if (!pitch.headline) return `A higher level does not change what the ${name} makes.`;
    // A workshop's work is said by what its tools and weapons take now and at the next level
    if (main?.kind === 'time') {
      const [first, second] = pitch.gains;
      const named = (gain: UpgradeGain) => {
        const thing = gain.label.toLowerCase();
        return `${/^[aeiou]/.test(thing) ? 'an' : 'a'} ${thing}`;
      };
      const times = (gain: UpgradeGain) => `${gainText(gain, gain.next)} instead of ${gainText(gain, gain.now)}`;
      const more = second ? `, and ${named(second)} ${times(second)}` : '';
      return `${named(first).replace(/^./, (char) => char.toUpperCase())} takes ${times(first)}${more}.`;
    }
    // Work at the building goes faster for every citizen there, so the time one item takes says it best
    if (pitch.pace) {
      const {item, next: then, now: before} = pitch.pace;
      return `Each ${goodsName(item)} takes ${itemSpan(then)} of work instead of ${itemSpan(before)}, for every citizen working here.`;
    }
    // What a level makes is clearer by the day than by the hour
    if (main?.kind === 'rate') {
      const resource = catalog.buildings[building.item]?.resource ?? '';
      const more = Math.round((main.next - main.now) * 24);
      return `About ${count(more)} more ${more === 1 ? goodsName(resource) : pluralName(catalog, resource)} every day.`;
    }
    // A store that is filling up needs the room most
    const free = pitch.gains[1];
    if (pitch.fill !== null && pitch.fill >= 0.8 && free)
      return `Only ${gainText(free, free.now)} of its ${gainText(main, main.now)} spaces are free.`;
    const left = max - level;
    return `Level ${count(level)} of ${count(max)} now, with ${left === 1 ? 'one upgrade' : `${count(left)} upgrades`} left.`;
  };

  // One line that stays in place: why the upgrade cannot be queued, with the ways out, or when it would be done
  const renderNote = () => (
    <U.Note $problem={!!blocker}>
      {blocker ? <TriangleAlert aria-hidden size={15} /> : <CircleCheck aria-hidden size={15} />}
      <span aria-live="polite" id={noteId}>
        {blocker ??
          `Joins your work queue${Number.isFinite(finish) ? `, done around ${date(new Date(finish).toISOString())}` : ''}.`}
      </span>
      {blocker && (covers || (fetch && go) || (problem === 'queue' && go)) && (
        <U.NoteActions>
          {covers && (
            <S.Button $secondary $size="small" onClick={() => handleSource(OTHER[source])} type="button">
              Use {PLACES[OTHER[source]]}
            </S.Button>
          )}
          {fetch && go && (
            <S.Button $secondary $size="small" onClick={handleFetch} type="button">
              {fetch.how === 'gather' ? 'Gather' : 'Craft'} {pluralName(catalog, fetch.good)}
            </S.Button>
          )}
          {problem === 'queue' && go && (
            <S.Button
              $secondary
              $size="small"
              onClick={() => {
                remedy('queue_full', 'open_queue');
                go('work');
              }}
              type="button"
            >
              View your queue
            </S.Button>
          )}
        </U.NoteActions>
      )}
    </U.Note>
  );

  return (
    <U.Offer $tone={tone} aria-labelledby={headingId}>
      <U.OfferHead>
        <U.OfferTitle>
          <U.OfferEyebrow $tone={tone}>{renderEyebrow()}</U.OfferEyebrow>
          <U.OfferHeadline id={headingId}>{renderHeadline()}</U.OfferHeadline>
          <U.OfferLead>{renderLead()}</U.OfferLead>
        </U.OfferTitle>
        <UpgradeLadder label={ladderLabel} level={level} max={max} values={pitch.ladder} />
      </U.OfferHead>
      {!top && pitch.gains.length > 0 && <UpgradeGains gains={pitch.gains} />}
      {offered && (
        <>
          <U.Pay>
            <U.Costs aria-label="What the upgrade costs" role="group">
              <U.CostsLabel>Costs</U.CostsLabel>
              {Object.entries(needs).map(([good, amount]) => {
                const have = stock?.[good] ?? 0;
                return (
                  <U.Chip $short={have < amount} key={good}>
                    <ItemIcon item={good} size={18} />
                    {goodsName(good, amount)}
                    <small>
                      {count(have)} {HELD[source]}
                    </small>
                  </U.Chip>
                );
              })}
              <U.Chip>
                <Clock aria-hidden size={14} />
                {duration(seconds)} of work
              </U.Chip>
            </U.Costs>
            <U.PaySource>
              <AccountField
                label="Pay with materials from"
                mode="goods"
                name={`upgrade-source-${building.id}`}
                onChange={handleSource}
                value={source}
              />
            </U.PaySource>
          </U.Pay>
          <U.OfferFoot>
            <S.Button
              $secondary={tone === 'plain'}
              $variant={tone === 'plain' ? undefined : 'accent'}
              aria-describedby={noteId}
              disabled={busy || !!blocker}
              onClick={handleUpgrade}
              type="button"
            >
              <ChevronsUp aria-hidden size={16} />
              Upgrade to level {count(next)}
            </S.Button>
            {renderNote()}
          </U.OfferFoot>
        </>
      )}
    </U.Offer>
  );
};

export default UpgradeOffer;
