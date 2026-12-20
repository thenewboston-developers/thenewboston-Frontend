import axios from 'axios';

import {
  CreatePostRequest,
  GetPostsParams,
  PaginatedResponse,
  PopularPost,
  PostLike,
  PostReaction,
  PostReadSerializer,
  TipAmount,
  UpdatePostRequest,
} from 'types';
import {authorizationHeaders} from 'utils/authentication';

const BASE_URL = `${process.env.REACT_APP_API_URL}/api/posts`;

export const createPost = async (data: CreatePostRequest, timeout?: number): Promise<PostReadSerializer> => {
  try {
    const response = await axios.post<PostReadSerializer>(BASE_URL, data, {
      ...authorizationHeaders(),
      timeout,
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const deletePost = async (id: number): Promise<void> => {
  try {
    await axios.delete(`${BASE_URL}/${id}`, authorizationHeaders());
  } catch (error) {
    throw error;
  }
};

export const getPopularPosts = async (signal: AbortSignal): Promise<PopularPost[]> => {
  const response = await axios.get<PopularPost[]>(`${BASE_URL}/popular`, {...authorizationHeaders(), signal});
  return response.data;
};

export const getPost = async (id: number): Promise<PostReadSerializer> => {
  try {
    const response = await axios.get<PostReadSerializer>(`${BASE_URL}/${id}`, authorizationHeaders());
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getPosts = async (
  url: string,
  params?: GetPostsParams,
  signal?: AbortSignal,
): Promise<PaginatedResponse<PostReadSerializer>> => {
  try {
    // If we have a full URL (pagination), we need to preserve any params
    if (url && params) {
      // Parse existing URL to get its params
      const urlObj = new URL(url);

      // Add our params to the URL's search params
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          urlObj.searchParams.set(key, String(value));
        }
      });

      const response = await axios.get<PaginatedResponse<PostReadSerializer>>(urlObj.toString(), {
        ...authorizationHeaders(),
        signal,
      });
      return response.data;
    }

    // Standard request without pagination URL
    const apiURL = url || BASE_URL;
    const response = await axios.get<PaginatedResponse<PostReadSerializer>>(apiURL, {
      params,
      ...authorizationHeaders(),
      signal,
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getTipAmounts = async (postId: number): Promise<{tip_amounts: TipAmount[]}> => {
  try {
    const response = await axios.get<{tip_amounts: TipAmount[]}>(
      `${BASE_URL}/${postId}/tip-amounts`,
      authorizationHeaders(),
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const likePost = async (postId: number): Promise<PostLike> => {
  try {
    const response = await axios.post<PostLike>(`${BASE_URL}/${postId}/like`, {}, authorizationHeaders());
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Adds the emoji to the reactions of the member, or takes it away again. Answers with the reactions of the post.
export const setPostReaction = async (postId: number, emoji: string, isAdded: boolean): Promise<PostReaction[]> => {
  const response = await axios.post<{reactions: PostReaction[]}>(
    `${BASE_URL}/${postId}/${isAdded ? 'react' : 'unreact'}`,
    {emoji},
    authorizationHeaders(),
  );
  return response.data.reactions;
};

export const unlikePost = async (postId: number): Promise<void> => {
  try {
    await axios.post(`${BASE_URL}/${postId}/unlike`, {}, authorizationHeaders());
  } catch (error) {
    throw error;
  }
};

export const updatePost = async (id: number, data: UpdatePostRequest): Promise<PostReadSerializer> => {
  try {
    const response = await axios.patch<PostReadSerializer>(`${BASE_URL}/${id}`, data, authorizationHeaders());
    return response.data;
  } catch (error) {
    throw error;
  }
};
