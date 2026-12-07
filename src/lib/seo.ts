import type { Metadata } from "next";

const DEFAULT_SITE_URL = "https://www.bamakopodcast.studio";

function resolveSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "");
  if (!raw) return DEFAULT_SITE_URL;
  try {
    const parsed = new URL(raw);
    if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
      return DEFAULT_SITE_URL;
    }
    if (parsed.hostname === "bamakopodcast.studio") {
      return DEFAULT_SITE_URL;
    }
    return parsed.origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export const SITE_URL = resolveSiteUrl();
export const SITE_NAME = "Bamako Podcast";
export const SITE_DEFAULT_TITLE = "Bamako Podcast — Podcasts du Mali, du Mandé et d'Afrique";
export const SITE_DEFAULT_DESCRIPTION =
  "Plateforme sonore et studio d'enregistrement à Bamako : écoutez les meilleurs podcasts d'actualité, de culture, d'entrepreneuriat et les récits du Mali et d'Afrique.";
export const DEFAULT_OG_IMAGE = "/brand/app-icon.png";
export const STUDIO_OG_IMAGE = "/images/cover-studio.jpg";
export const BRAND_LOGO_IMAGE = "/brand/logo.png";

export const API_SERVER_URL = (
  process.env.INTERNAL_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8080/api/v1"
).replace(/\/+$/, "");

export function canonicalUrl(path = "/"): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return clean === "/" ? SITE_URL : `${SITE_URL}${clean}`;
}

export function toAbsoluteUrl(url?: string | null, fallbackPath = DEFAULT_OG_IMAGE): string {
  const candidate = (url || "").trim();
  if (!candidate) {
    return `${SITE_URL}${fallbackPath.startsWith("/") ? fallbackPath : `/${fallbackPath}`}`;
  }
  if (/^https?:\/\//i.test(candidate)) {
    return candidate;
  }
  if (candidate.startsWith("//")) {
    return `https:${candidate}`;
  }
  return `${SITE_URL}${candidate.startsWith("/") ? candidate : `/${candidate}`}`;
}

