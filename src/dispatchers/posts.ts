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
import {setComments} from 'store/comments';
import {
  resetPosts as _resetPosts,
  setPost,
  setPosts,
  startLoading,
  stopLoading,
  unsetPost,
  updatePostLikeStatus,
  updatePostTipAmounts,
} from 'store/posts';
import {AppDispatch, CreatePostRequest, GetPostsParams, UpdatePostRequest} from 'types';
import {isCancellationError} from 'utils/errors';
import {getNextUrlFromState} from 'utils/urls';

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
  // Catching up at the bottom must not replace the paging state for older posts at the top.
  const catchingUp = params?.after_id !== undefined;
  if (!catchingUp) dispatch(startLoading());

  try {
    const nextURL = catchingUp || params?.before_id !== undefined ? '' : getNextUrlFromState(store.getState().posts);
    const responseData = await _getPosts(nextURL, params, abortSignal);
    if (abortSignal?.aborted) return;

    for (const post of responseData.results) {
      const comments = post.comments || [];
      if (comments.length) dispatch(setComments(comments));
      delete post.comments;
    }

    if (catchingUp) {
      // A post sent from this tab is already in the store, possibly with later local edits.
      const existing = new Set(store.getState().posts.posts.map(({id}) => id));
      for (const post of responseData.results) {
        if (!existing.has(post.id)) dispatch(setPost(post));
      }
    } else {
      dispatch(setPosts(responseData));
    }
    return responseData;
  } catch (error: any) {
    if (!catchingUp && !abortSignal?.aborted) dispatch(stopLoading());

    // Don't throw if the request was aborted
    if (!isCancellationError(error)) {
      throw error;
    }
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
