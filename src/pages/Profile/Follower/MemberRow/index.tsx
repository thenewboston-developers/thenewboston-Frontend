import {SFC} from 'types';

import {Member} from '../utils';

import * as S from './Styles';

export interface MemberRowProps {
  // The request to follow or unfollow is on its way
  isPending: boolean;
  // The row is about the signed-in member
  isSelf: boolean;
  member: Member;
  onFollowClick(member: Member): void;
  // Leaves out that the member follows the signed-in member, where the whole list says so
  showFollowsViewer: boolean;
}

const MemberRow: SFC<MemberRowProps> = ({className, isPending, isSelf, member, onFollowClick, showFollowsViewer}) => {
  const {followsViewer, isFollowedByViewer, user} = member;

  const renderChip = () => {
    if (isSelf) return <S.Chip>You</S.Chip>;
    if (followsViewer && showFollowsViewer) return <S.Chip>Follows you</S.Chip>;
    return null;
  };

  const renderFollowButton = () => {
    if (isSelf) return null;

    return (
      <S.FollowButton
        disabled={isPending}
        followsViewer={followsViewer}
        isFollowing={isFollowedByViewer}
        onClick={() => onFollowClick(member)}
        username={user.username}
      />
    );
  };

  return (
    <S.Container className={className}>
      <S.Avatar size="44px" src={user.avatar} />
      <S.Identity>
        <S.NameRow>
          <S.Username to={`/profile/${user.id}`}>{user.username}</S.Username>
          {renderChip()}
        </S.NameRow>
        {user.bio ? <S.Bio>{user.bio}</S.Bio> : null}
      </S.Identity>
      {renderFollowButton()}
    </S.Container>
  );
};

export default MemberRow;
