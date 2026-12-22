import {ReactNode, useId} from 'react';

import GameInvite from 'components/GameInvite';
import ShareResult from 'components/GameShare/ShareResult';
import type {RewardGame} from 'types/gameEarnings';

import {type BoardMatch, getPublicBoardPath} from './publicBoard';
import ResultArtwork from './ResultArtwork';
import * as S from './Styles';

export type GameResultOutcome = 'win' | 'loss' | 'draw' | 'complete';

interface GameResultScore {
  label: string;
  value: number;
  winner?: boolean;
}

interface ResultShare {
  detail?: string;
  game: RewardGame;
  match: BoardMatch & {status: string};
}

interface Props {
  // Replaces the default trophy crest, for games with their own result artwork
  artwork?: ReactNode;
  children: ReactNode;
  description?: ReactNode;
  game?: string;
  outcome: GameResultOutcome;
  scoreLabel?: string;
  scores?: [GameResultScore, GameResultScore];
  share?: ResultShare;
  title: ReactNode;
}

const OUTCOME_LABELS: Record<GameResultOutcome, string> = {
  complete: 'Final result',
  draw: 'Draw',
  loss: 'Match complete',
  win: 'Victory',
};

export const getGameResultOutcome = (
  winner: string | number | null | undefined,
  viewer: string | number | null | undefined,
): GameResultOutcome => {
  if (viewer == null) return 'complete';
  if (winner == null) return 'draw';
  return winner === viewer ? 'win' : 'loss';
};

// The sharer's score comes first, even if they played second or lost.
export const getGameResultScore = (first: number, second: number, playedSecond: boolean) =>
  playedSecond ? `${second}–${first}` : `${first}–${second}`;

// Only member games with a public spectator board can link directly to the match.
// All other results share a summary and point friends to the lobby.
const ResultSharing = ({detail, game, match, outcome}: ResultShare & {outcome: GameResultOutcome}) => {
  const finished = match.status === 'finished' || (game === 'connect_five' && match.status.startsWith('finished_'));
  if (!finished || outcome === 'complete') return null;

  const summary = match.mode === 'computer' ? [detail, 'vs. computer'].filter(Boolean).join(' · ') : detail;

  return (
    <S.ShareRow>
      <ShareResult detail={summary} game={game} matchPath={getPublicBoardPath(game, match)} outcome={outcome} />
      <GameInvite game={game} />
    </S.ShareRow>
  );
};

export const GameResultActions = S.Actions;
export const GameResultNote = S.Note;

const GameResultPanel = ({
  artwork,
  children,
  description,
  game,
  outcome,
  scoreLabel = 'Final score',
  scores,
  share,
  title,
}: Props) => {
  const titleId = useId();
  const totalScore = scores ? scores[0].value + scores[1].value : 0;

  return (
    <S.Panel $victory={outcome === 'win'} aria-labelledby={titleId} data-outcome={outcome}>
      <S.Header>
        <S.HeadingGroup aria-atomic="true" role="status">
          <S.Eyebrow>
            {game && <span>{game}</span>}
            <strong>{OUTCOME_LABELS[outcome]}</strong>
          </S.Eyebrow>
          <S.Title id={titleId}>{title}</S.Title>
          {description && <S.Description>{description}</S.Description>}
        </S.HeadingGroup>
        <S.Artwork>{artwork ?? <ResultArtwork outcome={outcome} />}</S.Artwork>
      </S.Header>
      {scores && (
        <S.Scoreboard aria-label={scoreLabel} role="group">
          <S.ScoreLabel>{scoreLabel}</S.ScoreLabel>
          <S.ScorePlayers>
            {scores.map(({label, value, winner}, index) => (
              <S.ScorePlayer $opponent={index === 1} $winner={!!winner} key={index}>
                <S.ScoreName>
                  <S.PlayerMarker aria-hidden="true" />
                  {label}
                  {winner && <S.WinnerBadge>Winner</S.WinnerBadge>}
                </S.ScoreName>
                <S.ScoreValue>{value.toLocaleString()}</S.ScoreValue>
              </S.ScorePlayer>
            ))}
            <S.ScoreVersus aria-hidden="true">vs</S.ScoreVersus>
          </S.ScorePlayers>
          <S.ScoreTrack aria-hidden="true">
            <S.ScoreShare style={{width: `${totalScore ? (scores[0].value / totalScore) * 100 : 50}%`}} />
          </S.ScoreTrack>
        </S.Scoreboard>
      )}
      <S.Content>
        {children}
        {share && <ResultSharing {...share} outcome={outcome} />}
      </S.Content>
    </S.Panel>
  );
};

export default GameResultPanel;
