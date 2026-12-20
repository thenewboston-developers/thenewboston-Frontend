// What the top of a profile shows about its member. The fields that are optional are missing from figures that were
// kept from an earlier visit, before the API gave them
export interface UserStatsSerializer {
  date_joined?: string;
  default_wallet_balance?: number;
  followers_count: number;
  following_count: number;
  // The member follows the signed-in member
  follows_self?: boolean;
  id: number;
  is_online?: boolean;
  // The posts the member wrote, without what other members sent them
  posts_count?: number;
  // The signed-in member follows the member
  self_following?: boolean;
}
