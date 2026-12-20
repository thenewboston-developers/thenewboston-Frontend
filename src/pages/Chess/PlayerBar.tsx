import {ReactNode} from 'react';
import {mdiRobotOutline} from '@mdi/js';
import Icon from '@mdi/react';

import Avatar from 'components/Avatar';
import {ChessMatch, ChessPlayer, ChessSide} from 'types/chess';

import * as S from './MatchStyles';
import Piece, {PIECE_NAMES} from './Piece';
import {formatRatingDelta, POOL_LABELS, SIDE_LABELS} from './utils';

interface Props {
  // The pieces this player has taken, as lowercase letters from pawn to queen
  captured: string[];
  clock: ReactNode;
  // How many pawns' worth of material this player is ahead, or zero
  lead: number;
  name: string;
  // Missing for the computer
  player: ChessPlayer | null;
  ratings?: ChessMatch['ratings'];
  self: boolean;
  side: ChessSide;
}

const describe = (captured: string[]): string => {
  const counts = new Map<string, number>();
  captured.forEach((kind) => counts.set(kind, (counts.get(kind) ?? 0) + 1));
  return Array.from(counts, ([kind, count]) => `${count} ${PIECE_NAMES[kind]}${count > 1 ? 's' : ''}`).join(', ');
};

export const PlayerFace = ({player, side}: {player: ChessPlayer | null; side?: ChessSide}) => (
  <S.Face $computer={!player}>
    {player ? (
      <Avatar fallbackName={player.username} size="38px" src={player.avatar} />
    ) : (
      <Icon aria-hidden path={mdiRobotOutline} size="22px" />
    )}
    {side && <S.FaceSide $white={side === 'white'} title={`Plays ${SIDE_LABELS[side].toLowerCase()}`} />}
  </S.Face>
);

const PlayerBar = ({captured, clock, lead, name, player, ratings, self, side}: Props) => {
  const rating = ratings?.[side];
  let summary = captured.length ? `Has taken ${describe(captured)}` : 'Has taken nothing yet';
  if (lead > 0) summary += `, ahead by ${lead}`;
  return (
    <S.Player>
      <PlayerFace player={player} side={side} />
      <S.PlayerText>
        <S.PlayerName>
          <strong>{name}</strong>
          {self && <span> (you)</span>}
          {ratings && rating && (
            <S.PlayerRating title={`${POOL_LABELS[ratings.pool]} Elo`}>
              {rating.rating}
              {rating.delta !== null && (
                <S.RatingChange $delta={rating.delta}> {formatRatingDelta(rating.delta)}</S.RatingChange>
              )}
            </S.PlayerRating>
          )}
        </S.PlayerName>
        <S.Captured aria-label={summary} role="img">
          {captured.map((kind, index) => (
            <Piece
              data-gap={index > 0 && captured[index - 1] !== kind}
              key={index}
              piece={side === 'white' ? kind : kind.toUpperCase()}
            />
          ))}
          {lead > 0 && <S.Material>+{lead}</S.Material>}
        </S.Captured>
      </S.PlayerText>
      {clock}
    </S.Player>
  );
};

export default PlayerBar;
