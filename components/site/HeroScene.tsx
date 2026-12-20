'use client';

import { useEffect, useRef } from 'react';
import type { SceneHandle } from '@/components/three/SolarScene';

type Props = {
  /** 0 = dusty rooftop, 1 = clean moment. */
  clean: boolean;
  onReady?: () => void;
};

/**
 * Lazily mounts the Three.js hero scene. The scene module is only imported when
 * Lite mode is off and WebGL works, so slow phones never download three.js.
 */
export function HeroScene({ clean, onReady }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<SceneHandle | null>(null);
  const readyRef = useRef(false);

  useEffect(() => {
    let disposed = false;
    const host = hostRef.current;
    if (!host) return;

    (async () => {
      const { createSolarScene } = await import('@/components/three/SolarScene');
      if (disposed) return;
      handleRef.current = createSolarScene(host, { variant: 'hero' });
      readyRef.current = true;
      onReady?.();
    })();

    return () => {
      disposed = true;
      handleRef.current?.dispose();
      handleRef.current = null;
    };
  }, [onReady]);

  useEffect(() => {
    if (readyRef.current) handleRef.current?.setClean(clean);
  }, [clean]);

  return <div ref={hostRef} className="absolute inset-0" aria-hidden="true" data-scene-host="hero" />;
}
