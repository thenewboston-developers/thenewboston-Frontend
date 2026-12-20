import {CurrencyTinySerializer} from 'types/api/tradeHistory';
import {Dict} from 'types/generic';
import {PaginatedResponse} from 'types/pagination';
import {PostImage} from 'types/posts';

export interface ConversationUser {
  avatar: string | null;
  avatar_thumbnail: string | null;
  id: number;
  // Only the API says who is connected. What arrives over the live stream leaves it out.
  is_online?: boolean;
  username: string;
}

export interface DirectMessageTransfer {
  amount: number;
  currency: CurrencyTinySerializer;
}

export interface DirectMessage {
  // Made up by the page that sent the message, which recognizes its own message by it
  client_id: string | null;
  content: string;
  conversation: number;
  created_date: string;
  edited_date: string | null;
  id: number;
  // Only messages of channels and groups come with pictures
  images?: PostImage[];
  price_amount?: number | null;
  price_currency?: CurrencyTinySerializer | null;
  // A user id
  sender: number;
}

/** A conversation the way the member who reads it sees it. Before the first message it has no id. */
export interface Conversation {
  created_date: string | null;
  id: number | null;
  is_blocked_by_me: boolean;
  is_blocked_by_user: boolean;
  last_message: DirectMessage | null;
  last_read_message_id: number;
  unread_count: number;
  // The other member
  user: ConversationUser;
  // How far the other member has read
  user_last_read_message_id: number;
}

/** What the pop-up for a message that just arrived shows. Made on the page, there is no notification behind it. */
export interface DirectMessageBubblePayload {
  message_preview: string;
  notification_type: 'DIRECT_MESSAGE';
  unread_count: number;
  user: ConversationUser;
}

export interface ConversationsResponse extends PaginatedResponse<Conversation> {
  unread_count: number;
}

export interface ConversationMessagesResponse {
  conversation: Conversation;
  has_more: boolean;
  // Oldest first
  results: DirectMessage[];
}

/** A message on its way to the API, or one that did not get there. */
export interface OutgoingDirectMessage {
  clientId: string;
  content: string;
  createdDate: string;
  error: string | null;
  // Uploaded already, so the message shows them while it is on its way
  images?: PostImage[];
  transfer?: DirectMessageTransfer;
}

export interface DirectMessageThread {
  // Whether messages older than the loaded ones exist
  hasMore: boolean;
  isLoaded: boolean;
  // Oldest first
  messages: DirectMessage[];
  outgoing: OutgoingDirectMessage[];
}

export interface DirectMessagesState {
  // By the id of the other member, as are the threads and who is typing
  conversations: Dict<Conversation>;
  inbox: {hasMore: boolean; isLoaded: boolean; next: string | null};
  // Goes up each time the live stream connects. Whatever is on screen then reads again what it may have missed.
  syncCount: number;
  threads: Dict<DirectMessageThread>;
  totalUnreadCount: number;
  // Until when each member counts as typing, as a timestamp
  typing: Dict<number>;
}
