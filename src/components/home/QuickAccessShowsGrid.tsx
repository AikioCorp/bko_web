"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { decodeHtmlEntities } from "@/lib/utils";
import { useVisitorPreferencesStore } from "@/store/visitorPreferencesStore";

const FALLBACK_SHOW_COVER =
  "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?q=80&w=300&auto=format&fit=crop";

export function QuickAccessShowsGrid({
  recentShows = [],
  popularShows = [],
}: {
  recentShows?: any[];
  popularShows?: any[];
}) {
  const shortcuts = useMemo(() => {
    const map = new Map<string, any>();
    const pushShow = (raw: any) => {
      const pod = raw?.podcast || raw;
      if (!pod || (!pod.id && !pod.slug)) return;
      const key = String(pod.id || pod.slug);
      if (!map.has(key)) {
        map.set(key, pod);
      }
    };

    for (const item of recentShows) pushShow(item);
    for (const item of popularShows) pushShow(item);

    return Array.from(map.values()).slice(0, 6);
  }, [recentShows, popularShows]);

  if (shortcuts.length === 0) return null;

  return (
    <section aria-label="Accès rapide aux émissions" className="space-y-2.5">
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
        {shortcuts.map((pod) => {
          const title = decodeHtmlEntities(pod.name || pod.title || "Émission");
          const targetUrl = `/podcasts/${encodeURIComponent(pod.slug || pod.id)}`;
          const cover = pod.cover || pod.imageUrl || FALLBACK_SHOW_COVER;

          return (
            <Link
              key={pod.id || pod.slug}
              href={targetUrl}
              onClick={() => useVisitorPreferencesStore.getState().remember(pod, "PODCAST")}
              className="group flex items-center gap-3 overflow-hidden rounded-xl border border-[#E5E7EB] dark:border-[#222222] bg-white dark:bg-[#141414] pr-3 transition-all hover:border-[#FFBF00] dark:hover:border-[#343434] hover:bg-[#FFFBEB] dark:hover:bg-[#1C1C1C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00]"
            >
              <div className="relative h-14 w-14 sm:h-16 sm:w-16 shrink-0 overflow-hidden bg-[#F3F4F6] dark:bg-[#161616]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={cover}
                  alt={title}
                  loading="eager"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-black/5 dark:ring-white/10"
                />
              </div>

              <span className="min-w-0 flex-1 text-xs sm:text-sm font-bold text-[#0B0B0B] dark:text-white leading-snug line-clamp-2 group-hover:text-[#E5A800] dark:group-hover:text-[#FFBF00] transition-colors">
                {title}
              </span>

              <ChevronRight
                aria-hidden="true"
                className="hidden sm:block h-4 w-4 shrink-0 text-[#9CA3AF] dark:text-[#5A5A5A] opacity-0 -translate-x-1 transition-all group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-[#E5A800] dark:group-hover:text-[#FFBF00]"
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
