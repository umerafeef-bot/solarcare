'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { LITE_AUTO_KEY, LITE_STORAGE_KEY, detectWebGL, prefersReducedMotion, shouldAutoLite } from '@/lib/device';

type LiteModeValue = {
  ready: boolean;
  lite: boolean;
  use3D: boolean;
  reducedMotion: boolean;
  canUseWebGL: boolean;
  canToggle: boolean;
  toggleLite: () => void;
  setLite: (value: boolean) => void;
};

const LiteModeContext = createContext<LiteModeValue | null>(null);

function readStoredLite(): boolean | null {
  try {
    const raw = window.localStorage.getItem(LITE_STORAGE_KEY);
    if (raw === 'on') return true;
    if (raw === 'off') return false;
    return null;
  } catch {
    return null;
  }
}

export function LiteModeProvider({ children }: { children: ReactNode }) {
  // Default to Lite so first paint never waits on 3D, then upgrade on capable devices.
  const [lite, setLiteState] = useState(true);
  const [ready, setReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [canUseWebGL, setCanUseWebGL] = useState(false);
  const [autoChosen, setAutoChosen] = useState(false);

  useEffect(() => {
    const stored = readStoredLite();
    const webgl = detectWebGL();
    const reduced = prefersReducedMotion();
    const auto = shouldAutoLite();
    setCanUseWebGL(webgl);
    setReducedMotion(reduced);
    setAutoChosen(stored === null);
    setLiteState(stored === null ? auto : stored);
    setReady(true);
    try {
      if (stored === null) window.localStorage.setItem(LITE_AUTO_KEY, auto ? '1' : '0');
    } catch {
      /* storage is optional */
    }
    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
      mq.addEventListener?.('change', onChange);
    }
  }, []);

  const setLite = useCallback((value: boolean) => {
    setLiteState(value);
    setAutoChosen(false);
    try {
      window.localStorage.setItem(LITE_STORAGE_KEY, value ? 'on' : 'off');
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo<LiteModeValue>(() => {
    const use3D = ready && canUseWebGL && !lite && !reducedMotion;
    return {
      ready,
      lite,
      use3D,
      reducedMotion,
      canUseWebGL,
      canToggle: ready && canUseWebGL,
      toggleLite: () => setLite(!lite),
      setLite,
    };
  }, [ready, lite, canUseWebGL, reducedMotion, setLite]);

  useEffect(() => {
    // Expose auto choice for debug and analytics-free banner copy.
    document.documentElement.dataset.lite = lite ? 'on' : 'off';
    document.documentElement.dataset.autoLite = autoChosen ? '1' : '0';
  }, [lite, autoChosen]);

  return <LiteModeContext.Provider value={value}>{children}</LiteModeContext.Provider>;
}

export function useLiteMode(): LiteModeValue {
  const ctx = useContext(LiteModeContext);
  if (!ctx) throw new Error('useLiteMode must be used inside LiteModeProvider');
  return ctx;
}