import {
  createPost as _createPost,
  deletePost as _deletePost,
  getPost as _getPost,
  getPosts as _getPosts,
  getTipAmounts as _getTipAmounts,
  likePost as _likePost,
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
  updatePostTipAmounts,
} from 'store/posts';
import {
  AppDispatch,
  CreatePostRequest,
  GetPostsParams,
  PaginatedResponse,
  Post,
  PostReadSerializer,
  UpdatePostRequest,
} from 'types';
import {isCancellationError} from 'utils/errors';
import {extractErrorMessage} from 'utils/forms';
import {getNextUrlFromState} from 'utils/urls';

// The posts that are sent one after another arrive in that order
let previousSend: Promise<unknown> = Promise.resolve();

// The API sends the comments along with each post, the store keeps them apart
const separateComments = ({results}: PaginatedResponse<PostReadSerializer>) => ({
  comments: results.flatMap((post) => post.comments ?? []),
  posts: results.map(({comments, ...post}): Post => post),
});

export const createPost = (data: CreatePostRequest) => async (dispatch: AppDispatch) => {
  const responseData = await _createPost(data);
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

export const getPost = (postId: number) => async (dispatch: AppDispatch) => {
  const responseData = await _getPost(postId);
  const {comments = [], ...postDetails} = responseData;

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

/**
 * Brings the loaded posts of the home feed in line with its latest page: new, changed and deleted posts and comments.
 * The socket reports the same changes as they happen, this makes up for the ones it missed. Posts and comments that
 * appeared while the request was on its way are left alone, since the response may be older than they are.
 */
export const refreshFeed = (abortSignal: AbortSignal) => async (dispatch: AppDispatch) => {
  const before = store.getState();
  const page = await _getPosts('', {is_transfer: false}, abortSignal);
  if (abortSignal.aborted) return;

  const {comments, posts} = separateComments(page);
  const commentIds = new Set(comments.map(({id}) => id));
  const postIds = new Set(posts.map(({id}) => id));
  const oldestId = page.next ? Math.min(...Array.from(postIds)) : 0;
  const knownPosts = before.posts.posts.filter(({recipient}) => !recipient);

  dispatch(
    syncComments({
      comments,
      removedIds: Object.values(before.comments)
        .filter(({id, post}) => postIds.has(post) && !commentIds.has(id))
        .map(({id}) => id),
    }),
  );

  if (page.next && knownPosts.length && knownPosts.every(({id}) => id < oldestId)) {
    // More was posted in the meantime than fits on a page. Start over instead of leaving a hole in the conversation.
    dispatch(_resetPosts());
    dispatch(setPosts({...page, results: posts}));
    return;
  }

  dispatch(
    syncPosts({
      posts,
      removedIds: knownPosts.filter(({id}) => id >= oldestId && !postIds.has(id)).map(({id}) => id),
    }),
  );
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

    const send = previousSend.then(() => dispatch(createPost({content, image_ids: []})));
    previousSend = send.catch(() => undefined);

    try {
      await send;
      dispatch(unsetOutgoingPost(key));
    } catch (error: any) {
      // Gone when the post did arrive after all, or when its author signed out
      if (!store.getState().outgoingPosts.some((post) => post.key === key)) return;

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

export const updateTipAmounts = (postId: number) => async (dispatch: AppDispatch) => {
  const responseData = await _getTipAmounts(postId);
  dispatch(
    updatePostTipAmounts({
      postId,
      tipAmounts: responseData.tip_amounts,
    }),
  );
};
