import {Hammer, MapPin} from 'lucide-react';

import {TribesJob, TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {duration, memberAvatar, memberName} from '../common';
import EmptyState from '../components/EmptyState';
import PlayerAvatar from '../components/PlayerAvatar';
import {placeName} from '../places';

import {constructionJobs, dueText, isWaiting, jobIcon, jobPlot, jobProgress, jobTitle, KIND_WORDS} from './model';
import * as S from './Styles';

// Everything the country is building, upgrading, mending or claiming, whoever queued it, the next to finish first. Each
// one says whose work it is and when it is due, and opens its place on the map, so citizens can plan around each other.
const Construction = ({go, now, state}: Pick<TribesPanelProps, 'go' | 'now' | 'state'>) => {
  const jobs = constructionJobs(state);

  const handleOpen = (job: TribesJob) =>
    go?.(`world?plot=${job.plot_id}${job.building_id === undefined ? '' : `&target=${job.building_id}`}`);

  const renderJob = (job: TribesJob) => {
    const plot = jobPlot(state, job);
    const waiting = isWaiting(job, now);
    const progress = jobProgress(job, now);
    const name = memberName(state, job.user_id);
    const mine = job.user_id === state.viewer?.id;
    const title = jobTitle(state, job);
    return (
      <S.Site key={job.id}>
        <ItemIcon item={jobIcon(state, job)} size={34} />
        <S.SiteBody>
          <strong>
            {title}
            <S.KindTag $kind={job.kind}>{waiting ? KIND_WORDS[job.kind].todo : KIND_WORDS[job.kind].doing}</S.KindTag>
          </strong>
          <S.SiteWho>
            <PlayerAvatar avatar={memberAvatar(state, job.user_id)} name={name} size={20} />
            <span>
              Queued by <b>{mine ? 'you' : name}</b>
              {plot && job.kind !== 'settle' ? ` · ${placeName(state, plot)}` : ''}
            </span>
          </S.SiteWho>
          <small>
            {dueText(job, now).replace(/^./, (char) => char.toUpperCase())} ·{' '}
            {duration(Math.max(0, Date.parse(job.end_at) - now) / 1000)} from now
          </small>
          <S.SiteTrack aria-hidden>
            <i style={{background: S.KIND_COLORS[job.kind].fill, width: `${waiting ? 0 : progress * 100}%`}} />
          </S.SiteTrack>
        </S.SiteBody>
        {go && job.plot_id !== null && (
          <S.Button
            $secondary
            $size="small"
            aria-label={`Show ${title} on the map`}
            onClick={() => handleOpen(job)}
            type="button"
          >
            <MapPin aria-hidden size={14} /> Show
          </S.Button>
        )}
      </S.Site>
    );
  };

  return (
    <S.Card>
      <S.Head>
        <S.Eyebrow>
          <Hammer size={14} /> Your country
        </S.Eyebrow>
        <h2>Under construction</h2>
        <S.Muted>What every citizen is building, upgrading, repairing or claiming, the next to finish first.</S.Muted>
      </S.Head>
      {jobs.length ? (
        <S.Sites aria-label="Under construction">{jobs.map(renderJob)}</S.Sites>
      ) : (
        <EmptyState scene="camp" title="Nothing under construction">
          When a citizen builds, upgrades or claims something, it shows here with their name and when it will be done.
        </EmptyState>
      )}
    </S.Card>
  );
};

export default Construction;
