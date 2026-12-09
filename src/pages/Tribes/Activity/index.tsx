import {Fragment, useEffect, useMemo, useRef, useState} from 'react';
import {
  Anvil,
  ArrowDownToLine,
  ArrowLeftRight,
  CircleArrowUp,
  CircleX,
  Coins,
  Flag,
  Hammer,
  Handshake,
  ListPlus,
  LucideIcon,
  MessageSquare,
  Pickaxe,
  ScrollText,
  Star,
  Swords,
  Trash2,
  TriangleAlert,
  Users,
} from 'lucide-react';

import {getTribesActivity} from 'api/tribes';
import {TribesJob, TribesPanelProps, TribesState} from 'types/tribes';
import {isCancellationError} from 'utils/errors';

import ItemIcon, {ITEM_ICON_KEYS} from '../art/ItemIcon';
import {count, date, duration, label, time} from '../common';
import EmptyState from '../components/EmptyState';
import PlayerAvatar from '../components/PlayerAvatar';
import {useAlert} from '../notices';
import {jobFraction} from '../PlotMap/model';

import {Deed, describe, haul, parts, Topic, vocabulary} from './describe';
import * as S from './Styles';

const jobDoing = (job: TribesJob) => `${label(job.kind)} ${label(job.item).toLowerCase()}`;

const DAY = 86400000;
// The mark beside each entry, for what it did: its picture and what it is called for a screen reader
const DEEDS: Record<Deed, {icon: LucideIcon; name: string}> = {
  build: {icon: Hammer, name: 'Building'},
  cancel: {icon: CircleX, name: 'Stopped'},
  collect: {icon: ArrowDownToLine, name: 'Collected'},
  craft: {icon: Anvil, name: 'Crafted'},
  gather: {icon: Pickaxe, name: 'Gathered'},
  land: {icon: Flag, name: 'Land'},
  loss: {icon: TriangleAlert, name: 'Lost'},
  move: {icon: ArrowLeftRight, name: 'Moved'},
  news: {icon: Star, name: 'News'},
  pay: {icon: Coins, name: 'Paid'},
  people: {icon: Users, name: 'Citizens'},
  queue: {icon: ListPlus, name: 'Queued'},
  remove: {icon: Trash2, name: 'Removed'},
  talk: {icon: MessageSquare, name: 'Message'},
  trade: {icon: Handshake, name: 'Trade'},
  upgrade: {icon: CircleArrowUp, name: 'Upgrade'},
  weapon: {icon: Swords, name: 'Weapons'},
};
// The most goods a day's heading lists of what the country brought in
const HAUL_SHOWN = 6;
const TOPICS: [Topic, string][] = [
  ['work', 'Work'],
  ['stores', 'Goods & TNB'],
  ['market', 'Market'],
  ['land', 'Land & army'],
  ['tribe', 'Country'],
];

const midnight = (value: number | string) => new Date(value).setHours(0, 0, 0, 0);

// The heading over one day of the record
const dayName = (value: string, now: number) => {
  const days = Math.round((midnight(now) - midnight(value)) / DAY);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return new Date(value).toLocaleDateString([], {day: 'numeric', month: 'short', weekday: 'short'});
};

