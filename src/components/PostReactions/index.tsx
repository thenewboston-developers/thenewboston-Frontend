import {SmilePlus} from 'lucide-react';

import {Post, SFC} from 'types';
import {analyticsTarget} from 'utils/analyticsAttributes';

import * as S from './Styles';
import usePostReactions, {getReactionLabel, QUICK_REACTIONS} from './usePostReactions';

export interface PostReactionsProps {
  post: Post;
}

/**
 * The emojis a post was answered with, each with how many members chose it. A click adds the member to an emoji or
 * takes them off it again. Takes up no room on a post that nobody reacted to.
 */
const PostReactions: SFC<PostReactionsProps> = ({className, post}) => {
  const {reactions, selfId, toggleReaction} = usePostReactions(post);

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
            onClick={() => toggleReaction(reaction.emoji)}
            title={label}
            type="button"
          >
            <S.Emoji aria-hidden>{reaction.emoji}</S.Emoji>
            {reaction.count.toLocaleString()}
          </S.Reaction>
        );
      })}
      <S.Picker displayMode="plain" label="Add a reaction" onSelect={toggleReaction} quickEmojis={QUICK_REACTIONS}>
        <SmilePlus aria-hidden size={16} />
      </S.Picker>
    </S.Container>
  );
};

export default PostReactions;
