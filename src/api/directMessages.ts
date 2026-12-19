import axios from 'axios';

import {Conversation, ConversationMessagesResponse, ConversationsResponse, DirectMessage} from 'types/directMessages';
import {authorizationHeaders} from 'utils/authentication';

const BASE_URL = `${process.env.REACT_APP_API_URL}/api/conversations`;

interface ConversationResponse {
  conversation: Conversation;
}

export const blockMember = async (userId: number): Promise<Conversation> => {
  const response = await axios.post<ConversationResponse>(`${BASE_URL}/${userId}/block`, {}, authorizationHeaders());
  return response.data.conversation;
};

export const deleteMessage = async (userId: number, messageId: number): Promise<void> => {
  await axios.delete(`${BASE_URL}/${userId}/messages/${messageId}`, authorizationHeaders());
};

export const getConversations = async (url?: string): Promise<ConversationsResponse> => {
  const response = await axios.get<ConversationsResponse>(url || BASE_URL, authorizationHeaders());
  return response.data;
};

export const getMessages = async (
  userId: number,
  params: {before?: number; limit?: number} = {},
): Promise<ConversationMessagesResponse> => {
  const response = await axios.get<ConversationMessagesResponse>(`${BASE_URL}/${userId}/messages`, {
    ...authorizationHeaders(),
    params,
  });
  return response.data;
};

export const getUnreadCount = async (): Promise<number> => {
  const response = await axios.get<{unread_count: number}>(`${BASE_URL}/unread-count`, authorizationHeaders());
  return response.data.unread_count;
};

export const markRead = async (
  userId: number,
  messageId?: number,
): Promise<{conversation: Conversation; unread_count: number}> => {
  const response = await axios.post<{conversation: Conversation; unread_count: number}>(
    `${BASE_URL}/${userId}/read`,
    messageId ? {message_id: messageId} : {},
    authorizationHeaders(),
  );
  return response.data;
};

export const sendMessage = async (
  userId: number,
  data: {client_id: string; content: string; price_amount?: number; price_currency?: number},
): Promise<{conversation: Conversation; message: DirectMessage}> => {
  const response = await axios.post<{conversation: Conversation; message: DirectMessage}>(
    `${BASE_URL}/${userId}/messages`,
    data,
    authorizationHeaders(),
  );
  return response.data;
};

export const unblockMember = async (userId: number): Promise<Conversation> => {
  const response = await axios.delete<ConversationResponse>(`${BASE_URL}/${userId}/block`, authorizationHeaders());
  return response.data.conversation;
};

export const updateMessage = async (userId: number, messageId: number, content: string): Promise<DirectMessage> => {
  const response = await axios.patch<DirectMessage>(
    `${BASE_URL}/${userId}/messages/${messageId}`,
    {content},
    authorizationHeaders(),
  );
  return response.data;
};
