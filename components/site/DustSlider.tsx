'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '@/components/providers/LanguageProvider';

const LEVELS = 100;

/**
 * "Why dust matters" slider: clean → dusty → very dusty, plus a Clean now reset.
 * The gauge is illustrative and says so; it never claims a measured loss.
 */
export function DustSlider({ compact = false }: { compact?: boolean }) {
  const { c } = useI18n();
  const copy = c.home.why.widget;
  const [level, setLevel] = useState(38);
  const [cleaning, setCleaning] = useState(false);
  const timer = useRef<number | null>(null);

  const band = useMemo(() => (level < 34 ? 0 : level < 68 ? 1 : 2), [level]);
  const bandLabel = [copy.clean, copy.dusty, copy.veryDusty][band];

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const cleanNow = () => {
    setCleaning(true);
    if (timer.current) window.clearTimeout(timer.current);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    timer.current = window.setTimeout(() => {
      setLevel(0);
      setCleaning(false);
    }, reduce ? 60 : 520);
  };

  return (
    <div className="card overflow-hidden">
      <div className="grid gap-4 p-4 sm:p-6">
        <div>
          <h3 className="text-xl">{copy.title}</h3>
          <p className="mt-1 text-sm text-ink/65">{copy.lead}</p>
        </div>
        <label className="field-label" htmlFor="dust-slider">
          {copy.sliderLabel}
        </label>
        <input
          id="dust-slider"
          className="h-11 w-full cursor-pointer appearance-none rounded-full bg-mist-200"
          style={{
            background: `linear-gradient(90deg, #7FD1A0 0%, #C9A876 55%, #9A7448 100%)`,
            accentColor: '#0F4C2E',
          }}
          type="range"
          min={0}
          max={LEVELS}
          step={1}
          value={level}
          onChange={(e) => setLevel(Number(e.target.value))}
          aria-valuetext={bandLabel}
          aria-describedby="dust-slider-caption"
        />
        <div className="flex items-center justify-between text-xs font-semibold text-ink/60" aria-hidden="true">
          <span>{copy.clean}</span>
          <span>{copy.dusty}</span>
          <span>{copy.veryDusty}</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-primary btn-sm" type="button" onClick={cleanNow} disabled={cleaning}>
            {cleaning ? c.home.hero.playing : copy.cleanNow}
          </button>
          <span className="badge-est">{bandLabel}</span>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">{copy.gaugeLabel}</p>
          <div className="mt-2 flex items-end gap-1" role="img" aria-label={`${copy.gaugeLabel}: ${bandLabel}`}>
            {Array.from({ length: 24 }).map((_, i) => {
              const height = 4 + Math.max(0, (level - (24 - i) * 3.2) * 1.1);
              const barHeight = Math.min(96, Math.max(4, 96 - level * 0.72 + (i % 4) * 4));
              return (
                <span
                  key={i}
                  style={{ height: `${Math.max(6, Math.min(barHeight, height))}px` }}
                  className="w-full max-w-[14px] flex-1 rounded-full bg-forest-700/70 transition-[height] duration-200"
                />
              );
            })}
          </div>
          <p id="dust-slider-caption" className="mt-3 text-xs leading-relaxed text-ink/55">
            {copy.gaugeCaption}
          </p>
        </div>
        {compact ? null : (
          <a className="btn-outline btn-sm" href="/why-dust">
            {c.home.why.cta}
          </a>
        )}
      </div>
    </div>
  );
}
