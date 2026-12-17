import {combineReducers, configureStore} from '@reduxjs/toolkit';

import {createPost, getPost as getPostFromApi, getPosts} from 'api/posts';
import commentsReducer, {setComments, unsetComment} from 'store/comments';
import outgoingPostsReducer, {unsetOutgoingPost} from 'store/outgoingPosts';
import postsReducer, {receivePost, setPost, setPosts, unsetPost, updatePostLikeStatus} from 'store/posts';
import {Comment, Post} from 'types';

import {getPost, refreshFeed, sendPost} from './posts';

jest.mock('api/posts', () => ({createPost: jest.fn(), getPost: jest.fn(), getPosts: jest.fn()}));
jest.mock('store', () => ({store: {getState: () => mockStore.getState()}}));

const createStore = () =>
  configureStore({
    middleware: (getDefault) => getDefault({serializableCheck: false}),
    reducer: combineReducers({comments: commentsReducer, outgoingPosts: outgoingPostsReducer, posts: postsReducer}),
  });
let mockStore: ReturnType<typeof createStore>;

const post = (id: number, changes: object = {}) =>
  ({content: `Post ${id}`, id, is_liked: false, like_count: 0, owner: {id: 1}, recipient: null, ...changes}) as Post;
const comment = (id: number, postId: number) => ({content: `Comment ${id}`, id, post: postId}) as Comment;
const page = (results: object[], next: string | null = null) =>
  ({count: results.length, next, previous: null, results}) as any;
const ids = () => mockStore.getState().posts.posts.map(({id}) => id);
const signal = () => new AbortController().signal;

beforeEach(() => {
  mockStore = createStore();
  jest.mocked(createPost).mockReset();
  jest.mocked(getPosts).mockReset();
});

describe('refreshing the feed', () => {
  it('adds, changes and removes posts and comments, leaving older pages alone', async () => {
    mockStore.dispatch(setPosts(page([post(9), post(8), post(7), post(2)], '/next')));
    mockStore.dispatch(setComments([comment(1, 9), comment(2, 9), comment(3, 2)]));
    jest
      .mocked(getPosts)
      .mockResolvedValue(
        page([post(10), post(9, {comments: [comment(1, 9)], content: 'Changed'}), post(7, {comments: []})], '/next'),
      );

    await mockStore.dispatch(refreshFeed(signal()) as any);

    expect(ids().sort((a, b) => b - a)).toEqual([10, 9, 7, 2]);
    expect(mockStore.getState().posts.posts.find(({id}) => id === 9)?.content).toBe('Changed');
    expect(Object.keys(mockStore.getState().comments)).toEqual(['1', '3']);
    expect(mockStore.getState().posts.hasMore).toBe(true);
  });

  it('keeps what arrived while the request was on its way', async () => {
    mockStore.dispatch(setPosts(page([post(3)])));
    jest.mocked(getPosts).mockImplementation(async () => {
      mockStore.dispatch(receivePost({isNew: true, post: post(4)}));
      mockStore.dispatch(setComments([comment(8, 3)]));
      return page([post(3, {comments: []})]);
    });

    await mockStore.dispatch(refreshFeed(signal()) as any);

    expect(ids().sort()).toEqual([3, 4]);
    expect(mockStore.getState().comments[8]).toBeDefined();
  });

  it('does not undo what was changed while the request was on its way', async () => {
    const stale = [post(4), post(3, {comments: [comment(8, 3)]}), post(2, {content: 'Before'})];
    mockStore.dispatch(setPosts(page([post(4), post(3), post(2, {content: 'Before'})])));
    mockStore.dispatch(setComments([comment(8, 3)]));
    jest.mocked(getPosts).mockImplementation(async () => {
      mockStore.dispatch(unsetPost(4));
      mockStore.dispatch(unsetComment(8));
      mockStore.dispatch(updatePostLikeStatus({isLiked: true, likeCount: 1, postId: 3}));
      mockStore.dispatch(receivePost({isNew: false, post: post(2, {content: 'After'})}));
      return page(stale);
    });

    await mockStore.dispatch(refreshFeed(signal()) as any);

    expect(mockStore.getState().posts.posts).toEqual([
      post(3, {is_liked: true, like_count: 1}),
      post(2, {content: 'After'}),
    ]);
    expect(mockStore.getState().comments).toEqual({});
  });

  it('leaves no hole when a post arrived live after a long time without a connection', async () => {
    mockStore.dispatch(setPosts(page([post(3), post(2)])));
    mockStore.dispatch(receivePost({isNew: true, post: post(31)}));
    jest.mocked(getPosts).mockImplementation(async () => {
      mockStore.dispatch(receivePost({isNew: true, post: post(32)}));
      return page([post(31), post(30)], '/next');
    });
    expect(await mockStore.dispatch(refreshFeed(signal(), 3) as any)).toBe(31);
    expect(ids().sort()).toEqual([30, 31, 32]);

    // Nothing is missing when the page reaches back to the last post before that time
    mockStore.dispatch(setPost(post(2)));
    jest.mocked(getPosts).mockResolvedValue(page([post(32), post(31), post(30)], '/next'));
    await mockStore.dispatch(refreshFeed(signal(), 30) as any);
    expect(ids().sort((a, b) => a - b)).toEqual([2, 30, 31, 32]);
  });

  it('starts over when more was posted than fits on a page', async () => {
    mockStore.dispatch(setPosts(page([post(3), post(2)])));
    jest.mocked(getPosts).mockResolvedValue(page([post(30), post(29)], '/next'));
    await mockStore.dispatch(refreshFeed(signal()) as any);
    expect(ids()).toEqual([30, 29]);
    expect(mockStore.getState().posts.hasMore).toBe(true);
  });

  it('changes nothing once the page was left', async () => {
    const controller = new AbortController();
    mockStore.dispatch(setPosts(page([post(3)])));
    jest.mocked(getPosts).mockImplementation(async () => {
      controller.abort();
      return page([]);
    });
    await mockStore.dispatch(refreshFeed(controller.signal) as any);
    expect(ids()).toEqual([3]);
  });
});

