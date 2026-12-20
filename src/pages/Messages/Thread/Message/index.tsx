import {ReactNode} from 'react';
import {mdiDotsHorizontal} from '@mdi/js';
import {Coins} from 'lucide-react';

import {DropdownMenuOption} from 'components/DropdownMenu';
import Linkify from 'components/Linkify';
import PostImages from 'components/Post/PostImages';
import PostVideo from 'components/Post/PostVideo';
import SaveButton from 'components/SaveButton';
import * as Feed from 'pages/Feed/Message/Styles';
import {SFC} from 'types';
import {ConversationUser, DirectMessage} from 'types/directMessages';
import {getDirectMessagePreview} from 'utils/directMessages';
import {extractYouTubeVideoId} from 'utils/youtube';

import Byline from '../Byline';
import MessageEditor from '../MessageEditor';

import * as S from './Styles';

export interface MessageProps {
  // The member who wrote it
  author: ConversationUser;
  // What the member is to the channel the message is in, such as its owner, said next to their name
  badge?: string;
  // Neither member has blocked the other, so what was written can still be rewritten
  canEdit: boolean;
  // Follows a message of the same member closely
  isContinuation: boolean;
  isEditing: boolean;
  isOwn: boolean;
  kind?: 'direct_message' | 'room_message';
  // What can be done with a message that is not the reader's own, such as reporting it or moderating it
  menuOptions?: DropdownMenuOption[];
  message: DirectMessage;
  onDelete(): void;
  onEdit(): void;
  onEditClose(): void;
  onEditSave(content: string): Promise<void>;
  // What is written under the message, such as whether the other member has seen it
  status?: ReactNode;
}

/**
 * One message of a conversation, drawn like a post of the feed: every member's messages start at the same edge, under
 * their avatar and name. A transfer stays as a receipt.
 */
const Message: SFC<MessageProps> = ({
  author,
  badge,
  canEdit,
  className,
  isContinuation,
  isEditing,
  isOwn,
  kind = 'direct_message',
  menuOptions,
  message,
  onDelete,
  onEdit,
  onEditClose,
  onEditSave,
  status,
}) => {
  const renderActions = () => {
    if (isEditing) return null;
    const own = [...(canEdit ? [{label: 'Edit', onClick: onEdit}] : []), {label: 'Delete', onClick: onDelete}];
    const options = isOwn && message.price_amount == null ? own : (menuOptions ?? []);

    return (
      <Feed.Actions aria-label="Message actions" role="group">
        <SaveButton kind={kind} targetId={message.id} />
        {options.length ? <Feed.Menu icon={mdiDotsHorizontal} options={options} /> : null}
      </Feed.Actions>
    );
  };

  const renderBody = () => {
    const images = message.images ?? [];

    if (isEditing) {
      return (
        <>
          <MessageEditor
            canBeEmpty={images.length > 0}
            content={message.content}
            onClose={onEditClose}
            onSave={onEditSave}
          />
          <PostImages images={images} />
        </>
      );
    }
    const videoId = extractYouTubeVideoId(message.content);

    return (
      <>
        {message.price_amount != null ? (
          <S.Transfer>
            <Coins aria-hidden size={18} />
            {/* Under the name of whoever sent the coins, so always told from their side */}
            {getDirectMessagePreview(message, true)}
          </S.Transfer>
        ) : null}
        {message.content ? (
          <S.Content>
            <Linkify>{message.content}</Linkify>
          </S.Content>
        ) : null}
        <PostImages images={images} />
        {videoId ? <PostVideo key={videoId} videoId={videoId} /> : null}
      </>
    );
  };

  return (
    <Feed.Container
      $isContinuation={isContinuation}
      $isHighlighted={false}
      className={className}
      data-message={message.id}
    >
      <Byline
        author={author}
        badge={badge}
        createdDate={message.created_date}
        editedDate={message.edited_date}
        isContinuation={isContinuation}
      />
      {renderBody()}
      <Feed.Footer>
        {status ? <S.Status>{status}</S.Status> : null}
        {renderActions()}
      </Feed.Footer>
    </Feed.Container>
  );
};

export default Message;
