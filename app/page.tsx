'use client';

import {
  ArrowRight,
  Camera,
  ChevronDown,
  ClipboardList,
  Factory,
  Globe,
  Home as HomeIcon,
  Hospital,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Package as PackageIcon,
  Phone,
  School,
  Store,
  Users,
} from 'lucide-react';
import { LinkButton, Note, SectionHeading } from '@/components/ui/Page';
import { HomeHero } from '@/components/home/HomeHero';
import { DustSlider } from '@/components/site/DustSlider';
import { PackageCards } from '@/components/site/Packages';
import { useI18n } from '@/components/providers/LanguageProvider';
import { SITE, whatsappUrl } from '@/lib/constants';

const STEP_ICONS = [Globe, PackageIcon, ClipboardList, MessageSquare, Users, Camera];
const SERVE_ICONS = [HomeIcon, Store, Factory, School, Hospital];

export default function HomePage() {
  const { c } = useI18n();
  const home = c.home;
  const serve = c.servePage;
  const safety = c.safetyPage;
  const faq = c.faqPage;

  return (
    <>
      <HomeHero />

      {/* 1 — Why SolarCare */}
      <section className="section-pad" id="why" aria-labelledby="why-heading">
        <div className="container-x grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow={home.eyebrows.why}
              title={<span id="why-heading">{home.why.title}</span>}
              lead={home.why.lead}
            />
            <div className="mt-6 rounded-2xl border border-forest-200 bg-forest-50 p-4 sm:p-5">
              <p className="eyebrow">{home.why.promiseLabel}</p>
              <p className="mt-2 text-[15px] font-medium leading-relaxed text-forest-950">{home.why.promise}</p>
            </div>
            <div className="mt-4 rounded-2xl border border-forest-950/10 bg-white p-4 sm:p-5">
              <span className="badge-src">{home.why.nrelLabel}</span>
              <p className="mt-2.5 text-[15px] leading-relaxed text-ink">{home.why.nrelFact}</p>
              <p className="mt-2 text-xs leading-relaxed text-ink/55">{home.why.nrelNote}</p>
            </div>
            <div className="mt-6">
              <LinkButton href="/why-dust" variant="outline">
                {home.why.cta}
                <ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" />
              </LinkButton>
            </div>
          </div>
          <div className="grid content-start gap-4 lg:col-span-7">
            <DustSlider />
            <div className="grid gap-4 sm:grid-cols-2">
              <article className="card card-lift p-4 sm:p-5">
                <h3 className="text-lg">{home.why.problemTitle}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/70">{home.why.problemBody}</p>
              </article>
              <article className="card card-lift p-4 sm:p-5">
                <h3 className="text-lg">{home.why.rainTitle}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/70">{home.why.rainBody}</p>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* 2 — Services and packages */}
      <section className="section-pad bg-mist" id="services" data-tour="packages" aria-labelledby="packages-heading">
        <div className="container-x">
          <SectionHeading
            align="center"
            eyebrow={home.eyebrows.services}
            title={<span id="packages-heading">{home.packages.title}</span>}
            lead={home.packages.lead}
          />
          <div className="mt-10">
            <PackageCards compact />
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <LinkButton href="/packages">
              {home.packages.cta}
              <ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" />
            </LinkButton>
            <LinkButton href="/packages#quote" variant="outline">
              {home.packages.helperCta}
            </LinkButton>
          </div>
        </div>
      </section>

      {/* 3 — How it works */}
      <section className="section-pad" data-tour="booking-steps" aria-labelledby="how-heading">
        <div className="container-x">
          <SectionHeading
            align="center"
            eyebrow={home.eyebrows.how}
            title={<span id="how-heading">{home.how.title}</span>}
            lead={home.how.lead}
          />
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {c.howPage.steps.map((step, i) => {
              const Icon = STEP_ICONS[i] ?? Globe;
              return (
                <li key={step.title} className="card card-lift flex gap-4 p-5">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-forest-50 text-forest">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="text-xs font-semibold tabular-nums text-forest-600">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <h3 className="mt-0.5 text-lg leading-snug">{step.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink/70">{step.body}</p>
                  </span>
                </li>
              );
            })}
          </ol>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <LinkButton href="/book">
              {home.how.cta}
              <ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" />
            </LinkButton>
            <LinkButton href="/how-it-works" variant="outline">
              {home.how.stepsCta}
            </LinkButton>
          </div>
        </div>
      </section>

      {/* 4 — Safety and quality */}
      <section className="section-pad bg-mist" aria-labelledby="safety-heading">
        <div className="container-x grid gap-8 lg:grid-cols-2 lg:items-center lg:gap-12">
          <div className="order-2 lg:order-1">
            <SectionHeading
              eyebrow={home.eyebrows.safety}
              title={<span id="safety-heading">{home.safety.title}</span>}
              lead={home.safety.lead}
            />
            <ul className="mt-6 grid gap-3">
              {safety.methodPoints.slice(0, 3).map((point) => (
                <li key={point.title} className="flex items-start gap-3">
                  <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-mint-500" />
                  <span>
                    <span className="block font-semibold text-forest-950">{point.title}</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-ink/70">{point.body}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-6">
              <LinkButton href="/safety" variant="outline">
                {home.safety.cta}
                <ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" />
              </LinkButton>
            </div>
          </div>
          <figure className="order-1 overflow-hidden rounded-3xl border border-forest-950/10 bg-white shadow-card lg:order-2">
            <img
              src="/images/crew-cleaning.jpg"
              alt={safety.crewImageAlt}
              width={1100}
              height={825}
              loading="lazy"
              decoding="async"
              className="block aspect-[4/3] w-full object-cover"
            />
            <figcaption className="px-4 py-2.5 text-xs text-ink/55">{c.common.illustrativeImage}</figcaption>
          </figure>
        </div>
      </section>

      {/* 5 — Who we serve */}
      <section className="section-pad" aria-labelledby="serve-heading">
        <div className="container-x">
          <SectionHeading
            align="center"
            eyebrow={home.eyebrows.serve}
            title={<span id="serve-heading">{home.serve.title}</span>}
            lead={home.serve.lead}
          />
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {serve.segments.map((segment, i) => {
              const Icon = SERVE_ICONS[i] ?? HomeIcon;
              return (
                <li key={segment.id} className="card card-lift flex flex-col p-5">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-forest-50 text-forest">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-3 text-lg leading-snug">{segment.name}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink/70">{segment.why}</p>
                  <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-forest-700">
                    <span className="text-ink/45">{serve.needLabel}:</span>
                    {segment.need}
                  </p>
                </li>
              );
            })}
          </ul>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <LinkButton href="/who-we-serve#contract">{c.packagesPage.ctaContract}</LinkButton>
            <LinkButton href="/who-we-serve" variant="outline">
              {home.serve.cta}
            </LinkButton>
          </div>
        </div>
      </section>

      {/* 6 — Free demo CTA */}
      <section className="pb-16 sm:pb-20 lg:pb-24" aria-labelledby="demo-heading">
        <div className="container-x">
          <div className="on-dark grid gap-6 rounded-3xl bg-forest-950 p-6 text-white sm:p-10 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <span className="eyebrow !text-mint-200">{home.eyebrows.demo}</span>
              <h2 id="demo-heading" className="mt-3 text-2xl text-white sm:text-3xl">
                {home.demo.title}
              </h2>
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-white/75">{home.demo.lead}</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
              <LinkButton href="/demo" variant="mint">
                {home.demo.demoCta}
              </LinkButton>
              <LinkButton href="/demo#referrals" variant="outline">
                {home.demo.referralCta}
              </LinkButton>
            </div>
          </div>
        </div>
      </section>

      {/* 7 — FAQ preview */}
      <section className="section-pad bg-mist" aria-labelledby="faq-heading">
        <div className="container-x grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <SectionHeading
              eyebrow={home.eyebrows.faq}
              title={<span id="faq-heading">{home.faq.title}</span>}
              lead={faq.lead}
            />
            <div className="mt-6">
              <LinkButton href="/faq" variant="outline">
                {home.faq.cta}
                <ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" />
              </LinkButton>
            </div>
          </div>
          <div className="grid content-start gap-3 lg:col-span-8">
            {faq.items.slice(0, 5).map((item) => (
              <details key={item.q} className="group card overflow-hidden p-0">
                <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-start text-[15px] font-semibold text-forest-950 sm:px-5 [&::-webkit-details-marker]:hidden">
                  <span>{item.q}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-forest/50 transition group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="border-t border-forest-950/10 px-4 py-3.5 text-[15px] leading-relaxed text-ink/70 sm:px-5">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 8 — Contact CTA */}
      <section className="section-pad" data-tour="contact-preview" aria-labelledby="contact-heading">
        <div className="container-x grid gap-8 lg:grid-cols-2 lg:items-center lg:gap-12">
          <div>
            <SectionHeading
              eyebrow={home.eyebrows.contact}
              title={<span id="contact-heading">{home.contact.title}</span>}
              lead={home.contact.lead}
            />
            <div className="mt-6 flex flex-wrap gap-3">
              <LinkButton href="/contact">
                {home.contact.cta}
                <ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" />
              </LinkButton>
              <LinkButton href="/book" variant="outline">
                {c.common.bookService}
              </LinkButton>
            </div>
            <Note>{c.footer.estimatesNote}</Note>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            <li className="card p-4">
              <a href={`tel:${SITE.phoneTel}`} className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
                <span>
                  <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink/45">{c.common.call}</span>
                  <bdi dir="ltr" className="mt-0.5 block font-semibold text-forest-950">{SITE.phoneDisplay}</bdi>
                </span>
              </a>
            </li>
            <li className="card p-4">
              <a href={whatsappUrl(c.common.whatsappPrefill)} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3">
                <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
                <span>
                  <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink/45">WhatsApp</span>
                  <bdi dir="ltr" className="mt-0.5 block font-semibold text-forest-950">{SITE.phoneDisplay}</bdi>
                </span>
              </a>
            </li>
            <li className="card p-4">
              <a href={`mailto:${SITE.email}`} className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
                <span>
                  <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink/45">{c.common.email}</span>
                  <bdi dir="ltr" className="mt-0.5 block break-all font-semibold text-forest-950">{SITE.email}</bdi>
                </span>
              </a>
            </li>
            <li className="card p-4">
              <a href={SITE.mapUrl} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
                <span>
                  <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink/45">{SITE.city}</span>
                  <span className="mt-0.5 block text-sm font-semibold text-forest-950">{c.contactPage.address}</span>
                </span>
              </a>
            </li>
          </ul>
        </div>
      </section>
    </>
  );
}
