import {Post, SFC} from 'types';

import ReactionList from './ReactionList';
import usePostReactions from './usePostReactions';

export interface PostReactionsProps {
  post: Post;
}

/**
 * The emojis a post was answered with, each with how many members chose it. A click adds the member to an emoji or
 * takes them off it again. Takes up no room on a post that nobody reacted to.
 */
const PostReactions: SFC<PostReactionsProps> = ({className, post}) => {
  const {reactions, selfId, toggleReaction} = usePostReactions(post);

  return <ReactionList className={className} onToggle={toggleReaction} reactions={reactions} selfId={selfId} />;
};

export default PostReactions;
