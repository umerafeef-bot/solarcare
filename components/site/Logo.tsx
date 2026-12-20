import Link from 'next/link';

export function Logo({ variant = 'dark', compact = false }: { variant?: 'dark' | 'light'; compact?: boolean }) {
  const isLight = variant === 'light';
  return (
    <Link
      href="/"
      aria-label="SolarCare home"
      className="group inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg focus-visible:outline-forest focus-visible:outline-offset-4 sm:gap-2.5"
      dir="ltr"
    >
      <svg viewBox="0 0 44 44" className="h-9 w-9 shrink-0 transition-transform duration-300 group-hover:-rotate-3 sm:h-10 sm:w-10" aria-hidden="true">
        <circle cx="22" cy="22" r="22" fill={isLight ? '#7FD1A0' : '#0F4C2E'} />
        <circle cx="33.5" cy="10.5" r="3" fill={isLight ? '#0F4C2E' : '#7FD1A0'} />
        <text
          x="21"
          y="30.5"
          textAnchor="middle"
          fontFamily="Inter, Arial, sans-serif"
          fontWeight="600"
          fontSize="24"
          fill={isLight ? '#0F4C2E' : '#FFFFFF'}
        >
          S
        </text>
      </svg>
      {!compact ? (
        <span
          className={`font-display text-[15px] font-semibold uppercase leading-none tracking-[0.12em] sm:text-[17px] sm:tracking-[0.17em] ${
            isLight ? 'text-white' : 'text-forest-950'
          }`}
        >
          SolarCare
        </span>
      ) : null}
    </Link>
  );
}
