import {
  createPost as _createPost,
  deletePost as _deletePost,
  getPost as _getPost,
  getPosts as _getPosts,
  getTipAmounts as _getTipAmounts,
  likePost as _likePost,
  setPostReaction as _setPostReaction,
  unlikePost as _unlikePost,
  updatePost as _updatePost,
} from 'api/posts';
import {store} from 'store';
import {setComments, syncComments} from 'store/comments';
import {setOutgoingPost, unsetOutgoingPost} from 'store/outgoingPosts';
import {
  resetPosts as _resetPosts,
  setPost,
  setPosts,
  startLoading,
  stopLoading,
  syncPosts,
  unsetPost,
  updatePostLikeStatus,
  updatePostReactions,
  updatePostTipAmounts,
} from 'store/posts';
import {
  AppDispatch,
  CreatePostRequest,
  GetPostsParams,
  PaginatedResponse,
  Post,
  PostReaction,
  PostReadSerializer,
  UpdatePostRequest,
} from 'types';
import {isCancellationError} from 'utils/errors';
import {extractErrorMessage} from 'utils/forms';
import {getNextUrlFromState} from 'utils/urls';

// Posts that are sent in the background wait for each other, so one that hangs must not hold up the rest for good
const SEND_TIMEOUT = 30 * 1000;

// The posts that are sent one after another arrive in that order
let previousSend: Promise<unknown> = Promise.resolve();

const getLatestId = (posts: {id: number}[]): number => Math.max(0, ...posts.map(({id}) => id));

// The API sends the comments along with each post, the store keeps them apart
const separateComments = ({results}: PaginatedResponse<PostReadSerializer>) => ({
  comments: results.flatMap((post) => post.comments ?? []),
  posts: results.map(({comments, ...post}): Post => post),
});

export const createPost = (data: CreatePostRequest, timeout?: number) => async (dispatch: AppDispatch) => {
  const responseData = await _createPost(data, timeout);
  delete responseData.comments;
  dispatch(setPost(responseData));
};

export const deletePost = (id: number) => async (dispatch: AppDispatch) => {
  await _deletePost(id);
  dispatch(unsetPost(id));
};

export const resetPosts = () => (dispatch: AppDispatch) => {
  dispatch(_resetPosts());
};

export const getPost = (postId: number, abortSignal?: AbortSignal) => async (dispatch: AppDispatch) => {
  const responseData = await _getPost(postId);
  const {comments = [], ...postDetails} = responseData;
  // By now the store may hold the posts of another page, which this one is not a part of
  if (abortSignal?.aborted) return postDetails;

  if (comments.length) {
    dispatch(setComments(comments));
  }

  dispatch(setPost(postDetails));
  return postDetails;
};

export const getPosts = (params?: GetPostsParams, abortSignal?: AbortSignal) => async (dispatch: AppDispatch) => {
  dispatch(startLoading());

  try {
    const nextURL = params?.before_id !== undefined ? '' : getNextUrlFromState(store.getState().posts);
    const responseData = await _getPosts(nextURL, params, abortSignal);
    if (abortSignal?.aborted) return;

    const {comments, posts} = separateComments(responseData);
    if (comments.length) dispatch(setComments(comments));
    dispatch(setPosts({...responseData, results: posts}));
    return responseData;
  } catch (error: any) {
    if (!abortSignal?.aborted) dispatch(stopLoading());

    // Don't throw if the request was aborted
    if (!isCancellationError(error)) {
      throw error;
    }
  }
};

// What was added, changed or removed during a request is more recent than the response, so it stays the way it is
const isUntouched = <T>(before: T | undefined, now: T | undefined) => before === now;

/**
 * Brings the loaded posts of the home feed in line with its latest page: new, changed and deleted posts and comments.
 * The socket reports the same changes as they happen, this makes up for the ones it missed. `completeUntilId` is the
 * last post before the time in which it may have missed some. Returns the latest post that the API knows about.
 */
export const refreshFeed =
  (abortSignal: AbortSignal, completeUntilId: number | null = null) =>
  async (dispatch: AppDispatch): Promise<number | undefined> => {
    const before = store.getState();
    const page = await _getPosts('', {is_transfer: false}, abortSignal);
    if (abortSignal.aborted) return;

    const now = store.getState();
    const {comments, posts} = separateComments(page);
    const commentIds = new Set(comments.map(({id}) => id));
    const postIds = new Set(posts.map(({id}) => id));
    const latestId = getLatestId(posts);
    const oldestId = page.next ? Math.min(...Array.from(postIds)) : 0;
    const postsBefore = new Map(before.posts.posts.map((post) => [post.id, post]));
    const postsNow = new Map(now.posts.posts.map((post) => [post.id, post]));
    const knownPosts = before.posts.posts.filter(({recipient}) => !recipient);

    dispatch(
      syncComments({
        comments: comments.filter(({id}) => isUntouched(before.comments[id], now.comments[id])),
        removedIds: Object.values(before.comments)
          .filter(({id, post}) => postIds.has(post) && !commentIds.has(id))
          .map(({id}) => id),
      }),
    );

    const results = posts.filter(({id}) => isUntouched(postsBefore.get(id), postsNow.get(id)));
    const isComplete = completeUntilId === null || completeUntilId >= oldestId;
    if (page.next && knownPosts.length && (!isComplete || knownPosts.every(({id}) => id < oldestId))) {
      // More was posted in the meantime than fits on a page. Start over instead of leaving a hole in the conversation.
      dispatch(_resetPosts());
      const touched = now.posts.posts.filter(
        (post) => post.id >= oldestId && !isUntouched(postsBefore.get(post.id), post),
      );
      dispatch(setPosts({...page, results: [...touched, ...results]}));
      return latestId;
    }

    dispatch(
      syncPosts({
        posts: results,
        removedIds: knownPosts.filter(({id}) => id >= oldestId && !postIds.has(id)).map(({id}) => id),
      }),
    );
    return latestId;
  };

