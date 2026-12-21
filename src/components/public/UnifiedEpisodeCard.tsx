"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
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
  ExternalLink,
  Check,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { decodeHtmlEntities, formatDisplayTitle } from "@/lib/utils";
import { formatDuration, shareOrCopy } from "@/lib/playback";
import { RemoteDownloadButton } from "@/components/public/RemoteDownloadButton";

const FALLBACK_COVER =
  "https://images.unsplash.com/photo-1611162617474-5b21e879e113?q=80&w=300&auto=format&fit=crop";

export function formatShortEpisodeDate(iso?: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfTarget = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((startOfToday - startOfTarget) / 86400000);

  if (diffDays === 0) return "Aujourd'hui";
  if (diffDays === 1) return "Hier";
  if (diffDays > 1 && diffDays < 7) return `Il y a ${diffDays} j`;

  const sameYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString(
    "fr-FR",
    sameYear
      ? { day: "numeric", month: "short" }
      : { day: "numeric", month: "short", year: "numeric" }
  );
}

export interface UnifiedEpisodeCardProps {
  episode: any;
  isCurrent?: boolean;
  isPlaying?: boolean;
  isLiked?: boolean;
  reason?: string | null;
  progressPercent?: number;
  showPodcastName?: boolean;
  onPlay: () => void;
  onToggleLike?: () => void;
  onSave?: () => void;
  onAddToQueue?: () => void;
  onShareFeedback?: (msg: string) => void;
  onNotInterested?: () => void;
  onHidePodcast?: () => void;
  className?: string;
}

