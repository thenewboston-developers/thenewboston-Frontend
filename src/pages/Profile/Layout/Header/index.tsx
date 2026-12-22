import {useState} from 'react';
import CopyToClipboard from 'react-copy-to-clipboard';
import {useDispatch, useSelector} from 'react-redux';
import {useNavigate, useParams} from 'react-router-dom';
import {mdiCalendarMonthOutline, mdiLinkVariant, mdiMessageOutline, mdiPencilOutline, mdiSwapHorizontal} from '@mdi/js';
import MdiIcon from '@mdi/react';
import {UserPlus} from 'lucide-react';

import {createFollower, deleteFollower} from 'api/followers';
import DefaultAvatar from 'assets/default-avatar.svg';
import BannerArt from 'components/BannerArt';
import ShareActions from 'components/GameShare/ShareActions';
import {Body, Modal, Note} from 'components/GameShare/Styles';
import Linkify from 'components/Linkify';
import Skeleton from 'components/Skeleton';
import {getUserStats} from 'dispatchers/userStats';
import {ToastType} from 'enums';
import {useRequireAuthentication, useToggle, useUser} from 'hooks';
import FullScreenImageModal from 'modals/FullScreenImageModal';
import ProfileEditModal from 'modals/ProfileEditModal';
import SendModal from 'modals/SendModal';
import {getSelf, getUserStats as getUserStatsState} from 'selectors/state';
import {AppDispatch, SFC} from 'types';
import {analyticsTarget} from 'utils/analyticsAttributes';
import {getMessagesPath} from 'utils/directMessages';
import {displayErrorToast, displayToast} from 'utils/toasts';

import * as S from './Styles';
import {getCoverArt, getJoinedText} from './utils';

