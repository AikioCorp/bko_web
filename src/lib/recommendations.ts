import { fetchApi } from "@/lib/api";

export type RecommendedEpisode = {
  id: string;
  slug: string;
  title: string;
  cover: string | null;
  durationSeconds: number;
  isPremium: boolean;
  podcast: { id: string; slug: string; name: string; cover: string | null };
  topics: { topic: { id: string; slug: string; name: string } }[];
};

export type RecommendationResult = {
  configured: boolean;
  source: "posthog" | "mixed" | "database" | "personalized";
  items: RecommendedEpisode[];
};

export async function fetchRecommendations(path: string): Promise<RecommendationResult> {
  const response = await fetchApi<RecommendationResult>(path, { cache: "no-store" });
  if (!response.data || !Array.isArray(response.data.items)) throw new Error("Suggestions indisponibles");
  return response.data;
}

export function forYouPath(topics: string[], recentEpisodeIds: string[]) {
  const clean = (values: string[], limit: number) => Array.from(new Set(values.filter((v) => v && v.length <= 128))).slice(0, limit).join(",");
  return `/recommendations/for-you?${new URLSearchParams({
    topics: clean(topics, 20), recentEpisodeIds: clean(recentEpisodeIds, 100), limit: "12",
  })}`;
}
