import {useDispatch, useSelector} from 'react-redux';

import {togglePostReaction} from 'dispatchers/posts';
import {useRequireAuthentication} from 'hooks';
import {getSelf} from 'selectors/state';
import {AppDispatch, Post, PostReaction} from 'types';
import {extractErrorMessage} from 'utils/forms';
import {displayErrorToast} from 'utils/toasts';

// One click away wherever a reaction can be added. The heart is left to the like, which a post has apart from these.
export const QUICK_REACTIONS = ['👍', '😂', '🔥', '🎉', '👀', '🙏', '💯', '😮'];

/** Who reacted with an emoji, for the member that points at it: "You, alice and 3 others reacted with 🔥" */
export const getReactionLabel = ({count, emoji, user_ids, usernames}: PostReaction, selfId: number | null): string => {
  const isOwn = selfId !== null && user_ids.includes(selfId);
  // The API names the first few. The member is among everyone else, so "You" is said for certain.
  const others = usernames.filter((_username, index) => user_ids[index] !== selfId);
  const names = isOwn ? ['You', ...others] : others;
  const unnamed = count - names.length;
  if (unnamed > 0) names.push(unnamed === 1 ? '1 other' : `${unnamed.toLocaleString()} others`);
  const people = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
  return `${people ?? 'Someone'} reacted with ${emoji}`;
};

/** The reactions of a post, and what adds one of the member's own to them or takes it away again. */
const usePostReactions = (post: Post) => {
  const dispatch = useDispatch<AppDispatch>();
  const requireAuthentication = useRequireAuthentication();
  const self = useSelector(getSelf);

  const toggleReaction = async (emoji: string) => {
    if (!requireAuthentication('react to this post')) return;

    try {
      await dispatch(togglePostReaction(post, emoji));
    } catch (error: any) {
      const data = error?.response?.data;
      displayErrorToast(extractErrorMessage(data?.emoji) ?? extractErrorMessage(data?.detail) ?? 'Error reacting');
    }
  };

  return {reactions: post.reactions ?? [], selfId: self.id, toggleReaction};
};

export default usePostReactions;
