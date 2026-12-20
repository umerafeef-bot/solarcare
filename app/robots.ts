import type { MetadataRoute } from 'next';

const routes = ['', '/why-dust', '/how-it-works', '/packages', '/book', '/safety', '/who-we-serve', '/innovation', '/demo', '/reviews', '/faq', '/sustainability', '/coming-soon', '/contact', '/login', '/register'];

export default function robots(): MetadataRoute.Robots {
  const origin = process.env.NEXT_PUBLIC_SITE_URL || 'https://solarcare.com';
  return {
    rules: [{ userAgent: '*', allow: routes, disallow: ['/admin', '/api/', '/account'] }],
    sitemap: `${origin}/sitemap.xml`,
    host: origin,
  };
}