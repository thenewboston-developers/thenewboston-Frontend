import {SmilePlus} from 'lucide-react';

import {PostReaction, SFC} from 'types';
import {analyticsTarget} from 'utils/analyticsAttributes';

import * as S from './Styles';
import {getReactionLabel, QUICK_REACTIONS} from './usePostReactions';

interface ReactionListProps {
  onToggle(emoji: string): void;
  reactions: PostReaction[];
  selfId: number | null;
}

// The same accessible reaction pills in #general and every other channel. The caller owns the scoped API.
const ReactionList: SFC<ReactionListProps> = ({className, onToggle, reactions, selfId}) => {
  if (!reactions.length) return null;

  return (
    <S.Container aria-label="Reactions" className={className} role="group">
      {reactions.map((reaction) => {
        const isOwn = selfId !== null && reaction.user_ids.includes(selfId);
        const label = getReactionLabel(reaction, selfId);

        return (
          <S.Reaction
            {...analyticsTarget('reaction')}
            $isOwn={isOwn}
            aria-label={label}
            aria-pressed={isOwn}
            key={reaction.emoji}
            onClick={() => onToggle(reaction.emoji)}
            title={label}
            type="button"
          >
            <S.Emoji aria-hidden>{reaction.emoji}</S.Emoji>
            {reaction.count.toLocaleString()}
          </S.Reaction>
        );
      })}
      <S.Picker displayMode="plain" label="Add a reaction" onSelect={onToggle} quickEmojis={QUICK_REACTIONS}>
        <SmilePlus aria-hidden size={16} />
      </S.Picker>
    </S.Container>
  );
};

export default ReactionList;
