import {memo, useState} from 'react';
import {mdiDotsHorizontal, mdiHeart, mdiHeartOutline} from '@mdi/js';
import {Coins, MessageCircle, SmilePlus} from 'lucide-react';

import Avatar from 'components/Avatar';
import Comments, {CommentsRequest} from 'components/Post/Comments';
import PostBody from 'components/Post/PostBody';
import usePostActions from 'components/Post/usePostActions';
import PostReactions from 'components/PostReactions';
import usePostReactions, {QUICK_REACTIONS} from 'components/PostReactions/usePostReactions';
import SaveButton from 'components/SaveButton';
import {Post, UserReadSerializer} from 'types';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';
import {getSmallAvatar} from 'utils/avatars';
import {getTimeAgo, longDate} from 'utils/dates';

import {isEdited} from '../messages';

import * as S from './Styles';

interface MessageProps {
  // Follows another message of the same author closely enough to go without a heading of its own
  isContinuation: boolean;
  isHighlighted: boolean;
  post: Post;
}

// More of a comment than fits on the line it is previewed on
const COMMENT_PREVIEW_LENGTH = 140;
// A post that shows up this soon after it was written arrived while the conversation was open
const FRESH_MS = 8000;
const MAX_COMMENTERS = 3;
// The reactions in the row of actions. The picker next to them has the rest.
const TOOLBAR_REACTIONS = QUICK_REACTIONS.slice(0, 3);

