import {createSlice, PayloadAction} from '@reduxjs/toolkit';

import {OUTGOING_POSTS} from 'constants/store';
import {OutgoingPost} from 'types';

// Kept outside of the page that sends them, so a post that fails after its author moved on is still there to send again
const initialState: OutgoingPost[] = [];

const outgoingPosts = createSlice({
  initialState,
  name: OUTGOING_POSTS,
  reducers: {
    setOutgoingPost: (state, {payload}: PayloadAction<OutgoingPost>) => {
      const index = state.findIndex(({key}) => key === payload.key);
      if (index >= 0) state[index] = payload;
      else state.push(payload);
    },
    unsetOutgoingPost: (state, {payload: key}: PayloadAction<string>) => state.filter((post) => post.key !== key),
  },
});

export const {setOutgoingPost, unsetOutgoingPost} = outgoingPosts.actions;
export default outgoingPosts.reducer;
