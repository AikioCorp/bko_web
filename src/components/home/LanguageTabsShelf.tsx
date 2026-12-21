"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Globe } from "lucide-react";
import { UnifiedEpisodeCard } from "@/components/public/UnifiedEpisodeCard";
import { TrackedCard } from "@/components/home/TrackedCard";
import { decodeHtmlEntities, formatPodcastSubtitle } from "@/lib/utils";
import { useVisitorPreferencesStore } from "@/store/visitorPreferencesStore";

export interface LanguageTabGroup {
  code: string;
  label: string;
  sectionId: string;
  sectionSlug: string;
  type: "EPISODE_ROW" | "PODCAST_ROW";
  seeAllHref: string;
  items: any[];
}

const FALLBACK_SHOW_COVER =
  "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?q=80&w=300&auto=format&fit=crop";

/**
 * Limite la répétition d'une même émission dans un onglet :
 * priorité à 1 épisode par émission, puis jusqu'à 2 max si nécessaire pour atteindre 4-6 cartes.
 */
function pickVariedEpisodes(items: any[], maxCards = 6): any[] {
  const seenIds = new Set<string>();
  const perShowCount = new Map<string, number>();
  const firstPass: any[] = [];
  const overflow: any[] = [];

  for (const item of items) {
    const ep = item?.episode || item;
    if (!ep?.id || seenIds.has(ep.id)) continue;
    seenIds.add(ep.id);

    const showKey = String(ep.podcast?.id || ep.podcast?.slug || ep.podcastId || ep.id);
    const count = perShowCount.get(showKey) || 0;
    if (count === 0) {
      perShowCount.set(showKey, 1);
      firstPass.push(item);
    } else if (count === 1) {
      perShowCount.set(showKey, 2);
      overflow.push(item);
    }
  }

  return [...firstPass, ...overflow].slice(0, maxCards);
}

function pickUniquePodcasts(items: any[], maxCards = 6): any[] {
  const seen = new Set<string>();
  const result: any[] = [];
  for (const item of items) {
    const pod = item?.podcast || item?.collection || item;
    const key = String(pod?.id || pod?.slug || "");
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(item);
    if (result.length >= maxCards) break;
  }
  return result;
}

