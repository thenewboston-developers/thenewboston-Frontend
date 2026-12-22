import {MouseEvent, useEffect, useMemo, useState} from 'react';
import {useSelector} from 'react-redux';
import {Heart, MessageCircle} from 'lucide-react';

import {getPopularPosts} from 'api/posts';
import {getRoomPopularPosts} from 'api/rooms';
import Avatar from 'components/Avatar';
import {useIsAuthenticated} from 'hooks';
import {getSelf} from 'selectors/state';
import {PopularPost} from 'types';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';
import {getSmallAvatar} from 'utils/avatars';
import {getRoomMessagePath} from 'utils/rooms';

import * as S from './Styles';

interface PopularProps {
  loadedPosts?: readonly (Pick<PopularPost, 'id'> & Partial<Pick<PopularPost, 'is_liked' | 'like_count'>>)[];
  membersReady: boolean;
  // Returns whether the post could be shown in the conversation. Its own page opens otherwise.
  onSelect(postId: number): boolean;
  roomId?: number;
}

const Popular = ({loadedPosts, membersReady, onSelect, roomId}: PopularProps) => {
  const [result, setResult] = useState<{posts: PopularPost[]; scope: string} | null>(null);
  const isAuthenticated = useIsAuthenticated();
  const loadedById = useMemo(() => new Map(loadedPosts?.map((post) => [post.id, post])), [loadedPosts]);
  const self = useSelector(getSelf);
  const scope = `${roomId ?? 'general'}:${isAuthenticated ? self.id : 'guest'}`;
  // Hide the previous channel or viewer's results immediately, before the next request starts.
  const posts = result?.scope === scope ? result.posts : [];

  useEffect(() => {
    const controller = new AbortController();

    (async () => {
      try {
        const popular = await (roomId === undefined
          ? getPopularPosts(controller.signal)
          : getRoomPopularPosts(roomId, controller.signal));
        if (!controller.signal.aborted) setResult({posts: popular, scope});
      } catch {
        // Nice to have, so the page goes without it
      }
    })();

    return () => controller.abort();
  }, [roomId, scope]);

  // Remember changes when a focused post is closed or leaves the loaded conversation window.
  useEffect(() => {
    setResult((current) => {
      if (current?.scope !== scope) return current;
      let changed = false;
      const updated = current.posts.map((post) => {
        const loaded = loadedById.get(post.id);
        const isLiked = loaded?.is_liked ?? post.is_liked;
        const likeCount = loaded?.like_count ?? post.like_count;
        if (isLiked === post.is_liked && likeCount === post.like_count) return post;
        changed = true;
        return {...post, is_liked: isLiked, like_count: likeCount};
      });
      return changed ? {...current, posts: updated} : current;
    });
  }, [loadedById, result?.posts, scope]);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>, postId: number) => {
    // A click that opens another tab or window is left to the browser
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (onSelect(postId)) event.preventDefault();
  };

  // Fetch in parallel, but wait for the list above to take its space before showing links below it.
  if (!membersReady || !posts.length) return null;

  return (
    <S.Container {...analyticsArea('popular_posts')} aria-labelledby="popular-posts">
      <S.Heading id="popular-posts">Popular this week</S.Heading>
      <S.List>
        {posts.map(({comment_count, content, cover_image, id, is_liked, like_count, owner}) => {
          // Use the same optimistic state as the open conversation, including failed-like rollbacks.
          const loaded = loadedById.get(id);
          const isLiked = isAuthenticated && (loaded?.is_liked ?? is_liked);
          const likeCount = loaded?.like_count ?? like_count;
          return (
            <li key={id}>
              <S.Item
                {...analyticsTarget('popular_post')}
                onClick={(event) => handleClick(event, id)}
                state={roomId === undefined ? {fromFeed: true} : undefined}
                to={roomId === undefined ? `/posts/${id}` : getRoomMessagePath(roomId, id)}
              >
                <S.Details>
                  <S.Author>
                    <Avatar fallbackName={owner.username} loading="lazy" size="18px" src={getSmallAvatar(owner)} />
                    <S.Username>{owner.username}</S.Username>
                  </S.Author>
                  <S.Excerpt>{content || 'Shared a photo'}</S.Excerpt>
                  <S.Responses>
                    {likeCount > 0 && (
                      <S.Response
                        $isLiked={isLiked}
                        aria-label={`${likeCount} ${likeCount === 1 ? 'like' : 'likes'}${isLiked ? ', liked by you' : ''}`}
                      >
                        <Heart aria-hidden fill={isLiked ? 'currentColor' : 'none'} size={13} />{' '}
                        {likeCount.toLocaleString()}
                      </S.Response>
                    )}
                    {comment_count > 0 && (
                      <S.Response aria-label={`${comment_count} ${comment_count === 1 ? 'comment' : 'comments'}`}>
                        <MessageCircle aria-hidden size={13} /> {comment_count.toLocaleString()}
                      </S.Response>
                    )}
                  </S.Responses>
                </S.Details>
                {cover_image && (
                  <S.Cover alt="" decoding="async" loading="lazy" src={cover_image.thumbnail || cover_image.image} />
                )}
              </S.Item>
            </li>
          );
        })}
      </S.List>
    </S.Container>
  );
};

export default Popular;
