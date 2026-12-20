import Link from 'next/link';
import { type ReactNode } from 'react';

export function Eyebrow({ children, index }: { children: ReactNode; index?: string }) {
  return (
    <span className="eyebrow">
      {index ? <span className="tabular-nums text-forest-600">{index}</span> : null}
      <span>{children}</span>
    </span>
  );
}

export function SectionHeading({
  eyebrow,
  index,
  title,
  lead,
  align = 'start',
  as: Tag = 'h2',
}: {
  eyebrow?: ReactNode;
  index?: string;
  title: ReactNode;
  lead?: ReactNode;
  align?: 'start' | 'center';
  as?: 'h1' | 'h2' | 'h3';
}) {
  return (
    <div className={align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-3xl'}>
      {eyebrow ? <Eyebrow index={index}>{eyebrow}</Eyebrow> : null}
      <Tag className={Tag === 'h1' ? 'mt-3 text-3xl sm:text-4xl lg:text-5xl' : 'mt-3 text-2xl sm:text-3xl lg:text-4xl'}>{title}</Tag>
      {lead ? <p className="lead mt-4">{lead}</p> : null}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  index,
  title,
  lead,
  children,
}: {
  eyebrow?: ReactNode;
  index?: string;
  title: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="border-b border-forest-950/10 bg-mist/60">
      <div className="container-x section-pad !pb-10 !pt-12 sm:!pt-16">
        <SectionHeading as="h1" eyebrow={eyebrow} index={index} title={title} lead={lead} />
        {children ? <div className="mt-6">{children}</div> : null}
      </div>
    </header>
  );
}

export function Badge({
  children,
  tone = 'estimate',
}: {
  children: ReactNode;
  tone?: 'estimate' | 'sourced' | 'warn' | 'demo';
}) {
  const cls =
    tone === 'sourced' ? 'badge-src' : tone === 'warn' ? 'badge-warn' : tone === 'demo' ? 'badge-demo' : 'badge-est';
  return <span className={cls}>{children}</span>;
}

export function CtaRow({ children }: { children: ReactNode }) {
  return <div className="mt-8 flex flex-wrap items-center gap-3">{children}</div>;
}

export function LinkButton({
  href,
  variant = 'primary',
  children,
  external,
}: {
  href: string;
  variant?: 'primary' | 'mint' | 'white' | 'outline' | 'dark';
  children: ReactNode;
  external?: boolean;
}) {
  const cls = {
    primary: 'btn-primary',
    mint: 'btn-mint',
    white: 'btn-white',
    outline: 'btn-outline',
    dark: 'btn-dark',
  }[variant];
  if (external) {
    return (
      <a className={cls} href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  }
  return (
    <Link className={cls} href={href}>
      {children}
    </Link>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return (
    <p className="mt-4 rounded-xl border border-forest-950/10 bg-mist px-4 py-3 text-sm leading-relaxed text-ink/70">
      {children}
    </p>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`card p-4 sm:p-6 ${className}`}>{children}</div>;
}
