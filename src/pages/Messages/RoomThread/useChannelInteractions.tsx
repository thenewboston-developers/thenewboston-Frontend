import {useCallback, useRef, useState} from 'react';
import {useSelector} from 'react-redux';

import {
  createRoomComment,
  deleteRoomComment,
  getRoomMessageLikes,
  setRoomMessageLike,
  setRoomMessageReaction,
  updateRoomComment,
} from 'api/rooms';
import {CommentsProps} from 'components/Post/Comments';
import * as CommentStyles from 'components/Post/Comments/Styles';
import {useRequireAuthentication} from 'hooks';
import {getSelf} from 'selectors/state';
import {Comment, CreateCommentRequest} from 'types';
import {Room, RoomMessage} from 'types/rooms';
import {createClientId, getDirectMessageError} from 'utils/directMessages';
import {getReactionsAfter} from 'utils/postReactions';
import {displayErrorToast} from 'utils/toasts';

import {getMemberRank, getRestrictionEnd, getViewerRank} from '../RoomModeration/utils';

export interface ChannelInteractionsProps {
  isJoining: boolean;
  onBeginInteraction(): () => void;
  onJoin?(): void;
  onRefreshMessage(): Promise<void>;
  onUpdate(change: (current: RoomMessage) => RoomMessage): void;
  room: Room;
  roomMessage: RoomMessage;
}

