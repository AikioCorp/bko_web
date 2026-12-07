"use client";

import Link from "next/link";
import useSWR from "swr";
import { TrendingUp } from "lucide-react";
import { fetchRecommendations, RecommendedEpisode } from "@/lib/recommendations";
import { useAuthStore } from "@/store/authStore";
import { isLocallyHidden, useVisitorPreferencesStore } from "@/store/visitorPreferencesStore";
import { decodeHtmlEntities } from "@/lib/utils";

export function TrendingEpisodes({ fallback, language }: { fallback: any[]; language: string }) {
  const preferences = useVisitorPreferencesStore();
  const userId = useAuthStore((state) => state.user?.id);
  const { data, isLoading } = useSWR(["/recommendations/trending?limit=12", userId || "anon"],
    ([path]) => fetchRecommendations(path));
  const visible = (episode: any) => !isLocallyHidden(episode, "EPISODE", preferences) &&
    (language === "ALL" || episode.language?.code === language || episode.podcast?.primaryLanguage?.code === language);
  const remote = (data?.items || []).filter(visible);
  const items: RecommendedEpisode[] = remote.length ? remote : Array.from(new Map(fallback.map((item) => {
    const episode = item.episode || item;
    return [episode.id, episode] as const;
  })).values()).filter(visible).slice(0, 12);
  return <section aria-labelledby="trending-episodes-title" className="space-y-5">
    <div className="border-b border-bamako-border pb-3"><h2 id="trending-episodes-title" className="flex items-center gap-2 text-xl font-bold text-white md:text-2xl"><TrendingUp size={22} className="text-bamako-gold" />Tendances</h2><p className="mt-1 text-sm text-bamako-gray">{remote.length ? "Les épisodes les plus écoutés ces 7 derniers jours." : "À découvrir dans le catalogue en attendant les tendances."}</p></div>
    {items.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{items.map((episode) => <Link key={episode.id}
      href={`/podcasts/${encodeURIComponent(episode.podcast.slug)}/episodes/${encodeURIComponent(episode.slug)}`}
      className="flex min-w-0 items-center gap-3 rounded-xl border border-bamako-border bg-surface p-3 hover:border-bamako-gold focus-visible:outline focus-visible:outline-2 focus-visible:outline-bamako-gold">
      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-bamako-card">{(episode.cover || episode.podcast.cover) && <img src={episode.cover || episode.podcast.cover || ""} alt="" className="h-full w-full object-cover" />}</div>
      <div className="min-w-0"><h3 className="line-clamp-2 text-sm font-semibold text-white">{decodeHtmlEntities(episode.title)}</h3><p className="mt-1 truncate text-xs text-bamako-gray">{episode.podcast.name}</p>{episode.isPremium && <span className="text-xs text-bamako-gold">Premium</span>}</div>
    </Link>)}</div> : <p role="status" className="text-sm text-bamako-gray">{isLoading ? "Chargement des tendances…" : "Aucun épisode disponible pour le moment."}</p>}
  </section>;
}
