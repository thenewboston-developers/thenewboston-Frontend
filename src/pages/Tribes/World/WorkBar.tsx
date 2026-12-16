// What a player needs to know about work while they are on the map, between the world and the open plot: what they are
// doing and when it is done, and what the country has under construction. Each half opens the work panel over the map.
// The bar always has the same height, so work that starts or ends never moves the maps.

import {ChevronRight, Hammer, Timer} from 'lucide-react';

import {TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {duration, memberName, plural} from '../common';
import {clock, constructionJobs, jobIcon, jobTitle, KIND_WORDS, workQueue} from '../Workers/model';

import * as W from './Styles';
import {WorkTab} from './WorkPanel';

const WorkBar = ({now, onOpen, state}: {now: number; onOpen: (tab: WorkTab) => void; state: TribesState}) => {
  const {current, jobs, upcoming} = workQueue(state, now);
  const building = constructionJobs(state);
  const next = building[0];
  const first = current ?? upcoming[0];

  const renderQueue = () => {
    if (!first) return <small>Nothing queued. Gather, craft or build something.</small>;
    const end = Date.parse(first.end_at);
    return (
      <small>
        {KIND_WORDS[first.kind].doing} {jobTitle(state, first)} · {duration(Math.max(0, end - now) / 1000)} left, done{' '}
        {clock(end, now)}
      </small>
    );
  };

  return (
    <W.WorkBar aria-label="Work" role="group">
      <W.WorkButton onClick={() => onOpen('queue')} type="button">
        {first ? <ItemIcon item={jobIcon(state, first)} size={30} /> : <Timer aria-hidden size={20} />}
        <span>
          <strong>Your queue{jobs.length ? ` · ${plural(jobs.length, 'job')}` : ''}</strong>
          {renderQueue()}
        </span>
        <ChevronRight aria-hidden size={16} />
      </W.WorkButton>
      <W.WorkButton onClick={() => onOpen('construction')} type="button">
        {next ? <ItemIcon item={jobIcon(state, next)} size={30} /> : <Hammer aria-hidden size={20} />}
        <span>
          <strong>Under construction{building.length ? ` · ${building.length}` : ''}</strong>
          <small>
            {next
              ? `${jobTitle(state, next)} by ${
                  next.user_id === state.viewer?.id ? 'you' : memberName(state, next.user_id)
                }, done ${clock(Date.parse(next.end_at), now)}`
              : 'Nothing in your country right now.'}
          </small>
        </span>
        <ChevronRight aria-hidden size={16} />
      </W.WorkButton>
    </W.WorkBar>
  );
};

export default WorkBar;
