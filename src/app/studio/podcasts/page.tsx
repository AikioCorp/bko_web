"use client";

import React, { useState, useMemo } from "react";
import useSWR from "swr";
import Link from "next/link";
import {
  Plus,
  Podcast as PodcastIcon,
  Rss,
  Video,
  ExternalLink,
  Settings,
  Loader2,
  Image as ImageIcon,
  Search,
  Users,
  Headphones,
} from "lucide-react";

import { fetchApi } from "@/lib/api";
import { StatusBadge } from "@/components/studio/bits";

const fetcher = (url: string) => fetchApi(url).then((res) => res.data);

export default function StudioPodcastsPage() {
  const { data, error, isLoading } = useSWR("/creator/podcasts", fetcher);
  const [query, setQuery] = useState("");
  const podcasts = Array.isArray(data) ? data : data?.items || [];

  const filtered = useMemo(() => {
    if (!query.trim()) return podcasts;
    const q = query.trim().toLowerCase();
    return podcasts.filter(
      (p: any) =>
        (p.name || "").toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q)
    );
  }, [podcasts, query]);

  return (
    <div className="space-y-6 w-full pb-16">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#1F1F23] pb-5">
        <div className="space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FFBF00]">
            Catalogue créateur
          </span>
          <h1 className="text-2xl sm:text-3xl font-headline font-bold tracking-tight text-white flex items-center gap-2.5">
            <span>Mes Podcasts</span>
            {podcasts.length > 0 && (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] text-[#6B7280] dark:text-[#A1A1AA]">
                {podcasts.length}
              </span>
            )}
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#A1A1AA]">
            Gérez vos émissions, leurs épisodes, leurs équipes et leur visibilité.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/studio/import-youtube"
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#141417] hover:bg-[#18181B] border border-[#27272A] text-white text-xs font-semibold transition-colors"
          >
            <Video className="w-3.5 h-3.5 text-red-400" />
            <span>YouTube</span>
          </Link>
          <Link
            href="/studio/import-rss"
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#141417] hover:bg-[#18181B] border border-[#27272A] text-white text-xs font-semibold transition-colors"
          >
            <Rss className="w-3.5 h-3.5 text-[#FFBF00]" />
            <span>Flux RSS</span>
          </Link>
          <Link
            href="/studio/podcasts/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] text-xs font-bold transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Nouvelle émission</span>
          </Link>
        </div>
      </div>

      {/* Quick Search if multiple shows */}
      {podcasts.length > 1 && (
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrer mes émissions…"
            className="w-full bg-white dark:bg-[#111113] border border-[#27272A] rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-[#52525B] focus:outline-none focus:border-[#FFBF00] transition-colors"
          />
        </div>
      )}

      {isLoading ? (
        <div className="flex h-64 flex-col items-center justify-center gap-3 text-xs text-[#6B7280] dark:text-[#A1A1AA]">
          <Loader2 className="w-7 h-7 text-[#FFBF00] animate-spin" />
          <span>Chargement de vos émissions…</span>
        </div>
      ) : error ? (
        <div className="rounded-2xl bg-white dark:bg-[#111113] border border-red-500/25 p-10 text-center text-xs text-red-400">
          Erreur lors du chargement de vos podcasts.
        </div>
      ) : podcasts.length === 0 ? (
        <div className="border border-dashed border-[#27272A] rounded-2xl p-12 text-center flex flex-col items-center bg-white dark:bg-[#111113]">
          <div className="w-14 h-14 bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] rounded-2xl flex items-center justify-center mb-4">
            <PodcastIcon className="w-7 h-7 text-[#FFBF00]" />
          </div>
          <h2 className="text-lg font-bold text-white mb-1.5">
            Aucune émission pour le moment
          </h2>
          <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#A1A1AA] max-w-md mb-6">
            Créez votre première émission ou importez un flux RSS / YouTube existant pour commencer à publier.
          </p>
          <Link
            href="/studio/podcasts/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] text-xs font-bold transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Créer un podcast</span>
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] p-10 text-center text-xs text-[#71717A]">
          Aucune émission ne correspond à « {query} ».
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((podcast: any) => {
            const cover = podcast.cover || podcast.coverImageUrl;
            return (
              <div
                key={podcast.id}
                className="rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] hover:border-[#2E2E35] transition-colors group overflow-hidden flex flex-col"
              >
                <div className="p-5 flex gap-4 flex-1">
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cover}
                      alt={podcast.name}
                      className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl object-cover bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] shrink-0"
                    />
                  ) : (
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] flex items-center justify-center border border-[#27272A] shrink-0">
                      <ImageIcon className="w-7 h-7 text-[#52525B]" />
                    </div>
                  )}

                  <div className="flex flex-col min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h2
                        className="text-base font-bold text-white truncate group-hover:text-[#FFBF00] transition-colors"
                        title={podcast.name}
                      >
                        {podcast.name}
                      </h2>
                    </div>

                    <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] line-clamp-2 mt-1 mb-3 leading-relaxed">
                      {podcast.description || "Aucune description renseignée."}
                    </p>

                    <div className="mt-auto flex flex-wrap items-center gap-2">
                      {podcast.status && (
                        <StatusBadge status={podcast.status} kind="podcast" />
                      )}
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] text-[10px] font-semibold text-[#374151] dark:text-[#D4D4D8]">
                        <Headphones className="w-3 h-3 text-[#FFBF00]" />
                        {podcast._count?.episodes || 0} ép.
                      </span>
                      {typeof podcast._count?.followers === "number" && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] text-[10px] font-semibold text-[#6B7280] dark:text-[#A1A1AA]">
                          <Users className="w-3 h-3" />
                          {podcast._count.followers}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="border-t border-[#E5E7EB] dark:border-[#1C1C20] bg-[#0D0D0F] px-4 py-3 flex items-center justify-between gap-2 mt-auto">
                  <a
                    href={`/podcasts/${podcast.slug || podcast.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] dark:text-[#A1A1AA] hover:text-white transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Page publique</span>
                  </a>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/studio/podcasts/${podcast.id}/episodes/new`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#222227] border border-[#27272A] text-[11px] font-semibold text-[#374151] dark:text-[#D4D4D8] hover:text-white transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Épisode</span>
                    </Link>
                    <Link
                      href={`/studio/podcasts/${podcast.id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFBF00]/10 hover:bg-[#FFBF00]/20 border border-[#FFBF00]/25 text-xs font-semibold text-[#FFBF00] transition-colors"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      <span>Gérer</span>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
