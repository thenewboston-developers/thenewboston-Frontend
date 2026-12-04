// Making a weapon. Any citizen can queue one. The form shows what the chosen weapon uses against what each store
// holds, whether its facility stands and when it would be made, so nothing has to be sent to find out what is
// missing. Beside it are the weapons the country is already making, where a weapon just queued shows up.

import {ReactNode, useId, useState} from 'react';
import {Info, Lock, TriangleAlert} from 'lucide-react';

import {TribesAccount, TribesJob, TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {ACCOUNTS, ActionForm, count, label, memberName, ownedPlots, plural} from '../common';
import {footprintText} from '../PlotMap/model';
import {palette} from '../theme';
import {clock, facilityReady, span} from '../Workers/model';
import PlaceField from '../Workers/PlaceField';
import * as S from '../Workers/Styles';

import {closedReason, enoughFor, suits, weaponPlan, weaponsUnderWay} from './model';
import * as M from './Styles';

// How long a weapon that was just queued stays marked as new
const FRESH = 60000;
// The most weapons under way that are listed before the rest are counted
const LISTED = 6;
const PLACES: Record<TribesAccount, string> = {personal: 'your pack', tribe: 'country storage'};

const sentence = (text: string) => text.replace(/^./, (char) => char.toUpperCase());

const Manufacture = ({act, busy, canPlay, go, now, state, tribe}: TribesPanelProps) => {
  const [item, setItem] = useState<string | null>(null);
  // The weapon queued a moment ago: the newest job when it was sent, so the one that came after it can be found
  const [receipt, setReceipt] = useState<{after: number; at: number} | null>(null);
  const [source, setSource] = useState<TribesAccount>('tribe');
  const {catalog} = state;
  const headingId = useId();
  const weapons = Object.keys(catalog.units);
  const chosen = item && catalog.units[item] ? item : weapons[0];
  const closed = closedReason(state, tribe, canPlay, now);
  // "2 × 2 tiles", kept on one line
  const footprint = footprintText(catalog.units[chosen]?.size ?? 1).replace(/ /g, '\u00a0');
  const leader = tribe?.leader_id === state.viewer?.id;
  const making = weaponsUnderWay(state, tribe);
  const mine = making.filter((job) => job.user_id === state.viewer?.id);
  const fresh =
    receipt && now - receipt.at < FRESH ? mine.filter((job) => job.id > receipt.after).map((job) => job.id) : [];
  const plan = weaponPlan(state, tribe, chosen, source, now);
  const sourceName = ACCOUNTS.goods[source].text.toLowerCase();
  const weapon = catalog.units[chosen];

  if (!weapon) return null;

  const handleSuccess = () => setReceipt({after: Math.max(0, ...state.jobs.map((job) => job.id)), at: now});

  const renderFix = (text: string, onClick: () => void) => (
    <S.Button $secondary $size="small" onClick={onClick} type="button">
      {text}
    </S.Button>
  );

  // What stands in the way of the chosen weapon, and the one step that clears it
  const renderNote = (): {action?: ReactNode; icon: ReactNode; text: string; tone: S.NoteTone} => {
    const {blocker} = plan;
    const alert = <TriangleAlert size={14} />;
    if (closed) return {icon: <Info color={palette.faint} size={14} />, text: closed, tone: 'plain'};
    if (blocker?.kind === 'facility') {
      const facility = label(blocker.facility).toLowerCase();
      if (blocker.readyAt !== null)
        return {
          icon: <Lock size={14} />,
          text: `Your country’s ${facility} is still being built. Ready ${clock(blocker.readyAt, now)}.`,
          tone: 'alert',
        };
      return {
        action: renderFix('Open world map', () => go?.('world')),
        icon: <Lock size={14} />,
        text: `Needs a finished ${facility}, and your country has none. Build one on the world map.`,
        tone: 'alert',
      };
    }
    if (blocker?.kind === 'materials') {
      const names = blocker.short.map((entry) => label(entry).toLowerCase()).join(' or ');
      const other = PLACES[blocker.other];
      if (blocker.fix === 'switch')
        return {
          action: renderFix(`Use ${ACCOUNTS.goods[blocker.other].text.toLowerCase()}`, () => setSource(blocker.other)),
          icon: alert,
          text: `Not enough ${names} in ${PLACES[source]}. ${sentence(other)} has enough.`,
          tone: 'alert',
        };
      if (blocker.fix === 'combine')
        return {
          action: renderFix('Open inventory', () => go?.('inventory')),
          icon: alert,
          text: `Not enough ${names} in ${PLACES[source]} alone. Together with ${other} there is enough: move it into one place first.`,
          tone: 'alert',
        };
      return {
        action: renderFix('Open production', () => go?.('production')),
        icon: alert,
        text: `Not enough ${names} in ${PLACES[source]}, and ${other} cannot cover it. Gather, craft or buy more first.`,
        tone: 'alert',
      };
    }
    if (blocker?.kind === 'queue') {
      if (blocker.reason === 'ends')
        return {icon: alert, text: 'The tournament ends before this could be finished.', tone: 'alert'};
      return {
        action: renderFix('View your queue', () => go?.('production')),
        icon: alert,
        text: `Your work queue has no room for another ${span(plan.seconds)}. It is booked until ${clock(
          plan.bookedUntil,
          now,
        )}.`,
        tone: 'alert',
      };
    }
    // Nothing stops it from being made, but it would have nowhere to stand
    if (!ownedPlots(state, tribe).some((plot) => suits(plot, chosen))) {
      const ground = weapon.sea ? 'sea' : 'land';
      return {
        icon: alert,
        text: `Your country holds no ${ground} plot, so it would wait in the armory until one is claimed.`,
        tone: 'warn',
      };
    }
    return {
      icon: <Info color={palette.faint} size={14} />,
      text: `Waits in the country armory until ${leader ? 'you place it' : 'the leader places it'}.`,
      tone: 'plain',
    };
  };

  const renderOption = (entry: string) => {
    const recipe = catalog.recipes[entry];
    const locked = !facilityReady(state, tribe, recipe?.facility ?? null);
    // Either store will do, since the form offers to switch to the one that has the materials
    const makes = Math.max(enoughFor(state, tribe, entry, 'personal'), enoughFor(state, tribe, entry, 'tribe'));
    const renderDetail = () => {
      if (locked) return `Needs ${label(recipe!.facility!).toLowerCase()}`;
      return makes > 0 ? span(recipe?.seconds ?? 0) : 'No materials';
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

  const renderTiming = () => {
    const work = `${span(plan.seconds)} of work`;
    if (closed || plan.blocker?.kind === 'facility' || plan.blocker?.kind === 'queue') return work;
    const starts = plan.startsAt <= now ? 'starts now' : `starts ${clock(plan.startsAt, now)}, after your other work`;
    return `${work} · ${starts} · ready ${clock(plan.readyAt, now)}`;
  };

  const renderUnderWay = (job: TribesJob) => {
    const own = job.user_id === state.viewer?.id;
    const started = Date.parse(job.start_at) <= now;
    return (
      <S.Next key={job.id}>
        <S.NextBody>
          <ItemIcon item={job.item} size={30} />
          <div>
            <strong>
              {label(job.item)}
              {fresh.includes(job.id) && <M.MakingNew>Just queued</M.MakingNew>}
            </strong>
            <small>
              {own ? 'You' : memberName(state, job.user_id)} ·{' '}
              {started ? 'being made now' : `starts ${clock(Date.parse(job.start_at), now)}`} · ready{' '}
              {clock(Date.parse(job.end_at), now)}
            </small>
          </div>
        </S.NextBody>
      </S.Next>
    );
  };

  const note = renderNote();

  return (
    <S.Card>
      <M.Workshop>
        <div>
          <S.Head>
            <h2>Manufacture a weapon</h2>
            <S.Muted>
              A weapon takes materials and a place in your own work queue. Pick one to see what it needs and when it
              would be ready.
            </S.Muted>
          </S.Head>
          <ActionForm
            act={act}
            action="queue_job"
            disabled={!canPlay || busy}
            fixed={{item: chosen, kind: 'craft', quantity: 1}}
            onSuccess={handleSuccess}
            resetOnSuccess={false}
            submit="Queue weapon"
            submitDisabled={!!plan.blocker}
          >
            <S.Step aria-label="Weapon to make" role="radiogroup">
              <S.StepLabel>Weapon</S.StepLabel>
              <S.Options>{weapons.map(renderOption)}</S.Options>
            </S.Step>
            <PlaceField
              label="Take materials from"
              name="source"
              notes={{
                personal: enoughFor(state, tribe, chosen, 'personal')
                  ? `Enough for ${count(enoughFor(state, tribe, chosen, 'personal'))}`
                  : 'Not enough',
                tribe: enoughFor(state, tribe, chosen, 'tribe')
                  ? `Enough for ${count(enoughFor(state, tribe, chosen, 'tribe'))}`
                  : 'Not enough',
              }}
              onChange={setSource}
              value={source}
            />
            <S.Step>
              <S.StepLabel>
                Uses
                <span>{span(plan.seconds)} to make</span>
              </S.StepLabel>
              <S.Ingredients>
                {plan.parts.map((entry) => (
                  <S.Ingredient $short={entry.short} key={entry.item}>
                    <ItemIcon item={entry.item} size={28} />
                    <div>
                      <strong>{label(entry.item)}</strong>
                      <small>
                        {count(entry.have)} in {sourceName}
                        {entry.short ? ` · ${count(entry.need - entry.have)} short` : ''}
                      </small>
                    </div>
                    <span>{count(entry.need)}</span>
                  </S.Ingredient>
                ))}
              </S.Ingredients>
            </S.Step>
            <S.Summary>
              <S.SummaryMain>
                <ItemIcon item={chosen} size={34} />
                <div>
                  <strong>{label(chosen)}</strong>
                  <small>
                    {count(weapon.damage)} damage · reaches {plural(weapon.range, 'plot')} · stands on {footprint} of{' '}
                    {weapon.sea ? 'sea' : 'land'}
                  </small>
                  <small>{renderTiming()}</small>
                </div>
              </S.SummaryMain>
              <M.PlanNote>
                <S.Note $tone={note.tone} role="status">
                  {note.icon}
                  {note.text}
                </S.Note>
                {note.action}
              </M.PlanNote>
            </S.Summary>
          </ActionForm>
        </div>
        <M.Making aria-labelledby={headingId}>
          <h3 id={headingId}>Being made</h3>
          {making.length ? (
            <>
              <S.Hint>
                {plural(making.length, 'weapon')} for your country
                {mine.length ? `, ${count(mine.length)} of them yours` : ''}. Each moves to the armory when it is
                finished.
              </S.Hint>
              <S.NextList>{making.slice(0, LISTED).map(renderUnderWay)}</S.NextList>
              {making.length > LISTED && <S.Hint>And {count(making.length - LISTED)} more.</S.Hint>}
            </>
          ) : (
            <S.Hint>
              No weapons are being made. One you queue shows up here until it is finished and moves to the armory.
            </S.Hint>
          )}
          {mine.length > 0 && (
            <S.Button $secondary $size="small" onClick={() => go?.('production')} type="button">
              View your queue
            </S.Button>
          )}
        </M.Making>
      </M.Workshop>
    </S.Card>
  );
};

export default Manufacture;
