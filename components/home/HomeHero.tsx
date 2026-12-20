'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Box, Camera, Droplets, Play, Users, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { HeroScene } from '@/components/site/HeroScene';
import { useI18n } from '@/components/providers/LanguageProvider';
import { useLiteMode } from '@/components/providers/LiteModeProvider';
import { SITE } from '@/lib/constants';

/**
 * Hero: a rooftop solar photo is the default. A subtle dust-and-sheen loop keeps it
 * alive, and the 3D dust-and-clean scene stays one tap away when the device allows it.
 */
export function HomeHero() {
  const { c } = useI18n();
  const hero = c.home.hero;
  const { lite, ready, canUseWebGL } = useLiteMode();
  const [show3D, setShow3D] = useState(false);
  const [clean, setClean] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const can3D = ready && canUseWebGL && !lite;

  // Scroll-driven clean moment for the optional 3D view.
  useEffect(() => {
    if (!show3D) return;
    const node = sectionRef.current;
    if (!node) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = node.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -rect.top / Math.max(rect.height, 1)));
      setClean(progress > 0.55);
    };
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [show3D]);

  return (
    <section ref={sectionRef} className="relative overflow-hidden border-b border-forest-950/10 bg-mist" aria-labelledby="hero-heading">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_0%,#ffffff_0%,#F3F6F4_50%,#E5EEE9_100%)]" />
      </div>

      <div className="relative container-x grid gap-8 pb-10 pt-8 sm:pt-12 lg:grid-cols-2 lg:items-center lg:gap-12 lg:pb-16 lg:pt-16">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-forest-950/10 bg-white px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-forest-800">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-mint-500" />
            {hero.eyebrow}
          </p>
          <h1 id="hero-heading" className="mt-4 text-[clamp(2.5rem,9vw,4.25rem)] leading-[1.02]">
            <span className="block">{hero.titleLine1}</span>
            <span className="block text-forest">{hero.titleLine2}</span>
          </h1>
          <p className="mt-4 max-w-xl text-[17px] leading-relaxed font-medium text-forest-950">{hero.tagline}</p>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-ink/70">{hero.valueProp}</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link className="btn-primary w-full sm:w-auto" href="/book">
              {c.common.bookService}
              <ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" />
            </Link>
            <Link className="btn-outline w-full sm:w-auto" href="/demo">
              <Play className="h-4 w-4" aria-hidden="true" />
              {hero.demoCta}
            </Link>
          </div>
          <p className="mt-5 inline-flex items-center gap-2 text-sm text-ink/60">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-mint-500" />
            {hero.availability} · <bdi dir="ltr">{SITE.phoneDisplay}</bdi>
          </p>
        </div>

        <div>
          <div
            data-tour="hero-3d"
            className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-forest-950/10 bg-forest-950 shadow-lift"
          >
            {show3D ? (
              <>
                <HeroScene clean={clean} />
                <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-2 bg-forest-950/70 px-3 py-2 text-xs font-semibold text-white backdrop-blur">
                  <span>{clean ? hero.sceneClean : hero.sceneDust}</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setClean((v) => !v)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/25 px-3 text-xs font-semibold text-white transition hover:border-mint-300 hover:bg-white/10"
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      {hero.playClean}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShow3D(false)}
                      className="inline-flex min-h-[36px] items-center rounded-full border border-white/25 px-3 text-xs font-semibold text-white transition hover:border-mint-300 hover:bg-white/10"
                    >
                      {hero.backToPhoto}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <img
                  src="/images/hero-crew.jpg"
                  alt={hero.photoAlt}
                  width={1032}
                  height={690}
                  fetchPriority="high"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(7,36,23,0.10)_0%,rgba(7,36,23,0)_35%,rgba(7,36,23,0.20)_100%)]"
                  aria-hidden="true"
                />
                {/* Subtle motion: a few dust specks drift down and a soft sheen passes over the glass. */}
                <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                  {[0, 1, 2, 3, 4].map((d) => (
                    <span
                      key={d}
                      className="lite-dust-particle absolute h-1.5 w-1.5 rounded-full bg-[#E7D5B0]/70"
                      style={{ left: `${12 + d * 18}%`, top: '-3%', animationDelay: `${d * 1.3}s`, animationDuration: '9s' }}
                    />
                  ))}
                  <span className="lite-sheen absolute inset-y-0 -start-1/3 w-1/3 bg-[linear-gradient(100deg,rgba(255,255,255,0)_0%,rgba(255,255,255,0.22)_50%,rgba(255,255,255,0)_100%)]" />
                </div>
              </>
            )}
          </div>
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-ink/55">
            <span>{show3D ? hero.sceneLabel : c.common.illustrativeImage}</span>
            {can3D && !show3D ? (
              <button
                type="button"
                onClick={() => setShow3D(true)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-2 font-semibold text-forest-800 underline decoration-mint-400 decoration-2 underline-offset-4"
              >
                <Box className="h-4 w-4" aria-hidden="true" />
                {hero.view3d}
              </button>
            ) : null}
            {ready && !can3D && !lite ? <span>{c.ui.liteExplain}</span> : null}
          </div>
        </div>
      </div>

      <div className="relative border-t border-forest-950/10 bg-white">
        <div className="container-x">
          <h2 className="sr-only">{hero.trustHeading}</h2>
          <ul className="grid divide-y divide-forest-950/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0 rtl:sm:divide-x-reverse">
            {hero.trust.map((item, i) => {
              const Icon = [Users, Droplets, Camera][i] ?? CheckCircle2;
              return (
                <li key={item.title} className="flex items-start gap-3.5 py-5 sm:px-5 sm:first:ps-0 sm:last:pe-0">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-forest-50 text-forest">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-[15px] font-semibold text-forest-950">{item.title}</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-ink/65">{item.body}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
