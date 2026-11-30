import {Users} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import ItemIcon from '../../art/ItemIcon';
import {count, plural} from '../../common';
import PlayerAvatar from '../../components/PlayerAvatar';

import {jobTitle, outcome} from './schedule';
import * as S from './Styles';

// Include the date so a queue crossing midnight is unambiguous, in the reader's local time.
export const queueTime = (value: string) =>
  new Date(value).toLocaleString([], {day: 'numeric', hour: 'numeric', minute: '2-digit', month: 'short'});

const TeammateQueues = ({state, tribe}: Pick<TribesPanelProps, 'state' | 'tribe'>) => {
  if (!tribe || state.viewer?.tribe_id !== tribe.id) return null;
  const teammates = tribe.members.filter((member) => member.id !== state.viewer?.id);
  if (!teammates.length) return null;
  return (
    <S.Card aria-label="Teammate production queues">
      <S.Eyebrow>
        <Users size={14} /> Plan together
      </S.Eyebrow>
      <h2>Your teammates’ work</h2>
      <S.Muted>
        Everyone’s current job and full queue are shared automatically with your tribe. Times are local.
      </S.Muted>
      {teammates.map((member) => {
        const jobs = state.jobs
          .filter(
            (job) =>
              job.user_id === member.id && job.tribe_id === tribe.id && ['working', 'queued'].includes(job.status),
          )
          .sort((first, second) => Date.parse(first.start_at) - Date.parse(second.start_at) || first.id - second.id);
        return (
          <section aria-label={`${member.username}’s production queue`} key={member.id}>
            <S.PanelTitle style={{marginTop: 20}}>
              <S.Me>
                <PlayerAvatar avatar={member.avatar} name={member.username} size={32} />
                <strong>{member.username}</strong>
              </S.Me>
              <S.Badge $tone={jobs.length ? 'gold' : 'green'}>
                {jobs.length ? plural(jobs.length, 'job') : 'Free'}
              </S.Badge>
            </S.PanelTitle>
            {!jobs.length && <S.Hint>No work queued.</S.Hint>}
            <S.Waiting $dragging={false}>
              {jobs.map((job, index) => (
                <S.Entry $lifted={false} $sliding={false} key={job.id}>
                  <S.EntryMain>
                    <S.JobIcon $working={job.status === 'working'}>
                      <ItemIcon item={job.kind === 'settle' ? 'plains' : job.item} size={28} />
                    </S.JobIcon>
                    <div>
                      <strong>
                        {index + 1}. {jobTitle(job)}
                      </strong>
                      <small>
                        {job.status === 'working' ? 'Working now' : `Starts ${queueTime(job.start_at)}`} · Estimated
                        finish {queueTime(job.end_at)}
                      </small>
                      <small>
                        {count(job.completed)} / {count(job.quantity)} completed ·{' '}
                        {outcome(job, state, false).replace('your pack', `${member.username}’s pack`)}
                      </small>
                    </div>
                  </S.EntryMain>
                </S.Entry>
              ))}
            </S.Waiting>
          </section>
        );
      })}
    </S.Card>
  );
};

export default TeammateQueues;
