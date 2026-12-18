import {useState} from 'react';
import {Play} from 'lucide-react';

import {SFC} from 'types';
import {analyticsTarget} from 'utils/analyticsAttributes';
import {getYouTubeThumbnail} from 'utils/youtube';

import * as S from './Styles';

export interface PostVideoProps {
  videoId: string;
}

// The player of YouTube downloads over a megabyte of scripts, so a still stands in for it until it is asked to play
const PostVideo: SFC<PostVideoProps> = ({className, videoId}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const id = encodeURIComponent(videoId);

  return (
    <S.Container className={className}>
      {isPlaying ? (
        <S.Player
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          src={`https://www.youtube.com/embed/${id}?autoplay=1`}
          title="YouTube video player"
        />
      ) : (
        <S.PlayButton
          {...analyticsTarget('play_video')}
          aria-label="Play YouTube video"
          onClick={() => setIsPlaying(true)}
          type="button"
        >
          <S.Still alt="" decoding="async" loading="lazy" src={getYouTubeThumbnail(videoId)} />
          <S.PlayIcon>
            <Play aria-hidden fill="currentColor" size={26} strokeWidth={0} />
          </S.PlayIcon>
        </S.PlayButton>
      )}
    </S.Container>
  );
};

export default PostVideo;