const useChannelInteractions = ({
  isJoining,
  onBeginInteraction,
  onJoin,
  onRefreshMessage,
  onUpdate,
  room,
  roomMessage,
}: ChannelInteractionsProps) => {
  const [animateLike, setAnimateLike] = useState(false);
  const commentAttempt = useRef<{clientId: string; fingerprint: string} | null>(null);
  const likePending = useRef(false);
  const reactionPending = useRef(false);
  const requireAuthentication = useRequireAuthentication();
  const self = useSelector(getSelf);
  const canWrite = !!self.id && !!onJoin && room.is_member && !room.restriction;
  const comments: Comment[] = (roomMessage.comments ?? []).map((comment) => ({
    content: comment.content,
    created_date: new Date(comment.created_date),
    id: comment.id,
    mentioned_users: comment.mentioned_users ?? [],
    modified_date: new Date(comment.modified_date ?? comment.edited_date ?? comment.created_date),
    owner: comment.sender,
    post: roomMessage.id,
    price_amount: comment.price_amount ?? null,
    price_currency: comment.price_currency ?? null,
  }));
  const loadLikes = useCallback(
    (page: number) => getRoomMessageLikes(room.id, roomMessage.id, page),
    [room.id, roomMessage.id],
  );

  const checkPermission = (intent: string) => {
    if (!requireAuthentication(intent)) return false;
    if (room.restriction) {
      displayErrorToast(
        `You are ${room.restriction.kind === 'ban' ? 'banned from' : 'muted in'} this channel ${getRestrictionEnd(room.restriction.expires_date)}.`,
      );
      return false;
    }
    if (!room.is_member || !onJoin) {
      displayErrorToast(`Join #${room.name} to ${intent}.`);
      return false;
    }
    return true;
  };

  const createComment = async (data: CreateCommentRequest) => {
    if (!canWrite) throw new Error('Join this channel to comment.');
    const body = {
      content: data.content,
      mentioned_user_ids: data.mentioned_user_ids,
      price_amount: data.price_amount,
      price_currency: data.price_currency,
    };
    // A timeout may have happened after a tip was sent. Retrying the unchanged draft must never send it twice.
    const fingerprint = JSON.stringify(body);
    if (commentAttempt.current?.fingerprint !== fingerprint)
      commentAttempt.current = {clientId: createClientId(), fingerprint};
    const comment = await createRoomComment(room.id, roomMessage.id, {
      ...body,
      client_id: commentAttempt.current.clientId,
    });
    commentAttempt.current = null;
    onUpdate((current) => ({
      ...current,
      comments: [...(current.comments ?? []).filter(({id}) => id !== comment.id), comment],
    }));
    // The create succeeded, so a failed totals refresh must not leave a paid comment looking unsent.
    onRefreshMessage().catch(() => undefined);
  };

  const toggleLike = async () => {
    if (!checkPermission('like this post') || likePending.current) return;
    likePending.current = true;
    const finish = onBeginInteraction();
    const before = {is_liked: roomMessage.is_liked ?? false, like_count: roomMessage.like_count ?? 0};
    const added = !before.is_liked;
    if (added) {
      setAnimateLike(true);
      setTimeout(() => setAnimateLike(false), 600);
    }
    onUpdate((current) => ({
      ...current,
      is_liked: added,
      like_count: Math.max(0, before.like_count + (added ? 1 : -1)),
    }));
    try {
      const result = await setRoomMessageLike(room.id, roomMessage.id, added);
      onUpdate((current) => ({...current, ...result}));
    } catch (error) {
      onUpdate((current) => ({...current, ...before}));
      displayErrorToast(getDirectMessageError(error, 'Error updating like status'));
    } finally {
      likePending.current = false;
      finish();
    }
  };

  const toggleReaction = async (emoji: string) => {
    if (!checkPermission('react to this post') || reactionPending.current || !self.id) return;
    reactionPending.current = true;
    const finish = onBeginInteraction();
    const before = roomMessage.reactions ?? [];
    const added = !before.find((reaction) => reaction.emoji === emoji)?.user_ids.includes(self.id);
    onUpdate((current) => ({
      ...current,
      reactions: getReactionsAfter(before, emoji, added, {id: self.id!, username: self.username ?? ''}),
    }));
    try {
      const reactions = await setRoomMessageReaction(room.id, roomMessage.id, emoji, added);
      onUpdate((current) => ({...current, reactions}));
    } catch (error) {
      onUpdate((current) => ({...current, reactions: before}));
      displayErrorToast(getDirectMessageError(error, 'Error reacting'));
    } finally {
      reactionPending.current = false;
      finish();
    }
  };

  const getComposerNotice = () => {
    if (room.restriction)
      return (
        <p role="status">
          You are {room.restriction.kind === 'ban' ? 'banned from' : 'muted in'} this channel{' '}
          {getRestrictionEnd(room.restriction.expires_date)}.
        </p>
      );
    if (onJoin && !room.is_member)
      return (
        <CommentStyles.GuestComposer disabled={isJoining} onClick={onJoin} type="button">
          {isJoining ? 'Joining…' : `Join #${room.name} to comment`}
        </CommentStyles.GuestComposer>
      );
    return undefined;
  };

  const source: NonNullable<CommentsProps['source']> = {
    comments,
    composerNotice: getComposerNotice(),
    getCommentSource: (comment) => ({
      canDelete:
        !!self.id &&
        !!onJoin &&
        ((room.is_member && comment.owner.id === self.id) ||
          (comment.owner.id !== self.id &&
            !comment.owner.is_staff &&
            (room.is_member || room.viewer_role === 'staff') &&
            getViewerRank(room) > getMemberRank(room, comment.owner.id))),
      canEdit: canWrite && comment.owner.id === self.id,
      onDelete: async () => {
        await deleteRoomComment(room.id, roomMessage.id, comment.id);
        onUpdate((current) => ({...current, comments: current.comments?.filter(({id}) => id !== comment.id)}));
        onRefreshMessage().catch(() => undefined);
      },
      onUpdate: async (data) => {
        const edited = await updateRoomComment(room.id, roomMessage.id, comment.id, {
          content: data.content,
          mentioned_user_ids: data.mentioned_user_ids,
        });
        onUpdate((current) => ({
          ...current,
          comments: current.comments?.map((item) => (item.id === comment.id ? edited : item)),
        }));
      },
      saveKind: 'room_comment',
    }),
    onCreate: createComment,
  };

  return {animateLike, canWrite, checkPermission, comments, loadLikes, self, source, toggleLike, toggleReaction};
};

export default useChannelInteractions;
