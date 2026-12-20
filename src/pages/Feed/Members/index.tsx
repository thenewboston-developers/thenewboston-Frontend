import {useState} from 'react';
import {useSelector} from 'react-redux';
import {MessageSquare} from 'lucide-react';

import {OnlineMember} from 'api/userSearch';
import Avatar from 'components/Avatar';
import Skeleton from 'components/Skeleton';
import {getSelf} from 'selectors/state';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';
import {getSmallAvatar} from 'utils/avatars';
import {getMessagesPath} from 'utils/directMessages';

import * as S from './Styles';

interface MembersProps {
  // Null until it is known
  count: number | null;
  failed: boolean;
  members: OnlineMember[];
  retry(): void;
}

// Leaves room for what is below the list. The rest is one click away.
const COLLAPSED_LENGTH = 12;
const SKELETON_ROWS = [1, 2, 3];

const Members = ({count, failed, members, retry}: MembersProps) => {
  const [showAll, setShowAll] = useState(false);
  const self = useSelector(getSelf);
  const hiddenCount = (count ?? 0) - members.length;
  const isAlone = members.length === 1 && members[0].id === self.id;
  // Reads as "you and the others", whoever else is there
  const sorted = members.slice().sort((a, b) => Number(b.id === self.id) - Number(a.id === self.id));

  const renderMember = (member: OnlineMember) => {
    // A member who is here now is the one most likely to answer
    const canMessage = !!self.id && member.id !== self.id;

    return (
      <S.Member key={member.id}>
        <S.Profile
          {...analyticsTarget('open_profile')}
          $hasShortcut={canMessage}
          title={member.username}
          to={`/profile/${member.id}`}
        >
          <S.Portrait>
            <Avatar fallbackName={member.username} loading="lazy" size="32px" src={getSmallAvatar(member)} />
            <S.OnlineDot />
          </S.Portrait>
          <S.Username>{member.username}</S.Username>
          {member.id === self.id && <S.You>You</S.You>}
        </S.Profile>
        {canMessage && (
          <S.MessageLink
            {...analyticsTarget('message_member')}
            aria-label={`Message ${member.username}`}
            title={`Message ${member.username}`}
            to={getMessagesPath(member.id)}
          >
            <MessageSquare aria-hidden size={16} />
          </S.MessageLink>
        )}
      </S.Member>
    );
  };

  const renderMembers = () => {
    if (failed) {
      return (
        <S.Status role="alert">
          Couldn’t load who is online.
          <S.Action onClick={retry} type="button">
            Try again
          </S.Action>
        </S.Status>
      );
    }
    if (count === null) {
      return (
        <S.Rows aria-label="Loading who is online" role="status">
          {SKELETON_ROWS.map((row) => (
            <S.Placeholder key={row}>
              <Skeleton circle height={32} width={32} /> <Skeleton height={12} width={104} />
            </S.Placeholder>
          ))}
        </S.Rows>
      );
    }
    if (!members.length) return <S.Status>Nobody is online right now.</S.Status>;

    return (
      <>
        <S.Rows>{(showAll ? sorted : sorted.slice(0, COLLAPSED_LENGTH)).map(renderMember)}</S.Rows>
        {isAlone && <S.Status>You’re the only one here right now.</S.Status>}
        {!showAll && members.length > COLLAPSED_LENGTH && (
          <S.Action onClick={() => setShowAll(true)} type="button">
            Show all {(count ?? 0).toLocaleString()}
          </S.Action>
        )}
        {showAll && hiddenCount > 0 && <S.Status>and {hiddenCount.toLocaleString()} more</S.Status>}
      </>
    );
  };

  return (
    <S.Container {...analyticsArea('feed_members')} aria-labelledby="online-members">
      <S.Heading id="online-members">
        Online
        {count !== null && <S.Count>{count.toLocaleString()}</S.Count>}
      </S.Heading>
      {renderMembers()}
    </S.Container>
  );
};

export default Members;
