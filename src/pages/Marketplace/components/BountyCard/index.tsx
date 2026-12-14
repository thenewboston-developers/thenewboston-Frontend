import {mdiShieldCheckOutline} from '@mdi/js';
import MdiIcon from '@mdi/react';

import Avatar from 'components/Avatar';
import Badge from 'components/Badge';
import {SFC} from 'types';
import {BountyListItem} from 'types/marketplace';
import {getTimeAgo} from 'utils/dates';
import {
  BOUNTY_CATEGORY_LABELS,
  BOUNTY_DIFFICULTY_LABELS,
  BOUNTY_STATUS_LABELS,
  formatDate,
  getEscrowLabel,
  isEscrowFunded,
} from 'utils/marketplace';
import {getBountyPath} from 'utils/urls';

import {BOUNTY_STATUS_BADGES} from '../../constants';
import SkillTags from '../SkillTags';

import * as S from './Styles';

export interface BountyCardProps {
  bounty: BountyListItem;
}

const BountyCard: SFC<BountyCardProps> = ({bounty, className}) => {
  const isFunded = isEscrowFunded(bounty.escrow);

  return (
    <S.Card className={className}>
      <S.Header>
        <S.Meta>
          <span>{BOUNTY_CATEGORY_LABELS[bounty.category]}</span>
          <span aria-hidden="true">·</span>
          <span>{BOUNTY_DIFFICULTY_LABELS[bounty.difficulty]}</span>
        </S.Meta>
        {bounty.status !== 'open' && (
          <Badge badgeStyle={BOUNTY_STATUS_BADGES[bounty.status]}>{BOUNTY_STATUS_LABELS[bounty.status]}</Badge>
        )}
      </S.Header>
      <S.Title>
        <S.TitleLink to={getBountyPath(bounty.id)}>{bounty.title}</S.TitleLink>
      </S.Title>
      <S.Preview>{bounty.description_preview}</S.Preview>
      <SkillTags skills={bounty.skills} />
      <S.Reward>
        <S.RewardAmount>
          {bounty.reward.toLocaleString()} <S.RewardUnit>TNB</S.RewardUnit>
        </S.RewardAmount>
        <S.Escrow $isFunded={isFunded}>
          {isFunded && <MdiIcon aria-hidden="true" path={mdiShieldCheckOutline} size="16px" />}
          {getEscrowLabel(bounty)}
        </S.Escrow>
      </S.Reward>
      <S.Footer>
        <S.Creator>
          <Avatar size="24px" src={bounty.creator.avatar} />
          <span>{bounty.creator.username}</span>
        </S.Creator>
        <S.Dates>
          {bounty.status === 'open' && <span>Apply by {formatDate(bounty.application_deadline)}</span>}
          {bounty.published_at && <span>Posted {getTimeAgo(bounty.published_at)}</span>}
          <span>
            {bounty.application_count.toLocaleString()} {bounty.application_count === 1 ? 'applicant' : 'applicants'}
          </span>
        </S.Dates>
      </S.Footer>
    </S.Card>
  );
};

export default BountyCard;
