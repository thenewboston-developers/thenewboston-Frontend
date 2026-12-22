import {useEffect, useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {mdiHeart, mdiHeartOutline} from '@mdi/js';
import {Coins, MessageCircle, SmilePlus} from 'lucide-react';

import Avatar from 'components/Avatar';
import Comments, {CommentsRequest} from 'components/Post/Comments';
import ReactionList from 'components/PostReactions/ReactionList';
import {QUICK_REACTIONS} from 'components/PostReactions/usePostReactions';
import {ToastType} from 'enums';
import PostLikesModal from 'modals/PostLikesModal';
import * as Feed from 'pages/Feed/Message/Styles';
import {analyticsTarget} from 'utils/analyticsAttributes';
import {getSmallAvatar} from 'utils/avatars';
import {getTimeAgo} from 'utils/dates';
import {getRoomMessagePath} from 'utils/rooms';
import {displayErrorToast, displayToast} from 'utils/toasts';

import Message, {MessageProps} from '../Thread/Message';

import useChannelInteractions, {ChannelInteractionsProps} from './useChannelInteractions';

interface ChannelMessageProps extends MessageProps, ChannelInteractionsProps {
  highlightedCommentId?: number | null;
}

const ChannelMessage = ({
  highlightedCommentId,
  isJoining,
  onBeginInteraction,
  onJoin,
  onRefreshMessage,
  onUpdate,
  room,
  roomMessage,
  ...messageProps
}: ChannelMessageProps) => {
  const [commentsRequest, setCommentsRequest] = useState<CommentsRequest | null>(null);
  const [likesOpen, setLikesOpen] = useState(false);
  const [showComments, setShowComments] = useState(!!highlightedCommentId);
  const {animateLike, canWrite, checkPermission, comments, loadLikes, self, source, toggleLike, toggleReaction} =
    useChannelInteractions({isJoining, onBeginInteraction, onJoin, onRefreshMessage, onUpdate, room, roomMessage});
  const isOwner = self.id === roomMessage.sender.id;
  const isLiked = roomMessage.is_liked ?? false;
  const likeCount = roomMessage.like_count ?? 0;
  const messagePath = getRoomMessagePath(room.id, roomMessage.id);
  const navigate = useNavigate();
  const reactions = roomMessage.reactions ?? [];

  useEffect(() => {
    if (highlightedCommentId) setShowComments(true);
  }, [highlightedCommentId]);

  const copy = async (text: string, name: string) => {
    try {
      await navigator.clipboard.writeText(text);
      displayToast(`${name} copied.`, ToastType.SUCCESS);
    } catch {
      displayErrorToast(`Error copying ${name.toLowerCase()}`);
    }
  };

  const openComments = (action: CommentsRequest['action']) => {
    if (action === 'tip' && !checkPermission('comment on this post')) return;
    setCommentsRequest({action});
    setShowComments(true);
  };

  const toggleComments = () => {
    setCommentsRequest(null);
    setShowComments(!showComments);
  };

  const renderActions = () => (
    <>
      {QUICK_REACTIONS.slice(0, 3).map((emoji) => (
        <Feed.QuickReaction
          {...analyticsTarget('quick_reaction')}
          aria-label={`React with ${emoji}`}
          key={emoji}
          onClick={() => toggleReaction(emoji)}
          title={`React with ${emoji}`}
          type="button"
        >
          {emoji}
        </Feed.QuickReaction>
      ))}
      <Feed.ReactionPicker
        $isRepeatedBelow={reactions.length > 0}
        displayMode="plain"
        label="Add a reaction"
        onSelect={toggleReaction}
        quickEmojis={QUICK_REACTIONS}
      >
        <SmilePlus aria-hidden size={18} />
      </Feed.ReactionPicker>
      <Feed.Divider aria-hidden />
      <Feed.Action
        {...analyticsTarget('like')}
        $isLiked={isLiked}
        $isRepeatedBelow={likeCount > 0}
        aria-label="Like"
        aria-pressed={isLiked}
        onClick={toggleLike}
        title={isLiked ? 'Unlike' : 'Like'}
        type="button"
      >
        <Feed.LikeIcon $animate={animateLike} icon={isLiked ? mdiHeart : mdiHeartOutline} size={19} totalSize="unset" />
      </Feed.Action>
      <Feed.Action
        {...analyticsTarget('comment')}
        $isRepeatedBelow={comments.length > 0}
        aria-label="Comment"
        onClick={() => openComments('comment')}
        title="Comment"
        type="button"
      >
        <MessageCircle aria-hidden size={18} />
      </Feed.Action>
      {canWrite && !isOwner && (
        <Feed.Action
          {...analyticsTarget('tip')}
          aria-label="Tip"
          onClick={() => openComments('tip')}
          title="Tip"
          type="button"
        >
          <Coins aria-hidden size={18} />
        </Feed.Action>
      )}
    </>
  );

  const renderCommentSummary = () => {
    if (!comments.length && !showComments) return null;
    const commenters = new Map<number, (typeof comments)[number]['owner']>();
    for (let index = comments.length - 1; index >= 0 && commenters.size < 3; index -= 1)
      commenters.set(comments[index].owner.id, comments[index].owner);
    const latest = comments[comments.length - 1];

    return (
      <Feed.CommentSummary
        {...analyticsTarget('comments')}
        aria-expanded={showComments}
        onClick={toggleComments}
        type="button"
      >
        {!!commenters.size && (
          <Feed.Commenters>
            {Array.from(commenters.values(), (commenter) => (
              <Avatar
                fallbackName={commenter.username}
                key={commenter.id}
                loading="lazy"
                size="20px"
                src={getSmallAvatar(commenter)}
              />
            ))}
          </Feed.Commenters>
        )}
        <Feed.CommentCount>
          {showComments
            ? 'Hide comments'
            : `${comments.length.toLocaleString()} ${comments.length === 1 ? 'comment' : 'comments'}`}
        </Feed.CommentCount>
        {!showComments && latest && (
          <>
            <Feed.CommentPreview>
              <Feed.CommentAuthor>{latest.owner.username}:</Feed.CommentAuthor>{' '}
              {latest.content.replace(/\s+/g, ' ').trim().slice(0, 140)}
            </Feed.CommentPreview>
            <Feed.LastComment>{getTimeAgo(latest.created_date)}</Feed.LastComment>
          </>
        )}
      </Feed.CommentSummary>
    );
  };

  const renderFooter = () => (
    <>
      {likeCount > 0 && (
        <Feed.Likes $isLiked={isLiked}>
          <Feed.LikesHeart
            {...analyticsTarget('like')}
            aria-label={isLiked ? 'Unlike' : 'Like this too'}
            onClick={toggleLike}
            type="button"
          >
            <Feed.LikeIcon
              $animate={animateLike}
              icon={isLiked ? mdiHeart : mdiHeartOutline}
              size={15}
              totalSize="unset"
            />
          </Feed.LikesHeart>
          <Feed.LikesCount
            {...analyticsTarget('like_count')}
            aria-label={`${likeCount.toLocaleString()} ${likeCount === 1 ? 'like' : 'likes'}`}
            onClick={() => setLikesOpen(true)}
            title="See who liked this"
            type="button"
          >
            {likeCount.toLocaleString()}
          </Feed.LikesCount>
        </Feed.Likes>
      )}
      <ReactionList onToggle={toggleReaction} reactions={reactions} selfId={self.id} />
      {!!roomMessage.tip_amounts?.length && <Feed.TipAmounts tipAmounts={roomMessage.tip_amounts} />}
      {renderCommentSummary()}
    </>
  );

  return (
    <Message
      {...messageProps}
      actions={renderActions()}
      extraMenuOptions={[
        {label: 'Go to post', onClick: () => navigate(messagePath)},
        ...(roomMessage.content.trim() ? [{label: 'Copy text', onClick: () => copy(roomMessage.content, 'Text')}] : []),
        {label: 'Copy link', onClick: () => copy(`${window.location.origin}${messagePath}`, 'Link')},
        {label: 'Copy as JSON', onClick: () => copy(JSON.stringify(roomMessage, null, 2), 'Post JSON')},
      ]}
      footer={renderFooter()}
      messagePath={messagePath}
    >
      {showComments && (
        <Feed.Comments>
          <Comments
            highlightedCommentId={highlightedCommentId}
            isPostOwner={isOwner}
            postId={roomMessage.id}
            request={commentsRequest}
            source={source}
          />
        </Feed.Comments>
      )}
      {likesOpen && (
        <PostLikesModal
          close={() => setLikesOpen(false)}
          likeCount={likeCount}
          loadLikes={loadLikes}
          onLike={isLiked ? undefined : toggleLike}
          postId={roomMessage.id}
        />
      )}
    </Message>
  );
};

export default ChannelMessage;
