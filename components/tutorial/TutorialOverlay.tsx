'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import { useI18n } from '@/components/providers/LanguageProvider';

const TOTAL_STEPS = 7;
const STEP_TARGETS: Array<string | null> = [
  null,
  '[data-tour="hero-3d"]',
  '[data-tour="menu"]',
  '[data-tour="packages"]',
  '[data-tour="booking-steps"]',
  '[data-tour="account-preview"]',
  '[data-tour="contact-preview"]',
];

type Rect = { top: number; left: number; width: number; height: number };

/** A selector can match twice (desktop header link and mobile tab). Pick the one on screen. */
function findTarget(selector: string): HTMLElement | null {
  const nodes = Array.from(document.querySelectorAll<HTMLElement>(selector));
  for (const node of nodes) {
    const r = node.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return node;
  }
  return null;
}

export function TutorialOverlay({ onClose }: { onClose: () => void }) {
  const { c, lang, setLang } = useI18n();
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const current = c.tutorial.steps[step];
  const isLast = step === TOTAL_STEPS - 1;

  const measure = useCallback(() => {
    const selector = STEP_TARGETS[step];
    if (!selector) {
      setRect(null);
      return;
    }
    const el = findTarget(selector);
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (r.bottom < 8 || r.top > vh - 8) {
      setRect(null);
      return;
    }
    const top = Math.max(8, r.top);
    const left = Math.max(8, r.left);
    const right = Math.min(vw - 8, r.right);
    const bottom = Math.min(vh - 8, r.bottom);
    const height = Math.min(bottom - top, vh * 0.56);
    setRect({ top, left, width: Math.max(0, right - left), height: Math.max(0, height) });
  }, [step]);

  useEffect(() => {
    previousFocus.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    // Keep layout stable; interaction is blocked by the overlay itself.
    const overlay = overlayRef.current;
    const stopWheel = (event: WheelEvent) => event.preventDefault();
    overlay?.addEventListener('wheel', stopWheel, { passive: false });
    return () => {
      overlay?.removeEventListener('wheel', stopWheel);
      previousFocus.current?.focus?.();
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // The page must stay scrollable so each step can scroll its target into view.
  // The fixed overlay blocks wheel and touch scrolling; this effect only measures.
  useEffect(() => {
    setRect(null);
    const selector = STEP_TARGETS[step];
    if (!selector) {
      cardRef.current?.focus();
      return;
    }
    if (step === 2) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    } else {
      const el = findTarget(selector);
      if (el) {
        // window.scrollTo is used instead of scrollIntoView: overflow-x: clip on body
        // makes scrollIntoView a no-op in Chromium.
        const r = el.getBoundingClientRect();
        const visible = Math.min(r.height, window.innerHeight * 0.56);
        const top = r.top + window.scrollY - Math.max(12, (window.innerHeight - visible) / 2);
        window.scrollTo({ top: Math.max(0, top), behavior: 'instant' as ScrollBehavior });
      }
    }
    const raf = requestAnimationFrame(measure);
    const timer = window.setTimeout(measure, 120);
    const timer2 = window.setTimeout(measure, 480);
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    cardRef.current?.focus();
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.clearTimeout(timer2);
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, [step, measure]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const card = cardRef.current;
      if (!card) return;
      const focusable = Array.from(
        card.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'),
      ).filter((el) => el.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === card)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const next = () => (isLast ? onClose() : setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1)));
  const back = () => setStep((s) => Math.max(0, s - 1));

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[150] flex touch-none select-none flex-col justify-end p-3 sm:justify-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={c.tutorial.label}
    >
      {rect ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-2xl ring-4 ring-mint-400 transition-all duration-200"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            boxShadow: '0 0 0 9999px rgba(7, 36, 23, 0.82)',
          }}
        />
      ) : (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-forest-950/85" />
      )}

      <div
        ref={cardRef}
        tabIndex={-1}
        aria-labelledby="tutorial-title"
        aria-describedby="tutorial-body"
        className="relative z-10 mx-auto w-full max-w-lg rounded-3xl bg-white p-5 text-ink shadow-2xl outline-none sm:p-7"
        style={rect ? { marginBottom: 'max(0px, env(safe-area-inset-bottom))' } : undefined}
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="text-sm font-semibold text-forest">{c.common.stepOf.replace('{current}', String(step + 1)).replace('{total}', String(TOTAL_STEPS))}</span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-forest-700 underline decoration-forest-200 underline-offset-4 transition hover:bg-forest-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            {c.tutorial.skip}
          </button>
        </div>

        <div className="mb-5 flex items-center gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={TOTAL_STEPS} aria-valuenow={step + 1} aria-label={c.tutorial.progress}>
          {Array.from({ length: TOTAL_STEPS }, (_, i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${i < step ? 'bg-mint-500' : i === step ? 'bg-forest' : 'bg-forest-100'}`}
            />
          ))}
        </div>

        <h2 id="tutorial-title" className="font-display text-2xl leading-tight text-forest-950 sm:text-[28px]">
          {step === 0 && lang === 'ur' ? c.tutorial.steps[0].title : current.title}
        </h2>
        <p id="tutorial-body" className="mt-3 text-base leading-relaxed text-ink/80">
          {current.body}
        </p>

        {step === 0 ? (
          <div className="mt-5">
            <p className="mb-2 text-sm font-semibold text-forest-700">{c.tutorial.chooseLanguage}</p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
                className={`min-h-[48px] rounded-xl border px-4 text-base font-semibold transition ${
                  lang === 'en' ? 'border-forest bg-forest text-white' : 'border-forest-100 bg-mist text-forest-900 hover:border-forest-300'
                }`}
              >
                {c.tutorial.english}
              </button>
              <button
                type="button"
                onClick={() => setLang('ur')}
                aria-pressed={lang === 'ur'}
                className={`min-h-[48px] rounded-xl border px-4 text-base font-semibold transition ${
                  lang === 'ur' ? 'border-forest bg-forest text-white' : 'border-forest-100 bg-mist text-forest-900 hover:border-forest-300'
                }`}
                lang="ur"
              >
                {c.tutorial.urdu}
              </button>
            </div>
          </div>
        ) : null}

        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={back}
            disabled={step === 0}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full px-4 text-base font-semibold text-forest-800 transition hover:bg-forest-50 disabled:invisible"
          >
            <ArrowLeft className="h-4 w-4 flip-rtl" aria-hidden="true" />
            {c.tutorial.back}
          </button>
          <button
            type="button"
            onClick={next}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-forest px-6 text-base font-semibold text-white shadow-soft transition hover:bg-forest-700 active:scale-[0.98] sm:flex-none sm:min-w-[150px]"
          >
            {isLast ? c.tutorial.finish : c.tutorial.next}
            {isLast ? <Check className="h-5 w-5" aria-hidden="true" /> : <ArrowRight className="h-4 w-4 flip-rtl" aria-hidden="true" />}
          </button>
        </div>
      </div>
    </div>
  );
}
