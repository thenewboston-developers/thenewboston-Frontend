import {createSlice, PayloadAction} from '@reduxjs/toolkit';

import {CHAT_BUBBLES} from 'constants/store';
import {DirectMessageBubblePayload} from 'types/directMessages';
import {TribesMentionPayload, TribesNewMessagesPayload} from 'types/notifications';

// Bubbles beyond this many are dropped, the oldest first. Their notifications stay in the list.
const MOST_BUBBLES = 6;

/**
 * A message that just arrived, popped up over whatever page the player is on. A conversation has one bubble, which
 * a newer message in it rewrites, and a mention has its own.
 */
export interface ChatBubble {
  key: string;
  // The notification a Tribes bubble stands for. A direct message has none.
  notificationId?: number;
  payload: DirectMessageBubblePayload | TribesMentionPayload | TribesNewMessagesPayload;
  // When it last brought news. Its time on screen starts again from here.
  shownAt: number;
}

export interface ChatBubblesState {
  // The newest last
  bubbles: ChatBubble[];
}

const initialState: ChatBubblesState = {bubbles: []};

const chatBubbles = createSlice({
  initialState,
  name: CHAT_BUBBLES,
  reducers: {
    hideChatBubble: (state, {payload}: PayloadAction<string>) => {
      state.bubbles = state.bubbles.filter((bubble) => bubble.key !== payload);
    },
    // The notification behind a bubble was withdrawn
    hideChatBubblesOf: (state, {payload}: PayloadAction<number>) => {
      state.bubbles = state.bubbles.filter((bubble) => bubble.notificationId !== payload);
    },
    showChatBubble: (state, {payload}: PayloadAction<ChatBubble>) => {
      state.bubbles = [...state.bubbles.filter((bubble) => bubble.key !== payload.key), payload].slice(-MOST_BUBBLES);
    },
    // What a shown bubble says changed, such as an edited message. It keeps its place and its time.
    updateChatBubble: (state, {payload}: PayloadAction<Pick<ChatBubble, 'key' | 'payload'>>) => {
      const bubble = state.bubbles.find((entry) => entry.key === payload.key);
      if (bubble) bubble.payload = payload.payload;
    },
  },
});

export const {hideChatBubble, hideChatBubblesOf, showChatBubble, updateChatBubble} = chatBubbles.actions;
export default chatBubbles.reducer;
