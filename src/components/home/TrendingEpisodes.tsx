"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  MoreHorizontal,
  Heart,
  Bookmark,
  ListPlus,
  Share2,
  Radio,
  ThumbsDown,
  EyeOff,
  Video,
  Check,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { matchesLanguage } from "@/lib/catalog-filters";
import { fetchRecommendations, RecommendedEpisode } from "@/lib/recommendations";
import { useAuthStore } from "@/store/authStore";
import { isLocallyHidden, useVisitorPreferencesStore } from "@/store/visitorPreferencesStore";
import { formatShortEpisodeDate } from "@/components/public/UnifiedEpisodeCard";
import { decodeHtmlEntities, formatDisplayTitle } from "@/lib/utils";
import { formatDuration, shareOrCopy } from "@/lib/playback";

const FALLBACK_COVER =
  "https://images.unsplash.com/photo-1611162617474-5b21e879e113?q=80&w=300&auto=format&fit=crop";

function CompactTrendingRow({
  episode,
  rank,
  isCurrent,
  isPlaying,
  isLiked,
  onPlay,
  onToggleLike,
  onSave,
  onAddToQueue,
  onShareFeedback,
  onNotInterested,
  onHidePodcast,
}: {
  episode: any;
  rank: number;
  isCurrent: boolean;
  isPlaying: boolean;
  isLiked?: boolean;
  onPlay?: () => void;
  onToggleLike?: () => void;
  onSave?: () => void;
  onAddToQueue?: () => void;
  onShareFeedback?: (msg: string) => void;
  onNotInterested?: () => void;
  onHidePodcast?: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const title = formatDisplayTitle(episode.title || "Épisode");
  const podcastName = decodeHtmlEntities(episode.podcast?.name || episode.podcast?.title || "");
  const podcastSlug = episode.podcast?.slug || "";
  const episodeSlug = episode.slug || "";
  const episodeHref =
    podcastSlug && episodeSlug
      ? `/podcasts/${encodeURIComponent(podcastSlug)}/episodes/${encodeURIComponent(episodeSlug)}`
      : podcastSlug
      ? `/podcasts/${encodeURIComponent(podcastSlug)}`
      : "#";
  const podcastHref = podcastSlug ? `/podcasts/${encodeURIComponent(podcastSlug)}` : null;

  const cover =
    episode.effectiveCover ||
    episode.cover ||
    episode.podcast?.cover ||
    FALLBACK_COVER;

  const durationSec =
    typeof episode.durationSeconds === "number" && episode.durationSeconds > 0
      ? episode.durationSeconds
      : 0;
  const durationLabel = durationSec > 0 ? formatDuration(durationSec) : "";
  const shortDate = formatShortEpisodeDate(episode.publishedAt);

  const mediaSources = Array.isArray(episode.mediaSources) ? episode.mediaSources : [];
  const hasAudio =
    episode.hasAudio ??
    episode.audioAvailable ??
    mediaSources.some((s: any) => s.type === "AUDIO");
  const hasVideo =
    episode.hasVideo ??
    episode.videoAvailable ??
    mediaSources.some((s: any) => s.type === "VIDEO");
  const isVideoOnly = hasVideo && !hasAudio;

  const activePlaying = isCurrent && isPlaying;

  const handleShare = async () => {
    const path = episodeHref !== "#" ? episodeHref : "/";
    const result = await shareOrCopy(title, path);
    if (result === "copied") {
      setCopied(true);
      onShareFeedback?.("Lien de l'épisode copié");
      setTimeout(() => setCopied(false), 1800);
    } else if (result === "shared") {
      onShareFeedback?.("Épisode partagé");
    }
  };

  return (
    <article
      className={`group flex items-center gap-3 py-2.5 px-2 -mx-2 rounded-xl transition-colors ${
        isCurrent
          ? "bg-[#FFFBEB] dark:bg-[#17150E]"
          : "hover:bg-[#F9FAFB] dark:hover:bg-[#161616]"
      }`}
    >
      {/* Numéro de rang façon Apple Podcasts */}
      <span
        aria-label={`Numéro ${rank}`}
        className={`w-5 shrink-0 text-center text-sm font-black tabular-nums ${
          rank <= 3 ? "text-[#FFBF00]" : "text-[#6E6E6E]"
        }`}
      >
        {rank}
      </span>

      {/* Pochette carrée + bouton lecture */}
      <button
        type="button"
        onClick={onPlay}
        aria-label={`${activePlaying ? "Mettre en pause" : "Lire"} ${title}`}
        className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-black/5 dark:border-white/10 bg-[#F3F4F6] dark:bg-[#161616] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cover}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-black/5 dark:ring-white/10"
        />
        <span
          className={`absolute inset-0 flex items-center justify-center bg-black/45 transition-opacity ${
            activePlaying ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          }`}
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FFBF00] text-[#0B0B0B] shadow">
            {activePlaying ? (
              <Pause className="h-3.5 w-3.5 fill-current stroke-none" />
            ) : isVideoOnly ? (
              <Video className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5 fill-current stroke-none ml-0.5" />
            )}
          </span>
        </span>
      </button>

      {/* Infos épisode compactes */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-[11px] text-[#6B7280] dark:text-[#8E8E8E] min-w-0">
          {podcastName && (
            podcastHref ? (
              <Link
                href={podcastHref}
                className="truncate font-semibold text-[#FFBF00] hover:underline"
              >
                {podcastName}
              </Link>
            ) : (
              <span className="truncate font-semibold text-[#FFBF00]">{podcastName}</span>
            )
          )}
          {podcastName && shortDate && <span className="text-[#4E4E4E]">•</span>}
          {shortDate && <span className="shrink-0">{shortDate}</span>}
        </div>

        <h3 className="text-sm font-bold text-[#0B0B0B] dark:text-white leading-snug line-clamp-1 mt-0.5">
          <Link
            href={episodeHref}
            className="hover:text-[#E5A800] dark:hover:text-[#FFBF00] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00] rounded-sm"
          >
            {title}
          </Link>
        </h3>

        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[#6B7280] dark:text-[#8E8E8E]">
          {durationLabel && <span className="tabular-nums">{durationLabel}</span>}
          {episode.isPremium && (
            <span className="rounded-full border border-[#FFBF00]/35 bg-[#1B170A] px-1.5 py-0.2 text-[10px] font-bold text-[#FFBF00]">
              Premium
            </span>
          )}
        </div>
      </div>

      {/* Actions compactes */}
      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          onClick={onPlay}
          aria-label={`${activePlaying ? "Mettre en pause" : "Lire"} ${title}`}
          className={`flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
            activePlaying
              ? "border-[#FFBF00] bg-[#FFBF00] text-[#0B0B0B]"
              : "border-[#2A2A2A] bg-[#141414] text-white hover:border-[#FFBF00] hover:bg-[#FFBF00] hover:text-[#0B0B0B]"
          }`}
        >
          {activePlaying ? (
            <Pause className="h-3.5 w-3.5 fill-current stroke-none" />
          ) : (
            <Play className="h-3.5 w-3.5 fill-current stroke-none ml-0.5" />
          )}
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Plus d'options pour ${title}`}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#6B7280] dark:text-[#8E8E8E] hover:bg-[#222222] hover:text-white transition-colors"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-56 rounded-xl border border-[#E5E7EB] dark:border-[#2A2A2A] bg-white dark:bg-[#141414] p-1 text-white"
          >
            {onToggleLike && (
              <DropdownMenuItem
                onClick={onToggleLike}
                className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium hover:bg-[#1F1F1F] focus:bg-[#1F1F1F]"
              >
                <Heart
                  className={`h-3.5 w-3.5 ${
                    isLiked ? "fill-[#FFBF00] text-[#FFBF00]" : "text-[#9A9A9A]"
                  }`}
                />
                <span>{isLiked ? "Retirer des favoris" : "Ajouter aux favoris"}</span>
              </DropdownMenuItem>
            )}
            {onSave && (
              <DropdownMenuItem
                onClick={onSave}
                className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium hover:bg-[#1F1F1F] focus:bg-[#1F1F1F]"
              >
                <Bookmark className="h-3.5 w-3.5 text-[#6B7280] dark:text-[#9A9A9A]" />
                <span>Ajouter à une playlist</span>
              </DropdownMenuItem>
            )}
            {onAddToQueue && (
              <DropdownMenuItem
                onClick={onAddToQueue}
                className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium hover:bg-[#1F1F1F] focus:bg-[#1F1F1F]"
              >
                <ListPlus className="h-3.5 w-3.5 text-[#6B7280] dark:text-[#9A9A9A]" />
                <span>Ajouter à la file d&apos;attente</span>
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              onClick={handleShare}
              className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium hover:bg-[#1F1F1F] focus:bg-[#1F1F1F]"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[#FFBF00]" />
              ) : (
                <Share2 className="h-3.5 w-3.5 text-[#6B7280] dark:text-[#9A9A9A]" />
              )}
              <span>{copied ? "Lien copié" : "Partager l'épisode"}</span>
            </DropdownMenuItem>
            {podcastHref && (
              <DropdownMenuItem asChild>
                <Link
                  href={podcastHref}
                  className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium hover:bg-[#1F1F1F] focus:bg-[#1F1F1F]"
                >
                  <Radio className="h-3.5 w-3.5 text-[#6B7280] dark:text-[#9A9A9A]" />
                  <span>Voir l&apos;émission</span>
                </Link>
              </DropdownMenuItem>
            )}
            {(onNotInterested || onHidePodcast) && (
              <>
                <DropdownMenuSeparator className="my-1 bg-[#262626]" />
                {onNotInterested && (
                  <DropdownMenuItem
                    onClick={onNotInterested}
                    className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#374151] dark:text-[#D4D4D4] hover:bg-[#1F1F1F] focus:bg-[#1F1F1F]"
                  >
                    <ThumbsDown className="h-3.5 w-3.5 text-[#6B7280] dark:text-[#9A9A9A]" />
                    <span>Pas intéressé</span>
                  </DropdownMenuItem>
                )}
                {onHidePodcast && (
                  <DropdownMenuItem
                    onClick={onHidePodcast}
                    className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#374151] dark:text-[#D4D4D4] hover:bg-[#1F1F1F] focus:bg-[#1F1F1F]"
                  >
                    <EyeOff className="h-3.5 w-3.5 text-[#6B7280] dark:text-[#9A9A9A]" />
                    <span>Masquer cette émission</span>
                  </DropdownMenuItem>
                )}
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </article>
  );
}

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
  const shelfRef = useRef<HTMLDivElement | null>(null);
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

    const pickOnePerShow = (list: any[]) => {
      const seenEpisodeIds = new Set<string>();
      const seenPodcastIds = new Set<string>();
      const result: RecommendedEpisode[] = [];
      for (const ep of list) {
        if (!ep?.id || seenEpisodeIds.has(ep.id)) continue;
        const showKey = String(ep.podcast?.id || ep.podcast?.slug || ep.podcastId || ep.id);
        if (seenPodcastIds.has(showKey)) continue;
        seenEpisodeIds.add(ep.id);
        seenPodcastIds.add(showKey);
        result.push(ep as RecommendedEpisode);
        if (result.length >= 12) break;
      }
      return result;
    };

    const remote = (data?.items || []).filter(visible);
    if (remote.length > 0) {
      return { items: pickOnePerShow(remote), isRealTrending: true };
    }

    const fallbackList = (fallback || [])
      .filter(Boolean)
      .map((item) => item.episode || item)
      .filter(visible);

    return { items: pickOnePerShow(fallbackList), isRealTrending: false };
  }, [data?.items, excludeKey, fallback, language, preferences]);

  const columns = useMemo(() => {
    const result: RecommendedEpisode[][] = [];
    for (let i = 0; i < items.length; i += 3) {
      result.push(items.slice(i, i + 3));
    }
    return result;
  }, [items]);

  const displayedKey = items.map((ep) => ep.id).join(",");

  useEffect(() => {
    onDisplayedIdsChange?.(displayedKey ? displayedKey.split(",") : []);
  }, [displayedKey, onDisplayedIdsChange]);

  const scroll = (direction: "left" | "right") => {
    if (!shelfRef.current) return;
    const amount = Math.max(340, Math.floor(shelfRef.current.clientWidth * 0.78));
    shelfRef.current.scrollBy({
      left: direction === "left" ? -amount : amount,
      behavior: "smooth",
    });
  };

  // Si aucune donnée distincte après déduplication, ne pas afficher de bloc vide ou redondant
  if (!isLoading && items.length === 0) return null;

  return (
    <section aria-labelledby="trending-episodes-title" className="space-y-4">
      <div className="flex items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#222222] pb-3">
        <div>
          <h2
            id="trending-episodes-title"
            className="text-xl md:text-2xl font-black text-[#0B0B0B] dark:text-white tracking-tight"
          >
            {isRealTrending ? "Épisodes populaires" : "À découvrir maintenant"}
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-[#6B7280] dark:text-[#8E8E8E]">
            {isRealTrending
              ? "Les tendances les plus écoutées cette semaine"
              : "D'autres épisodes du catalogue à écouter sans doublon"}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {columns.length > 1 && (
            <div className="hidden sm:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scroll("left")}
                aria-label="Défiler les tendances vers la gauche"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB] dark:border-[#242424] bg-white dark:bg-[#141414] text-[#6B7280] dark:text-[#9A9A9A] transition-colors hover:border-[#FFBF00]/50 hover:text-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scroll("right")}
                aria-label="Défiler les tendances vers la droite"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB] dark:border-[#242424] bg-white dark:bg-[#141414] text-[#6B7280] dark:text-[#9A9A9A] transition-colors hover:border-[#FFBF00]/50 hover:text-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
          <Link
            href="/explore?view=episodes&sort=popular"
            className="text-xs font-bold text-[#E5A800] dark:text-[#FFBF00] hover:underline shrink-0 px-2 py-1"
          >
            Voir tout
          </Link>
        </div>
      </div>

      {columns.length > 0 ? (
        <div
          ref={shelfRef}
          className="flex gap-5 overflow-x-auto scrollbar-hide pb-2 snap-x scroll-smooth"
        >
          {columns.map((col, colIdx) => (
            <div
              key={colIdx}
              className="snap-start shrink-0 w-[86vw] sm:w-[348px] lg:w-[368px] rounded-2xl border border-[#E5E7EB] dark:border-[#1E1E1E] bg-white dark:bg-[#111111]/90 px-4 py-1.5 divide-y divide-[#F3F4F6] dark:divide-[#1D1D1D]"
            >
              {col.map((episode, rowIdx) => {
                const rank = colIdx * 3 + rowIdx + 1;
                return (
                  <CompactTrendingRow
                    key={episode.id}
                    episode={episode}
                    rank={rank}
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
                );
              })}
            </div>
          ))}
        </div>
      ) : (
        <p role="status" className="text-sm text-[#6B7280] dark:text-[#8E8E8E]">
          Chargement des épisodes…
        </p>
      )}
    </section>
  );
}
