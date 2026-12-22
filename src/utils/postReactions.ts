import {PostReaction} from 'types';

// The reactions of a post after one member added an emoji to them or took theirs away
export const getReactionsAfter = (
  reactions: PostReaction[],
  emoji: string,
  isAdded: boolean,
  user: {id: number; username: string},
): PostReaction[] => {
  const existing = reactions.find((reaction) => reaction.emoji === emoji);
  if (!isAdded) {
    return reactions
      .map((reaction) =>
        reaction !== existing
          ? reaction
          : {
              ...reaction,
              count: reaction.count - 1,
              user_ids: reaction.user_ids.filter((id) => id !== user.id),
              usernames: reaction.usernames.filter((username) => username !== user.username),
            },
      )
      .filter(({count}) => count > 0);
  }
  if (!existing) return [...reactions, {count: 1, emoji, user_ids: [user.id], usernames: [user.username]}];
  return reactions.map((reaction) =>
    reaction !== existing
      ? reaction
      : {
          ...reaction,
          count: reaction.count + 1,
          user_ids: [...reaction.user_ids, user.id],
          usernames: [...reaction.usernames, user.username],
        },
  );
};
