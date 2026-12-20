import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/noto-nastaliq-urdu/400.css';
import '@fontsource/noto-sans-arabic/arabic-400.css';
import '@fontsource/noto-sans-arabic/arabic-600.css';
import './globals.css';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { LanguageProvider } from '@/components/providers/LanguageProvider';
import { LiteModeProvider } from '@/components/providers/LiteModeProvider';
import { TutorialProvider } from '@/components/tutorial/TutorialProvider';
import { Header } from '@/components/site/Header';
import { Footer } from '@/components/site/Footer';
import { ChatWidget } from '@/components/site/ChatWidget';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { ScrollProgress } from '@/components/site/ScrollProgress';
import { LANG_COOKIE, normalizeLang } from '@/lib/i18n';
import { SITE } from '@/lib/constants';
import { getSessionUser } from '@/lib/auth';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://solarcare.com'),
  title: {
    default: 'SolarCare — Clean Panels. Full Power.',
    template: '%s · SolarCare',
  },
  description:
    "Don't let dust reduce the value of your solar investment. SolarCare is a bookable solar panel cleaning and maintenance service in Gujranwala, Pakistan: trained two-person crews, a safe soft-tool method and before-and-after photo proof.",
  applicationName: 'SolarCare',
  keywords: [
    'solar panel cleaning Gujranwala',
    'solar panel cleaning Pakistan',
    'solar panel maintenance',
    'solar cleaning service',
    'سولر پینل صفائی',
    'SolarCare',
  ],
  authors: [{ name: SITE.name }],
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'en_PK',
    alternateLocale: ['ur_PK'],
    siteName: SITE.name,
    title: 'SolarCare — Clean Panels. Full Power.',
    description: SITE.tagline,
    url: '/',
    images: [{ url: '/images/og-cover.jpg', width: 1200, height: 630, alt: 'Rooftop solar panels in Gujranwala — illustrative image' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SolarCare — Clean Panels. Full Power.',
    description: SITE.tagline,
    images: ['/images/og-cover.jpg'],
  },
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: [{ url: '/icon.svg' }],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0F4C2E',
  colorScheme: 'light',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = normalizeLang((await cookies()).get(LANG_COOKIE)?.value);
  const user = await getSessionUser();
  const initialUser = user
    ? { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role, created_at: user.created_at }
    : null;

  return (
    <html lang={lang} dir={lang === 'ur' ? 'rtl' : 'ltr'} className="bg-white">
      <body className="min-h-dvh bg-white" id="top">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <LanguageProvider initialLang={lang}>
          <AuthProvider initialUser={initialUser}>
            <LiteModeProvider>
              <TutorialProvider>
                <ToastProvider>
                  <ScrollProgress />
                  <Header />
                  <main id="main" className="min-h-[60vh]">
                    {children}
                  </main>
                  <Footer />
                  <ChatWidget />
                </ToastProvider>
              </TutorialProvider>
            </LiteModeProvider>
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}