export function UnifiedEpisodeCard({
  episode,
  isCurrent = false,
  isPlaying = false,
  isLiked = false,
  reason,
  progressPercent,
  showPodcastName = true,
  onPlay,
  onToggleLike,
  onSave,
  onAddToQueue,
  onShareFeedback,
  onNotInterested,
  onHidePodcast,
  className = "",
}: UnifiedEpisodeCardProps) {
  const [copied, setCopied] = useState(false);

  if (!episode) return null;

  const title = formatDisplayTitle(episode.title || "Épisode");
  const podcastName = decodeHtmlEntities(episode.podcast?.name || episode.podcast?.title || "");
  const podcastSlug = episode.podcast?.slug || "";

  // Nettoie les badges redondants (ex. "Nouvel épisode de [Nom de l'émission]")
  const badgeLabel = (() => {
    if (!reason) return null;
    const cleanReason = decodeHtmlEntities(reason).trim();
    if (!cleanReason) return null;
    const lowerReason = cleanReason.toLowerCase();
    const lowerPodcast = podcastName.toLowerCase();
    const isRedundantNewBadge =
      lowerReason.startsWith("nouvel épisode de") ||
      lowerReason.startsWith("nouvel episode de") ||
      (showPodcastName && lowerPodcast.length > 2 && lowerReason.includes(lowerPodcast));

    if (isRedundantNewBadge) {
      if (!episode.publishedAt) return null;
      const publishedMs = new Date(episode.publishedAt).getTime();
      if (Number.isNaN(publishedMs)) return null;
      const ageDays = (Date.now() - publishedMs) / 86400000;
      return ageDays >= 0 && ageDays <= 7 ? "Nouveau" : null;
    }
    return cleanReason;
  })();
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
  const playActionLabel = activePlaying
    ? "En lecture"
    : isVideoOnly
    ? "Regarder"
    : "Lire";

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
      className={`group relative flex items-start gap-3.5 rounded-2xl border p-3.5 transition-colors ${
        isCurrent
          ? "border-[#FFBF00] bg-[#FFFBEB] dark:border-[#FFBF00]/45 dark:bg-[#16140D]"
          : "border-[#E5E7EB] bg-white hover:border-[#D1D5DB] hover:bg-[#F9FAFB] dark:border-[#222222] dark:bg-[#121212] dark:hover:border-[#303030] dark:hover:bg-[#171717]"
      } ${className}`}
    >
      {/* Pochette carrée nette */}
      <button
        type="button"
        onClick={onPlay}
        aria-label={`${activePlaying ? "Mettre en pause" : playActionLabel} ${title}`}
        className="relative h-[74px] w-[74px] sm:h-20 sm:w-20 shrink-0 overflow-hidden rounded-xl border border-black/5 dark:border-white/10 bg-[#F3F4F6] dark:bg-[#161616] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00]"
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
        {activePlaying && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/50">
            <span className="flex items-end gap-[2.5px] h-4" aria-hidden="true">
              <span className="w-[3px] bg-[#FFBF00] rounded-full animate-pulse h-full" />
              <span className="w-[3px] bg-[#FFBF00] rounded-full animate-pulse h-2/3" />
              <span className="w-[3px] bg-[#FFBF00] rounded-full animate-pulse h-4/5" />
            </span>
          </span>
        )}
      </button>

      {/* Contenu principal style Apple Podcasts */}
      <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
        <div className="space-y-1">
          {/* Date courte + nom de l'émission */}
          <div className="flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#9A9A9A] min-w-0 flex-wrap">
            {shortDate && (
              <time
                dateTime={episode.publishedAt || undefined}
                className="shrink-0 font-semibold text-[#6B7280] dark:text-[#8E8E8E]"
              >
                {shortDate}
              </time>
            )}
            {shortDate && showPodcastName && podcastName && (
              <span aria-hidden="true" className="text-[#9CA3AF] dark:text-[#525252]">
                •
              </span>
            )}
            {showPodcastName && podcastName && (
              podcastHref ? (
                <Link
                  href={podcastHref}
                  className="truncate font-semibold text-[#E5A800] dark:text-[#FFBF00] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00] rounded-sm"
                >
                  {podcastName}
                </Link>
              ) : (
                <span className="truncate font-semibold text-[#E5A800] dark:text-[#FFBF00]">
                  {podcastName}
                </span>
              )
            )}
            {badgeLabel && (
              <span
                className={`ml-auto hidden sm:inline-block shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  badgeLabel === "Nouveau"
                    ? "bg-[#FFBF00]/15 border border-[#FFBF00]/35 text-[#B45309] dark:text-[#FFBF00]"
                    : "bg-[#F3F4F6] dark:bg-[#1C1C1C] border border-[#E5E7EB] dark:border-[#2A2A2A] text-[#374151] dark:text-[#C8C8C8]"
                }`}
              >
                {badgeLabel}
              </span>
            )}
          </div>

          {/* Titre cliquable vers la fiche */}
          <h3 className="text-[14px] sm:text-[15px] font-bold leading-snug text-[#0B0B0B] dark:text-white">
            <Link
              href={episodeHref}
              className="line-clamp-2 hover:text-[#E5A800] dark:hover:text-[#FFBF00] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00] rounded-sm"
            >
              {title}
            </Link>
          </h3>
        </div>

        {/* Progression optionnelle */}
        {typeof progressPercent === "number" && progressPercent > 0 && (
          <div className="h-1 w-full rounded-full bg-[#E5E7EB] dark:bg-[#242424] overflow-hidden" aria-label="Progression">
            <div
              className="h-full rounded-full bg-[#FFBF00]"
              style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
            />
          </div>
        )}

        {/* Barre d'action : bouton Lire + durée visible + menu … */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onPlay}
              aria-label={`${activePlaying ? "Mettre en pause" : playActionLabel} ${title}`}
              className={`inline-flex items-center gap-1.5 min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00] ${
                activePlaying
                  ? "bg-[#FFBF00] text-[#0B0B0B]"
                  : "bg-[#FFBF00] text-[#0B0B0B] hover:bg-[#E5AB00] dark:bg-[#1C1C1C] dark:text-white dark:border dark:border-[#2C2C2C] dark:hover:border-[#FFBF00] dark:hover:bg-[#FFBF00] dark:hover:text-[#0B0B0B]"
              }`}
            >
              {activePlaying ? (
                <Pause className="h-3.5 w-3.5 fill-current stroke-none shrink-0" />
              ) : isVideoOnly ? (
                <Video className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current stroke-none shrink-0" />
              )}
              <span>{playActionLabel}</span>
              {durationLabel && (
                <>
                  <span aria-hidden="true" className="opacity-50">
                    ·
                  </span>
                  <span className="tabular-nums opacity-90">{durationLabel}</span>
                </>
              )}
            </button>

            {episode.isPremium && (
              <span className="shrink-0 rounded-full border border-[#FFBF00]/35 bg-[#1B170A] px-2 py-0.5 text-[10px] font-bold text-[#FFBF00]">
                Premium
              </span>
            )}
          </div>

          {/* Téléchargement sur téléphone + Menu … regroupant les actions secondaires */}
          <div className="flex items-center gap-1 shrink-0">
            {episode.id && (
              <RemoteDownloadButton
                episodeId={episode.id}
                variant="icon"
                onFeedback={onShareFeedback}
              />
            )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Plus d'options pour ${title}`}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#6B7280] dark:text-[#9A9A9A] hover:bg-[#222222] hover:text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00]"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-60 rounded-xl border border-[#E5E7EB] dark:border-[#2A2A2A] bg-white dark:bg-[#141414] p-1 text-[#0B0B0B] dark:text-white"
            >
              {episode.id && (
                <RemoteDownloadButton
                  episodeId={episode.id}
                  variant="menu-item"
                  onFeedback={onShareFeedback}
                />
              )}
              {onToggleLike && (
                <DropdownMenuItem
                  onClick={onToggleLike}
                  className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium hover:bg-[#1F1F1F] focus:bg-[#1F1F1F]"
                >
                  <Heart
                    className={`h-4 w-4 ${
                      isLiked ? "fill-[#FFBF00] text-[#FFBF00]" : "text-[#9A9A9A]"
                    }`}
                  />
                  <span>{isLiked ? "Retirer des favoris" : "Aimer cet épisode"}</span>
                </DropdownMenuItem>
              )}

              {onSave && (
                <DropdownMenuItem
                  onClick={onSave}
                  className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium hover:bg-[#1F1F1F] focus:bg-[#1F1F1F]"
                >
                  <Bookmark className="h-4 w-4 text-[#6B7280] dark:text-[#9A9A9A]" />
                  <span>Sauvegarder dans une playlist</span>
                </DropdownMenuItem>
              )}

              {onAddToQueue && (
                <DropdownMenuItem
                  onClick={onAddToQueue}
                  className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium hover:bg-[#1F1F1F] focus:bg-[#1F1F1F]"
                >
                  <ListPlus className="h-4 w-4 text-[#6B7280] dark:text-[#9A9A9A]" />
                  <span>Ajouter à la file d&apos;attente</span>
                </DropdownMenuItem>
              )}

              <DropdownMenuItem
                onClick={handleShare}
                className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium hover:bg-[#1F1F1F] focus:bg-[#1F1F1F]"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-[#FFBF00]" />
                ) : (
                  <Share2 className="h-4 w-4 text-[#6B7280] dark:text-[#9A9A9A]" />
                )}
                <span>{copied ? "Lien copié" : "Partager"}</span>
              </DropdownMenuItem>

              {(episodeHref !== "#" || podcastHref) && (
                <DropdownMenuSeparator className="my-1 bg-[#242424]" />
              )}

              {episodeHref !== "#" && (
                <DropdownMenuItem asChild>
                  <Link
                    href={episodeHref}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium hover:bg-[#1F1F1F] focus:bg-[#1F1F1F]"
                  >
                    <ExternalLink className="h-4 w-4 text-[#6B7280] dark:text-[#9A9A9A]" />
                    <span>Voir la fiche de l&apos;épisode</span>
                  </Link>
                </DropdownMenuItem>
              )}

              {podcastHref && (
                <DropdownMenuItem asChild>
                  <Link
                    href={podcastHref}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium hover:bg-[#1F1F1F] focus:bg-[#1F1F1F]"
                  >
                    <Radio className="h-4 w-4 text-[#FFBF00]" />
                    <span>Voir l&apos;émission</span>
                  </Link>
                </DropdownMenuItem>
              )}

              {(onNotInterested || onHidePodcast) && (
                <DropdownMenuSeparator className="my-1 bg-[#242424]" />
              )}

              {onNotInterested && (
                <DropdownMenuItem
                  onClick={onNotInterested}
                  className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#6B7280] dark:text-[#B8B8B8] hover:bg-[#1F1F1F] focus:bg-[#1F1F1F]"
                >
                  <ThumbsDown className="h-4 w-4 text-[#888888]" />
                  <span>Moins de contenus comme ça</span>
                </DropdownMenuItem>
              )}

              {onHidePodcast && (
                <DropdownMenuItem
                  onClick={onHidePodcast}
                  className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#6B7280] dark:text-[#B8B8B8] hover:bg-[#1F1F1F] focus:bg-[#1F1F1F]"
                >
                  <EyeOff className="h-4 w-4 text-[#888888]" />
                  <span>Masquer cette émission</span>
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          </div>
        </div>
      </div>
    </article>
  );
}
