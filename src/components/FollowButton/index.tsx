import {useState} from 'react';

import {SFC} from 'types';
import {analyticsTarget} from 'utils/analyticsAttributes';

import * as S from './Styles';

export interface FollowButtonProps {
  disabled?: boolean;
  // The member follows the signed-in member, which makes following them following back
  followsViewer?: boolean;
  isFollowing: boolean;
  onClick(): void;
  // Who the button follows or unfollows
  username: string;
}

// Follows or unfollows a member in a list of members. A member who is followed reads "Following" until the pointer is
// on the button, which then says what a click does
const FollowButton: SFC<FollowButtonProps> = ({className, disabled, followsViewer, isFollowing, onClick, username}) => {
  // The member was followed with the pointer still on the button, which does not offer to unfollow until it leaves
  const [isJustFollowed, setIsJustFollowed] = useState(false);

  const handleClick = () => {
    setIsJustFollowed(!isFollowing);
    onClick();
  };

  const handlePointerLeave = () => {
    setIsJustFollowed(false);
  };

  const renderText = () => {
    if (!isFollowing) return followsViewer ? 'Follow back' : 'Follow';

    return (
      <>
        <S.FollowingText>Following</S.FollowingText>
        <S.UnfollowText>Unfollow</S.UnfollowText>
      </>
    );
  };

  return (
    <S.Button
      {...analyticsTarget(isFollowing ? 'unfollow' : 'follow')}
      $isFollowing={isFollowing}
      $offersUnfollow={isFollowing && !isJustFollowed}
      aria-label={`${isFollowing ? 'Unfollow' : 'Follow'} ${username}`}
      aria-pressed={isFollowing}
      className={className}
      disabled={disabled}
      onClick={handleClick}
      onPointerLeave={handlePointerLeave}
      type="button"
    >
      {renderText()}
    </S.Button>
  );
};

export default FollowButton;
