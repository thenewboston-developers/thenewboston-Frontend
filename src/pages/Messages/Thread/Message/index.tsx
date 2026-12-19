import {ReactNode} from 'react';
import {mdiDotsHorizontal} from '@mdi/js';
import {Coins} from 'lucide-react';

import DropdownMenu from 'components/DropdownMenu';
import Linkify from 'components/Linkify';
import PostVideo from 'components/Post/PostVideo';
import SaveButton from 'components/SaveButton';
import {SFC} from 'types';
import {DirectMessage} from 'types/directMessages';
import {getDirectMessagePreview} from 'utils/directMessages';
import {extractYouTubeVideoId} from 'utils/youtube';

import MessageEditor from '../MessageEditor';

import * as S from './Styles';

export interface MessageProps {
  // Neither member has blocked the other, so what was written can still be rewritten
  canEdit: boolean;
  // Follows a message of the same member closely
  isContinuation: boolean;
  isEditing: boolean;
  isOwn: boolean;
  kind?: 'direct_message' | 'room_message';
  message: DirectMessage;
  // What is written under the message, such as its time. Left out inside a run of messages.
  meta: ReactNode;
  onDelete(): void;
  onEdit(): void;
  onEditClose(): void;
  onEditSave(content: string): Promise<void>;
}

/** One message of a conversation. The member's own are on the right. A transfer stays as a receipt. */
const Message: SFC<MessageProps> = ({
  canEdit,
  className,
  isContinuation,
  isEditing,
  isOwn,
  kind = 'direct_message',
  message,
  meta,
  onDelete,
  onEdit,
  onEditClose,
  onEditSave,
}) => {
  const renderActions = () => {
    if (isEditing) return null;
    const options = [...(canEdit ? [{label: 'Edit', onClick: onEdit}] : []), {label: 'Delete', onClick: onDelete}];

    return (
      <S.Actions>
        {isOwn && message.price_amount == null && <DropdownMenu icon={mdiDotsHorizontal} options={options} />}
        <SaveButton kind={kind} targetId={message.id} />
      </S.Actions>
    );
  };

  const renderBody = () => {
    if (isEditing) return <MessageEditor content={message.content} onClose={onEditClose} onSave={onEditSave} />;
    const videoId = extractYouTubeVideoId(message.content);

    return (
      <S.Bubble $isOwn={isOwn} title={new Date(message.created_date).toLocaleString()}>
        {message.price_amount != null ? (
          <S.Transfer>
            <Coins aria-hidden size={20} />
            {getDirectMessagePreview(message, isOwn)}
          </S.Transfer>
        ) : null}
        {message.content ? <Linkify>{message.content}</Linkify> : null}
        {message.edited_date ? <S.Edited> (edited)</S.Edited> : null}
        {videoId ? <PostVideo key={videoId} videoId={videoId} /> : null}
      </S.Bubble>
    );
  };

  return (
    <S.Container $isContinuation={isContinuation} className={className} data-message={message.id}>
      <S.Line $isOwn={isOwn}>
        {renderBody()}
        {renderActions()}
      </S.Line>
      {meta ? <S.Meta $isOwn={isOwn}>{meta}</S.Meta> : null}
    </S.Container>
  );
};

export default Message;
