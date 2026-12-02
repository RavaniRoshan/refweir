import type { MetadataRoute } from 'next';
import { siteOrigin } from '@/lib/shared';
import { source } from '@/lib/source';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const docs = source.getPages().map((page) => ({
    url: `${siteOrigin}${page.url}/`,
  }));

  return [
    { url: `${siteOrigin}/` },
    { url: `${siteOrigin}/changelog/` },
    ...docs,
  ];
}