const Message = ({isContinuation, isHighlighted, post}: MessageProps) => {
  const [commentsRequest, setCommentsRequest] = useState<CommentsRequest | null>(null);
  // Decided once, so the post does not come in again when something about it changes
  const [isFresh] = useState(() => Math.abs(Date.now() - new Date(post.created_date).getTime()) < FRESH_MS);
  const [showComments, setShowComments] = useState(false);
  const {animateLike, comments, handleLikeClick, isOwner, menuOptions, modals, postPath, self, toggleLikesModal} =
    usePostActions(post);
  const {reactions, toggleReaction} = usePostReactions(post);
  const {created_date, id, is_liked, like_count, mentioned_users, owner, tip_amounts} = post;
  const commentLabel = comments.length === 1 ? '1 comment' : `${comments.length.toLocaleString()} comments`;
  const mentionsViewer = !isOwner && !!self.id && !!mentioned_users?.some((user) => user.id === self.id);
  const profilePath = `/profile/${owner.id}`;
  const time = new Date(created_date).toLocaleTimeString(undefined, {timeStyle: 'short'});

  const openComments = (action: CommentsRequest['action']) => {
    setCommentsRequest({action});
    setShowComments(true);
  };

  const toggleComments = () => {
    setCommentsRequest(null);
    setShowComments(!showComments);
  };

  const renderActions = () => (
    <S.Actions aria-label="Post actions" role="group">
      {TOOLBAR_REACTIONS.map((emoji) => (
        <S.QuickReaction
          {...analyticsTarget('quick_reaction')}
          aria-label={`React with ${emoji}`}
          key={emoji}
          onClick={() => toggleReaction(emoji)}
          title={`React with ${emoji}`}
          type="button"
        >
          {emoji}
        </S.QuickReaction>
      ))}
      <S.ReactionPicker
        $isRepeatedBelow={reactions.length > 0}
        displayMode="plain"
        label="Add a reaction"
        onSelect={toggleReaction}
        quickEmojis={QUICK_REACTIONS}
      >
        <SmilePlus aria-hidden size={18} />
      </S.ReactionPicker>
      <S.Divider aria-hidden />
      <S.Action
        {...analyticsTarget('like')}
        $isLiked={is_liked}
        $isRepeatedBelow={like_count > 0}
        aria-label="Like"
        aria-pressed={is_liked}
        onClick={handleLikeClick}
        title={is_liked ? 'Unlike' : 'Like'}
        type="button"
      >
        <S.LikeIcon $animate={animateLike} icon={is_liked ? mdiHeart : mdiHeartOutline} size={19} totalSize="unset" />
      </S.Action>
      <S.Action
        {...analyticsTarget('comment')}
        $isRepeatedBelow={comments.length > 0}
        aria-label="Comment"
        onClick={() => openComments('comment')}
        title="Comment"
        type="button"
      >
        <MessageCircle aria-hidden size={18} />
      </S.Action>
      {self.id && !isOwner && (
        <S.Action
          {...analyticsTarget('tip')}
          aria-label="Tip"
          onClick={() => openComments('tip')}
          title="Tip"
          type="button"
        >
          <Coins aria-hidden size={18} />
        </S.Action>
      )}
      <SaveButton kind="post" targetId={id} />
      <S.Menu icon={mdiDotsHorizontal} options={menuOptions} />
    </S.Actions>
  );

  const renderCommentSummary = () => {
    if (!comments.length && !showComments) return null;

    // The people who commented last, each of them once
    const commenters = new Map<number, UserReadSerializer>();
    for (let index = comments.length - 1; index >= 0 && commenters.size < MAX_COMMENTERS; index -= 1) {
      commenters.set(comments[index].owner.id, comments[index].owner);
    }
    const latest = comments[comments.length - 1];

    return (
      <S.CommentSummary
        {...analyticsTarget('comments')}
        aria-expanded={showComments}
        onClick={toggleComments}
        type="button"
      >
        {commenters.size > 0 && (
          <S.Commenters>
            {Array.from(commenters.values(), (commenter) => (
              <Avatar
                fallbackName={commenter.username}
                key={commenter.id}
                loading="lazy"
                size="20px"
                src={getSmallAvatar(commenter)}
              />
            ))}
          </S.Commenters>
        )}
        <S.CommentCount>{showComments ? 'Hide comments' : commentLabel}</S.CommentCount>
        {!showComments && latest && (
          <>
            {/* What was said last, so the thread can be followed without opening it */}
            <S.CommentPreview>
              <S.CommentAuthor>{latest.owner.username}:</S.CommentAuthor>{' '}
              {latest.content.replace(/\s+/g, ' ').trim().slice(0, COMMENT_PREVIEW_LENGTH)}
            </S.CommentPreview>
            <S.LastComment>{getTimeAgo(latest.created_date)}</S.LastComment>
          </>
        )}
      </S.CommentSummary>
    );
  };

  const renderLikes = () => {
    if (!like_count) return null;
    const likeLabel = `${like_count.toLocaleString()} ${like_count === 1 ? 'like' : 'likes'}`;

    return (
      <S.Likes $isLiked={is_liked}>
        <S.LikesHeart
          {...analyticsTarget('like')}
          aria-label={is_liked ? 'Unlike' : 'Like this too'}
          onClick={handleLikeClick}
          type="button"
        >
          <S.LikeIcon $animate={animateLike} icon={is_liked ? mdiHeart : mdiHeartOutline} size={15} totalSize="unset" />
        </S.LikesHeart>
        <S.LikesCount
          {...analyticsTarget('like_count')}
          aria-label={likeLabel}
          onClick={toggleLikesModal}
          title="See who liked this"
          type="button"
        >
          {like_count.toLocaleString()}
        </S.LikesCount>
      </S.Likes>
    );
  };

  return (
    <S.Container
      {...analyticsArea('post')}
      $isContinuation={isContinuation}
      $isFresh={isFresh && !isOwner}
      $isHighlighted={isHighlighted}
      $mentionsViewer={mentionsViewer}
      data-message={id}
    >
      {isContinuation ? (
        <S.SideTime
          aria-label={`Open post from ${time}`}
          state={{fromFeed: true}}
          title={longDate(created_date)}
          to={postPath}
        >
          {time}
        </S.SideTime>
      ) : (
        <>
          <S.AvatarLink aria-hidden tabIndex={-1} to={profilePath}>
            <Avatar fallbackName={owner.username} loading="lazy" size="40px" src={getSmallAvatar(owner)} />
          </S.AvatarLink>
          <S.Heading>
            <S.Username to={profilePath}>{owner.username}</S.Username>
            <S.Time
              aria-label={`Open post from ${time}`}
              state={{fromFeed: true}}
              title={longDate(created_date)}
              to={postPath}
            >
              {time}
            </S.Time>
            {isEdited(post) && <S.Edited title={longDate(post.modified_date)}>(edited)</S.Edited>}
          </S.Heading>
        </>
      )}
      <PostBody post={post} />
      <S.Footer>
        {renderLikes()}
        <PostReactions post={post} />
        {tip_amounts?.length > 0 && <S.TipAmounts tipAmounts={tip_amounts} />}
        {renderCommentSummary()}
        {renderActions()}
      </S.Footer>
      {showComments && (
        <S.Comments>
          <Comments isPostOwner={isOwner} postId={id} request={commentsRequest} />
        </S.Comments>
      )}
      {modals}
    </S.Container>
  );
};

// A change to one post must not draw the whole conversation again
export default memo(Message);
