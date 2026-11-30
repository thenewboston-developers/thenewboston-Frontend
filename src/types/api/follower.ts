import {UserReadSerializer} from 'types/api/users';
import {CreatedModified} from 'types/createdModified';

export interface CreateFollowerRequest {
  following: number;
}

// One member following another. The four flags say how the signed-in member stands to both of them (always false for
// a visitor): a list of followers shows the `follower` of its rows, a list of followed members the `following`
export interface FollowerReadSerializer extends CreatedModified {
  follower: UserReadSerializer;
  // The follower of the row follows the signed-in member
  follower_follows_self: boolean;
  following: UserReadSerializer;
  // The followed member of the row follows the signed-in member
  following_follows_self: boolean;
  id: number;
  // The signed-in member follows the follower of the row
  self_following: boolean;
  // The signed-in member follows the followed member of the row
  self_follows_following: boolean;
}

export interface GetFollowersParams {
  follower?: number;
  // Part of the username of a follower
  follower_username?: string;
  following?: number;
  // Part of the username of a followed member
  following_username?: string;
  page_size?: number;
}
