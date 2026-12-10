"use client";

import React from "react";
import Link from "next/link";
import { usePlayerStore } from "@/store/playerStore";
import { useAuthStore } from "@/store/authStore";
import { useVisitorPreferencesStore } from "@/store/visitorPreferencesStore";
import { toPlayerEpisode } from "@/lib/playback";
import { submitRecommendationFeedback } from "@/lib/recommendations";
import { UnifiedEpisodeCard } from "@/components/public/UnifiedEpisodeCard";

export type PodcastLite = {
  id?: string;
  slug: string;
  name: string;
  cover: string;
  shortDescription?: string | null;
  country?: { name: string } | null;
  primaryLanguage?: { name: string; code?: string } | null;
  categories?: { category: { name: string; slug: string } }[];
  _count?: { episodes: number; followers: number };
  recommendationReason?: string;
};

export type EpisodeLite = {
  id: string;
  slug: string;
  title: string;
  description?: string;
  cover?: string | null;
  durationSeconds: number;
  publishedAt?: string | null;
  defaultMode?: "AUDIO" | "VIDEO";
  mediaSources: any[];
  podcast: { id?: string; slug: string; name: string; cover: string };
  recommendationReason?: string;
};

export function Section({
  title,
  subtitle,
  href,
  linkLabel = "Tout voir",
  children,
}: {
  title: string;
  subtitle?: string | null;
  href?: string;
  linkLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#0B0B0B] dark:text-white">{title}</h2>
          {subtitle && <p className="text-xs text-[#6B7280] dark:text-[#8A8A8A] mt-0.5">{subtitle}</p>}
        </div>
        {href && (
          <Link href={href} className="text-xs font-bold text-[#E5A800] dark:text-[#FFBF00] hover:underline shrink-0">
            {linkLabel}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export function PodcastCard({ p }: { p: PodcastLite }) {
  return (
    <Link href={`/podcasts/${p.slug}`} className="group block space-y-2.5 min-w-0">
      <div className="aspect-square rounded-2xl overflow-hidden bg-[#F3F4F6] dark:bg-[#1C1C1C] border border-[#E5E7EB] dark:border-[#1F1F1F]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.cover} alt="" loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-bold text-[#0B0B0B] dark:text-white truncate group-hover:text-[#E5A800] dark:group-hover:text-[#FFBF00]">{p.name}</p>
        <p className="text-[11px] text-[#6B7280] dark:text-[#8A8A8A] truncate">
          {[p.country?.name, p.primaryLanguage?.name, p._count ? `${p._count.episodes} épisode(s)` : null].filter(Boolean).join(" • ")}
        </p>
      </div>
    </Link>
  );
}

export function EpisodeCard({
  ep,
  resumeAt = 0,
  progressPct,
  onFeedback,
}: {
  ep: EpisodeLite;
  resumeAt?: number;
  progressPct?: number;
  onFeedback?: () => void;
}) {
  const { currentEpisode, isPlaying, playEpisode, togglePlay, addToQueue } = usePlayerStore();
  const current = currentEpisode?.id === ep.id;
  const [hidden, setHidden] = React.useState(false);

  const play = () => {
    if (current) return togglePlay();
    const mode = ep.defaultMode ?? (ep.mediaSources.some((m) => m.type === "AUDIO") ? "AUDIO" : "VIDEO");
    playEpisode(toPlayerEpisode(ep, ep.podcast), mode, resumeAt);
  };

  const handleNotInterested = async () => {
    useVisitorPreferencesStore.getState().hide("EPISODE", ep.id);
    setHidden(true);
    onFeedback?.();
    if (!useAuthStore.getState().isAuthenticated) return;
    try {
      await submitRecommendationFeedback("EPISODE", ep.id, "NOT_INTERESTED");
    } catch (_) {}
  };

  const handleHidePodcast = async () => {
    if (!ep.podcast?.id) return;
    useVisitorPreferencesStore.getState().hide("PODCAST", ep.podcast.id);
    setHidden(true);
    onFeedback?.();
    if (!useAuthStore.getState().isAuthenticated) return;
    try {
      await submitRecommendationFeedback("PODCAST", ep.podcast.id, "HIDE_PODCAST");
    } catch (_) {}
  };

  if (hidden) return null;

  return (
    <UnifiedEpisodeCard
      episode={ep}
      isCurrent={current}
      isPlaying={isPlaying}
      reason={ep.recommendationReason}
      progressPercent={progressPct}
      onPlay={play}
      onAddToQueue={() => addToQueue(toPlayerEpisode(ep, ep.podcast))}
      onNotInterested={handleNotInterested}
      onHidePodcast={ep.podcast?.id ? handleHidePodcast : undefined}
    />
  );
}

export function GridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-5" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-2.5 animate-pulse">
          <div className="aspect-square rounded-2xl bg-[#F3F4F6] dark:bg-[#1C1C1C]" />
          <div className="h-3 bg-[#F3F4F6] dark:bg-[#1C1C1C] rounded w-3/4" />
          <div className="h-2.5 bg-[#F3F4F6] dark:bg-[#1C1C1C] rounded w-1/2" />
        </div>
      ))}
    </div>
  );
}

export function PodcastGrid({ podcasts }: { podcasts: PodcastLite[] }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-5">
      {podcasts.map((p) => (
        <PodcastCard key={p.slug} p={p} />
      ))}
    </div>
  );
}

export function EmptyBox({ children }: { children: React.ReactNode }) {
  return <div className="text-sm text-[#6B7280] dark:text-[#8A8A8A] bg-white dark:bg-[#121212] border border-[#E5E7EB] dark:border-[#1F1F1F] rounded-2xl p-8 text-center">{children}</div>;
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="bg-red-500/10 border border-red-500/30 text-red-300 text-sm rounded-xl p-4 flex items-center justify-between gap-4">
      <span>{message}</span>
      <button onClick={onRetry} className="bg-[#262626] text-white text-xs font-bold px-3 py-1.5 rounded-lg">
        Réessayer
      </button>
    </div>
  );
}