// The top of a profile: the member's banner, their picture, who they are, and what the visitor can do with them. It
// is drawn in the same places before the member has arrived, so little moves when they do
const Header: SFC = ({className}) => {
  const [avatarModalIsOpen, toggleAvatarModal] = useToggle(false);
  const [bannerModalIsOpen, toggleBannerModal] = useToggle(false);
  // What the follow button shows from a click until the profile's own figures say the same
  const [followOverride, setFollowOverride] = useState<boolean | null>(null);
  const [inviteOpen, toggleInvite] = useToggle(false);
  const [isFollowPending, setIsFollowPending] = useState(false);
  const [profileEditModalIsOpen, toggleProfileEditModal] = useToggle(false);
  const [sendModalIsOpen, toggleSendModal] = useToggle(false);
  const {id} = useParams();
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const requireAuthentication = useRequireAuthentication();
  const self = useSelector(getSelf);
  const user = useUser(id);
  const userStats = useSelector(getUserStatsState);
  const userId = id ? parseInt(id, 10) : null;
  const isOwnProfile = !!userId && userId === self.id;
  const stats = id ? userStats[id] : undefined;
  // A visitor follows nobody, which is known without asking
  const statsFollowing = self.id ? stats?.self_following : false;
  const isFollowing = followOverride ?? statsFollowing;
  const profileUrl = `${window.location.origin}/profile/${userId}`;

  const handleFollowClick = async () => {
    if (!user || !userId || isFollowPending || isFollowing === undefined) return;
    if (!requireAuthentication(`follow ${user.username}`)) return;

    const willFollow = !isFollowing;

    // Shown at once and taken back if the request fails
    setFollowOverride(willFollow);
    setIsFollowPending(true);

    try {
      if (willFollow) {
        await createFollower({following: userId});
      } else {
        await deleteFollower(userId);
      }
    } catch (error) {
      setFollowOverride(null);
      setIsFollowPending(false);
      displayErrorToast(`Error ${willFollow ? 'following' : 'unfollowing'} ${user.username}`);
      return;
    }

    try {
      // The count of followers and the lists of the profile follow from its figures
      await dispatch(getUserStats(userId));
      setFollowOverride(null);
    } catch (error) {
      // The button keeps what the click made true
    } finally {
      setIsFollowPending(false);
    }
  };

  const handleLinkCopy = (_: string, isCopied: boolean) => {
    if (isCopied) {
      displayToast('Profile link copied', ToastType.SUCCESS);
    } else {
      displayErrorToast('The link could not be copied');
    }
  };

  const handleMessageClick = () => {
    if (!user || !userId || !requireAuthentication(`message ${user.username}`)) return;
    navigate(getMessagesPath(userId));
  };

  const handleSendClick = () => {
    if (!user || !requireAuthentication(`send coins to ${user.username}`)) return;
    toggleSendModal();
  };

  const handleSendSuccess = () => {
    if (userId) dispatch(getUserStats(userId));
  };

  const renderActions = () => {
    if (!user) {
      return (
        <S.Actions aria-hidden="true">
          <Skeleton borderRadius={999} height={40} width={112} />
        </S.Actions>
      );
    }

    return (
      <S.Actions>
        {isOwnProfile ? (
          <>
            <S.ActionButton
              {...analyticsTarget('invite_friends')}
              aria-haspopup="dialog"
              onClick={toggleInvite}
              type="button"
            >
              <UserPlus aria-hidden size={18} />
              Invite friends
            </S.ActionButton>
            <S.ActionButton {...analyticsTarget('edit_profile')} onClick={toggleProfileEditModal} type="button">
              <MdiIcon aria-hidden="true" path={mdiPencilOutline} size="18px" />
              Edit profile
            </S.ActionButton>
          </>
        ) : (
          <>
            <S.ActionButton {...analyticsTarget('message')} onClick={handleMessageClick} type="button">
              <MdiIcon aria-hidden="true" path={mdiMessageOutline} size="18px" />
              Message
            </S.ActionButton>
            <S.ActionButton {...analyticsTarget('send_coins')} onClick={handleSendClick} type="button">
              <MdiIcon aria-hidden="true" path={mdiSwapHorizontal} size="18px" />
              Send
            </S.ActionButton>
            {renderFollowButton()}
          </>
        )}
        <CopyToClipboard onCopy={handleLinkCopy} text={profileUrl}>
          <S.IconButton
            {...analyticsTarget('copy_profile_link')}
            aria-label="Copy profile link"
            title="Copy profile link"
            type="button"
          >
            <MdiIcon aria-hidden="true" path={mdiLinkVariant} size="20px" />
          </S.IconButton>
        </CopyToClipboard>
      </S.Actions>
    );
  };

  const renderAvatar = () => {
    if (!user) {
      return (
        <S.AvatarSlot>
          <S.AvatarFrame as="div" />
        </S.AvatarSlot>
      );
    }

    return (
      <S.AvatarSlot>
        <S.AvatarFrame
          aria-label={`View the picture of ${user.username}`}
          disabled={!user.avatar}
          onClick={toggleAvatarModal}
          type="button"
        >
          <S.AvatarImage alt="" src={user.avatar || DefaultAvatar} />
        </S.AvatarFrame>
        {stats?.is_online ? <S.OnlineDot aria-label="Online now" role="img" title="Online now" /> : null}
      </S.AvatarSlot>
    );
  };

  const renderBio = () => {
    if (!user) return null;

    if (user.bio) {
      return (
        <S.Bio>
          <Linkify>{user.bio}</Linkify>
        </S.Bio>
      );
    }

    if (!isOwnProfile) return null;

    return (
      <S.AddBioButton onClick={toggleProfileEditModal} type="button">
        Add a bio to tell members about yourself
      </S.AddBioButton>
    );
  };

  const renderCover = () => {
    if (!user) return <S.Cover />;

    if (!user.banner) {
      return (
        <S.Cover>
          <BannerArt variant={getCoverArt(user.id)} />
        </S.Cover>
      );
    }

    return (
      <S.Cover>
        <S.CoverButton aria-label={`View the banner of ${user.username}`} onClick={toggleBannerModal} type="button">
          <S.CoverImage alt="" src={user.banner} />
        </S.CoverButton>
      </S.Cover>
    );
  };

  const renderFollowButton = () => {
    if (!user) return null;
    // Whether the member is followed is not known yet. The button keeps its place until it is
    if (isFollowing === undefined) return <S.FollowPlaceholder borderRadius={999} height={40} />;

    return (
      <S.FollowButton
        disabled={isFollowPending}
        followsViewer={!!stats?.follows_self}
        isFollowing={isFollowing}
        onClick={handleFollowClick}
        username={user.username}
      />
    );
  };

  const renderIdentity = () => {
    if (!user) {
      return (
        <S.Identity aria-busy="true" aria-label="Loading the profile">
          <Skeleton height={26} width={168} />
          <S.Meta>
            <Skeleton height={14} width={220} />
          </S.Meta>
        </S.Identity>
      );
    }

    return (
      <S.Identity>
        <S.NameRow>
          <S.Username>{user.username}</S.Username>
          {stats?.follows_self && !isOwnProfile ? <S.Chip>Follows you</S.Chip> : null}
        </S.NameRow>
        {renderBio()}
        <S.Meta>
          <S.Joined>
            <MdiIcon aria-hidden="true" path={mdiCalendarMonthOutline} size="16px" />
            {stats?.date_joined ? getJoinedText(stats.date_joined) : <Skeleton height={13} width={108} />}
          </S.Joined>
          <S.SocialLinks entity={user} />
        </S.Meta>
      </S.Identity>
    );
  };

  return (
    <>
      <S.Container className={className}>
        {renderCover()}
        <S.Body>
          {renderAvatar()}
          {renderActions()}
          {renderIdentity()}
        </S.Body>
      </S.Container>
      {avatarModalIsOpen && user?.avatar ? (
        <FullScreenImageModal close={toggleAvatarModal} images={[user.avatar]} />
      ) : null}
      {bannerModalIsOpen && user?.banner ? (
        <FullScreenImageModal close={toggleBannerModal} images={[user.banner]} />
      ) : null}
      {inviteOpen && isOwnProfile && (
        <Modal close={toggleInvite} header="Invite friends">
          <Body>
            <Note>Send your profile link so friends can follow you, chat and play games together.</Note>
            <ShareActions
              text="Join me on thenewboston for a chat or a game!"
              title="Join me on thenewboston"
              url={profileUrl}
            />
          </Body>
        </Modal>
      )}
      {profileEditModalIsOpen ? <ProfileEditModal close={toggleProfileEditModal} /> : null}
      {sendModalIsOpen && user ? (
        <SendModal close={toggleSendModal} onSuccess={handleSendSuccess} recipient={user} />
      ) : null}
    </>
  );
};

export default Header;
