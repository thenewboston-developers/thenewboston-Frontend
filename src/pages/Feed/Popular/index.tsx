import {MouseEvent, useEffect, useState} from 'react';
import {Heart, MessageCircle} from 'lucide-react';

import {getPopularPosts} from 'api/posts';
import Avatar from 'components/Avatar';
import {PopularPost} from 'types';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';
import {getSmallAvatar} from 'utils/avatars';

import * as S from './Styles';

interface PopularProps {
  membersReady: boolean;
  // Returns whether the post could be shown in the conversation. Its own page opens otherwise.
  onSelect(postId: number): boolean;
}

const Popular = ({membersReady, onSelect}: PopularProps) => {
  const [posts, setPosts] = useState<PopularPost[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    (async () => {
      try {
        setPosts(await getPopularPosts(controller.signal));
      } catch {
        // Nice to have, so the page goes without it
      }
    })();

    return () => controller.abort();
  }, []);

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
        {posts.map(({comment_count, content, cover_image, id, like_count, owner}) => (
          <li key={id}>
            <S.Item
              {...analyticsTarget('popular_post')}
              onClick={(event) => handleClick(event, id)}
              state={{fromFeed: true}}
              to={`/posts/${id}`}
            >
              <S.Details>
                <S.Author>
                  <Avatar fallbackName={owner.username} loading="lazy" size="18px" src={getSmallAvatar(owner)} />
                  <S.Username>{owner.username}</S.Username>
                </S.Author>
                <S.Excerpt>{content || 'Shared a photo'}</S.Excerpt>
                <S.Responses>
                  {like_count > 0 && (
                    <S.Response aria-label={`${like_count} ${like_count === 1 ? 'like' : 'likes'}`}>
                      <Heart aria-hidden size={13} /> {like_count.toLocaleString()}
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
        ))}
      </S.List>
    </S.Container>
  );
};

export default Popular;
