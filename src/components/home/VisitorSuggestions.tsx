"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { SlidersHorizontal, X } from "lucide-react";
import { matchesLanguage } from "@/lib/catalog-filters";
import { useAuthStore } from "@/store/authStore";
import { fetchRecommendations, forYouPath } from "@/lib/recommendations";
import {
  contentTopics,
  isLocallyHidden,
  preferenceScore,
  Topic,
  topicKey,
  useVisitorPreferencesStore,
} from "@/store/visitorPreferencesStore";
import { UnifiedEpisodeCard } from "@/components/public/UnifiedEpisodeCard";

export function VisitorSuggestions({
  categories,
  episodes,
  onPlay,
  currentId,
  isPlaying,
  language = "ALL",
  visitSeed,
  isLiked,
  onToggleLike,
  onSave,
  onAddToQueue,
  onShareFeedback,
  onFeedback,
  onDisplayedIdsChange,
}: {
  categories: Topic[];
  episodes: any[];
  onPlay: (episode: any, attribution?: any) => void;
  currentId?: string;
  isPlaying: boolean;
  language?: string;
  visitSeed?: string;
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
  const [topicsOpen, setTopicsOpen] = useState(false);

  const path = forYouPath(
    [...preferences.selectedTopics, ...preferences.topicHistory],
    preferences.episodeHistory,
    visitSeed
  );
  const { data } = useSWR(
    preferences.hydrated ? [path, userId || "anon"] : null,
    ([url]) => fetchRecommendations(url),
    { revalidateOnFocus: false }
  );

  const suggestions = useMemo(() => {
    const unique = Array.from(
      new Map(
        episodes.filter(Boolean).map((item) => {
          const episode = item.episode || item;
          return [episode.id, { ...item, episode }];
        })
      ).values()
    );

    const unseen = ({ episode }: { episode: any }) =>
      Boolean(episode?.id) &&
      !isLocallyHidden(episode, "EPISODE", preferences) &&
      !preferences.episodeHistory.includes(episode.id) &&
      !preferences.episodeHistory.includes(episode.slug) &&
      matchesLanguage(episode, language);

    const remote = (data?.items || [])
      .map((episode) => ({ episode, attribution: undefined }))
      .filter(unseen);

    const fallback = unique
      .filter(unseen)
      .sort((a, b) => preferenceScore(b.episode, preferences) - preferenceScore(a.episode, preferences));

    const matching = fallback.filter(
      ({ episode }) =>
        !preferences.selectedTopics.length ||
        contentTopics(episode).some((key) => preferences.selectedTopics.includes(key))
    );

    const picked = remote.length ? remote : matching.length ? matching : fallback;
    // Déduplication stricte par ID et max 1 épisode par émission
    const dedup = new Map<string, { episode: any; attribution?: any }>();
    const seenShows = new Set<string>();
    for (const item of picked) {
      const showKey = String(
        item.episode.podcast?.id || item.episode.podcast?.slug || item.episode.podcastId || item.episode.id
      );
      if (dedup.has(item.episode.id) || seenShows.has(showKey)) continue;
      dedup.set(item.episode.id, item);
      seenShows.add(showKey);
      if (dedup.size >= 6) break;
    }
    return Array.from(dedup.values());
  }, [data?.items, episodes, language, preferences]);

  const displayedKey = suggestions.map((s) => s.episode.id).join(",");

  useEffect(() => {
    onDisplayedIdsChange?.(displayedKey ? displayedKey.split(",") : []);
  }, [displayedKey, onDisplayedIdsChange]);

  const selectedCount = preferences.selectedTopics.length;
  const localListenCount = preferences.guestListens.length || preferences.episodeHistory.length;

  return (
    <section aria-labelledby="visitor-suggestions-title" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E5E7EB] dark:border-[#222222] pb-3">
        <div>
          <h2
            id="visitor-suggestions-title"
            className="text-xl md:text-2xl font-black text-[#0B0B0B] dark:text-white tracking-tight"
          >
            Pour toi
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-[#6B7280] dark:text-[#8E8E8E]">
            {selectedCount > 0
              ? `Affiné selon ${selectedCount} thème${selectedCount > 1 ? "s" : ""} choisi${selectedCount > 1 ? "s" : ""}`
              : !userId && localListenCount > 0
              ? "Personnalisé selon tes premières écoutes sur cet appareil"
              : "Une sélection rapide d'épisodes à lancer maintenant"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {categories.length > 0 && (
            <button
              type="button"
              onClick={() => setTopicsOpen((v) => !v)}
              aria-expanded={topicsOpen}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                topicsOpen || selectedCount > 0
                  ? "border-[#FFBF00]/50 bg-[#1B170A] text-[#FFBF00]"
                  : "border-[#2A2A2A] bg-[#141414] text-[#D4D4D4] hover:border-[#3A3A3A] hover:text-white"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Mes thèmes{selectedCount > 0 ? ` (${selectedCount})` : ""}</span>
            </button>
          )}
          <Link
            href="/explore?view=episodes"
            className="text-xs font-bold text-[#E5A800] dark:text-[#FFBF00] hover:underline shrink-0 px-2 py-1"
          >
            Voir tout
          </Link>
        </div>
      </div>

      {/* Panneau de personnalisation facultatif (fermé par défaut pour alléger le premier écran) */}
      {topicsOpen && categories.length > 0 && (
        <div className="relative rounded-2xl border border-[#E5E7EB] dark:border-[#262626] bg-white dark:bg-[#121212] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-bold text-[#0B0B0B] dark:text-white">Choisis tes thèmes favoris</p>
            <button
              type="button"
              onClick={() => setTopicsOpen(false)}
              aria-label="Fermer les thèmes favoris"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#6B7280] dark:text-[#9A9A9A] hover:bg-[#1E1E1E] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex flex-wrap gap-2" aria-label="Tes thèmes préférés">
            {categories.map((topic) => {
              const key = topicKey(topic);
              const selected = preferences.selectedTopics.includes(key);
              return (
                <button
                  type="button"
                  key={key}
                  aria-pressed={selected}
                  onClick={() => preferences.toggleTopic(topic)}
                  className={`min-h-[36px] rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00] ${
                    selected
                      ? "border-[#FFBF00] bg-[#FFBF00] text-[#0B0B0B]"
                      : "border-[#2D2D2D] bg-[#181818] text-[#B8B8B8] hover:border-[#FFBF00]/60 hover:text-white"
                  }`}
                >
                  {topic.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {suggestions.length} suggestions pour tes thèmes
      </div>

      {suggestions.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {suggestions.map(({ episode, attribution }) => (
            <UnifiedEpisodeCard
              key={episode.id}
              episode={episode}
              isCurrent={currentId === episode.id}
              isPlaying={isPlaying}
              isLiked={isLiked?.(episode.id)}
              onPlay={() => onPlay(episode, attribution)}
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
        <p className="text-sm text-[#6B7280] dark:text-[#8E8E8E]">
          Aucune suggestion pour ces thèmes pour le moment. Choisis d&apos;autres thèmes ou réinitialise ta sélection.
        </p>
      )}
    </section>
  );
}
