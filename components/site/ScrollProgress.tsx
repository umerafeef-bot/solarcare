'use client';

import { useEffect, useState } from 'react';
import { useLiteMode } from '@/components/providers/LiteModeProvider';

/**
 * Thin reading-progress bar under the header. Hidden in Lite mode and for
 * reduced-motion users, and removed from the accessibility tree because it is
 * purely decorative.
 */
export function ScrollProgress() {
  const { lite, reducedMotion } = useLiteMode();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (lite || reducedMotion) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0);
    };
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [lite, reducedMotion]);

  if (lite || reducedMotion) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-40 h-[3px]" aria-hidden="true">
      <div
        className="h-full origin-left bg-mint-500 transition-transform duration-150 ease-out"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}
