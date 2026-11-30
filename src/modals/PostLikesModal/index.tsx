import {useCallback, useEffect, useRef, useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {Heart} from 'lucide-react';

import {createFollower, deleteFollower} from 'api/followers';
import {getPostLikes} from 'api/postLikes';
import Loader from 'components/Loader';
import Skeleton from 'components/Skeleton';
import {getUserStats} from 'dispatchers/userStats';
import {useRequireAuthentication} from 'hooks';
import {getSelf} from 'selectors/state';
import {AppDispatch, PostLike, SFC} from 'types';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';
import {displayErrorToast} from 'utils/toasts';

import * as S from './Styles';

export interface PostLikesModalProps {
  close(): void;
  // The number of likes the post is known to have, which gives the list its size while it loads
  likeCount?: number;
  // Likes the post for the viewer. With it, a post nobody has liked yet offers to be the first.
  onLike?(): Promise<void> | void;
  postId: number;
}

const MAX_SKELETON_ROWS = 6;

const PostLikesModal: SFC<PostLikesModalProps> = ({className, close, likeCount, onLike, postId}) => {
  const [count, setCount] = useState<number | null>(null);
  // What the viewer changed here: user id -> whether the viewer follows them now
  const [followChanges, setFollowChanges] = useState<{[userId: number]: boolean}>({});
  const [hasError, setHasError] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  // The user who was followed with the pointer still on the button, which does not offer to unfollow until it leaves
  const [justFollowedUserId, setJustFollowedUserId] = useState<number | null>(null);
  const [likes, setLikes] = useState<PostLike[]>([]);
  const [page, setPage] = useState(1);
  const [pendingUserIds, setPendingUserIds] = useState<number[]>([]);
  const dispatch = useDispatch<AppDispatch>();
  const listRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef(0);
  const requireAuthentication = useRequireAuthentication();
  const self = useSelector(getSelf);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const canObserve = typeof IntersectionObserver !== 'undefined';

  const fetchLikes = useCallback(async () => {
    requestRef.current += 1;
    const request = requestRef.current;
    setHasError(false);
    setIsLoading(true);

    try {
      const response = await getPostLikes({page: 1, post: postId});
      if (request !== requestRef.current) return;
      setCount(response.count);
      setHasMore(!!response.next);
      setLikes(response.results);
      setPage(1);
    } catch (error) {
      if (request === requestRef.current) setHasError(true);
    } finally {
      if (request === requestRef.current) setIsLoading(false);
    }
  }, [postId]);

  const fetchMoreLikes = useCallback(async () => {
    if (!hasMore || isLoading || isLoadingMore) return;

    const request = requestRef.current;
    setIsLoadingMore(true);

    try {
      const response = await getPostLikes({page: page + 1, post: postId});
      if (request !== requestRef.current) return;
      setCount(response.count);
      setHasMore(!!response.next);
      // A like given while the list is open moves the pages, so a row can come back a second time
      setLikes((current) => {
        const knownIds = new Set(current.map(({id}) => id));
        return [...current, ...response.results.filter(({id}) => !knownIds.has(id))];
      });
      setPage(page + 1);
    } catch (error) {
      if (request !== requestRef.current) return;
      setHasMore(false);
      displayErrorToast('Error fetching more likes');
    } finally {
      setIsLoadingMore(false);
    }
  }, [hasMore, isLoading, isLoadingMore, page, postId]);

  useEffect(() => {
    fetchLikes();
  }, [fetchLikes]);

  // The next page is fetched when the end of the list scrolls into view
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!canObserve || !hasMore || !sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) fetchMoreLikes();
      },
      {root: listRef.current, rootMargin: '120px'},
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [canObserve, fetchMoreLikes, hasMore]);

  const handleFollowClick = async (like: PostLike, isFollowing: boolean) => {
    const {user} = like;
    if (!requireAuthentication(`follow ${user.username}`)) return;

    // Shown at once and taken back if the request fails
    setFollowChanges((current) => ({...current, [user.id]: !isFollowing}));
    setJustFollowedUserId(isFollowing ? null : user.id);
    setPendingUserIds((current) => [...current, user.id]);

    try {
      if (isFollowing) await deleteFollower(user.id);
      else await createFollower({following: user.id});
      if (self.id) dispatch(getUserStats(self.id)).catch(() => undefined);
    } catch (error) {
      setFollowChanges((current) => ({...current, [user.id]: isFollowing}));
      displayErrorToast(isFollowing ? `Error unfollowing ${user.username}` : `Error following ${user.username}`);
    } finally {
      setPendingUserIds((current) => current.filter((userId) => userId !== user.id));
    }
  };

  const handleLikeClick = async () => {
    await onLike?.();
    fetchLikes();
  };

  const renderEmpty = () => (
    <S.Message>
      <S.MessageIcon>
        <Heart aria-hidden size={24} strokeWidth={2} />
      </S.MessageIcon>
      <S.MessageTitle>No likes yet</S.MessageTitle>
      <S.MessageText>{onLike ? 'Be the first to like this post.' : 'Nobody has liked this post so far.'}</S.MessageText>
      {onLike ? (
        <S.MessageButton {...analyticsTarget('like')} onClick={handleLikeClick} type="button">
          <Heart aria-hidden size={16} strokeWidth={2.25} />
          Like this post
        </S.MessageButton>
      ) : null}
    </S.Message>
  );

  const renderError = () => (
    <S.Message role="alert">
      <S.MessageTitle>The likes could not be loaded</S.MessageTitle>
      <S.MessageText>Check your connection and try again.</S.MessageText>
      <S.MessageButton onClick={fetchLikes} type="button">
        Try again
      </S.MessageButton>
    </S.Message>
  );

  const renderFollowButton = (like: PostLike) => {
    const {user} = like;
    if (user.id === self.id) return null;

    const isFollowing = followChanges[user.id] ?? !!like.self_following;

    return (
      <S.FollowButton
        {...analyticsTarget(isFollowing ? 'unfollow' : 'follow')}
        $isFollowing={isFollowing}
        $offersUnfollow={isFollowing && justFollowedUserId !== user.id}
        aria-label={`${isFollowing ? 'Unfollow' : 'Follow'} ${user.username}`}
        aria-pressed={isFollowing}
        disabled={pendingUserIds.includes(user.id)}
        onClick={() => handleFollowClick(like, isFollowing)}
        onPointerLeave={() => setJustFollowedUserId((current) => (current === user.id ? null : current))}
        type="button"
      >
        {isFollowing ? (
          <>
            <S.FollowingText>Following</S.FollowingText>
            <S.UnfollowText>Unfollow</S.UnfollowText>
          </>
        ) : (
          'Follow'
        )}
      </S.FollowButton>
    );
  };

  const renderLike = (like: PostLike) => {
    const {user} = like;
    const bio = user.bio?.trim();

    return (
      <S.Row key={like.id}>
        <S.UserLink onClick={close} to={`/profile/${user.id}`}>
          <S.Avatar size="44px" src={user.avatar} />
          <S.UserText>
            <S.UsernameRow>
              <S.Username>{user.username}</S.Username>
              {user.id === self.id ? <S.You>You</S.You> : null}
            </S.UsernameRow>
            {bio ? <S.Bio>{bio}</S.Bio> : null}
          </S.UserText>
        </S.UserLink>
        {renderFollowButton(like)}
      </S.Row>
    );
  };

  const renderMore = () => {
    if (!hasMore) return null;

    if (canObserve || isLoadingMore) {
      return (
        <S.More ref={sentinelRef}>
          <Loader size={20} />
        </S.More>
      );
    }

    return (
      <S.More>
        <S.MessageButton onClick={fetchMoreLikes} type="button">
          Show more
        </S.MessageButton>
      </S.More>
    );
  };

  const renderSkeleton = () => {
    const rows = Math.max(1, Math.min(likeCount ?? 3, MAX_SKELETON_ROWS));

    return (
      <S.Rows aria-hidden>
        {Array.from({length: rows}, (_, index) => (
          <S.SkeletonRow key={index}>
            <Skeleton circle height={44} width={44} />
            <Skeleton height={14} width={96 + ((index * 37) % 64)} />
          </S.SkeletonRow>
        ))}
      </S.Rows>
    );
  };

  const renderContent = () => {
    if (isLoading) return renderSkeleton();
    if (hasError) return renderError();
    if (!likes.length) return renderEmpty();

    return (
      <>
        <S.Rows>{likes.map(renderLike)}</S.Rows>
        {renderMore()}
      </>
    );
  };

  const shownCount = count ?? likeCount;

  return (
    <S.Modal
      className={className}
      close={close}
      header={
        <>
          Likes
          {shownCount ? <S.Count>{shownCount.toLocaleString()}</S.Count> : null}
        </>
      }
    >
      <S.List {...analyticsArea('post_likes')} aria-busy={isLoading} ref={listRef}>
        {renderContent()}
      </S.List>
    </S.Modal>
  );
};

export default PostLikesModal;
