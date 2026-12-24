import {useState} from 'react';

import {useRequireAuthentication} from 'hooks';
import PostModal from 'modals/PostModal';
import {findGame} from 'pages/Games/catalog';

import ShareActions from './ShareActions';
import type {Props} from './ShareResult';
import * as S from './Styles';

const RESULTS = {complete: 'Final result', draw: 'Draw', loss: 'Loss', win: 'Win'};

const ResultDialog = ({detail, game, matchPath, onClose, outcome}: Props & {onClose(): void}) => {
  const [posting, setPosting] = useState(false);
  const requireAuthentication = useRequireAuthentication();
  const entry = findGame(game);
  if (!entry) return null;

  // Never share the address bar. It can contain private match IDs, invite tokens or guest state.
  const path = matchPath || entry.path;
  const url = new URL(path, window.location.origin).href;
  const text = [`${entry.name} on thenewboston`, RESULTS[outcome], detail].filter(Boolean).join(' · ');
  let note = matchPath
    ? 'Includes a link to the public result.'
    : 'Friends get this summary and a link to play the game.';
  if (game === 'startrail') note = 'Friends get this summary and a link to the puzzle. Your route stays private.';
  const handleFeed = () => {
    if (requireAuthentication('share a result to the feed')) setPosting(true);
    else onClose();
  };

  if (posting) return <PostModal close={onClose} feedDraft={`${text}\n${url}`} />;

  return (
    <S.Modal close={onClose} header="Share result">
      <S.Body>
        <S.Card $tint={entry.tint}>
          <img alt="" src={entry.art} />
          <div>
            <strong>{entry.name}</strong>
            {[RESULTS[outcome], detail].filter(Boolean).join(' · ')}
          </div>
        </S.Card>
        <S.Note>{note}</S.Note>
        <ShareActions onFeed={handleFeed} text={text} title={`${entry.name} result`} url={url} />
      </S.Body>
    </S.Modal>
  );
};

export default ResultDialog;
