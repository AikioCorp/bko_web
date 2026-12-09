import type { MetadataRoute } from "next";
import { canonicalUrl, fetchPublicApiJson } from "@/lib/seo";

export const revalidate = 3600;

interface SitemapPodcastItem {
  slug?: string | null;
  updatedAt?: string | null;
  createdAt?: string | null;
}

interface SitemapEpisodeItem {
  slug?: string | null;
  updatedAt?: string | null;
  publishedAt?: string | null;
  createdAt?: string | null;
  podcast?: {
    slug?: string | null;
  } | null;
}

interface SitemapSlugItem {
  slug?: string | null;
  updatedAt?: string | null;
}

function toSafeDate(value?: string | null): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

async function fetchPaginatedPodcasts(maxPages = 5): Promise<SitemapPodcastItem[]> {
  const results: SitemapPodcastItem[] = [];
  const limit = 100;

  for (let page = 0; page < maxPages; page += 1) {
    const offset = page * limit;
    const { data, meta } = await fetchPublicApiJson<SitemapPodcastItem[]>(
      `/podcasts?limit=${limit}&offset=${offset}&sort=recent`,
      { timeoutMs: 3500, revalidate: 3600 }
    );

    if (!Array.isArray(data) || data.length === 0) break;
    results.push(...data);

    const hasMore = Boolean(meta?.pagination?.hasMore ?? meta?.hasMore);
    if (!hasMore || data.length < limit) break;
  }

  return results;
}

async function fetchPaginatedEpisodes(maxPages = 8): Promise<SitemapEpisodeItem[]> {
  const results: SitemapEpisodeItem[] = [];
  const limit = 100;

  for (let page = 0; page < maxPages; page += 1) {
    const offset = page * limit;
    const { data, meta } = await fetchPublicApiJson<SitemapEpisodeItem[]>(
      `/episodes/catalog?limit=${limit}&offset=${offset}&sort=recent`,
      { timeoutMs: 3500, revalidate: 3600 }
    );

    if (!Array.isArray(data) || data.length === 0) break;
    results.push(...data);

    const hasMore = Boolean(meta?.hasMore ?? meta?.pagination?.hasMore);
    if (!hasMore || data.length < limit) break;
  }

  return results;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries = new Map<string, MetadataRoute.Sitemap[number]>();

  const addEntry = (entry: MetadataRoute.Sitemap[number]) => {
    if (!entries.has(entry.url)) {
      entries.set(entry.url, entry);
    }
  };

  // Seules les URLs canoniques publiques sont listées ici
  // (les alias /studio-booking -> /tarifs, /discover -> /explore, /a-propos -> /about,
  //  /cgu -> /terms et /mentions-legales -> /legal portent déjà une balise canonical dédiée).
  const staticRoutes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }> = [
    { path: "/", changeFrequency: "daily", priority: 1.0 },
    { path: "/explore", changeFrequency: "daily", priority: 0.95 },
    { path: "/podcasts", changeFrequency: "daily", priority: 0.9 },
    { path: "/tarifs", changeFrequency: "weekly", priority: 0.9 },
    { path: "/app", changeFrequency: "monthly", priority: 0.85 },
    { path: "/become-creator", changeFrequency: "monthly", priority: 0.85 },
    { path: "/contact", changeFrequency: "monthly", priority: 0.8 },
    { path: "/categories", changeFrequency: "weekly", priority: 0.8 },
    { path: "/collections", changeFrequency: "weekly", priority: 0.8 },
    { path: "/about", changeFrequency: "monthly", priority: 0.75 },
    { path: "/sponsoring", changeFrequency: "weekly", priority: 0.75 },
    { path: "/premium", changeFrequency: "monthly", priority: 0.7 },
    { path: "/support", changeFrequency: "monthly", priority: 0.6 },
    { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
    { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
    { path: "/legal", changeFrequency: "yearly", priority: 0.3 },
    { path: "/cookies", changeFrequency: "yearly", priority: 0.3 },
    { path: "/community-guidelines", changeFrequency: "yearly", priority: 0.3 },
  ];

  for (const route of staticRoutes) {
    addEntry({
      url: canonicalUrl(route.path),
      lastModified: now,
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    });
  }

  const [podcasts, episodes, categoriesRes, collectionsRes] = await Promise.all([
    fetchPaginatedPodcasts().catch(() => []),
    fetchPaginatedEpisodes().catch(() => []),
    fetchPublicApiJson<SitemapSlugItem[]>("/categories", {
      timeoutMs: 3000,
      revalidate: 3600,
    }).catch(() => ({ data: null })),
    fetchPublicApiJson<SitemapSlugItem[]>("/collections", {
      timeoutMs: 3000,
      revalidate: 3600,
    }).catch(() => ({ data: null })),
  ]);

  if (Array.isArray(categoriesRes.data)) {
    for (const cat of categoriesRes.data) {
      if (!cat?.slug) continue;
      addEntry({
        url: canonicalUrl(`/categories/${encodeURIComponent(cat.slug)}`),
        lastModified: toSafeDate(cat.updatedAt) || now,
        changeFrequency: "weekly",
        priority: 0.75,
      });
    }
  }

  if (Array.isArray(collectionsRes.data)) {
    for (const col of collectionsRes.data) {
      if (!col?.slug) continue;
      addEntry({
        url: canonicalUrl(`/collections/${encodeURIComponent(col.slug)}`),
        lastModified: toSafeDate(col.updatedAt) || now,
        changeFrequency: "weekly",
        priority: 0.75,
      });
    }
  }

  for (const podcast of podcasts) {
    if (!podcast?.slug) continue;
    addEntry({
      url: canonicalUrl(`/podcasts/${encodeURIComponent(podcast.slug)}`),
      lastModified: toSafeDate(podcast.updatedAt || podcast.createdAt) || now,
      changeFrequency: "weekly",
      priority: 0.85,
    });
  }

  for (const ep of episodes) {
    if (!ep?.slug || !ep?.podcast?.slug) continue;
    addEntry({
      url: canonicalUrl(
        `/podcasts/${encodeURIComponent(ep.podcast.slug)}/episodes/${encodeURIComponent(ep.slug)}`
      ),
      lastModified: toSafeDate(ep.updatedAt || ep.publishedAt || ep.createdAt) || now,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  return Array.from(entries.values());
}
