import {useEffect, useState} from 'react';
import {Download} from 'lucide-react';

import ShareActions from 'components/GameShare/ShareActions';
import {useRequireAuthentication} from 'hooks';
import PostModal from 'modals/PostModal';
import {CometlineToday} from 'types/cometline';

import {Landing} from '../game/Game';
import {COMETS} from '../theme';
import {count, getShareText} from '../words';

import drawPoster from './drawPoster';
import * as S from './Styles';

interface ShareProps {
  close(): void;
  landing: Landing;
  today: CometlineToday;
}

const PATH = '/cometline/home';

const Share = ({close, landing, today}: ShareProps) => {
  const [picture, setPicture] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);
  const requireAuthentication = useRequireAuthentication();
  const {flying} = today.hangar;
  const {name, number} = today.sky;
  const text = getShareText(landing, today.sky);
  const url = new URL(PATH, window.location.origin).href;

  useEffect(() => {
    setPicture(drawPoster(landing, {name, number}, COMETS[flying] ?? COMETS.first_light));
  }, [flying, landing, name, number]);

  const handleFeed = () => {
    if (requireAuthentication('share a result to the feed')) setPosting(true);
    else close();
  };

  if (posting) return <PostModal close={close} feedDraft={`${text}\n${url}`} />;

  return (
    <S.Modal close={close} header="Share your flight">
      <S.Body>
        <S.Preview>
          {picture && (
            <img alt={`${name}: ${count(landing.stars, 'star')}, ${count(landing.score, 'point')}`} src={picture} />
          )}
          <S.Text>{text}</S.Text>
        </S.Preview>
        {picture && (
          <S.Save download={`cometline-${number}.png`} href={picture}>
            <Download aria-hidden="true" size={17} />
            Save the picture
          </S.Save>
        )}
        <ShareActions onFeed={handleFeed} text={text} title="Cometline" url={url} />
      </S.Body>
    </S.Modal>
  );
};

export default Share;
