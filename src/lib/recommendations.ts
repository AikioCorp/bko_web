import { fetchApi } from "@/lib/api";
import { toPlayerEpisode } from "@/lib/playback";
import type { PlayerEpisode } from "@/store/playerStore";

export type RecommendedEpisode = {
  id: string;
  slug: string;
  title: string;
  cover: string | null;
  effectiveCover?: string | null;
  durationSeconds: number;
  publishedAt?: string | null;
  isPremium: boolean;
  reason?: string | null;
  mediaSources?: any[];
  podcast: {
    id: string;
    slug: string;
    name: string;
    cover: string | null;
    categories?: any[];
    topics?: { topic: { id?: string; slug?: string; name?: string } }[];
  };
  topics: { topic: { id: string; slug: string; name: string } }[];
  categories?: any[];
};

export type RecommendationResult = {
  configured: boolean;
  source: "posthog" | "mixed" | "database" | "personalized";
  items: RecommendedEpisode[];
};

export type SmartShelf = {
  id: string;
  slug: string;
  type?: string;
  title: string;
  subtitle?: string | null;
  reason?: string | null;
  items: RecommendedEpisode[];
};

const cleanList = (values: string[], limit: number) =>
  Array.from(new Set(values.filter((v) => v && v.length <= 128))).slice(0, limit).join(",");

let defaultVisitSeed: string | null = null;

/**
 * Génère un seed aléatoire pour une visite afin de varier l'ordre et la
 * sélection des rangées de recommandations d'une visite à l'autre.
 */
export function createVisitSeed(): string {
  const timePart = Date.now().toString(36);
  const randPart = Math.floor(Math.random() * 1_000_000_000).toString(36);
  return `${timePart}-${randPart}`;
}

export function getVisitSeed(): string {
  if (typeof window === "undefined") return "ssr";
  if (!defaultVisitSeed) {
    defaultVisitSeed = createVisitSeed();
  }
  return defaultVisitSeed;
}

export async function fetchRecommendations(path: string): Promise<RecommendationResult> {
  const response = await fetchApi<RecommendationResult>(path, { cache: "no-store" });
  if (!response.data || !Array.isArray(response.data.items)) throw new Error("Suggestions indisponibles");
  return response.data;
}

export function forYouPath(topics: string[], recentEpisodeIds: string[], seed?: string) {
  const params = new URLSearchParams({
    topics: cleanList(topics, 20),
    recentEpisodeIds: cleanList(recentEpisodeIds, 100),
    limit: "12",
  });
  const effectiveSeed = seed || getVisitSeed();
  if (effectiveSeed && effectiveSeed !== "ssr") {
    params.set("seed", effectiveSeed);
  }
  return `/recommendations/for-you?${params.toString()}`;
}

export function shelvesPath(topics: string[], recentEpisodeIds: string[], seed?: string) {
  const params = new URLSearchParams();
  const cleanTopics = cleanList(topics, 20);
  const cleanRecent = cleanList(recentEpisodeIds, 100);
  if (cleanTopics) params.set("topics", cleanTopics);
  if (cleanRecent) params.set("recentEpisodeIds", cleanRecent);
  const effectiveSeed = seed || getVisitSeed();
  if (effectiveSeed && effectiveSeed !== "ssr") {
    params.set("seed", effectiveSeed);
  }
  if (typeof window !== "undefined") {
    params.set("hour", String(new Date().getHours()));
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) params.set("tz", tz);
    } catch {
      /* Ignore timezone lookup failure. */
    }
  }
  const qs = params.toString();
  return `/recommendations/shelves${qs ? `?${qs}` : ""}`;
}

function normalizeEpisodeItem(raw: any): RecommendedEpisode | null {
  const ep = raw?.episode || raw;
  if (!ep || typeof ep !== "object" || !ep.id) return null;
  return {
    ...ep,
    reason: raw?.reason ?? ep.reason ?? ep.matchReason ?? null,
    topics: Array.isArray(ep.topics) ? ep.topics : [],
  };
}

