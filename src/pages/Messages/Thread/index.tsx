import {useCallback, useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {useNavigate} from 'react-router-dom';
import {mdiDotsVertical} from '@mdi/js';
import {ArrowLeft, Bookmark} from 'lucide-react';

import Avatar from 'components/Avatar';
import DropdownMenu from 'components/DropdownMenu';
import Loader from 'components/Loader';
import {PATH_MESSAGES} from 'constants/paths';
import {blockMember, getThread, unblockMember} from 'dispatchers/directMessages';
import ConfirmationModal from 'modals/ConfirmationModal';
import {getSelf} from 'selectors/state';
import {AppDispatch, RootState, SFC} from 'types';
import {Conversation, DirectMessageThread} from 'types/directMessages';
import {analyticsArea} from 'utils/analyticsAttributes';
import {getDirectMessageError} from 'utils/directMessages';
import {displayErrorToast} from 'utils/toasts';

import useDirectMessageSync from '../useDirectMessageSync';

import * as S from './Styles';
import Timeline from './Timeline';

export interface ThreadProps {
  // The signed-in member opens Saved messages with their own id
  userId: number;
}

/** The conversation with one member: who it is with, what was written, and the place to write. */
const Thread: SFC<ThreadProps> = ({className, userId}) => {
  const [isConfirmingBlock, setIsConfirmingBlock] = useState(false);
  const [loadError, setLoadError] = useState<'failed' | 'missing' | null>(null);
  const conversation: Conversation | undefined = useSelector(
    (state: RootState) => state.directMessages.conversations[userId],
  );
  const dispatch = useDispatch<AppDispatch>();
  const isSelf = useSelector(getSelf).id === userId;
  const navigate = useNavigate();
  const thread: DirectMessageThread | undefined = useSelector(
    (state: RootState) => state.directMessages.threads[userId],
  );
  const typingUntil: number | undefined = useSelector((state: RootState) => state.directMessages.typing[userId]);
  const name = conversation?.user.username ?? '';

  const load = useCallback(async () => {
    try {
      await dispatch(getThread(userId));
      setLoadError(null);
    } catch (error: any) {
      setLoadError(error?.response?.status === 404 ? 'missing' : 'failed');
    }
  }, [dispatch, userId]);

  useDirectMessageSync(load);

  const handleBlock = async () => {
    setIsConfirmingBlock(false);

    try {
      await dispatch(blockMember(userId));
    } catch (error) {
      displayErrorToast(getDirectMessageError(error, `${name} could not be blocked.`));
    }
  };

  const handleUnblock = async () => {
    try {
      await dispatch(unblockMember(userId));
    } catch (error) {
      displayErrorToast(getDirectMessageError(error, `${name} could not be unblocked.`));
    }
  };

  const renderBody = () => {
    if (loadError === 'missing') {
      return (
        <S.Notice>
          <S.NoticeTitle>This member could not be found</S.NoticeTitle>
          The account may have been closed.
          <S.TextButton onClick={() => navigate(PATH_MESSAGES)} type="button">
            Back to chats
          </S.TextButton>
        </S.Notice>
      );
    }

    if (conversation && thread?.isLoaded) {
      return <Timeline conversation={conversation} onUnblock={handleUnblock} thread={thread} />;
    }

    if (loadError) {
      return (
        <S.Notice>
          This conversation could not be loaded.
          <S.TextButton onClick={load} type="button">
            Try again
          </S.TextButton>
        </S.Notice>
      );
    }

    return (
      <S.Notice aria-label="Loading the conversation" role="status">
        <Loader size={22} />
      </S.Notice>
    );
  };

  const renderHeader = () => {
    const user = conversation?.user;
    return (
      <S.Header>
        <S.Back aria-label="Back to chats" title="Back" to={PATH_MESSAGES}>
          <ArrowLeft aria-hidden size={20} />
        </S.Back>
        {renderMember()}
        {user && !isSelf ? (
          <DropdownMenu
            icon={mdiDotsVertical}
            options={[
              {label: 'View profile', onClick: () => navigate(`/profile/${user.id}`)},
              conversation.is_blocked_by_me
                ? {label: `Unblock ${user.username}`, onClick: handleUnblock}
                : {label: `Block ${user.username}`, onClick: () => setIsConfirmingBlock(true)},
            ]}
          />
        ) : null}
      </S.Header>
    );
  };

  const renderMember = () => {
    if (isSelf) {
      return (
        <>
          <S.SavedIcon>
            <Bookmark aria-hidden size={21} />
          </S.SavedIcon>
          <S.MemberText>
            <S.Name>Saved messages</S.Name>
            <S.Status $isTyping={false}>Only you</S.Status>
          </S.MemberText>
        </>
      );
    }

    const user = conversation?.user;
    if (!user) return <S.MemberSpace />;

    // Who is connected is only known where the API said so
    let status = '';
    if (user.is_online !== undefined) status = user.is_online ? 'Online' : 'Offline';
    if (typingUntil) status = 'Typing…';

    return (
      <S.Member to={`/profile/${user.id}`}>
        <S.Portrait>
          <Avatar fallbackName={user.username} size="40px" src={user.avatar_thumbnail || user.avatar} />
          {user.is_online ? <S.Online aria-hidden /> : null}
        </S.Portrait>
        <S.MemberText>
          <S.Name>{user.username}</S.Name>
          {/* Always there, so the name does not move when the member starts to type */}
          <S.Status $isTyping={!!typingUntil} aria-live="polite">
            {status}
          </S.Status>
        </S.MemberText>
      </S.Member>
    );
  };

  return (
    <S.Container {...analyticsArea('messages_conversation')} className={className}>
      {renderHeader()}
      {renderBody()}
      {isConfirmingBlock ? (
        <ConfirmationModal
          close={() => setIsConfirmingBlock(false)}
          confirmText="Block"
          header={`Block ${name}?`}
          message={`You and ${name} will not be able to send each other messages. You can unblock ${name} at any time.`}
          onConfirm={handleBlock}
        />
      ) : null}
    </S.Container>
  );
};

export default Thread;
