import {createSlice, PayloadAction} from '@reduxjs/toolkit';

import {ChessMatch, ChessState} from 'types/chess';

const initialState: ChessState = {matchesById: {}};

const chess = createSlice({
  initialState,
  name: 'chess',
  reducers: {
    upsertChessMatch: (state, {payload}: PayloadAction<ChessMatch>) => {
      const previous = state.matchesById[payload.id];
      // A polling response may arrive after a successful move; never rewind the board.
      if (!previous || payload.version >= previous.version) state.matchesById[payload.id] = payload;
    },
  },
});

export const {upsertChessMatch} = chess.actions;
export default chess.reducer;
