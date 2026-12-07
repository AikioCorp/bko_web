"use client";

import Link from "next/link";
import useSWR from "swr";
import { useAuthStore } from "@/store/authStore";
import { fetchRecommendations, forYouPath } from "@/lib/recommendations";
import { Pause, Play, EyeOff } from "lucide-react";
import { decodeHtmlEntities } from "@/lib/utils";
import { contentTopics, isLocallyHidden, preferenceScore, Topic, topicKey, useVisitorPreferencesStore } from "@/store/visitorPreferencesStore";

export function VisitorSuggestions({ categories, episodes, onPlay, currentId, isPlaying, language = "ALL" }: {
  categories: Topic[];
  episodes: any[];
  onPlay: (episode: any, attribution?: any) => void;
  currentId?: string;
  isPlaying: boolean;
  language?: string;
}) {
  const preferences = useVisitorPreferencesStore();
  const userId = useAuthStore((state) => state.user?.id);
  const path = forYouPath(
    [...preferences.selectedTopics, ...preferences.topicHistory], preferences.episodeHistory,
  );
  const { data } = useSWR(preferences.hydrated ? [path, userId || "anon"] : null,
    ([url]) => fetchRecommendations(url));
  const unique = Array.from(new Map(episodes.filter(Boolean).map((item) => {
    const episode = item.episode || item;
    return [episode.id, { ...item, episode }];
  })).values());
  const unseen = ({ episode }: { episode: any }) =>
    !isLocallyHidden(episode, "EPISODE", preferences) &&
    !preferences.episodeHistory.includes(episode.id) && !preferences.episodeHistory.includes(episode.slug) &&
    (language === "ALL" || episode.language?.code === language || episode.podcast?.primaryLanguage?.code === language);
  const remote = (data?.items || []).map((episode) => ({ episode, attribution: undefined })).filter(unseen);
  const fallback = unique.filter(unseen).sort((a, b) => preferenceScore(b.episode, preferences) - preferenceScore(a.episode, preferences));
  const matching = fallback.filter(({ episode }) =>
    !isLocallyHidden(episode, "EPISODE", preferences) &&
    (!preferences.selectedTopics.length || contentTopics(episode).some((key) => preferences.selectedTopics.includes(key)))
  );
  const suggestions = (remote.length ? remote : matching.length ? matching : fallback).slice(0, 12);

  return (
    <section aria-labelledby="visitor-suggestions-title" className="space-y-5">
      {!preferences.dismissed && (
        <div className="relative rounded-xl border border-[#242424] bg-[#141414] p-4 pr-12 space-y-3">
          <p className="text-sm font-semibold text-white">Qu&apos;est-ce qui t&apos;intéresse ?</p>
          <button type="button" onClick={() => preferences.dismiss(true)} aria-label="Fermer la barre de thèmes"
            className="absolute right-2 top-2 h-9 w-9 rounded-full text-xl text-[#B8B8B8] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00]">×</button>
          <div className="flex flex-wrap gap-2" aria-label="Tes thèmes préférés">
            {categories.map((topic) => {
              const key = topicKey(topic);
              const selected = preferences.selectedTopics.includes(key);
              return <button type="button" key={key} aria-pressed={selected} onClick={() => preferences.toggleTopic(topic)}
                className={`min-h-9 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00] ${selected ? "border-[#FFBF00] bg-[#FFBF00] text-black" : "border-[#333333] text-[#B8B8B8] hover:text-white hover:border-[#FFBF00]"}`}>{topic.name}</button>;
            })}
          </div>
        </div>
      )}
      <div className="flex items-center justify-between gap-4 border-b border-[#242424] pb-3">
        <h2 id="visitor-suggestions-title" className="text-xl md:text-2xl font-black text-white">Pour toi</h2>
        {preferences.dismissed && <button type="button" onClick={() => preferences.dismiss(false)} className="min-h-9 text-xs font-semibold text-[#FFBF00] hover:underline">Modifier mes thèmes</button>}
      </div>
      <div aria-live="polite" aria-atomic="true" className="sr-only">{suggestions.length} suggestions pour tes thèmes</div>
      {suggestions.length ? <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {suggestions.map(({ episode, attribution }) => (
          <article key={episode.id} className="flex items-center gap-3 rounded-xl border border-[#242424] bg-[#141414] p-3 min-w-0">
            <button type="button" onClick={() => onPlay(episode, attribution)} aria-label={`${currentId === episode.id && isPlaying ? "Mettre en pause" : "Écouter"} ${decodeHtmlEntities(episode.title)}`}
              className="relative shrink-0 h-16 w-16 rounded-lg overflow-hidden bg-[#242424] text-[#FFBF00] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00]">
              {(episode.cover || episode.podcast?.cover) && <img src={episode.cover || episode.podcast.cover} alt="" className="h-full w-full object-cover" />}
              <span className="absolute inset-0 bg-black/45 flex items-center justify-center">{currentId === episode.id && isPlaying ? <Pause size={22} /> : <Play size={22} />}</span>
            </button>
            <div className="min-w-0 flex-1">
              <button type="button" onClick={() => onPlay(episode, attribution)} className="text-left text-sm font-bold text-white line-clamp-2 hover:text-[#FFBF00]">{decodeHtmlEntities(episode.title)}</button>
              {episode.podcast?.slug && <Link href={`/podcasts/${episode.podcast.slug}`} className="block truncate text-xs text-[#B8B8B8] mt-1 hover:text-[#FFBF00]">{episode.podcast.name || episode.podcast.title}</Link>}
            </div>
            <button type="button" onClick={() => preferences.hide("EPISODE", episode.id)} aria-label={`Masquer ${decodeHtmlEntities(episode.title)}`} className="flex items-center justify-center shrink-0 h-9 w-9 text-[#B8B8B8] hover:text-white"><EyeOff size={16} /></button>
          </article>
        ))}
      </div> : <p className="text-sm text-[#B8B8B8]">Aucune suggestion pour ces thèmes pour le moment. Choisis d&apos;autres thèmes ou désélectionne-les pour tout découvrir.</p>}
    </section>
  );
}