// What a teammate has in hand right now, from the tribe's own jobs
const occupation = (jobs: TribesJob[], userId: number, now: number) => {
  const open = jobs
    .filter((job) => job.user_id === userId && ['working', 'queued'].includes(job.status))
    .sort((a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime() || a.id - b.id);
  const current = open.find((job) => new Date(job.start_at).getTime() <= now && new Date(job.end_at).getTime() > now);
  const later = open.filter((job) => job !== current && new Date(job.end_at).getTime() > now);
  if (current) {
    const left = duration((new Date(current.end_at).getTime() - now) / 1000);
    return {
      busy: true,
      fraction: jobFraction(current, now),
      item: current.item,
      text: `${jobDoing(current)} · ${left} left${later.length ? ` · ${later.length} queued` : ''}`,
    };
  }
  if (later.length)
    return {
      busy: false,
      fraction: null,
      item: later[0].item,
      text: `Starts ${jobDoing(later[0]).toLowerCase()} at ${time(later[0].start_at)}`,
    };
  return {busy: false, fraction: null, item: null, text: 'Nothing queued'};
};

const Activity = ({now, state}: Pick<TribesPanelProps, 'now' | 'state'>) => {
  const [history, setHistory] = useState<{scope: string; rows: TribesState['activity']; before: number | null} | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  // The record can be narrowed to one teammate, to one sort of entry, or to both
  const [topic, setTopic] = useState<Topic | null>(null);
  const [who, setWho] = useState<number | null>(null);
  const activityStartId = state.activity_start_id ?? 0;
  const alert = useAlert();
  const controller = useRef<AbortController | null>(null);
  const scope = `${state.tournament.id}:${state.viewer?.id}:${state.viewer?.tribe_id}:${state.tournament.starts_at}:${activityStartId}`;
  const activeScope = useRef(scope);
  activeScope.current = scope;
  const older = history?.scope === scope ? history : null;
  const lines = useMemo(
    () =>
      // The entry for goods lost to a full store counts up, so the newest copy of an entry is the one to show
      Array.from(new Map([...(older?.rows ?? []), ...state.activity].map((entry) => [entry.id, entry])).values())
        .filter((entry) => entry.id >= activityStartId)
        .sort((a, b) => b.id - a.id)
        .map((entry) => ({entry, line: describe(entry)})),
    [activityStartId, older, state],
  );
  // Everything the record has a picture for, by the words entries use for it
  const words = useMemo(() => {
    const drawn = new Set(ITEM_ICON_KEYS);
    const {catalog} = state;
    const names = [
      ...catalog.items,
      ...Object.keys(catalog.buildings),
      ...Object.keys(catalog.units),
      ...Object.keys(catalog.defenses),
    ];
    return vocabulary(Array.from(new Set(names)).filter((item) => drawn.has(item)));
  }, [state]);
  const initialBefore = lines.length >= 200 ? lines[lines.length - 1].entry.id : null;
  const before = older ? older.before : initialBefore;
  const canLoad = before !== null && before > activityStartId;
  const members = state.tribes?.find((tribe) => tribe.id === state.viewer?.tribe_id)?.members ?? [];
  const playing = state.tournament.status === 'active';
  const shown = lines.filter(
    ({entry, line}) => (!topic || line.topic === topic) && (who === null || entry.user_id === who),
  );
  const topics = TOPICS.filter(([id]) => lines.some(({line}) => line.topic === id));

  useEffect(() => {
    controller.current?.abort();
    controller.current = null;
    setHistory(null);
    setLoading(false);
    setTopic(null);
    setWho(null);
    return () => {
      controller.current?.abort();
      controller.current = null;
    };
  }, [scope]);

  const handleLoad = async () => {
    if (controller.current || !canLoad) return;
    const request = new AbortController();
    controller.current = request;
    setLoading(true);
    try {
      const page = await getTribesActivity(state.tournament.id, before, request.signal);
      if (!request.signal.aborted && activeScope.current === scope)
        setHistory({
          scope,
          rows: [...lines.map(({entry}) => entry), ...page.results.filter((entry) => entry.id >= activityStartId)],
          before: page.next_before,
        });
    } catch (failure) {
      if (!isCancellationError(failure) && activeScope.current === scope)
        alert('Earlier activity could not be loaded. Please try again.');
    } finally {
      if (controller.current === request) {
        controller.current = null;
        setLoading(false);
      }
    }
  };

  // The heading over a day, with what the country brought in that day by gathering, crafting and collecting, as far as
  // the entries shown tell it
  const renderDay = (day: string) => {
    const goods = haul(
      shown.filter(({entry}) => dayName(entry.created_at, now) === day),
      words,
    );
    const rest = goods.length - HAUL_SHOWN;
    return (
      <S.Day>
        <span>{day}</span>
        {!!goods.length && (
          <S.Haul aria-label={`Brought in ${day.toLowerCase()}`}>
            <S.HaulLabel>Brought in</S.HaulLabel>
            {goods.slice(0, HAUL_SHOWN).map(({item, quantity}) => (
              <S.HaulGood key={item} title={`${count(quantity)} ${label(item).toLowerCase()}`}>
                <ItemIcon item={item} size={16} title={label(item)} />
                {count(quantity)}
              </S.HaulGood>
            ))}
            {rest > 0 && <S.HaulMore>+{rest} more</S.HaulMore>}
          </S.Haul>
        )}
      </S.Day>
    );
  };

  return (
    <S.Card id="activity">
      <S.Eyebrow>
        <ScrollText size={14} /> The record
      </S.Eyebrow>
      <h2>Country activity</h2>
      <S.Muted>
        {playing
          ? 'What each of you is doing now, and everything your country has made, moved, bought and sold.'
          : 'Everything your country has made, moved, bought and sold.'}
      </S.Muted>
      {members.length > 1 && (playing || !!lines.length) && (
        <>
          <S.TeamLabel id="activity-team">{playing ? 'Right now' : 'Your country'}</S.TeamLabel>
          <S.Team aria-labelledby="activity-team" role="group">
            {members.map((member) => {
              const doing = playing ? occupation(state.jobs, member.id, now) : null;
              const self = member.id === state.viewer?.id;
              return (
                <S.Mate
                  aria-pressed={who === member.id}
                  key={member.id}
                  onClick={() => setWho(who === member.id ? null : member.id)}
                  title={`Show only what ${self ? 'you' : member.username} did`}
                  type="button"
                >
                  <S.Who>
                    <PlayerAvatar avatar={member.avatar} name={member.username} size={34} />
                    {doing && <S.Status $busy={doing.busy} />}
                  </S.Who>
                  <S.MateText>
                    <strong>{self ? `${member.username} (you)` : member.username}</strong>
                    {doing && <small>{doing.text}</small>}
                    {doing?.fraction != null && (
                      <S.MateBar aria-hidden>
                        <span style={{width: `${Math.round(doing.fraction * 100)}%`}} />
                      </S.MateBar>
                    )}
                  </S.MateText>
                  {doing?.item && ITEM_ICON_KEYS.includes(doing.item) && (
                    <S.MateItem $idle={!doing.busy}>
                      <ItemIcon item={doing.item} size={26} />
                    </S.MateItem>
                  )}
                </S.Mate>
              );
            })}
          </S.Team>
        </>
      )}
      {!lines.length && (
        <EmptyState scene="scroll" title="Your country’s story starts here">
          Everything your country does is written into this record.
        </EmptyState>
      )}
      {topics.length > 1 && (
        <S.Filters aria-label="Show one sort of activity" role="group">
          <S.Filter aria-pressed={!topic} onClick={() => setTopic(null)} type="button">
            All
          </S.Filter>
          {topics.map(([id, name]) => (
            <S.Filter aria-pressed={topic === id} key={id} onClick={() => setTopic(id)} type="button">
              {name}
            </S.Filter>
          ))}
        </S.Filters>
      )}
      {!!lines.length && !shown.length && <S.Quiet>Nothing like that in the entries loaded so far.</S.Quiet>}
      {!!shown.length && (
        <S.Feed>
          {shown.map(({entry, line}, index) => {
            const day = dayName(entry.created_at, now);
            const first = index === 0 || day !== dayName(shown[index - 1].entry.created_at, now);
            const mark = DEEDS[line.deed];
            const Mark = mark.icon;
            return (
              <Fragment key={entry.id}>
                {first && renderDay(day)}
                <S.Entry>
                  <S.Who>
                    {entry.user_id ? (
                      <S.AvatarLink aria-hidden="true" tabIndex={-1} to={`/profile/${entry.user_id}`}>
                        <PlayerAvatar avatar={entry.avatar} name={entry.username} size={32} />
                      </S.AvatarLink>
                    ) : (
                      <S.Avatar $color="#9a6a17" $size={32} aria-hidden>
                        ★
                      </S.Avatar>
                    )}
                    {!!entry.user_id && (
                      <S.Deed $deed={line.deed} aria-label={mark.name} role="img" title={mark.name}>
                        <Mark aria-hidden size={10} strokeWidth={2.6} />
                      </S.Deed>
                    )}
                  </S.Who>
                  {/* What a player did follows their name. News nobody caused is a sentence of its own. */}
                  <p>
                    {!!entry.user_id && (
                      <>
                        <S.ProfileLink to={`/profile/${entry.user_id}`}>
                          <strong>{entry.username}</strong>
                        </S.ProfileLink>{' '}
                      </>
                    )}
                    {parts(line.text, words).map((part, at) =>
                      typeof part === 'string' ? (
                        <Fragment key={at}>{part}</Fragment>
                      ) : (
                        <S.Good key={at}>
                          <ItemIcon item={part.item} size={18} />
                          <strong>{part.words}</strong>
                        </S.Good>
                      ),
                    )}
                  </p>
                  <time dateTime={entry.created_at} title={date(entry.created_at)}>
                    {time(entry.created_at)}
                  </time>
                </S.Entry>
              </Fragment>
            );
          })}
        </S.Feed>
      )}
      {canLoad && (
        <S.Button $secondary $size="small" disabled={loading} onClick={handleLoad} style={{marginTop: 14}}>
          {loading ? 'Loading activity…' : 'Load earlier activity'}
        </S.Button>
      )}
    </S.Card>
  );
};

export default Activity;
