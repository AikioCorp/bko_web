"use client";

import React, { useRef } from "react";
import Link from "next/link";
import useSWR from "swr";
import { ChevronLeft, ChevronRight, Clapperboard, Play } from "lucide-react";
import {
  fetchClips,
  formatClipDuration,
  formatCompactCount,
  formatHomeClipsBadge,
  getLocalSeenClipIds,
  resolveClipThumbnail,
  selectExcludeClipIds,
  type ClipDTO,
  type ClipsListResponse,
} from "@/lib/clips";
import { decodeHtmlEntities } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";

const FALLBACK_CLIP_COVER =
  "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?q=80&w=400&auto=format&fit=crop";

async function fetchHomeClips(
  limit: number,
  isAuthenticated: boolean
): Promise<ClipsListResponse> {
  const excludeSeen = isAuthenticated;
  const excludeIds = isAuthenticated ? [] : selectExcludeClipIds(getLocalSeenClipIds());

  const primary = await fetchClips({ limit, excludeSeen, excludeIds });
  if (primary.items.length > 0 || primary.totalAvailable === 0) {
    return primary;
  }

  // Fallback sur tous les clips si tout a déjà été vu afin que la rangée reste vivante
  const fallback = await fetchClips({ limit });
  return {
    ...fallback,
    totalAvailable: Math.max(primary.totalAvailable, fallback.totalAvailable),
    unseenTotal: primary.unseenTotal,
  };
}

export function ClipsHomeShelf({ limit = 12 }: { limit?: number }) {
  const shelfRef = useRef<HTMLDivElement | null>(null);
  const { isAuthenticated, isLoading: authLoading } = useAuthStore();

  const { data } = useSWR(
    authLoading ? null : ["home-clips", limit, isAuthenticated],
    () => fetchHomeClips(limit, isAuthenticated),
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false,
    }
  );

  const items: ClipDTO[] = data?.items || [];
  if (items.length === 0) return null;

  const badgeLabel = formatHomeClipsBadge(data);

  const scroll = (direction: "left" | "right") => {
    if (!shelfRef.current) return;
    const amount = Math.max(300, Math.floor(shelfRef.current.clientWidth * 0.78));
    shelfRef.current.scrollBy({
      left: direction === "left" ? -amount : amount,
      behavior: "smooth",
    });
  };

  return (
    <section aria-labelledby="home-clips-heading" className="space-y-4">
      <div className="flex items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#222222] pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link href="/clips" className="group inline-flex items-center gap-2">
              <Clapperboard className="h-5 w-5 text-[#E5A800] dark:text-[#FFBF00] shrink-0" />
              <h2
                id="home-clips-heading"
                className="text-xl md:text-2xl font-black text-[#0B0B0B] dark:text-white tracking-tight group-hover:text-[#E5A800] dark:group-hover:text-[#FFBF00] transition-colors"
              >
                Clips
              </h2>
              <ChevronRight className="h-5 w-5 text-[#6B7280] dark:text-[#757575] group-hover:text-[#E5A800] dark:group-hover:text-[#FFBF00] group-hover:translate-x-0.5 transition-all" />
            </Link>
            {badgeLabel && (
              <span className="inline-flex items-center rounded-full bg-[#FFFBEB] dark:bg-[#1C180B] border border-[#FFBF00]/35 px-2.5 py-0.5 text-[11px] font-bold text-[#B48200] dark:text-[#FFBF00] tabular-nums">
                {badgeLabel}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs sm:text-sm text-[#6B7280] dark:text-[#8E8E8E]">
            Les meilleurs moments en vidéo courte
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scroll("left")}
              aria-label="Défiler les clips vers la gauche"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB] dark:border-[#242424] bg-white dark:bg-[#141414] text-[#4B5563] dark:text-[#9A9A9A] transition-colors hover:border-[#FFBF00] hover:text-[#0B0B0B] dark:hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scroll("right")}
              aria-label="Défiler les clips vers la droite"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB] dark:border-[#242424] bg-white dark:bg-[#141414] text-[#4B5563] dark:text-[#9A9A9A] transition-colors hover:border-[#FFBF00] hover:text-[#0B0B0B] dark:hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <Link
            href="/clips"
            className="text-xs font-bold text-[#E5A800] dark:text-[#FFBF00] hover:underline px-2 py-1"
          >
            Voir tout
          </Link>
        </div>
      </div>

      <div
        ref={shelfRef}
        className="flex gap-3.5 overflow-x-auto scrollbar-hide pb-2 snap-x scroll-smooth"
      >
        {items.map((clip) => {
          const thumb = resolveClipThumbnail(clip) || FALLBACK_CLIP_COVER;
          const durationLabel = formatClipDuration(clip.durationSeconds);
          const title = decodeHtmlEntities(clip.title || "Clip vidéo");
          const showName = clip.podcast?.name ? decodeHtmlEntities(clip.podcast.name) : null;

          return (
            <Link
              key={clip.id}
              href={`/clips?start=${encodeURIComponent(clip.id)}`}
              className="group snap-start shrink-0 w-[164px] sm:w-[192px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00] rounded-2xl"
            >
              <div className="relative aspect-[9/16] w-full overflow-hidden rounded-2xl bg-[#111111] border border-[#E5E7EB] dark:border-[#242424] group-hover:border-[#FFBF00] transition-all shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={thumb}
                  alt={title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />

                {/* Dégradé bas lisible en clair comme en sombre */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/15"
                />

                {/* Badge durée en haut à droite */}
                {durationLabel && (
                  <span className="absolute top-2.5 right-2.5 rounded-md bg-black/75 backdrop-blur-sm px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                    {durationLabel}
                  </span>
                )}

                {/* Icône lecture centrée */}
                <span
                  aria-hidden="true"
                  className="absolute inset-0 flex items-center justify-center"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/55 backdrop-blur-sm border border-white/25 text-white transition-all duration-200 group-hover:scale-110 group-hover:bg-[#FFBF00] group-hover:text-[#0B0B0B] group-hover:border-[#FFBF00]">
                    <Play className="h-5 w-5 fill-current stroke-none ml-0.5" />
                  </span>
                </span>

                {/* Métadonnées bas de carte */}
                <div className="absolute inset-x-0 bottom-0 p-3 space-y-1">
                  {showName && (
                    <p className="text-[11px] font-extrabold text-[#FFBF00] truncate">
                      {showName}
                    </p>
                  )}
                  <h3 className="text-[13px] font-bold text-white leading-snug line-clamp-2 drop-shadow-sm">
                    {title}
                  </h3>
                  {clip.viewsCount > 0 && (
                    <p className="text-[11px] font-medium text-white/75 tabular-nums">
                      {formatCompactCount(clip.viewsCount)} vue{clip.viewsCount > 1 ? "s" : ""}
                    </p>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
