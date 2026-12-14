import {ReactNode} from 'react';

import Badge from 'components/Badge';
import {SFC} from 'types';
import {BountyListItem} from 'types/marketplace';
import {BOUNTY_STATUS_LABELS, formatTnb, getEscrowLabel} from 'utils/marketplace';
import {getBountyPath} from 'utils/urls';

import {BOUNTY_STATUS_BADGES} from '../../constants';

import * as S from './Styles';

export interface BountyRowsProps {
  bounties: BountyListItem[];
  // What else the row says about a bounty, such as who is working on it or when it is due
  renderDetails(bounty: BountyListItem): ReactNode;
}

const BountyRows: SFC<BountyRowsProps> = ({bounties, className, renderDetails}) => {
  return (
    <S.List className={className}>
      {bounties.map((bounty) => (
        <S.Row key={bounty.id}>
          <S.Main>
            <S.TitleLink to={getBountyPath(bounty.id)}>{bounty.title}</S.TitleLink>
            <S.Details>{renderDetails(bounty)}</S.Details>
          </S.Main>
          <S.Aside>
            <S.Reward>{formatTnb(bounty.reward)}</S.Reward>
            <S.Escrow>{getEscrowLabel(bounty)}</S.Escrow>
            <Badge badgeStyle={BOUNTY_STATUS_BADGES[bounty.status]}>{BOUNTY_STATUS_LABELS[bounty.status]}</Badge>
          </S.Aside>
        </S.Row>
      ))}
    </S.List>
  );
};

export default BountyRows;
