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
  recipient: UserReadSerializer | null;
  tip_amounts: TipAmount[];
}

export interface Posts extends Pagination {
  posts: Post[];
}

export interface PostLike extends CreatedModified {
  id: number;
  // Whether the viewer follows the user who liked the post
  self_following?: boolean;
  user: UserReadSerializer;
}
