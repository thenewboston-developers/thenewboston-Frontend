import {Link} from 'react-router-dom';
import {ArrowUpRight, Play} from 'lucide-react';
import styled from 'styled-components';

import {getPublicBoardPath} from 'components/GameResultPanel/publicBoard';
import {getGameId} from 'constants/gameRoutes';
import {findGame} from 'pages/Games/catalog';
import {shadows} from 'styles';

const Preview = styled(Link)<{$tint: string}>`
  align-items: center;
  background: ${({$tint}) => $tint};
  border-radius: 14px;
  color: white;
  display: flex;
  gap: 14px;
  line-height: 1.4;
  margin-top: 10px;
  max-width: 390px;
  overflow: hidden;
  padding-right: 14px;
  white-space: normal;

  &:hover {
    filter: brightness(1.14);
    text-decoration: none;
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }

  img {
    align-self: stretch;
    object-fit: cover;
    width: 32%;
  }

  span {
    flex: 1;
    font-size: 13px;
    padding: 12px 0;
  }

  strong {
    display: block;
    font-size: 16px;
    margin-bottom: 3px;
  }

  svg {
    flex-shrink: 0;
  }
`;

// Only preview an exact local game URL on its own line. Never fetch match data or trust a caption as a verified score.
export const getGamePreview = (content: string) => {
  const last = content.slice(content.lastIndexOf('\n') + 1).trim();
  if (!last.startsWith(window.location.origin + '/')) return null;
  const path = last.slice(window.location.origin.length);
  const game = findGame(getGameId(path.split('/')[1]));
  if (!game) return null;

  if (path === game.path) return {action: 'Play now', game, path};
  if (game.id === 'startrail' && /^\/startrail\/home\?date=\d{4}-\d{2}-\d{2}$/.test(path)) {
    const date = path.slice(-10);
    const parsed = new Date(`${date}T00:00:00Z`);
    if (Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date)
      return {action: 'Play this daily puzzle', game, path};
    return null;
  }
  if (game.id === 'startrail' && /^\/startrail\/home\?seed=(0|[1-9]\d{0,9})$/.test(path)) {
    if (Number(path.split('=')[1]) <= 4294967295) return {action: 'Play this practice puzzle', game, path};
    return null;
  }
  if (game.id === 'tribes' && /^\/tribes\/tournaments\/[1-9]\d*\/history$/.test(path)) {
    return {action: 'See standings', game, path};
  }
  const id = Number(path.split('/')[3]);
  if (getPublicBoardPath(game.id, {id, mode: 'human'}) !== path) return null;
  return {action: 'View match', game, path};
};

const GamePreview = ({content}: {content: string}) => {
  const preview = getGamePreview(content);
  if (!preview) return null;
  const {action, game, path} = preview;

  return (
    <Preview $tint={game.tint} to={path}>
      <img alt="" height={80} loading="lazy" src={game.art} width={124} />
      <span>
        <strong>{game.name}</strong>
        {action}
      </span>
      {path === game.path ? <Play aria-hidden size={19} /> : <ArrowUpRight aria-hidden size={22} />}
    </Preview>
  );
};

export default GamePreview;
