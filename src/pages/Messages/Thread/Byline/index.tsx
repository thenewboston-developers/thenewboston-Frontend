import Avatar from 'components/Avatar';
import * as Feed from 'pages/Feed/Message/Styles';
import {ConversationUser} from 'types/directMessages';
import {getSmallAvatar} from 'utils/avatars';
import {longDate} from 'utils/dates';

import {getMessageTime} from '../../utils';

import * as S from './Styles';

export interface BylineProps {
  author: ConversationUser;
  // What the member is to the channel, such as its owner
  badge?: string;
  createdDate: string;
  editedDate?: string | null;
  // Follows a message of the same member closely enough to go without a heading of its own
  isContinuation: boolean;
  messagePath?: string;
}

/**
 * Who wrote a message and when, the way the feed heads its posts: the avatar in the margin, the name and the time
 * above the text. A message that continues another one only has its time, which shows in the margin when pointed at.
 */
const Byline = ({author, badge, createdDate, editedDate, isContinuation, messagePath}: BylineProps) => {
  const time = getMessageTime(createdDate);

  if (isContinuation) {
    if (messagePath)
      return (
        <Feed.SideTime aria-label={`Open post from ${time}`} title={longDate(createdDate)} to={messagePath}>
          {time}
        </Feed.SideTime>
      );
    return (
      <S.SideTime dateTime={createdDate} title={longDate(createdDate)}>
        {time}
      </S.SideTime>
    );
  }

  const profilePath = `/profile/${author.id}`;

  return (
    <>
      <Feed.AvatarLink aria-hidden tabIndex={-1} to={profilePath}>
        <Avatar fallbackName={author.username} loading="lazy" size="40px" src={getSmallAvatar(author)} />
      </Feed.AvatarLink>
      <Feed.Heading>
        <Feed.Username to={profilePath}>{author.username}</Feed.Username>
        {badge ? <S.Badge>{badge}</S.Badge> : null}
        {messagePath ? (
          <Feed.Time aria-label={`Open post from ${time}`} title={longDate(createdDate)} to={messagePath}>
            {time}
          </Feed.Time>
        ) : (
          <S.Time dateTime={createdDate} title={longDate(createdDate)}>
            {time}
          </S.Time>
        )}
        {editedDate ? <Feed.Edited title={longDate(editedDate)}>(edited)</Feed.Edited> : null}
      </Feed.Heading>
    </>
  );
};

export default Byline;
