import { create } from "zustand";

// UI state for the chat page. Not persisted: after a reload the first
// channel is selected again.
export const useChatStore = create((set) => ({
  currentChannelId: null,
  setCurrentChannel: (id) => set({ currentChannelId: id }),
}));
