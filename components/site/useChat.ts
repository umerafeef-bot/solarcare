'use client';

import { useCallback } from 'react';

/** Opener for the floating assistant; the widget listens for this event on the window. */
export const OPEN_CHAT_EVENT = 'sc:open-chat';

export function useChat() {
  return {
    open: useCallback(() => {
      window.dispatchEvent(new Event(OPEN_CHAT_EVENT));
    }, []),
  };
}