/**
 * Sends a text post in the background. Until it has arrived, and when it fails, it is listed as an outgoing post.
 * The key of a failed post sends that one again.
 */
export const sendPost =
  (content: string, key: string = `${Date.now()}-${Math.random()}`) =>
  async (dispatch: AppDispatch) => {
    const outgoingPost = {content, created_date: new Date().toISOString(), error: null, key};
    dispatch(setOutgoingPost(outgoingPost));

    const isListed = () => store.getState().outgoingPosts.some((post) => post.key === key);
    const send = previousSend.then(async () => {
      // Signing out empties the list, and the next user must not send what is left of it
      if (isListed()) await dispatch(createPost({content, image_ids: []}, SEND_TIMEOUT));
    });
    previousSend = send.catch(() => undefined);

    try {
      await send;
      dispatch(unsetOutgoingPost(key));
    } catch (error: any) {
      // Gone when the post did arrive after all, or when its author signed out
      if (!isListed()) return;

      const data = error?.response?.data;
      const reason = extractErrorMessage(data?.content) ?? extractErrorMessage(data?.detail);
      dispatch(setOutgoingPost({...outgoingPost, error: reason ?? 'Check your connection.'}));
    }
  };

export const updatePost = (id: number, data: UpdatePostRequest) => async (dispatch: AppDispatch) => {
  const responseData = await _updatePost(id, data);

  const comments = responseData.comments || [];
  dispatch(setComments(comments));
  delete responseData.comments;

  dispatch(setPost(responseData));
};

export const likePost = (postId: number) => async (dispatch: AppDispatch) => {
  const state = store.getState();
  const post = state.posts.posts.find((p) => p.id === postId);

  if (!post) return;

  // Optimistically update the UI
  dispatch(
    updatePostLikeStatus({
      postId,
      isLiked: true,
      likeCount: post.like_count + 1,
    }),
  );

  try {
    await _likePost(postId);
  } catch (error) {
    // Revert on error
    dispatch(
      updatePostLikeStatus({
        postId,
        isLiked: false,
        likeCount: post.like_count,
      }),
    );
    throw error;
  }
};

export const unlikePost = (postId: number) => async (dispatch: AppDispatch) => {
  const state = store.getState();
  const post = state.posts.posts.find((p) => p.id === postId);

  if (!post) return;

  // Optimistically update the UI
  dispatch(
    updatePostLikeStatus({
      postId,
      isLiked: false,
      likeCount: post.like_count - 1,
    }),
  );

  try {
    await _unlikePost(postId);
  } catch (error) {
    // Revert on error
    dispatch(
      updatePostLikeStatus({
        postId,
        isLiked: true,
        likeCount: post.like_count,
      }),
    );
    throw error;
  }
};

// The reactions of a post after one member added an emoji to them or took theirs away
const getReactionsAfter = (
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

/**
 * Adds the emoji to what the member answered a post with, or takes it away when it is one of theirs already. The
 * post shows the change right away, and goes back to how it was when the API refuses it.
 */
export const togglePostReaction = (post: Post, emoji: string) => async (dispatch: AppDispatch) => {
  const {id, username} = store.getState().self;
  if (!id || !username) return;

  const before = post.reactions ?? [];
  const isAdded = !before.find((reaction) => reaction.emoji === emoji)?.user_ids.includes(id);
  dispatch(
    updatePostReactions({postId: post.id, reactions: getReactionsAfter(before, emoji, isAdded, {id, username})}),
  );

  try {
    const reactions = await _setPostReaction(post.id, emoji, isAdded);
    dispatch(updatePostReactions({postId: post.id, reactions}));
  } catch (error) {
    dispatch(updatePostReactions({postId: post.id, reactions: before}));
    throw error;
  }
};

export const updateTipAmounts = (postId: number) => async (dispatch: AppDispatch) => {
  const responseData = await _getTipAmounts(postId);
  dispatch(
    updatePostTipAmounts({
      postId,
      tipAmounts: responseData.tip_amounts,
    }),
  );
};
