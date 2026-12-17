import {createSlice, PayloadAction} from '@reduxjs/toolkit';

import {COMMENTS} from 'constants/store';
import {Comment, Comments} from 'types';

const initialState: Comments = {};

const comments = createSlice({
  initialState,
  name: COMMENTS,
  reducers: {
    setComment: (state: Comments, {payload}: PayloadAction<Comment>) => {
      const {id} = payload;
      state[id] = payload;
    },
    setComments: (state: Comments, {payload}: PayloadAction<Comment[]>) => {
      payload.forEach((comment) => {
        state[comment.id] = comment;
      });
    },
    // Brings the loaded comments of some posts in line with the API, including the ones that were deleted there
    syncComments: (state: Comments, {payload}: PayloadAction<{comments: Comment[]; removedIds: number[]}>) => {
      payload.removedIds.forEach((id) => {
        delete state[id];
      });
      payload.comments.forEach((comment) => {
        state[comment.id] = comment;
      });
    },
    unsetComment: (state: Comments, {payload: id}: PayloadAction<number>) => {
      delete state[id];
    },
  },
});

export const {setComment, setComments, syncComments, unsetComment} = comments.actions;
export default comments.reducer;
