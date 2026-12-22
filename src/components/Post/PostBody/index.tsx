import {useState} from 'react';

import ContentWithMentions from 'components/ContentWithMentions';
import {Post as TPost, SFC} from 'types';
import {analyticsTarget} from 'utils/analyticsAttributes';
import {extractYouTubeVideoId} from 'utils/youtube';

import PostImages from '../PostImages';
import PostVideo from '../PostVideo';

import GamePreview from './GamePreview';
import * as S from './Styles';

export interface PostBodyProps {
  post: TPost;
}

const CONTENT_PREVIEW_LENGTH = 400;

const PostBody: SFC<PostBodyProps> = ({post}) => {
  const [showFullContent, setShowFullContent] = useState(false);
  const {content, images, mentioned_users} = post;
  const isLongContent = content.length > CONTENT_PREVIEW_LENGTH;
  const youtubeVideoId = extractYouTubeVideoId(content);

  const toggleShowFullContent = () => {
    setShowFullContent(!showFullContent);
  };

  return (
    <>
      {/* A post can be only images */}
      {content ? (
        <S.Content>
          <ContentWithMentions
            content={isLongContent && !showFullContent ? content.substring(0, CONTENT_PREVIEW_LENGTH) + '...' : content}
            mentionedUsers={mentioned_users || []}
          />
          {!youtubeVideoId && (!isLongContent || showFullContent) && <GamePreview content={content} />}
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
        </S.Content>
      ) : null}
      {youtubeVideoId ? <PostVideo key={youtubeVideoId} videoId={youtubeVideoId} /> : null}
      <PostImages images={images} />
    </>
  );
};

export default PostBody;
