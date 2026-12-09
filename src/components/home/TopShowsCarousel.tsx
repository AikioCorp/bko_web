"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatPodcastSubtitle } from "@/lib/utils";
import { useVisitorPreferencesStore } from "@/store/visitorPreferencesStore";

const FALLBACK_SHOW_COVER =
  "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?q=80&w=300&auto=format&fit=crop";

export function TopShowsCarousel({
  shows,
  title = "Top Émissions",
  subtitle = "Les émissions les plus suivies en ce moment",
  seeAllHref = "/podcasts",
}: {
  shows: any[];
  title?: string;
  subtitle?: string;
  seeAllHref?: string;
}) {
  const shelfRef = useRef<HTMLDivElement | null>(null);

  const uniqueShows = React.useMemo(() => {
    const map = new Map<string, any>();
    for (const raw of shows || []) {
      const pod = raw?.podcast || raw;
      if (!pod?.id && !pod?.slug) continue;
      const key = pod.id || pod.slug;
      if (!map.has(key)) map.set(key, pod);
    }
    return Array.from(map.values()).slice(0, 12);
  }, [shows]);

  if (uniqueShows.length === 0) return null;

  const scroll = (direction: "left" | "right") => {
    if (!shelfRef.current) return;
    const amount = Math.max(320, Math.floor(shelfRef.current.clientWidth * 0.78));
    shelfRef.current.scrollBy({
      left: direction === "left" ? -amount : amount,
      behavior: "smooth",
    });
  };

  return (
    <section aria-labelledby="top-shows-heading" className="space-y-4">
      <div className="flex items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#222222] pb-3">
        <div>
          <Link
            href={seeAllHref}
            className="group inline-flex items-center gap-1.5"
          >
            <h2
              id="top-shows-heading"
              className="text-xl md:text-2xl font-black text-[#0B0B0B] dark:text-white tracking-tight group-hover:text-[#9E6500] dark:group-hover:text-[#FFBF00] transition-colors"
            >
              {title}
            </h2>
            <ChevronRight className="h-5 w-5 text-[#6B7280] dark:text-[#757575] group-hover:text-[#9E6500] dark:group-hover:text-[#FFBF00] group-hover:translate-x-0.5 transition-all" />
          </Link>
          {subtitle && (
            <p className="mt-0.5 text-xs sm:text-sm text-[#6B7280] dark:text-[#8E8E8E]">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scroll("left")}
              aria-label="Défiler les émissions vers la gauche"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB] dark:border-[#242424] bg-white dark:bg-[#141414] text-[#4B5563] dark:text-[#9A9A9A] transition-colors hover:border-[#FFBF00] hover:text-[#0B0B0B] dark:hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scroll("right")}
              aria-label="Défiler les émissions vers la droite"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB] dark:border-[#242424] bg-white dark:bg-[#141414] text-[#4B5563] dark:text-[#9A9A9A] transition-colors hover:border-[#FFBF00] hover:text-[#0B0B0B] dark:hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <Link
            href={seeAllHref}
            className="text-xs font-bold text-[#9E6500] dark:text-[#FFBF00] hover:underline px-2 py-1"
          >
            Voir tout
          </Link>
        </div>
      </div>

      <div
        ref={shelfRef}
        className="flex gap-4 overflow-x-auto scrollbar-hide pb-2 snap-x scroll-smooth"
      >
        {uniqueShows.map((pod, idx) => {
          const rank = idx + 1;
          const targetUrl = `/podcasts/${encodeURIComponent(pod.slug || pod.id)}`;
          const epCount =
            pod._count?.episodes ?? pod.episodesCount ?? pod.episodes?.length ?? 0;
          const sub = formatPodcastSubtitle(pod);

          return (
            <Link
              key={pod.id || pod.slug}
              href={targetUrl}
              onClick={() => useVisitorPreferencesStore.getState().remember(pod, "PODCAST")}
              className="group snap-start shrink-0 w-[168px] sm:w-[188px] rounded-2xl border border-[#E5E7EB] dark:border-[#222222] bg-white dark:bg-[#121212] p-3 transition-colors hover:border-[#FFBF00] dark:hover:border-[#323232] hover:bg-[#FFFBEB] dark:hover:bg-[#171717] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00]"
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-[#E5E7EB] dark:border-[#262626] bg-[#F3F4F6] dark:bg-[#1A1A1A] mb-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={pod.cover || pod.imageUrl || FALLBACK_SHOW_COVER}
                  alt={pod.name || pod.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span
                  aria-label={`Numéro ${rank}`}
                  className={`absolute left-2 top-2 flex h-7 min-w-[28px] items-center justify-center rounded-lg px-1.5 text-xs font-black tabular-nums border ${
                    rank <= 3
                      ? "bg-[#FFBF00] text-[#0B0B0B] border-[#FFBF00]"
                      : "bg-[#0B0B0B]/85 text-white border-[#333333]"
                  }`}
                >
                  {rank}
                </span>
              </div>

              <div className="flex items-start gap-2.5 min-w-0">
                <span
                  aria-hidden="true"
                  className={`text-xl font-black leading-none tabular-nums shrink-0 pt-0.5 ${
                    rank <= 3 ? "text-[#9E6500] dark:text-[#FFBF00]" : "text-[#9CA3AF] dark:text-[#6E6E6E]"
                  }`}
                >
                  {rank}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-[#0B0B0B] dark:text-white truncate group-hover:text-[#9E6500] dark:group-hover:text-[#FFBF00] transition-colors">
                    {pod.name || pod.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#8E8E8E] truncate">
                    {sub || (epCount > 0 ? `${epCount} épisode${epCount > 1 ? "s" : ""}` : "Émission")}
                  </p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
