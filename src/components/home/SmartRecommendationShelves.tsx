"use client";

import { useMemo } from "react";
import Link from "next/link";
import useSWR from "swr";
import { ChevronRight, Clock, Headphones, Sparkles, Users } from "lucide-react";
import { matchesCategory, matchesLanguage } from "@/lib/catalog-filters";
import {
  fetchRecommendationShelves,
  shelvesPath,
  SmartShelf,
} from "@/lib/recommendations";
import { useAuthStore } from "@/store/authStore";
import {
  isLocallyHidden,
  useVisitorPreferencesStore,
} from "@/store/visitorPreferencesStore";
import { UnifiedEpisodeCard } from "@/components/public/UnifiedEpisodeCard";

function ShelfIcon({ shelf }: { shelf: SmartShelf }) {
  const key = `${shelf.slug} ${shelf.type || ""} ${shelf.title}`.toLowerCase();
  if (key.includes("moment") || key.includes("matin") || key.includes("soir") || key.includes("time")) {
    return <Clock className="w-5 h-5 text-[#FFBF00] shrink-0" aria-hidden="true" />;
  }
  if (key.includes("auditeur") || key.includes("also") || key.includes("collaborative") || key.includes("similaire")) {
    return <Users className="w-5 h-5 text-[#FFBF00] shrink-0" aria-hidden="true" />;
  }
  if (key.includes("ecoute") || key.includes("écouté") || key.includes("because")) {
    return <Headphones className="w-5 h-5 text-[#FFBF00] shrink-0" aria-hidden="true" />;
  }
  return <Sparkles className="w-5 h-5 text-[#FFBF00] shrink-0" aria-hidden="true" />;
}

export function SmartRecommendationShelves({
  language = "ALL",
  selectedCategory = "all",
  visitSeed,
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
}: {
  language?: string;
  selectedCategory?: string;
  visitSeed?: string;
  excludeIds?: string[];
  onPlay: (episode: any, attribution?: any) => void;
  currentId?: string;
  isPlaying?: boolean;
  isLiked?: (episodeId: string) => boolean;
  onToggleLike?: (episodeId: string) => void;
  onSave?: (episodeId: string) => void;
  onAddToQueue?: (episode: any) => void;
  onShareFeedback?: (msg: string) => void;
  onFeedback?: (
    targetType: "EPISODE" | "PODCAST",
    targetId: string,
    action: "NOT_INTERESTED" | "HIDE_PODCAST"
  ) => void;
}) {
  const preferences = useVisitorPreferencesStore();
  const userId = useAuthStore((state) => state.user?.id);

  const path = shelvesPath(
    [...preferences.selectedTopics, ...preferences.topicHistory],
    preferences.episodeHistory,
    visitSeed
  );

  const { data: shelves } = useSWR(
    preferences.hydrated ? [path, userId || "anon"] : null,
    ([url]) => fetchRecommendationShelves(url),
    {
      shouldRetryOnError: false,
      revalidateOnFocus: false,
    }
  );

  const excludeKey = excludeIds.join(",");

  const visibleShelves = useMemo(() => {
    if (!shelves || shelves.length === 0) return [];
    const excluded = new Set(excludeKey ? excludeKey.split(",") : []);
    const seenAcrossShelves = new Set<string>();

    return shelves
      .map((shelf) => {
        const filtered = shelf.items.filter((episode) => {
          if (!episode?.id) return false;
          if (isLocallyHidden(episode, "EPISODE", preferences)) return false;
          if (!matchesLanguage(episode, language)) return false;
          if (!matchesCategory(episode, selectedCategory)) return false;
          return true;
        });

        // Privilégier les épisodes non déjà affichés plus haut ou dans une rangée précédente
        const fresh = filtered.filter(
          (ep) => !excluded.has(ep.id) && !seenAcrossShelves.has(ep.id)
        );
        const picked = (fresh.length >= 2 ? fresh : filtered).slice(0, 6);
        picked.forEach((ep) => seenAcrossShelves.add(ep.id));

        return {
          ...shelf,
          items: picked,
        };
      })
      .filter((shelf) => shelf.items.length > 0);
  }, [shelves, excludeKey, language, selectedCategory, preferences]);

  if (visibleShelves.length === 0) return null;

  return (
    <div className="space-y-12" aria-label="Recommandations intelligentes">
      {visibleShelves.map((shelf) => (
        <section
          key={shelf.id}
          aria-labelledby={`smart-shelf-${shelf.id}`}
          className="space-y-4"
        >
          <div className="flex items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#222222] pb-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <ShelfIcon shelf={shelf} />
                <h2
                  id={`smart-shelf-${shelf.id}`}
                  className="text-xl md:text-2xl font-black text-white tracking-tight truncate"
                >
                  {shelf.title}
                </h2>
              </div>
              {shelf.subtitle && (
                <p className="mt-0.5 text-xs sm:text-sm text-[#6B7280] dark:text-[#8E8E8E] max-w-2xl">
                  {shelf.subtitle}
                </p>
              )}
            </div>
            <Link
              href="/explore?view=episodes"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#FFBF00] hover:underline shrink-0 px-1.5 py-1"
            >
              <span>Explorer</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {shelf.items.map((episode) => (
              <UnifiedEpisodeCard
                key={`${shelf.id}-${episode.id}`}
                episode={episode}
                isCurrent={currentId === episode.id}
                isPlaying={isPlaying}
                isLiked={isLiked?.(episode.id)}
                reason={episode.reason}
                onPlay={() => onPlay(episode)}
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
        </section>
      ))}
    </div>
  );
}
