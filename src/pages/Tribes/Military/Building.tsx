// The country's weapons and defenses that are still being built: who builds each, where it will stand and when it is
// done. The card is always on the page, so a build that starts or ends adds or takes a row and moves nothing else.

import {Tribe, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {label, memberName} from '../common';
import {placeName} from '../places';
import * as S from '../Styles';
import {clock} from '../Workers/model';

import {sitesUnderWay} from './model';

const Building = ({now, state, tribe}: {now: number; state: TribesState; tribe: Tribe}) => {
  const jobs = sitesUnderWay(state, tribe);

  return (
    <S.Card>
      <h2>Being built</h2>
      {jobs.length ? (
        jobs.map((job) => {
          const plot = state.plots.find((entry) => entry.id === job.plot_id);
          const builder = job.user_id === state.viewer?.id ? 'You' : memberName(state, job.user_id);
          return (
            <S.Row data-site={job.id} key={job.id}>
              <S.RowMain>
                <ItemIcon item={job.item} size={26} />
                <div>
                  <strong>{label(job.item)}</strong>
                  <small>
                    {builder} · {plot ? placeName(state, plot) : 'One of your plots'}
                    {job.status === 'queued' && ' · waits its turn'}
                  </small>
                </div>
              </S.RowMain>
              <S.Badge $tone="neutral">Done {clock(Date.parse(job.end_at), now)}</S.Badge>
            </S.Row>
          );
        })
      ) : (
        <S.Hint>No weapon or defense is being built right now.</S.Hint>
      )}
    </S.Card>
  );
};

export default Building;
