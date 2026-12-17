import {useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {useNavigate} from 'react-router-dom';
import {mdiCommentTextOutline, mdiDotsHorizontal, mdiDotsVertical, mdiHeart, mdiHeartOutline} from '@mdi/js';
import {Coins} from 'lucide-react';

import ContentWithMentions from 'components/ContentWithMentions';
import {deletePost, likePost, unlikePost} from 'dispatchers/posts';
import {ToastType} from 'enums';
import {useRequireAuthentication, useToggle} from 'hooks';
import PostLikesModal from 'modals/PostLikesModal';
import PostModal from 'modals/PostModal';
import {getComments, getSelf} from 'selectors/state';
import {AppDispatch, Post as TPost, SFC} from 'types';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';
import {shortDate} from 'utils/dates';
import {displayErrorToast, displayToast} from 'utils/toasts';
import {extractYouTubeVideoId} from 'utils/youtube';

import Comments from './Comments';
import Message from './Message';
import PostImages from './PostImages';
import * as S from './Styles';
import TransferInfo from './TransferInfo';

export interface PostProps {
  // The comment a notification points to, which is scrolled into view and highlighted
  highlightedCommentId?: number | null;
  inFeed?: boolean;
  post: TPost;
}

const CONTENT_PREVIEW_LENGTH = 400;

const Post: SFC<PostProps> = ({className, highlightedCommentId, inFeed = false, post}) => {
  const [animateLike, setAnimateLike] = useState(false);
  const [isOpenCommentBox, setIsOpenCommentBox] = useState(!inFeed);
  const [likesModalIsOpen, toggleLikesModal] = useToggle(false);
  const [postModalIsOpen, togglePostModal] = useToggle(false);
  const [showFullContent, setShowFullContent] = useState(false);
  const [startTipping, setStartTipping] = useState(false);
  const comments = useSelector(getComments);
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const requireAuthentication = useRequireAuthentication();
  const self = useSelector(getSelf);

  const {
    content,
    created_date,
    id,
    images,
    is_liked,
    like_count,
    mentioned_users,
    owner,
    price_amount,
    price_currency,
    recipient,
    tip_amounts: coin_transfer_amounts,
  } = post;
  const isLongContent = content.length > CONTENT_PREVIEW_LENGTH;
  const isTransferPost = !!(recipient && price_amount && price_currency);
  const isOwner = owner.id === self.id;
  const commentAction = isOpenCommentBox ? 'Hide Comments' : 'Comment';
  const youtubeVideoId = extractYouTubeVideoId(content);
  const commentsForPost = Object.values(comments)
    .filter((comment) => comment.post === id)
    .sort((a, b) => new Date(a.created_date).getTime() - new Date(b.created_date).getTime());
  const Container = inFeed ? Message : S.Container;
  const commentLabel =
    commentsForPost.length === 1 ? '1 comment' : `${commentsForPost.length.toLocaleString()} comments`;
  const likeLabel = `${like_count.toLocaleString()} ${like_count === 1 ? 'like' : 'likes'}`;

  const handleCommentToggleClick = () => {
    setStartTipping(false);
    setIsOpenCommentBox(!isOpenCommentBox);
  };

  const handleCopyAsJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify({...post, comments: commentsForPost}, null, 2));
      displayToast('Post JSON copied.', ToastType.SUCCESS);
    } catch (error) {
      displayErrorToast('Error copying post JSON');
    }
  };

  const handleDelete = async () => {
    try {
      await dispatch(deletePost(id));
      displayToast('Post deleted!', ToastType.SUCCESS);
    } catch (error) {
      displayErrorToast('Error deleting post');
    }
  };

  const handleGoToPost = () => {
    navigate(`/posts/${id}`);
  };

  const handleLikeClick = async () => {
    if (!requireAuthentication('like this post')) return;

    try {
      if (is_liked) {
        await dispatch(unlikePost(id));
      } else {
        // Trigger animation only when liking
        setAnimateLike(true);
        setTimeout(() => setAnimateLike(false), 600);
        await dispatch(likePost(id));
      }
    } catch (error) {
      displayErrorToast('Error updating like status');
    }
  };

  const toggleShowFullContent = () => {
    setShowFullContent(!showFullContent);
  };

  const menuOptions = [
    {
      label: 'Go to post',
      onClick: handleGoToPost,
    },
    {
      label: 'Copy as JSON',
      onClick: handleCopyAsJson,
    },
    ...(isOwner
      ? [
          {
            label: 'Edit',
            onClick: togglePostModal,
          },
        ]
      : []),
    ...(isOwner
      ? [
          {
            label: 'Delete',
            onClick: handleDelete,
          },
        ]
      : []),
  ];

  const renderDropdownMenu = () => {
    if (menuOptions.length === 0) return null;
    return <S.DropdownMenu icon={inFeed ? mdiDotsHorizontal : mdiDotsVertical} options={menuOptions} />;
  };

  return (
    <>
      <Container {...analyticsArea('post')} className={className}>
        <S.Top>
          <S.UserLabel
            avatar={owner.avatar}
            avatarSize="40px"
            description={
              inFeed
                ? new Date(created_date).toLocaleTimeString(undefined, {timeStyle: 'short'})
                : shortDate(created_date, true)
            }
            fallbackName={inFeed ? owner.username : undefined}
            id={owner.id}
            username={owner.username}
          />
          {renderDropdownMenu()}
        </S.Top>
        {isTransferPost && (
          <TransferInfo
            owner={owner}
            priceAmount={price_amount!}
            priceCurrency={price_currency!}
            recipient={recipient!}
          />
        )}
        {/* A post can be only images */}
        {content ? (
          <S.Content>
            <S.TextContent>
              <ContentWithMentions
                content={
                  isLongContent && !showFullContent ? content.substring(0, CONTENT_PREVIEW_LENGTH) + '...' : content
                }
                mentionedUsers={mentioned_users || []}
              />
              {isLongContent && (
                <S.TextLink
                  {...analyticsTarget('see_more')}
                  aria-expanded={showFullContent}
                  onClick={toggleShowFullContent}
                  type="button"
                >
                  {showFullContent ? 'See less' : 'See more'}
                </S.TextLink>
              )}
            </S.TextContent>
          </S.Content>
        ) : null}
        {youtubeVideoId ? (
          <S.VideoWrapper>
            <S.VideoPlayer
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              loading="lazy"
              src={`https://www.youtube.com/embed/${youtubeVideoId}`}
              title="YouTube video player"
            />
          </S.VideoWrapper>
        ) : null}
        <PostImages images={images} />
        <S.ActionsContainer>
          <S.ActionsLeft>
            <S.LikeWrapper>
              <S.LikeButton
                {...analyticsTarget('like')}
                $animate={animateLike}
                $isLiked={is_liked}
                aria-label="Like"
                aria-pressed={is_liked}
                onClick={handleLikeClick}
                type="button"
              >
                <S.LikeIcon
                  $animate={animateLike}
                  icon={is_liked ? mdiHeart : mdiHeartOutline}
                  size={20}
                  totalSize="unset"
                />
              </S.LikeButton>
              <S.LikeCount
                {...analyticsTarget('like_count')}
                aria-label={likeLabel}
                onClick={toggleLikesModal}
                type="button"
              >
                {likeLabel}
              </S.LikeCount>
            </S.LikeWrapper>
            <S.CommentToggle
              {...analyticsTarget('comments')}
              aria-expanded={isOpenCommentBox}
              onClick={handleCommentToggleClick}
              type="button"
            >
              <S.ActionIcon icon={mdiCommentTextOutline} size={18} totalSize="unset" />
              {inFeed && !isOpenCommentBox && commentsForPost.length ? commentLabel : commentAction}
            </S.CommentToggle>
            {inFeed && self.id && !isOwner && !isOpenCommentBox && (
              <S.CommentToggle
                {...analyticsTarget('tip')}
                onClick={() => {
                  setStartTipping(true);
                  setIsOpenCommentBox(true);
                }}
                type="button"
              >
                <Coins aria-hidden size={16} /> Tip
              </S.CommentToggle>
            )}
          </S.ActionsLeft>
          {coin_transfer_amounts && coin_transfer_amounts.length > 0 && (
            <S.TipAmounts tipAmounts={coin_transfer_amounts} />
          )}
        </S.ActionsContainer>
        {isOpenCommentBox && (
          <Comments
            highlightedCommentId={highlightedCommentId}
            isPostOwner={isOwner}
            postId={post.id}
            startTipping={startTipping}
          />
        )}
      </Container>
      {likesModalIsOpen ? (
        <PostLikesModal
          close={toggleLikesModal}
          likeCount={like_count}
          onLike={is_liked ? undefined : handleLikeClick}
          postId={post.id}
        />
      ) : null}
      {postModalIsOpen ? <PostModal close={togglePostModal} post={post} /> : null}
    </>
  );
};

export default Post;
