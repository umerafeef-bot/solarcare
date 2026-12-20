import type { MetadataRoute } from 'next';

const PATHS: Array<{ path: string; priority: number }> = [
  { path: '', priority: 1 },
  { path: '/book', priority: 0.95 },
  { path: '/packages', priority: 0.9 },
  { path: '/why-dust', priority: 0.8 },
  { path: '/how-it-works', priority: 0.8 },
  { path: '/safety', priority: 0.7 },
  { path: '/who-we-serve', priority: 0.7 },
  { path: '/innovation', priority: 0.6 },
  { path: '/demo', priority: 0.7 },
  { path: '/reviews', priority: 0.6 },
  { path: '/faq', priority: 0.6 },
  { path: '/sustainability', priority: 0.5 },
  { path: '/coming-soon', priority: 0.5 },
  { path: '/contact', priority: 0.6 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = process.env.NEXT_PUBLIC_SITE_URL || 'https://solarcare.com';
  const lastModified = new Date();
  return PATHS.map(({ path, priority }) => ({
    url: `${origin}${path}`,
    lastModified,
    changeFrequency: path === '/reviews' || path === '/coming-soon' ? 'weekly' : 'monthly',
    priority,
  }));
}