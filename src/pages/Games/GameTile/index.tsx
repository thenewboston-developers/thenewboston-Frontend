import {ReactNode} from 'react';
import {ArrowRight} from 'lucide-react';

import {SFC} from 'types';
import {captureAnalyticsEvent} from 'utils/analytics';
import {analyticsTarget} from 'utils/analyticsAttributes';

import {CatalogGame} from '../catalog';

import * as S from './Styles';

export interface GameTileProps {
  // What this visitor most needs to know about the game right now, shown over its cover
  badge?: {icon?: ReactNode; label: string; tone: 'calm' | 'go'};
  game: CatalogGame;
  // A game of the visitor's own that is still open: the tile then leads straight back to it
  resume?: {action: string; path: string};
  // The few facts that decide whether to play: what it costs and who can
  terms: string;
  termsNote?: string;
}

const GameTile: SFC<GameTileProps> = ({badge, className, game, resume, terms, termsNote}) => {
  const [width, height] = game.artSize;
  const action = resume?.action ?? 'Play';
  let label = game.kind === 'casino' ? 'play with TNB' : 'play now';
  if (game.playChips) label = 'play with free chips';
  if (resume) label = `${action.toLowerCase()} your game`;

  return (
    <S.Tile
      {...analyticsTarget(game.id)}
      $accent={game.accent}
      $tint={game.tint}
      aria-label={`${game.name}, ${label}`}
      className={className}
      onClick={() =>
        captureAnalyticsEvent('game_selected', {game: game.id, source: resume ? 'games_hub_resume' : 'games_hub'})
      }
      to={resume?.path ?? game.path}
    >
      <S.Art>
        <S.Cover
          alt={game.artDescription}
          decoding="async"
          height={height}
          loading="lazy"
          src={game.art}
          width={width}
        />
        {badge && (
          <S.Badge $tone={badge.tone}>
            {badge.icon}
            {badge.label}
          </S.Badge>
        )}
      </S.Art>
      <S.Body>
        <S.Category>{game.category}</S.Category>
        <S.Name>{game.name}</S.Name>
        <S.Description>{game.description}</S.Description>
        <S.Footer>
          {/* A game that is already open needs no terms: the way back to it takes the whole row */}
          {!resume && (
            <S.Terms>
              {terms}
              {termsNote && <S.TermsNote>{termsNote}</S.TermsNote>}
            </S.Terms>
          )}
          <S.Play $wide={!!resume}>
            <S.PlayLabel $wide={!!resume}>{action}</S.PlayLabel>
            <ArrowRight aria-hidden="true" size={16} strokeWidth={2.5} />
          </S.Play>
        </S.Footer>
      </S.Body>
    </S.Tile>
  );
};

export default GameTile;
