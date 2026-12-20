'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CalendarCheck,
  ChevronRight,
  CircleHelp,
  CircleUserRound,
  Feather,
  Globe,
  Home,
  Languages,
  MessageCircle,
  MoreHorizontal,
  Package,
  Sparkles,
  X,
  Menu,
} from 'lucide-react';
import { Logo } from '@/components/site/Logo';
import { useI18n } from '@/components/providers/LanguageProvider';
import { useAuth } from '@/components/providers/AutoProvider';
import { useLiteMode } from '@/components/providers/LiteModeProvider';
import { useTutorial } from '@/components/tutorial/TutorialProvider';
import { SITE, whatsappUrl } from '@/lib/constants';

const PRIMARY_LINKS = [
  { href: '/', key: 'home' },
  { href: '/why-dust', key: 'whySolar' },
  { href: '/#services', key: 'services' },
  { href: '/packages', key: 'packages' },
  { href: '/how-it-works', key: 'howItWorks' },
  { href: '/safety', key: 'safety' },
  { href: '/contact', key: 'contact' },
] as const;

const MORE_LINKS = [
  { href: '/who-we-serve', key: 'whoWeServe' },
  { href: '/reviews', key: 'reviews' },
  { href: '/innovation', key: 'innovation' },
  { href: '/demo', key: 'demo' },
  { href: '/faq', key: 'faq' },
  { href: '/sustainability', key: 'sustainability' },
  { href: '/coming-soon', key: 'comingSoon' },
] as const;

type LinkKey = (typeof PRIMARY_LINKS)[number]['key'] | (typeof MORE_LINKS)[number]['key'];

