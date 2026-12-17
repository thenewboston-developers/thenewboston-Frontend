import {createSlice, PayloadAction} from '@reduxjs/toolkit';

import {POSTS} from 'constants/store';
import {PaginatedResponse, Post, Posts, TipAmount} from 'types';

const initialState: Posts = {
  hasMore: false,
  isLoading: false,
  next: null,
  posts: [],
};

const posts = createSlice({
  initialState,
  name: POSTS,
  reducers: {
    resetPosts: (state) => {
      state.hasMore = false;
      state.isLoading = false;
      state.next = null;
      state.posts = [];
    },
    setPost: (state, {payload}: PayloadAction<Post>) => {
      const existingPostIndex = state.posts.findIndex((post) => post.id === payload.id);
      if (existingPostIndex >= 0) {
        state.posts[existingPostIndex] = payload;
      } else {
        state.posts.unshift(payload);
      }
    },
    setPosts: (state, {payload}: PayloadAction<PaginatedResponse<Post>>) => {
      state.hasMore = !!payload.next;
      state.isLoading = false;
      state.next = payload.next;
      // A post can arrive locally while a page containing it is in flight.
      const existing = new Set(state.posts.map(({id}) => id));
      state.posts.push(...payload.results.filter(({id}) => !existing.has(id)));
    },
    startLoading: (state) => {
      state.isLoading = true;
    },
    stopLoading: (state) => {
      state.isLoading = false;
    },
    unsetPost: (state, {payload: id}: PayloadAction<number>) => {
      state.posts = state.posts.filter((post) => post.id !== id);
    },
    updatePostLikeStatus: (state, {payload}: PayloadAction<{postId: number; isLiked: boolean; likeCount: number}>) => {
      const post = state.posts.find((p) => p.id === payload.postId);
      if (post) {
        post.is_liked = payload.isLiked;
        post.like_count = payload.likeCount;
      }
    },
    updatePostTipAmounts: (state, {payload}: PayloadAction<{postId: number; tipAmounts: TipAmount[]}>) => {
      const post = state.posts.find((p) => p.id === payload.postId);
      if (post) {
        post.tip_amounts = payload.tipAmounts;
      }
    },
  },
});

export const {
  resetPosts,
  setPost,
  setPosts,
  startLoading,
  stopLoading,
  unsetPost,
  updatePostLikeStatus,
  updatePostTipAmounts,
} = posts.actions;
export default posts.reducer;