describe('sending a post', () => {
  const outgoing = () => mockStore.getState().outgoingPosts;

  it('lists the post until it has arrived, and sends one after the other', async () => {
    let finish!: (created: Post) => void;
    jest.mocked(createPost).mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }) as any,
    );
    jest.mocked(createPost).mockResolvedValueOnce(post(2) as any);
    const sends = [mockStore.dispatch(sendPost('One') as any), mockStore.dispatch(sendPost('Two') as any)];
    await Promise.resolve();
    expect(outgoing().map(({content}) => content)).toEqual(['One', 'Two']);
    expect(createPost).toHaveBeenCalledTimes(1);
    finish(post(1));
    await Promise.all(sends);
    expect(createPost).toHaveBeenLastCalledWith({content: 'Two', image_ids: []}, 30000);
    expect(outgoing()).toEqual([]);
    expect(ids().sort()).toEqual([1, 2]);
  });

  it('does not send what was still waiting when its author signed out', async () => {
    let fail!: (error: Error) => void;
    jest.mocked(createPost).mockReturnValueOnce(
      new Promise((_resolve, reject) => {
        fail = reject;
      }) as any,
    );
    const sends = [mockStore.dispatch(sendPost('One') as any), mockStore.dispatch(sendPost('Two') as any)];
    await Promise.resolve();
    outgoing().forEach(({key}) => mockStore.dispatch(unsetOutgoingPost(key)));
    fail(new Error('Timeout'));
    await Promise.all(sends);
    expect(createPost).toHaveBeenCalledTimes(1);
    expect(outgoing()).toEqual([]);
  });

  it('keeps a failed post with the reason, and sends that one again', async () => {
    jest
      .mocked(createPost)
      .mockRejectedValueOnce({response: {data: {content: ['Too long.']}}})
      .mockRejectedValueOnce(new Error('Network Error'))
      .mockResolvedValueOnce(post(1) as any);
    await mockStore.dispatch(sendPost('One') as any);
    const [{error, key}] = outgoing();
    expect(error).toBe('Too long.');

    await mockStore.dispatch(sendPost('One', key) as any);
    expect(outgoing()).toEqual([expect.objectContaining({error: 'Check your connection.', key})]);
    await mockStore.dispatch(sendPost('One', key) as any);
    expect(outgoing()).toEqual([]);
  });
});

it('leaves the posts of the next page alone when a post arrives after its own page was left', async () => {
  const controller = new AbortController();
  mockStore.dispatch(setPosts(page([post(30)])));
  jest.mocked(getPostFromApi).mockImplementation(async () => {
    controller.abort();
    return post(5) as any;
  });
  await mockStore.dispatch(getPost(5, controller.signal) as any);
  expect(ids()).toEqual([30]);
});

it('keeps whether the viewer likes a post when someone else changes it', () => {
  mockStore.dispatch(setPost(post(1, {is_liked: true})));
  mockStore.dispatch(receivePost({isNew: false, post: post(1, {content: 'Edited'})}));
  mockStore.dispatch(receivePost({isNew: false, post: post(2)}));
  expect(mockStore.getState().posts.posts).toEqual([post(1, {content: 'Edited', is_liked: true})]);
});