export function cleanText(
  input?: string | null,
  fallback = SITE_DEFAULT_DESCRIPTION,
  maxLength = 160
): string {
  const raw = (input || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();

  const text = raw || fallback;
  if (text.length <= maxLength) return text;

  const sliced = text.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${(lastSpace > maxLength * 0.6 ? sliced.slice(0, lastSpace) : sliced).trimEnd()}…`;
}

export function secondsToIsoDuration(seconds?: number | null): string | undefined {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return undefined;
  const total = Math.round(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  let iso = "PT";
  if (hours > 0) iso += `${hours}H`;
  if (minutes > 0) iso += `${minutes}M`;
  if (secs > 0 || iso === "PT") iso += `${secs}S`;
  return iso;
}

export async function fetchPublicApiJson<T = unknown>(
  endpoint: string,
  options: { timeoutMs?: number; revalidate?: number } = {}
): Promise<{ data: T | null; meta?: any }> {
  const { timeoutMs = 4000, revalidate = 300 } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const path = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
    const res = await fetch(`${API_SERVER_URL}${path}`, {
      signal: controller.signal,
      next: { revalidate },
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return { data: null };
    const json = await res.json();
    if (json && typeof json === "object" && "data" in json) {
      return { data: (json.data ?? null) as T | null, meta: json.meta ?? json.pagination };
    }
    return { data: (json ?? null) as T | null };
  } catch {
    return { data: null };
  } finally {
    clearTimeout(timer);
  }
}

export interface BuildMetadataInput {
  title: string;
  description: string;
  path: string;
  image?: string | null;
  imageAlt?: string;
  type?: "website" | "article";
  keywords?: string[];
  noIndex?: boolean;
  publishedTime?: string | null;
}

export function buildPageMetadata(input: BuildMetadataInput): Metadata {
  const fullTitle = input.title.includes(SITE_NAME)
    ? input.title
    : `${input.title} | ${SITE_NAME}`;
  const description = cleanText(input.description, SITE_DEFAULT_DESCRIPTION, 160);
  const url = canonicalUrl(input.path);
  const ogImage = toAbsoluteUrl(input.image, DEFAULT_OG_IMAGE);
  const imageAlt = input.imageAlt || fullTitle;

  const openGraph: NonNullable<Metadata["openGraph"]> = {
    title: fullTitle,
    description,
    url,
    siteName: SITE_NAME,
    locale: "fr_FR",
    type: input.type || "website",
    images: [
      {
        url: ogImage,
        alt: imageAlt,
      },
    ],
    ...(input.type === "article" && input.publishedTime
      ? { publishedTime: input.publishedTime }
      : {}),
  };

  return {
    title: fullTitle,
    description,
    ...(input.keywords?.length ? { keywords: input.keywords } : {}),
    alternates: {
      canonical: url,
    },
    openGraph,
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [ogImage],
    },
    ...(input.noIndex
      ? {
          robots: {
            index: false,
            follow: false,
          },
        }
      : {}),
  };
}

export const PUBLISHER_NAME = "Aikio Corp. S.A.S";
export const PUBLISHER_URL = "https://aikio.co";
export const PUBLISHER_EMAIL = "hello@aikio.co";

export function buildGlobalJsonLd() {
  const organizationId = `${SITE_URL}/#organization`;
  const brandId = `${SITE_URL}/#brand`;
  const localBusinessId = `${SITE_URL}/#localbusiness`;
  const websiteId = `${SITE_URL}/#website`;

  const corporateAddress = {
    "@type": "PostalAddress",
    streetAddress: "Rue 839 (Rue du Gouverneur), Porte 99, Faladié Sema",
    addressLocality: "Bamako",
    addressRegion: "Bamako",
    addressCountry: "ML",
  };

  const studioAddress = {
    "@type": "PostalAddress",
    streetAddress: "Faladié Sema, Rue 826, Porte 272",
    addressLocality: "Bamako",
    addressRegion: "Bamako",
    addressCountry: "ML",
  };

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: PUBLISHER_NAME,
        legalName: PUBLISHER_NAME,
        alternateName: "Aikio Corp",
        url: PUBLISHER_URL,
        description:
          "Aikio Corp. S.A.S, société malienne éditrice de la plateforme et du studio Bamako Podcast.",
        logo: {
          "@type": "ImageObject",
          url: toAbsoluteUrl(BRAND_LOGO_IMAGE),
          width: 800,
          height: 312,
        },
        image: toAbsoluteUrl(DEFAULT_OG_IMAGE),
        email: PUBLISHER_EMAIL,
        telephone: "+223 44 38 17 81",
        taxID: "084130402C",
        identifier: [
          {
            "@type": "PropertyValue",
            propertyID: "RCCM",
            value: "MA.BKO.2017.B.8613",
          },
          {
            "@type": "PropertyValue",
            propertyID: "NIF",
            value: "084130402C",
          },
        ],
        address: corporateAddress,
        brand: {
          "@type": "Brand",
          "@id": brandId,
          name: SITE_NAME,
          url: SITE_URL,
          logo: toAbsoluteUrl(BRAND_LOGO_IMAGE),
        },
        contactPoint: [
          {
            "@type": "ContactPoint",
            telephone: "+223 44 38 17 81",
            email: PUBLISHER_EMAIL,
            contactType: "corporate",
            areaServed: ["ML", "FR", "CI", "SN", "BF"],
            availableLanguage: ["French", "Bambara"],
          },
          {
            "@type": "ContactPoint",
            telephone: "+223 85 17 58 45",
            email: PUBLISHER_EMAIL,
            contactType: "customer service",
            areaServed: ["ML", "FR", "CI", "SN", "BF"],
            availableLanguage: ["French", "Bambara"],
          },
        ],
      },
      {
        "@type": "LocalBusiness",
        "@id": localBusinessId,
        name: "Studio Bamako Podcast",
        description:
          "Studio professionnel d'enregistrement podcast audio et vidéo 4K à Faladié Sema, Bamako (Mali) : micros Shure SM7B, multi-caméras, montage et diffusion.",
        url: canonicalUrl("/tarifs"),
        image: toAbsoluteUrl(STUDIO_OG_IMAGE),
        logo: toAbsoluteUrl(BRAND_LOGO_IMAGE),
        telephone: "+223 90 75 90 90",
        email: "studio@bamakopodcast.studio",
        priceRange: "FCFA",
        address: studioAddress,
        areaServed: {
          "@type": "City",
          name: "Bamako",
        },
        parentOrganization: {
          "@id": organizationId,
        },
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: SITE_NAME,
        url: SITE_URL,
        inLanguage: "fr",
        publisher: {
          "@id": organizationId,
        },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${SITE_URL}/explore?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}

export interface SeoPodcastData {
  id?: string;
  slug: string;
  name: string;
  description?: string | null;
  shortDescription?: string | null;
  cover?: string | null;
  website?: string | null;
  rssUrl?: string | null;
  primaryLanguageCode?: string | null;
  primaryLanguage?: { code?: string; name?: string } | null;
  country?: { name?: string; code?: string } | null;
  organization?: { name?: string; slug?: string } | null;
  categories?: { category?: { name?: string; slug?: string } }[];
  _count?: { episodes?: number; followers?: number };
  episodes?: {
    slug: string;
    title: string;
    publishedAt?: string | null;
    durationSeconds?: number | null;
  }[];
}

export function buildPodcastSeriesJsonLd(podcast: SeoPodcastData) {
  const url = canonicalUrl(`/podcasts/${encodeURIComponent(podcast.slug)}`);
  const genres = (podcast.categories || [])
    .map((c) => c.category?.name)
    .filter((v): v is string => Boolean(v));
  const language =
    podcast.primaryLanguage?.code ||
    podcast.primaryLanguageCode ||
    podcast.primaryLanguage?.name ||
    "fr";

  return {
    "@context": "https://schema.org",
    "@type": "PodcastSeries",
    "@id": `${url}#podcast-series`,
    name: podcast.name,
    description: cleanText(
      podcast.description || podcast.shortDescription,
      `Écoutez les épisodes de ${podcast.name} sur ${SITE_NAME}.`,
      320
    ),
    url,
    image: toAbsoluteUrl(podcast.cover),
    inLanguage: language,
    ...(genres.length ? { genre: genres } : {}),
    ...(podcast.rssUrl ? { webFeed: podcast.rssUrl } : {}),
    ...(podcast._count?.episodes !== undefined
      ? { numberOfEpisodes: podcast._count.episodes }
      : {}),
    ...(podcast.country?.name
      ? {
          countryOfOrigin: {
            "@type": "Country",
            name: podcast.country.name,
          },
        }
      : {}),
    author: podcast.organization?.name
      ? {
          "@type": "Organization",
          name: podcast.organization.name,
          ...(podcast.organization.slug
            ? { url: canonicalUrl(`/organizations/${encodeURIComponent(podcast.organization.slug)}`) }
            : {}),
        }
      : {
          "@id": `${SITE_URL}/#organization`,
        },
    publisher: {
      "@id": `${SITE_URL}/#organization`,
    },
  };
}

export interface SeoEpisodeData {
  id?: string;
  slug: string;
  title: string;
  description?: string | null;
  cover?: string | null;
  effectiveCover?: string | null;
  durationSeconds?: number | null;
  publishedAt?: string | null;
  updatedAt?: string | null;
  episodeNumber?: number | null;
  languageCode?: string | null;
  isPremium?: boolean;
  mediaSources?: {
    type?: string;
    url?: string | null;
    mimeType?: string | null;
  }[];
  podcast?: {
    slug: string;
    name: string;
    cover?: string | null;
  } | null;
  season?: {
    number: number;
    title?: string | null;
  } | null;
  people?: {
    role?: string;
    person?: { name?: string; slug?: string };
  }[];
  topics?: {
    topic?: { name?: string; slug?: string };
  }[];
}

export function buildPodcastEpisodeJsonLd(episode: SeoEpisodeData, podcastSlug: string) {
  const resolvedPodcastSlug = episode.podcast?.slug || podcastSlug;
  const seriesUrl = canonicalUrl(`/podcasts/${encodeURIComponent(resolvedPodcastSlug)}`);
  const episodeUrl = canonicalUrl(
    `/podcasts/${encodeURIComponent(resolvedPodcastSlug)}/episodes/${encodeURIComponent(episode.slug)}`
  );
  const isoDuration = secondsToIsoDuration(episode.durationSeconds);

  const audioSource = (episode.mediaSources || []).find(
    (s) => s?.type === "AUDIO" && s?.url && /^https?:\/\//i.test(s.url)
  );
  const videoSource = (episode.mediaSources || []).find(
    (s) => s?.type === "VIDEO" && s?.url && /^https?:\/\//i.test(s.url)
  );

  const associatedMedia = audioSource?.url
    ? {
        "@type": "AudioObject",
        contentUrl: audioSource.url,
        ...(audioSource.mimeType ? { encodingFormat: audioSource.mimeType } : {}),
        ...(isoDuration ? { duration: isoDuration } : {}),
      }
    : videoSource?.url
      ? {
          "@type": "VideoObject",
          contentUrl: videoSource.url,
          name: episode.title,
          description: cleanText(episode.description, episode.title, 200),
          thumbnailUrl: toAbsoluteUrl(
            episode.effectiveCover || episode.cover || episode.podcast?.cover
          ),
          ...(episode.publishedAt ? { uploadDate: episode.publishedAt } : {}),
          ...(isoDuration ? { duration: isoDuration } : {}),
        }
      : undefined;

  const contributors = (episode.people || [])
    .map((entry) => entry.person)
    .filter((p): p is { name: string; slug?: string } => Boolean(p?.name))
    .map((p) => ({
      "@type": "Person",
      name: p.name,
      ...(p.slug ? { url: canonicalUrl(`/people/${encodeURIComponent(p.slug)}`) } : {}),
    }));

  const keywords = (episode.topics || [])
    .map((t) => t.topic?.name)
    .filter((v): v is string => Boolean(v));

  return {
    "@context": "https://schema.org",
    "@type": "PodcastEpisode",
    "@id": `${episodeUrl}#podcast-episode`,
    name: episode.title,
    description: cleanText(
      episode.description,
      `Écoutez « ${episode.title} » sur ${SITE_NAME}.`,
      320
    ),
    url: episodeUrl,
    image: toAbsoluteUrl(episode.effectiveCover || episode.cover || episode.podcast?.cover),
    ...(episode.publishedAt ? { datePublished: episode.publishedAt } : {}),
    ...(episode.updatedAt ? { dateModified: episode.updatedAt } : {}),
    ...(episode.episodeNumber ? { episodeNumber: episode.episodeNumber } : {}),
    ...(isoDuration ? { timeRequired: isoDuration } : {}),
    inLanguage: episode.languageCode || "fr",
    isAccessibleForFree: !episode.isPremium,
    partOfSeries: {
      "@type": "PodcastSeries",
      "@id": `${seriesUrl}#podcast-series`,
      name: episode.podcast?.name || SITE_NAME,
      url: seriesUrl,
    },
    ...(episode.season
      ? {
          partOfSeason: {
            "@type": "PodcastSeason",
            seasonNumber: episode.season.number,
            ...(episode.season.title ? { name: episode.season.title } : {}),
          },
        }
      : {}),
    ...(associatedMedia ? { associatedMedia } : {}),
    ...(contributors.length ? { contributor: contributors } : {}),
    ...(keywords.length ? { keywords: keywords.join(", ") } : {}),
    publisher: {
      "@id": `${SITE_URL}/#organization`,
    },
  };
}
