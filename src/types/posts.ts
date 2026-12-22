import {CurrencyTinySerializer} from 'types/api/tradeHistory';
import {UserReadSerializer} from 'types/api/users';
import {CreatedModified} from 'types/createdModified';
import {Currency} from 'types/currencies';
import {Pagination} from 'types/pagination';

export interface TipAmount {
  currency: Currency;
  total_amount: number;
}

export interface PostImage {
  // The size of the image and the smaller version that posts show are missing until the API has processed the image
  height?: number | null;
  id: number;
  image: string;
  thumbnail?: string | null;
  width?: number | null;
}

// An image in the post form: one the post already has (id) or a file that is uploaded when the form is submitted
export interface PostImageDraft {
  file?: File;
  id?: number;
  key: string;
  url: string;
}

export interface PostImageUploadProgress {
  current: number;
  // The image that is being uploaded
  key: string;
  total: number;
}

// Everyone who answered a post with the same emoji. The API leaves out the names beyond the first few.
export interface PostReaction {
  count: number;
  emoji: string;
  user_ids: number[];
  usernames: string[];
}

export interface Post extends CreatedModified {
  content: string;
  id: number;
  image: string | null;
  images: PostImage[];
  is_liked: boolean;
  like_count: number;
  mentioned_users: UserReadSerializer[];
  owner: UserReadSerializer;
  price_amount: number | null;
  price_currency: CurrencyTinySerializer | null;
  // Missing from the posts that an older version of the API sent
  reactions?: PostReaction[];
  recipient: UserReadSerializer | null;
  tip_amounts: TipAmount[];
}

// A text post on its way to the API, or one that did not make it there
export interface OutgoingPost {
  content: string;
  created_date: string;
  // Why the post could not be sent. Null while it is being sent.
  error: string | null;
  key: string;
}

export interface PopularPost extends Pick<Post, 'content' | 'created_date' | 'id' | 'is_liked' | 'like_count'> {
  comment_count: number;
  cover_image: PostImage | null;
  owner: Pick<UserReadSerializer, 'avatar' | 'avatar_thumbnail' | 'id' | 'username'>;
}

// The message at the top of the view, and how far below the edge of the view it starts
export interface FeedPosition {
  id: number;
  offset: number;
}

// The home feed as its reader left it, so going to a profile and back does not load it from scratch
export interface RememberedFeed {
  hasMore: boolean;
  // Null at the end of the conversation
  position: FeedPosition | null;
  posts: Post[];
  time: number;
  userId: number | null;
}

export interface Posts extends Pagination {
  feed: RememberedFeed | null;
  posts: Post[];
}

export interface PostLike extends CreatedModified {
  id: number;
  // Whether the viewer follows the user who liked the post
  self_following?: boolean;
  user: UserReadSerializer;
}
