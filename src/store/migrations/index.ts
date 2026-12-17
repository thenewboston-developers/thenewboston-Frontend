import omit from 'lodash/omit';
import {MigrationManifest} from 'redux-persist';

const migrations: MigrationManifest = {
  2: (state) => {
    if (!state) return state;

    // Earlier order mutations cached incomplete records. Fetch a clean order
    // history without clearing the user's session or other persisted state.
    return {
      ...state,
      exchangeOrders: {
        exchangeOrders: {},
        hasMore: false,
        isLoading: false,
        next: null,
      },
    };
  },
  3: (state) => {
    if (!state) return state;

    // Posts cached before a post could have several images have no `images` list. Every page fetches its posts
    // again, so the cache is emptied instead of being converted.
    return {
      ...state,
      posts: {
        hasMore: false,
        isLoading: false,
        next: null,
        posts: [],
      },
    };
  },
  // Posts and comments are no longer stored. What earlier versions stored would otherwise be shown one more time.
  4: (state) => state && (omit(state, ['comments', 'posts']) as typeof state),
};

export default migrations;
