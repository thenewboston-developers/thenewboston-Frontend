import {Crown} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import Activity from '../Activity';
import {count, Player, plural, sum} from '../common';
import Emblem from '../components/Emblem';
import EmblemPicker, {PickedEmblem} from '../components/EmblemPicker';

import Projects from './Projects';
import * as S from './Styles';

export {Projects};

const Community = (props: TribesPanelProps) => {
  const {busy, state, tribe, uploadEmblem} = props;
  const land = state.plots.filter((plot) => plot.tribe_id === tribe?.id).length;
  // The founder can change the emblem until the tournament is over, long after the rest of the identity is locked
  const canChangeEmblem =
    !!tribe && !!uploadEmblem && tribe.founder_id === state.viewer?.id && state.tournament.status !== 'finished';

  const handlePick = ({file, preview}: PickedEmblem) => {
    URL.revokeObjectURL(preview);
    uploadEmblem?.(file);
  };

  return (
    <S.Grid>
      <S.Stack>
        <S.Card $flush>
          <S.Crest $color={tribe?.color ?? '#46634a'}>
            <Emblem
              color={tribe?.color ?? '#46634a'}
              emblem={tribe?.emblem ?? '🛡️'}
              image={tribe?.emblem_image}
              size={72}
            />
            <div>
              <S.Eyebrow $light>Your tribe</S.Eyebrow>
              <h2>{tribe?.name ?? 'Awaiting a tribe assignment'}</h2>
              {tribe?.motto && <em>{tribe.motto}</em>}
            </div>
            {canChangeEmblem && (
              <S.CrestAction>
                <EmblemPicker
                  disabled={busy}
                  onPick={handlePick}
                  text={tribe.emblem_image ? 'Change emblem' : 'Upload emblem'}
                />
              </S.CrestAction>
            )}
          </S.Crest>
          {tribe && (
            <S.CrestBody>
              {tribe.description && <S.Muted>{tribe.description}</S.Muted>}
              <S.CrestStats>
                <div>
                  <span>Members</span>
                  <strong>
                    {tribe.members.length}/{state.catalog.max_members}
                  </strong>
                </div>
                <div>
                  <span>Territory</span>
                  <strong>{plural(land, 'plot')}</strong>
                </div>
                <div>
                  <span>Treasury</span>
                  <strong>{count(tribe.treasury)}</strong>
                </div>
                <div>
                  <span>Warehouse</span>
                  <strong>{count(sum(tribe.inventory))}</strong>
                </div>
              </S.CrestStats>
              {tribe.members.map((member) => (
                <S.Row key={member.id}>
                  <Player avatar={member.avatar} id={member.id} name={member.username} />
                  <S.Badge $tone={member.id === tribe.founder_id ? 'gold' : 'neutral'}>
                    {member.id === tribe.founder_id && <Crown size={11} />}
                    {member.id === tribe.founder_id ? 'Captain' : 'Member'}
                  </S.Badge>
                </S.Row>
              ))}
            </S.CrestBody>
          )}
        </S.Card>
        <Projects {...props} />
      </S.Stack>
      <S.Stack>
        <Activity state={state} />
        <S.Banner $tone="green">
          <Crown size={18} />
          <div>
            Every member has equal economic permissions. Coordinate in the tribe chat on the Overview and use the
            activity record to keep your shared plans transparent.
          </div>
        </S.Banner>
      </S.Stack>
    </S.Grid>
  );
};

export default Community;