export function Header() {
  const { c, toggleLang, lang } = useI18n();
  const { user } = useAuth();
  const { lite, toggleLite, canToggle } = useLiteMode();
  const { replayTutorial } = useTutorial();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  const isActive = (href: string) => href !== '/#services' && pathname === href;
  const accountHref = user?.role === 'admin' ? '/admin' : user ? '/account' : '/login';
  const accountLabel = user?.role === 'admin' ? c.nav.admin : c.nav.accountShort;
  const accountNext = user ? '' : '?next=/account';
  const tr = (key: LinkKey) => c.nav[key];

  const doReplay = () => {
    setMobileOpen(false);
    replayTutorial();
  };

  return (
    <>
      <header
        data-tour="menu"
        className="sticky top-0 z-40 border-b border-forest-950/10 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/90"
      >
        <div className="mx-auto flex h-[68px] w-full max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:h-[72px] lg:px-8">
          <Logo />

          <nav aria-label={c.nav.mainNav} className="hidden items-center gap-0.5 xl:flex">
            {PRIMARY_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? 'page' : undefined}
                className={`inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full px-2.5 text-sm font-semibold transition ${
                  isActive(item.href) ? 'bg-forest-50 text-forest' : 'text-ink/70 hover:bg-mist hover:text-forest'
                }`}
              >
                {tr(item.key)}
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={toggleLang}
              aria-label={c.switchLanguageLabel}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-forest-950/10 bg-white px-2.5 text-sm font-semibold text-forest transition hover:border-forest-300 hover:bg-forest-50 sm:gap-1.5 sm:px-3"
            >
              <Globe className="h-4 w-4" aria-hidden="true" />
              <span className={lang === 'en' ? 'text-forest' : 'text-ink/50'}>EN</span>
              <span className="text-ink/25" aria-hidden="true">
                /
              </span>
              <span lang="ur" className={lang === 'ur' ? 'text-forest' : 'text-ink/50'}>
                اردو
              </span>
            </button>

            <Link
              href={`${accountHref}${accountNext}`}
              data-tour="account-preview"
              className="hidden min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-sm font-semibold text-ink/70 transition hover:bg-mist hover:text-forest xl:inline-flex"
            >
              <CircleUserRound className="h-[18px] w-[18px]" aria-hidden="true" />
              {accountLabel}
            </Link>

            <Link
              href="/book"
              className="btn-primary hidden min-h-[44px] px-5 py-2 text-sm sm:inline-flex"
            >
              {c.nav.bookNow}
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-drawer"
              aria-label={c.nav.openMenu}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-forest-950/10 text-forest transition hover:bg-forest-50 xl:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Slide-out navigation drawer (mobile / tablet) */}
      {mobileOpen ? (
        <div id="mobile-drawer" className="fixed inset-0 z-[70] xl:hidden" role="dialog" aria-modal="true" aria-label={c.nav.menu}>
          <button
            type="button"
            aria-label={c.nav.closeMenu}
            className="absolute inset-0 bg-forest-950/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="animate-drawer absolute inset-y-0 end-0 flex w-[min(88vw,380px)] flex-col overflow-y-auto bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-forest-950/10 px-5 py-4">
              <Logo />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label={c.nav.closeMenu}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-forest transition hover:bg-forest-50"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label={c.nav.mainNav} className="grid gap-0.5 px-3 py-4">
              {PRIMARY_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={isActive(item.href) ? 'page' : undefined}
                  className={`flex min-h-[48px] items-center justify-between rounded-xl px-3 text-base font-semibold ${
                    isActive(item.href) ? 'bg-forest-50 text-forest' : 'text-ink/80 hover:bg-mist'
                  }`}
                >
                  {tr(item.key)}
                  <ChevronRight className="flip-rtl h-4 w-4 text-forest/30" aria-hidden="true" />
                </Link>
              ))}
            </nav>

            <div className="border-t border-forest-950/10 px-3 py-4">
              <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-[0.16em] text-ink/45">{c.nav.more}</p>
              <div className="grid grid-cols-2 gap-1">
                {MORE_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex min-h-[48px] items-center rounded-xl px-3 text-[15px] font-semibold ${
                      isActive(item.href) ? 'bg-forest-50 text-forest' : 'text-ink/75 hover:bg-mist'
                    }`}
                  >
                    {tr(item.key)}
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-auto grid gap-2 border-t border-forest-950/10 p-4">
              <div className="grid grid-cols-2 gap-2" role="group" aria-label={c.nav.language}>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-mist px-3 text-base font-semibold text-forest"
                  aria-label={c.nav.language}
                >
                  <Languages className="h-5 w-5" aria-hidden="true" />
                  {c.switchLanguage}
                </button>
                <button
                  type="button"
                  onClick={toggleLite}
                  disabled={!canToggle}
                  aria-pressed={lite}
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-mist px-3 text-base font-semibold text-forest disabled:opacity-70"
                >
                  {lite ? <Feather className="h-5 w-5" aria-hidden="true" /> : <Sparkles className="h-5 w-5" aria-hidden="true" />}
                  {c.nav.liteMode}
                  <span className={`rounded-full px-2 py-0.5 text-[11px] ${lite ? 'bg-forest text-white' : 'bg-forest-100 text-forest'}`}>
                    {lite ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>
              <button
                type="button"
                onClick={doReplay}
                className="flex min-h-[48px] items-center gap-2 rounded-xl px-3 text-base font-semibold text-forest hover:bg-forest-50"
              >
                <Sparkles className="h-5 w-5" aria-hidden="true" />
                {c.nav.replayTutorial}
              </button>
              <Link
                href="/faq"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[48px] items-center gap-2 rounded-xl px-3 text-base font-semibold text-forest hover:bg-forest-50"
              >
                <CircleHelp className="h-5 w-5" aria-hidden="true" />
                {c.nav.helpAndFaq}
              </Link>
              <a
                href={whatsappUrl(c.common.whatsappPrefill)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[48px] items-center gap-2 rounded-xl px-3 text-base font-semibold text-forest hover:bg-forest-50"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                {c.nav.whatsappUs}
                <bdi dir="ltr" className="ms-auto text-sm font-normal text-ink/55">
                  {SITE.phoneDisplay}
                </bdi>
              </a>
              <div className="mt-1 grid grid-cols-2 gap-2.5">
                <Link
                  href={`${accountHref}${accountNext}`}
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full border border-forest-200 bg-white px-4 text-base font-semibold text-forest"
                >
                  <CircleUserRound className="h-5 w-5" aria-hidden="true" />
                  {accountLabel}
                </Link>
                <Link
                  href="/book"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-[50px] items-center justify-center rounded-full bg-forest px-4 text-base font-semibold text-white shadow-soft"
                >
                  {c.nav.bookNow}
                </Link>
              </div>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Fixed bottom tab bar (mobile / tablet) */}
      <nav
        aria-label={c.nav.bottomNav}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-forest-950/10 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur supports-[backdrop-filter]:bg-white/90 xl:hidden"
      >
        <div className="mx-auto grid h-[64px] max-w-lg grid-cols-5 items-stretch">
          <Link
            href="/"
            aria-current={isActive('/') ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
              isActive('/') ? 'text-forest' : 'text-ink/55 hover:text-forest'
            }`}
          >
            <Home className="h-5 w-5" aria-hidden="true" />
            {c.nav.home}
          </Link>
          <Link
            href="/packages"
            aria-current={isActive('/packages') ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
              isActive('/packages') ? 'text-forest' : 'text-ink/55 hover:text-forest'
            }`}
          >
            <Package className="h-5 w-5" aria-hidden="true" />
            {c.nav.packages}
          </Link>
          <Link
            href="/book"
            aria-current={isActive('/book') ? 'page' : undefined}
            className="relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-forest"
          >
            <span
              className={`-mt-5 inline-flex h-12 w-12 items-center justify-center rounded-full bg-forest text-white shadow-lift transition active:scale-95 ${
                isActive('/book') ? 'ring-4 ring-mint-300' : ''
              }`}
            >
              <CalendarCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            {c.nav.bookShort}
          </Link>
          <Link
            href={`${accountHref}${accountNext}`}
            data-tour="account-preview"
            aria-current={pathname === '/account' || pathname === '/admin' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
              pathname === '/account' || pathname === '/admin' || pathname === '/login'
                ? 'text-forest'
                : 'text-ink/55 hover:text-forest'
            }`}
          >
            <CircleUserRound className="h-5 w-5" aria-hidden="true" />
            {accountLabel}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-ink/55 transition hover:text-forest"
          >
            <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
            {c.nav.more}
          </button>
        </div>
      </nav>
    </>
  );
}
