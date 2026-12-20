import {createSlice, PayloadAction} from '@reduxjs/toolkit';

import {POSTS} from 'constants/store';
import {PaginatedResponse, Post, PostReaction, Posts, RememberedFeed, TipAmount} from 'types';

const initialState: Posts = {
  feed: null,
  hasMore: false,
  isLoading: false,
  next: null,
  posts: [],
};

// A post can be open on its own page while the feed the reader came from is remembered
const findPosts = ({feed, posts}: Posts, id: number): Post[] =>
  [...posts, ...(feed?.posts ?? [])].filter((post) => post.id === id);

const posts = createSlice({
  initialState,
  name: POSTS,
  reducers: {
    // A post as everyone sees it, so without whether the viewer likes it. That is kept for a post that is loaded
    // already and starts out as "no" for a new one. An update of a post that is not loaded has nothing to change.
    receivePost: (state, {payload}: PayloadAction<{isNew: boolean; post: Omit<Post, 'is_liked'>}>) => {
      const index = state.posts.findIndex(({id}) => id === payload.post.id);
      if (index >= 0) state.posts[index] = {...payload.post, is_liked: state.posts[index].is_liked};
      else if (payload.isNew) state.posts.unshift({...payload.post, is_liked: false});
    },
    rememberFeed: (state, {payload}: PayloadAction<Pick<RememberedFeed, 'position' | 'time' | 'userId'>>) => {
      state.feed = {...payload, hasMore: state.hasMore, posts: state.posts.filter(({recipient}) => !recipient)};
    },
    resetPosts: (state) => {
      state.hasMore = false;
      state.isLoading = false;
      state.next = null;
      state.posts = [];
    },
    // Puts back the remembered feed, or only its latest posts
    restoreFeed: (state, {payload: limit}: PayloadAction<number>) => {
      if (!state.feed) return;
      const {hasMore, posts: remembered} = state.feed;
      state.hasMore = hasMore || remembered.length > limit;
      state.isLoading = false;
      state.next = null;
      state.posts = remembered
        .slice()
        .sort((a, b) => b.id - a.id)
        .slice(0, limit);
      state.feed = null;
    },
    setPost: (state, {payload}: PayloadAction<Post>) => {
      const rememberedIndex = state.feed?.posts.findIndex(({id}) => id === payload.id) ?? -1;
      if (state.feed && rememberedIndex >= 0) state.feed.posts[rememberedIndex] = payload;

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
    // Brings the loaded posts in line with the latest page, including the ones that were deleted since
    syncPosts: (state, {payload}: PayloadAction<{posts: Post[]; removedIds: number[]}>) => {
      const incoming = new Map(payload.posts.map((post) => [post.id, post]));
      const removed = new Set(payload.removedIds);
      state.posts = state.posts
        .filter(({id}) => !incoming.has(id) && !removed.has(id))
        .concat(Array.from(incoming.values()));
    },
    unsetPost: (state, {payload: id}: PayloadAction<number>) => {
      state.posts = state.posts.filter((post) => post.id !== id);
      if (state.feed) state.feed.posts = state.feed.posts.filter((post) => post.id !== id);
    },
    updatePostLikeStatus: (state, {payload}: PayloadAction<{isLiked?: boolean; likeCount: number; postId: number}>) => {
      findPosts(state, payload.postId).forEach((post) => {
        // Left out when someone else liked the post
        if (payload.isLiked !== undefined) post.is_liked = payload.isLiked;
        post.like_count = payload.likeCount;
      });
    },
    updatePostReactions: (state, {payload}: PayloadAction<{postId: number; reactions: PostReaction[]}>) => {
      findPosts(state, payload.postId).forEach((post) => {
        post.reactions = payload.reactions;
      });
    },
    updatePostTipAmounts: (state, {payload}: PayloadAction<{postId: number; tipAmounts: TipAmount[]}>) => {
      findPosts(state, payload.postId).forEach((post) => {
        post.tip_amounts = payload.tipAmounts;
      });
    },
  },
});

export const {
  receivePost,
  rememberFeed,
  resetPosts,
  restoreFeed,
  setPost,
  setPosts,
  startLoading,
  stopLoading,
  syncPosts,
  unsetPost,
  updatePostLikeStatus,
  updatePostReactions,
  updatePostTipAmounts,
} = posts.actions;
export default posts.reducer;
