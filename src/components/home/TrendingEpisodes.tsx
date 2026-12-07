"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import useSWR from "swr";
import { ChevronRight } from "lucide-react";
import { matchesLanguage } from "@/lib/catalog-filters";
import { fetchRecommendations, RecommendedEpisode } from "@/lib/recommendations";
import { useAuthStore } from "@/store/authStore";
import { isLocallyHidden, useVisitorPreferencesStore } from "@/store/visitorPreferencesStore";
import { UnifiedEpisodeCard } from "@/components/public/UnifiedEpisodeCard";

export function TrendingEpisodes({
  fallback,
  language,
  excludeIds = [],
  onPlay,
  currentId,
  isPlaying = false,
  isLiked,
  onToggleLike,
  onSave,
  onAddToQueue,
  onShareFeedback,
  onFeedback,
  onDisplayedIdsChange,
}: {
  fallback: any[];
  language: string;
  excludeIds?: string[];
  onPlay?: (episode: any) => void;
  currentId?: string;
  isPlaying?: boolean;
  isLiked?: (episodeId: string) => boolean;
  onToggleLike?: (episodeId: string) => void;
  onSave?: (episodeId: string) => void;
  onAddToQueue?: (episode: any) => void;
  onShareFeedback?: (msg: string) => void;
  onFeedback?: (targetType: "EPISODE" | "PODCAST", targetId: string, action: "NOT_INTERESTED" | "HIDE_PODCAST") => void;
  onDisplayedIdsChange?: (ids: string[]) => void;
}) {
  const preferences = useVisitorPreferencesStore();
  const userId = useAuthStore((state) => state.user?.id);
  const { data, isLoading } = useSWR(
    ["/recommendations/trending?limit=12", userId || "anon"],
    ([path]) => fetchRecommendations(path)
  );

  const excludeKey = excludeIds.join(",");

  const { items, isRealTrending } = useMemo(() => {
    const excluded = new Set(excludeKey ? excludeKey.split(",") : []);
    const visible = (episode: any) =>
      Boolean(episode?.id) &&
      !excluded.has(episode.id) &&
      !isLocallyHidden(episode, "EPISODE", preferences) &&
      matchesLanguage(episode, language);

    const remote = (data?.items || []).filter(visible);
    if (remote.length > 0) {
      const dedup = Array.from(new Map(remote.map((ep) => [ep.id, ep] as const)).values()).slice(0, 6);
      return { items: dedup as RecommendedEpisode[], isRealTrending: true };
    }

    const fallbackUnique = Array.from(
      new Map(
        (fallback || [])
          .filter(Boolean)
          .map((item) => {
            const episode = item.episode || item;
            return [episode.id, episode] as const;
          })
      ).values()
    )
      .filter(visible)
      .slice(0, 6);

    return { items: fallbackUnique as RecommendedEpisode[], isRealTrending: false };
  }, [data?.items, excludeKey, fallback, language, preferences]);

  const displayedKey = items.map((ep) => ep.id).join(",");

  useEffect(() => {
    onDisplayedIdsChange?.(displayedKey ? displayedKey.split(",") : []);
  }, [displayedKey, onDisplayedIdsChange]);

  // Si aucune donnée distincte après déduplication, ne pas afficher de bloc vide ou redondant
  if (!isLoading && items.length === 0) return null;

  return (
    <section aria-labelledby="trending-episodes-title" className="space-y-4">
      <div className="flex items-end justify-between gap-4 border-b border-[#222222] pb-3">
        <div>
          <h2
            id="trending-episodes-title"
            className="text-xl md:text-2xl font-black text-white tracking-tight"
          >
            {isRealTrending ? "Tendances de la semaine" : "À découvrir maintenant"}
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-[#8E8E8E]">
            {isRealTrending
              ? "Les épisodes les plus écoutés ces 7 derniers jours"
              : "D'autres épisodes du catalogue à écouter sans doublon"}
          </p>
        </div>
        <Link
          href="/explore?view=episodes"
          className="inline-flex items-center gap-1 text-xs font-bold text-[#FFBF00] hover:underline shrink-0 px-1.5 py-1"
        >
          <span>Explorer</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {items.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {items.map((episode) => (
            <UnifiedEpisodeCard
              key={episode.id}
              episode={episode}
              isCurrent={currentId === episode.id}
              isPlaying={isPlaying}
              isLiked={isLiked?.(episode.id)}
              onPlay={() => onPlay?.(episode)}
              onToggleLike={onToggleLike ? () => onToggleLike(episode.id) : undefined}
              onSave={onSave ? () => onSave(episode.id) : undefined}
              onAddToQueue={onAddToQueue ? () => onAddToQueue(episode) : undefined}
              onShareFeedback={onShareFeedback}
              onNotInterested={() =>
                onFeedback
                  ? onFeedback("EPISODE", episode.id, "NOT_INTERESTED")
                  : preferences.hide("EPISODE", episode.id)
              }
              onHidePodcast={
                episode.podcast?.id
                  ? () =>
                      onFeedback
                        ? onFeedback("PODCAST", episode.podcast.id, "HIDE_PODCAST")
                        : preferences.hide("PODCAST", episode.podcast.id)
                  : undefined
              }
            />
          ))}
        </div>
      ) : (
        <p role="status" className="text-sm text-[#8E8E8E]">
          Chargement des épisodes…
        </p>
      )}
    </section>
  );
}