export async function fetchRecommendationShelves(path: string): Promise<SmartShelf[]> {
  try {
    const response = await fetchApi<any>(path, { cache: "no-store" });
    const payload = response.data;
    const rawShelves = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.shelves)
      ? payload.shelves
      : Array.isArray(payload?.sections)
      ? payload.sections
      : [];

    return rawShelves
      .map((shelf: any, index: number): SmartShelf | null => {
        if (!shelf || typeof shelf !== "object" || !shelf.title) return null;
        const rawItems = Array.isArray(shelf.items)
          ? shelf.items
          : Array.isArray(shelf.episodes)
          ? shelf.episodes
          : [];
        const items = rawItems
          .map(normalizeEpisodeItem)
          .filter((ep: RecommendedEpisode | null): ep is RecommendedEpisode => ep !== null);
        if (items.length === 0) return null;
        return {
          id: String(shelf.id || shelf.slug || `smart-shelf-${index}`),
          slug: String(shelf.slug || shelf.type || `smart-shelf-${index}`),
          type: shelf.type ? String(shelf.type) : undefined,
          title: String(shelf.title),
          subtitle: shelf.subtitle ?? shelf.reason ?? null,
          reason: shelf.reason ?? null,
          items,
        };
      })
      .filter((s: SmartShelf | null): s is SmartShelf => s !== null);
  } catch {
    return [];
  }
}

export async function fetchUpNext(
  episodeId: string,
  options: { recentEpisodeIds?: string[]; topics?: string[]; limit?: number } = {}
): Promise<RecommendedEpisode[]> {
  if (!episodeId) return [];
  const params = new URLSearchParams();
  params.set("limit", String(options.limit ?? 5));
  const recent = cleanList(options.recentEpisodeIds || [], 50);
  const topics = cleanList(options.topics || [], 20);
  if (recent) params.set("recentEpisodeIds", recent);
  if (topics) params.set("topics", topics);

  try {
    const response = await fetchApi<any>(
      `/recommendations/up-next/${encodeURIComponent(episodeId)}?${params.toString()}`,
      { cache: "no-store" }
    );
    const payload = response.data;
    const rawList = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.items)
      ? payload.items
      : Array.isArray(payload?.episodes)
      ? payload.episodes
      : Array.isArray(payload?.upNext)
      ? payload.upNext
      : payload?.episode
      ? [payload.episode]
      : payload?.next
      ? [payload.next]
      : [];

    return rawList
      .map(normalizeEpisodeItem)
      .filter((ep: RecommendedEpisode | null): ep is RecommendedEpisode => ep !== null && ep.id !== episodeId);
  } catch {
    return [];
  }
}

export async function resolvePlayableEpisode(episode: RecommendedEpisode): Promise<PlayerEpisode | null> {
  if (Array.isArray(episode.mediaSources) && episode.mediaSources.length > 0 && episode.podcast?.slug) {
    return toPlayerEpisode(
      { ...episode, mediaSources: episode.mediaSources },
      {
        id: episode.podcast.id,
        slug: episode.podcast.slug,
        name: episode.podcast.name,
        cover: episode.podcast.cover || "",
        categories: episode.podcast.categories,
        topics: episode.podcast.topics,
      }
    );
  }

  if (!episode.podcast?.slug || !episode.slug) return null;
  try {
    const res = await fetchApi<any>(
      `/podcasts/${encodeURIComponent(episode.podcast.slug)}/episodes/${encodeURIComponent(episode.slug)}`,
      { cache: "no-store" }
    );
    const full = res.data;
    if (!full || !Array.isArray(full.mediaSources) || full.mediaSources.length === 0) return null;
    const podcast = full.podcast || episode.podcast;
    return toPlayerEpisode(full, {
      id: podcast.id,
      slug: podcast.slug,
      name: podcast.name,
      cover: podcast.cover || "",
      categories: podcast.categories,
      topics: podcast.topics,
    });
  } catch {
    return null;
  }
}

export async function submitRecommendationFeedback(
  targetType: "EPISODE" | "PODCAST",
  targetId: string,
  action: "NOT_INTERESTED" | "HIDE_PODCAST" | "EXCLUDE_FROM_PROFILE"
): Promise<void> {
  await fetchApi("/recommendations/feedback", {
    method: "POST",
    body: JSON.stringify({ targetType, targetId, action }),
  });
}
