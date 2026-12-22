import {CurrencyTinySerializer, PostImage} from 'types';
import {ConversationUser} from 'types/directMessages';
import {Room} from 'types/rooms';

export type SavedKind = 'comment' | 'direct_message' | 'post' | 'room_comment' | 'room_message';

export interface SavedTarget {
  kind: SavedKind;
  target_id: number;
}

export interface SavedItem extends SavedTarget {
  author: ConversationUser;
  content: string;
  created_date: string;
  images: PostImage[];
  message_id?: number | null;
  other_user: ConversationUser | null;
  post_id: number | null;
  price_amount: number | null;
  price_currency: CurrencyTinySerializer | null;
  room: Pick<Room, 'id' | 'kind' | 'name'> | null;
  saved_at: string;
}
