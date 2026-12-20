import {useState} from 'react';
import {mdiCommentTextOutline, mdiDotsVertical, mdiHeart, mdiHeartOutline} from '@mdi/js';
import {SmilePlus} from 'lucide-react';

import PostReactions from 'components/PostReactions';
import usePostReactions, {QUICK_REACTIONS} from 'components/PostReactions/usePostReactions';
import SaveButton from 'components/SaveButton';
import {Post as TPost, SFC} from 'types';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';
import {shortDate} from 'utils/dates';

import Comments from './Comments';
import PostBody from './PostBody';
import * as S from './Styles';
import TransferInfo from './TransferInfo';
import usePostActions from './usePostActions';

export interface PostProps {
  // The comment a notification points to, which is scrolled into view and highlighted
  highlightedCommentId?: number | null;
  post: TPost;
}

const Post: SFC<PostProps> = ({className, highlightedCommentId, post}) => {
  const [isOpenCommentBox, setIsOpenCommentBox] = useState(true);
  const {animateLike, handleLikeClick, isOwner, menuOptions, modals, toggleLikesModal} = usePostActions(post);
  const {toggleReaction} = usePostReactions(post);
  const {created_date, is_liked, like_count, owner, price_amount, price_currency, recipient, tip_amounts} = post;
  const isTransferPost = !!(recipient && price_amount && price_currency);
  const likeLabel = `${like_count.toLocaleString()} ${like_count === 1 ? 'like' : 'likes'}`;

  const handleCommentToggleClick = () => {
    setIsOpenCommentBox(!isOpenCommentBox);
  };

  return (
    <>
      <S.Container {...analyticsArea('post')} className={className}>
        <S.Top>
          <S.UserLabel
            avatar={owner.avatar}
            avatarSize="40px"
            description={shortDate(created_date, true)}
            id={owner.id}
            username={owner.username}
          />
          <S.TopActions>
            <SaveButton kind="post" targetId={post.id} />
            <S.DropdownMenu icon={mdiDotsVertical} options={menuOptions} />
          </S.TopActions>
        </S.Top>
        {isTransferPost && (
          <TransferInfo
            owner={owner}
            priceAmount={price_amount!}
            priceCurrency={price_currency!}
            recipient={recipient!}
          />
        )}
        <PostBody post={post} />
        <S.Reactions>
          <PostReactions post={post} />
        </S.Reactions>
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
              {isOpenCommentBox ? 'Hide Comments' : 'Comment'}
            </S.CommentToggle>
            <S.ReactionPicker
              displayMode="plain"
              label="Add a reaction"
              onSelect={toggleReaction}
              quickEmojis={QUICK_REACTIONS}
            >
              <SmilePlus aria-hidden size={18} />
              React
            </S.ReactionPicker>
          </S.ActionsLeft>
          {tip_amounts && tip_amounts.length > 0 && <S.TipAmounts tipAmounts={tip_amounts} />}
        </S.ActionsContainer>
        {isOpenCommentBox && (
          <Comments highlightedCommentId={highlightedCommentId} isPostOwner={isOwner} postId={post.id} />
        )}
      </S.Container>
      {modals}
    </>
  );
};

export default Post;
