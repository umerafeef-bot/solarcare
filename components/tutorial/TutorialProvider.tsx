'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { TutorialOverlay } from './TutorialOverlay';

export const TUTORIAL_STORAGE_KEY = 'sc_tutorial_done_v1';
const REPLAY_FLAG = 'sc_replay_tutorial_pending';

type TutorialValue = {
  replayTutorial: () => void;
};

const TutorialContext = createContext<TutorialValue | null>(null);

export function TutorialProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [runId, setRunId] = useState(0);

  const start = useCallback(() => {
    setRunId((n) => n + 1);
    setOpen(true);
  }, []);

  const replayTutorial = useCallback(() => {
    if (pathname === '/') {
      start();
      return;
    }
    try {
      sessionStorage.setItem(REPLAY_FLAG, '1');
    } catch {
      /* ignore */
    }
    router.push('/');
  }, [pathname, router, start]);

  useEffect(() => {
    if (pathname !== '/') return;
    let pendingReplay = false;
    let done = true;
    try {
      pendingReplay = sessionStorage.getItem(REPLAY_FLAG) === '1';
      if (pendingReplay) sessionStorage.removeItem(REPLAY_FLAG);
      done = localStorage.getItem(TUTORIAL_STORAGE_KEY) === '1';
    } catch {
      done = false;
    }
    if (pendingReplay) {
      const replayTimer = window.setTimeout(() => start(), 350);
      return () => window.clearTimeout(replayTimer);
    }
    if (done) return;
    const timer = window.setTimeout(() => start(), 650);
    return () => window.clearTimeout(timer);
  }, [pathname, start]);

  const finish = useCallback(() => {
    try {
      localStorage.setItem(TUTORIAL_STORAGE_KEY, '1');
    } catch {
      /* ignore */
    }
    setOpen(false);
  }, []);

  return (
    <TutorialContext.Provider value={{ replayTutorial }}>
      {children}
      {open ? <TutorialOverlay key={runId} onClose={finish} /> : null}
    </TutorialContext.Provider>
  );
}

export function useTutorial(): TutorialValue {
  const ctx = useContext(TutorialContext);
  if (!ctx) throw new Error('useTutorial must be used inside TutorialProvider');
  return ctx;
}
