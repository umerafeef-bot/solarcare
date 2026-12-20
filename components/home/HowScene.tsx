'use client';

import { useEffect, useRef, useState } from 'react';
import type { SceneHandle } from '@/components/three/SolarScene';
import { useI18n } from '@/components/providers/LanguageProvider';
import { useLiteMode } from '@/components/providers/LiteModeProvider';

/**
 * Scroll-advanced 3D scene for "How it works". Each of the four moments maps to
 * a quarter of the scroll span; Lite mode uses a progress-driven illustration.
 */
export function HowScene() {
  const { c } = useI18n();
  const copy = c.home.how;
  const { use3D } = useLiteMode();
  const [index, setIndex] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<SceneHandle | null>(null);
  const total = copy.scene.length;

  useEffect(() => {
    if (!use3D) return;
    let disposed = false;
    const host = hostRef.current;
    if (!host) return;
    (async () => {
      const { createSolarScene } = await import('@/components/three/SolarScene');
      if (disposed) return;
      handleRef.current = createSolarScene(host, { variant: 'panel' });
    })();
    return () => {
      disposed = true;
      handleRef.current?.dispose();
      handleRef.current = null;
    };
  }, [use3D]);

  useEffect(() => {
    const node = wrapRef.current;
    if (!node) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = node.getBoundingClientRect();
      const span = Math.max(rect.height - window.innerHeight, 1);
      const progress = Math.min(1, Math.max(0, -rect.top / span));
      const next = Math.min(total - 1, Math.floor(progress * total));
      setIndex(next);
      handleRef.current?.setProgress(progress);
      handleRef.current?.setClean(progress > 0.72);
    };
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [total]);

  const active = copy.scene[index] ?? copy.scene[0];

  return (
    <div ref={wrapRef} className="relative">
      <div className="sticky top-20">
        <div className="card overflow-hidden">
          <div className="relative aspect-[4/3] w-full bg-[radial-gradient(90%_80%_at_50%_10%,#EEF6F1_0%,#DCEBE2_100%)] sm:aspect-[16/10]">
            {use3D ? <div ref={hostRef} className="absolute inset-0" aria-hidden="true" /> : null}
            <LiteProgression index={index} total={total} />
            <p className="absolute inset-x-3 bottom-3 rounded-xl bg-forest-950/80 px-3 py-2 text-xs font-semibold text-white">
              {copy.scrollHint}
            </p>
          </div>
          <div className="p-4 sm:p-5" aria-live="polite">
            <p className="eyebrow">
              {c.common.stepOf.replace('{current}', String(index + 1)).replace('{total}', String(total))}
            </p>
            <h3 className="mt-1 text-lg leading-snug">{active.title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-ink/70">{active.body}</p>
            <ol className="mt-4 flex gap-1.5" aria-hidden="true">
              {copy.scene.map((step, i) => (
                <li
                  key={step.title}
                  className={`h-1.5 flex-1 rounded-full transition-colors ${i <= index ? 'bg-forest' : 'bg-forest-100'}`}
                />
              ))}
            </ol>
          </div>
        </div>
      </div>
      <div className="space-y-4 pt-6 pb-[20vh]">
        {copy.scene.map((step, i) => (
          <article
            key={step.title}
            className={`card p-4 transition ${i === index ? 'border-forest-400 shadow-card' : 'opacity-70'} sm:p-5`}
          >
            <span className="text-xs font-semibold tabular-nums text-forest-600">{String(i + 1).padStart(2, '0')}</span>
            <h3 className="mt-1 text-lg leading-snug">{step.title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-ink/70">{step.body}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

function LiteProgression({ index, total }: { index: number; total: number }) {
  return (
    <div className="absolute inset-0 grid place-items-center" aria-hidden="true">
      <div className="grid w-[76%] grid-cols-3 gap-2 rounded-xl border-2 border-forest-200 bg-[linear-gradient(140deg,#1B3B57_0%,#0E2233_100%)] p-2">
        {Array.from({ length: 6 }).map((_, i) => {
          const cleaned = i < index * 1.5;
          return (
            <span
              key={i}
              className={`relative h-12 overflow-hidden rounded-sm border border-white/20 transition-colors duration-500 ${
                cleaned ? 'bg-[#2f6f8f]' : 'bg-[#3d3729]'
              }`}
            >
              {cleaned ? (
                <span className="absolute inset-y-0 -left-1/3 w-1/3 bg-white/35 blur-[2px] lite-sheen" />
              ) : (
                <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sand/80" />
              )}
            </span>
          );
        })}
      </div>
      <span className="absolute bottom-2 end-3 rounded-full bg-white/85 px-2 py-1 text-[11px] font-semibold text-forest-800">
        {index + 1} / {total}
      </span>
    </div>
  );
}
