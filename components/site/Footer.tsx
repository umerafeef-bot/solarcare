'use client';

import Link from 'next/link';
import { ArrowUp, Feather, Globe, Languages, Mail, MapPin, MessageCircle, Phone, RotateCcw, Sparkles } from 'lucide-react';
import { Logo } from '@/components/site/Logo';
import { useI18n } from '@/components/providers/LanguageProvider';
import { useLiteMode } from '@/components/providers/LiteModeProvider';
import { useTutorial } from '@/components/tutorial/TutorialProvider';
import { SITE, whatsappUrl } from '@/lib/constants';

export function Footer() {
  const { c, lang, setLang } = useI18n();
  const { lite, toggleLite, canToggle } = useLiteMode();
  const { replayTutorial } = useTutorial();

  const quickLinks = [
    { href: '/', label: c.nav.home },
    { href: '/why-dust', label: c.nav.whyDust },
    { href: '/packages', label: c.nav.packages },
    { href: '/how-it-works', label: c.nav.howItWorks },
    { href: '/who-we-serve', label: c.nav.whoWeServe },
    { href: '/innovation', label: c.nav.innovation },
    { href: '/safety', label: c.nav.safety },
    { href: '/reviews', label: c.nav.reviews },
  ];
  const helpLinks = [
    { href: '/book', label: c.nav.bookNow },
    { href: '/demo', label: c.nav.demo },
    { href: '/faq', label: c.nav.faq },
    { href: '/sustainability', label: c.nav.sustainability },
    { href: '/coming-soon', label: c.nav.comingSoon },
    { href: '/contact', label: c.nav.contact },
    { href: '/account', label: c.nav.account },
  ];

  return (
    <footer className="on-dark bg-forest-950 text-white">
      <div className="container-x pb-28 pt-14 sm:pt-16 xl:pb-16">
        <div className="grid gap-10 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-4">
            <Logo variant="light" />
            <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-white/70">{c.footer.blurb}</p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold text-mint-200">
              <span className="h-1.5 w-1.5 rounded-full bg-mint-400" aria-hidden="true" />
              {c.footer.serving}
            </p>
          </div>

          <nav aria-label={c.footer.quickLinks} className="md:col-span-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-mint-200">{c.footer.quickLinks}</h2>
            <ul className="mt-3 grid gap-0.5">
              {quickLinks.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="inline-flex min-h-[40px] items-center text-[15px] text-white/75 transition hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label={c.footer.services} className="md:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-mint-200">{c.footer.services}</h2>
            <ul className="mt-3 grid gap-0.5">
              {helpLinks.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="inline-flex min-h-[40px] items-center text-[15px] text-white/75 transition hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="md:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-mint-200">{c.footer.contact}</h2>
            <ul className="mt-4 space-y-3 text-[15px] text-white/80">
              <li>
                <a href={`tel:${SITE.phoneTel}`} className="flex min-h-[44px] items-center gap-3 transition hover:text-white">
                  <Phone className="h-4 w-4 shrink-0 text-mint-400" aria-hidden="true" />
                  <bdi dir="ltr" className="font-semibold text-white">{SITE.phoneDisplay}</bdi>
                </a>
              </li>
              <li>
                <a href={`mailto:${SITE.email}`} className="flex min-h-[44px] items-center gap-3 transition hover:text-white">
                  <Mail className="h-4 w-4 shrink-0 text-mint-400" aria-hidden="true" />
                  <bdi dir="ltr">{SITE.email}</bdi>
                </a>
              </li>
              <li className="flex items-start gap-3">
                <Globe className="mt-1 h-4 w-4 shrink-0 text-mint-400" aria-hidden="true" />
                <bdi dir="ltr">{SITE.website}</bdi>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="mt-1 h-4 w-4 shrink-0 text-mint-400" aria-hidden="true" />
                <span>{c.contactPage.address}</span>
              </li>
            </ul>
            <a
              href={whatsappUrl(c.common.whatsappPrefill)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex min-h-[46px] items-center gap-2 rounded-full bg-mint-400 px-5 text-sm font-semibold text-forest-950 transition hover:bg-mint-300"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {c.common.whatsapp}
            </a>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-7 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm text-white/60">
              <Languages className="h-4 w-4" aria-hidden="true" />
              {c.footer.language}:
            </span>
            <div className="inline-flex rounded-full border border-white/15 bg-white/5 p-1" role="group" aria-label={c.footer.language}>
              <button
                type="button"
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
                className={`min-h-[38px] rounded-full px-4 text-sm font-semibold transition ${
                  lang === 'en' ? 'bg-white text-forest-950' : 'text-white/75 hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('ur')}
                aria-pressed={lang === 'ur'}
                lang="ur"
                className={`min-h-[38px] rounded-full px-4 text-sm font-semibold transition ${
                  lang === 'ur' ? 'bg-white text-forest-950' : 'text-white/75 hover:text-white'
                }`}
              >
                اردو
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={replayTutorial}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/20 px-4 text-sm font-semibold text-white transition hover:border-mint-300 hover:text-mint-200"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {c.footer.replayTutorial}
            </button>
            <button
              type="button"
              onClick={toggleLite}
              disabled={!canToggle}
              aria-pressed={lite}
              title={!canToggle ? c.nav.liteOn : undefined}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/20 px-4 text-sm font-semibold text-white transition hover:border-mint-300 hover:text-mint-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {lite ? <Feather className="h-4 w-4" aria-hidden="true" /> : <Sparkles className="h-4 w-4" aria-hidden="true" />}
              {c.footer.liteMode}
              <span className={`ms-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${lite ? 'bg-mint-400 text-forest-950' : 'bg-white/10 text-white/70'}`}>
                {lite ? 'ON' : 'OFF'}
              </span>
            </button>
            <a
              href="#top"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white transition hover:border-mint-300 hover:text-mint-200"
              aria-label={c.footer.backToTop}
              title={c.footer.backToTop}
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="mt-6 grid gap-2 border-t border-white/10 pt-6 text-sm leading-relaxed text-white/60">
          <p className="font-semibold text-mint-200">{c.footer.estimatesNote}</p>
          <p>{c.footer.sourcedNote}</p>
          <p>{c.footer.poweredBy}</p>
          <p className="pt-1 text-white/45">{c.footer.rights}</p>
        </div>
      </div>
    </footer>
  );
}