export function LanguageTabsShelf({
  groups,
  currentEpisode,
  isPlaying,
  isLiked,
  onPlay,
  onToggleLike,
  onSave,
  onAddToQueue,
  onShareFeedback,
  onFeedback,
}: {
  groups: LanguageTabGroup[];
  currentEpisode: any;
  isPlaying: boolean;
  isLiked: (episodeId: string) => boolean;
  onPlay: (ep: any, attribution?: any) => void;
  onToggleLike: (episodeId: string) => void;
  onSave: (episodeId: string) => void;
  onAddToQueue: (ep: any) => void;
  onShareFeedback: (msg: string) => void;
  onFeedback: (
    targetType: "EPISODE" | "PODCAST",
    targetId: string,
    action: "NOT_INTERESTED" | "HIDE_PODCAST"
  ) => void;
}) {
  const [activeCode, setActiveCode] = useState<string>(() => groups[0]?.code || "");

  useEffect(() => {
    if (groups.length > 0 && !groups.some((g) => g.code === activeCode)) {
      setActiveCode(groups[0].code);
    }
  }, [groups, activeCode]);

  const activeGroup = useMemo(
    () => groups.find((g) => g.code === activeCode) || groups[0] || null,
    [groups, activeCode]
  );

  const displayedItems = useMemo(() => {
    if (!activeGroup) return [];
    return activeGroup.type === "PODCAST_ROW"
      ? pickUniquePodcasts(activeGroup.items, 6)
      : pickVariedEpisodes(activeGroup.items, 6);
  }, [activeGroup]);

  if (!activeGroup || groups.length === 0) return null;

  return (
    <section aria-labelledby="listen-by-language-heading" className="space-y-4">
      <div className="flex items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#222222] pb-3">
        <div>
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-[#E5A800] dark:text-[#FFBF00] shrink-0" aria-hidden="true" />
            <h2
              id="listen-by-language-heading"
              className="text-xl md:text-2xl font-black text-[#0B0B0B] dark:text-white tracking-tight"
            >
              Écouter par langue
            </h2>
          </div>
          <p className="mt-0.5 text-xs sm:text-sm text-[#6B7280] dark:text-[#8E8E8E]">
            Explore les voix du Mali et de la diaspora dans la langue de ton choix
          </p>
        </div>

        <Link
          href={activeGroup.seeAllHref}
          className="text-xs font-bold text-[#E5A800] dark:text-[#FFBF00] hover:underline shrink-0 px-2 py-1"
        >
          Voir tout
        </Link>
      </div>

      {/* Onglets cliquables par langue */}
      <div
        role="tablist"
        aria-label="Choisir une langue"
        className="flex gap-2 overflow-x-auto scrollbar-hide pb-1"
      >
        {groups.map((group) => {
          const isActive = group.code === activeGroup.code;
          return (
            <button
              key={group.code}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveCode(group.code)}
              className={`shrink-0 min-h-[38px] px-4 py-1.5 rounded-full text-xs font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00] ${
                isActive
                  ? "bg-[#FFBF00] text-[#0B0B0B]"
                  : "bg-white dark:bg-[#141414] hover:bg-[#F3F4F6] dark:hover:bg-[#1C1C1C] text-[#374151] dark:text-[#C8C8C8] hover:text-[#0B0B0B] dark:hover:text-white border border-[#E5E7EB] dark:border-[#242424]"
              }`}
            >
              {group.label}
            </button>
          );
        })}
      </div>

      {/* Contenu de l'onglet actif */}
      {activeGroup.type === "PODCAST_ROW" ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {displayedItems.map((item: any, idx: number) => {
            const pod = item.podcast || item.collection || item;
            if (!pod) return null;
            const podTitle = decodeHtmlEntities(pod.title || pod.name || "Émission");
            const targetUrl = `/podcasts/${encodeURIComponent(pod.slug || pod.id)}`;
            const epCount =
              pod._count?.episodes ?? pod.episodesCount ?? pod.episodes?.length ?? 0;

            return (
              <TrackedCard
                key={item.id || pod.id}
                batchId={item.attribution?.batchId}
                sectionId={activeGroup.sectionId}
                sectionSlug={activeGroup.sectionSlug}
                targetType="PODCAST"
                targetId={pod.id}
                position={item.position ?? idx}
                reason={item.reason}
                className="bg-white dark:bg-[#121212] hover:bg-[#FFFBEB] dark:hover:bg-[#171717] rounded-2xl p-3 border border-[#E5E7EB] dark:border-[#222222] hover:border-[#FFBF00] dark:hover:border-[#323232] transition-colors group"
              >
                <Link
                  href={targetUrl}
                  className="block"
                  onClick={() => useVisitorPreferencesStore.getState().remember(pod, "PODCAST")}
                >
                  <div className="w-full aspect-square rounded-xl overflow-hidden bg-[#F3F4F6] dark:bg-[#161616] border border-black/5 dark:border-white/10 relative mb-2.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={pod.cover || pod.imageUrl || FALLBACK_SHOW_COVER}
                      alt={podTitle}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-black/5 dark:ring-white/10"
                    />
                  </div>
                  <h3 className="text-sm font-bold text-[#0B0B0B] dark:text-white group-hover:text-[#E5A800] dark:group-hover:text-[#FFBF00] transition-colors truncate">
                    {podTitle}
                  </h3>
                  <p className="text-xs text-[#6B7280] dark:text-[#8E8E8E] truncate mt-0.5">
                    {formatPodcastSubtitle(pod) ||
                      (epCount > 0 ? `${epCount} épisode${epCount > 1 ? "s" : ""}` : activeGroup.label)}
                  </p>
                </Link>
              </TrackedCard>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {displayedItems.map((item: any, idx: number) => {
            const ep = item.episode || item;
            if (!ep?.id) return null;

            return (
              <TrackedCard
                key={item.id || ep.id}
                batchId={item.attribution?.batchId}
                sectionId={activeGroup.sectionId}
                sectionSlug={activeGroup.sectionSlug}
                targetType="EPISODE"
                targetId={ep.id}
                position={item.position ?? idx}
                reason={item.reason}
              >
                <UnifiedEpisodeCard
                  episode={ep}
                  isCurrent={currentEpisode?.id === ep.id}
                  isPlaying={isPlaying}
                  isLiked={isLiked(ep.id)}
                  reason={item.reason}
                  onPlay={() => onPlay(ep, item.attribution)}
                  onToggleLike={() => onToggleLike(ep.id)}
                  onSave={() => onSave(ep.id)}
                  onAddToQueue={() => onAddToQueue(ep)}
                  onShareFeedback={onShareFeedback}
                  onNotInterested={() => onFeedback("EPISODE", ep.id, "NOT_INTERESTED")}
                  onHidePodcast={
                    ep.podcast?.id
                      ? () => onFeedback("PODCAST", ep.podcast.id, "HIDE_PODCAST")
                      : undefined
                  }
                />
              </TrackedCard>
            );
          })}
        </div>
      )}
    </section>
  );
}
