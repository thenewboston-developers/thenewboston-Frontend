import {ConversationUser} from 'types/directMessages';

export interface Room {
  has_unread: boolean;
  id: number;
  is_member: boolean;
  kind: 'channel' | 'group';
  member_count: number;
  // Only the detail of a private group includes the roster.
  members?: ConversationUser[];
  name: string;
  owner: number | null;
}

export interface RoomMessage {
  client_id: string | null;
  content: string;
  created_date: string;
  edited_date: string | null;
  id: number;
  sender: ConversationUser;
}
