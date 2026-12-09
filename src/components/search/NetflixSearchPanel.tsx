"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Clock,
  Hash,
  Headphones,
  Loader2,
  Mic,
  Play,
  Radio,
  Search,
  Sparkles,
  TrendingUp,
  Video,
  X,
} from "lucide-react";
import { useInstantSearch } from "@/hooks/useInstantSearch";
import { normalizeLanguage } from "@/lib/catalog-filters";
import {
  buildExploreSearchUrl,
  formatSearchDuration,
  SearchEpisodeItem,
  SearchPodcastItem,
  SearchTopicItem,
} from "@/lib/search-utils";
import { decodeHtmlEntities, formatPodcastSubtitle } from "@/lib/utils";
import { PlayerEpisode, usePlayerStore } from "@/store/playerStore";

interface NetflixSearchPanelProps {
  query: string;
  language?: string | null;
  isOpen: boolean;
  onClose: () => void;
  onSelectQuery: (term: string) => void;
  className?: string;
}

const LANGUAGE_LABELS: Record<string, string> = {
  fr: "Français",
  en: "English",
  bm: "Bamanakan",
};

export const NetflixSearchPanel: React.FC<NetflixSearchPanelProps> = ({
  query,
  language = "ALL",
  isOpen,
  onClose,
  onSelectQuery,
  className = "",
}) => {
  const router = useRouter();
  const { playEpisode } = usePlayerStore();
  const normalizedLang = normalizeLanguage(language);

  const {
    results,
    featuredPodcasts,
    quickTopics,
    popularTerms,
    recentSearches,
    addRecent,
    deleteRecent,
    clearRecent,
    isRemoteLoading,
    isCatalogLoading,
    hasQuery,
  } = useInstantSearch({
    query,
    language: normalizedLang,
    enabled: isOpen,
    debounceMs: 200,
    limits: { podcasts: 6, episodes: 6, topics: 8 },
  });

  if (!isOpen) return null;

  const { podcasts, episodes, topics, suggestedCorrection } = results;
  const totalCount = podcasts.length + episodes.length + topics.length;
  const isInitialLoading = hasQuery && totalCount === 0 && (isRemoteLoading || isCatalogLoading);

  const navigateTo = (url: string, saveTerm?: string) => {
    if (saveTerm && saveTerm.trim()) {
      addRecent(saveTerm.trim());
    }
    onClose();
    router.push(url);
  };

  const handlePlayEpisode = (e: React.MouseEvent, ep: SearchEpisodeItem) => {
    e.preventDefault();
    e.stopPropagation();

    const detailUrl = `/podcasts/${encodeURIComponent(ep.podcast?.slug || "podcast")}/episodes/${encodeURIComponent(
      ep.slug || ep.id
    )}`;

    if (!Array.isArray(ep.mediaSources) || ep.mediaSources.length === 0) {
      navigateTo(detailUrl, query);
      return;
    }

    const mode = ep.videoAvailable && !ep.audioAvailable ? "VIDEO" : "AUDIO";
    const playerEp: PlayerEpisode = {
      id: ep.id,
      slug: ep.slug || ep.id,
      title: decodeHtmlEntities(ep.title),
      cover: ep.cover || ep.podcast?.cover || "/images/default-cover.jpg",
      durationSeconds: ep.durationSeconds || 1800,
      podcast: {
        id: ep.podcast?.id,
        slug: ep.podcast?.slug || "podcast",
        name: decodeHtmlEntities(ep.podcast?.name || ""),
        cover: ep.podcast?.cover || ep.cover || "/images/default-cover.jpg",
      },
      mediaSources: ep.mediaSources,
    };

    if (query.trim()) addRecent(query.trim());
    playEpisode(playerEp, mode);
    onClose();
  };

  const topicHref = (topic: SearchTopicItem) => {
    if (topic.kind === "category") {
      return buildExploreSearchUrl({ category: topic.slug, lang: normalizedLang });
    }
    return `/topics/${encodeURIComponent(topic.slug)}`;
  };

  const allResultsUrl = buildExploreSearchUrl({ query, lang: normalizedLang });
  const allPodcastsUrl = buildExploreSearchUrl({ query, lang: normalizedLang, view: "podcasts" });

  return (
    <div
      role="region"
      aria-label="Résultats de recherche instantanée"
      className={`w-full bg-[#111111] border border-[#262626] rounded-2xl shadow-[0_24px_70px_rgba(0,0,0,0.9)] overflow-hidden text-white animate-fade-in ${className}`}
    >
      {/* En-tête de statut lors de la saisie */}
      {hasQuery && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-2.5 bg-white dark:bg-[#151515] border-b border-[#E5E7EB] dark:border-[#222222] text-[11px]">
          <div className="flex items-center gap-2 text-[#6B7280] dark:text-[#A0A0A0] min-w-0">
            {isRemoteLoading ? (
              <Loader2 className="w-3.5 h-3.5 text-[#FFBF00] animate-spin shrink-0" />
            ) : (
              <Search className="w-3.5 h-3.5 text-[#FFBF00] shrink-0" />
            )}
            <span className="truncate">
              {totalCount > 0 ? (
                <>
                  <strong className="text-white">{podcasts.length}</strong> émission
                  {podcasts.length > 1 ? "s" : ""} ·{" "}
                  <strong className="text-white">{episodes.length}</strong> épisode
                  {episodes.length > 1 ? "s" : ""}
                  {topics.length > 0 && (
                    <>
                      {" "}
                      · <strong className="text-white">{topics.length}</strong> thème
                      {topics.length > 1 ? "s" : ""}
                    </>
                  )}
                </>
              ) : isInitialLoading ? (
                "Recherche dans le catalogue..."
              ) : (
                `Aucun résultat pour « ${query.trim()} »`
              )}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {normalizedLang !== "ALL" && (
              <span className="px-2 py-0.5 rounded-full bg-[#FFBF00]/15 text-[#FFBF00] font-semibold">
                {LANGUAGE_LABELS[normalizedLang] || normalizedLang}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-2 py-0.5 rounded bg-[#F3F4F6] dark:bg-[#1E1E1E] border border-[#2D2D2D] text-[#888888] hover:text-white transition-colors text-[10px] font-semibold"
            >
              Échap
            </button>
          </div>
        </div>
      )}

      {/* Corps scrollable */}
      <div className="max-h-[72vh] overflow-y-auto p-4 sm:p-5 space-y-6 scrollbar-thin scrollbar-thumb-[#2A2A2A] scrollbar-track-transparent">
        {/* ÉTAT VIDE MAIS FOCUSÉ : Récentes, Populaires, Thèmes rapides, Émissions à découvrir */}
        {!hasQuery && (
          <>
            {/* Recherches récentes */}
            {recentSearches.length > 0 && (
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#888888] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#FFBF00]" />
                    Recherches récentes
                  </h3>
                  <button
                    type="button"
                    onClick={clearRecent}
                    className="text-[11px] text-[#757575] hover:text-white transition-colors"
                  >
                    Effacer
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {recentSearches.map((term) => (
                    <div
                      key={term}
                      className="inline-flex items-center gap-1.5 pl-3 pr-2 py-1.5 rounded-full bg-[#F3F4F6] dark:bg-[#181818] border border-[#E5E7EB] dark:border-[#282828] hover:border-[#FFBF00]/60 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectQuery(term)}
                        className="text-xs font-medium text-[#374151] dark:text-[#E5E5E5] hover:text-white"
                      >
                        {term}
                      </button>
                      <button
                        type="button"
                        aria-label={`Supprimer ${term}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteRecent(term);
                        }}
                        className="p-0.5 text-[#666666] hover:text-white rounded-full"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Recherches populaires en un clic */}
            <section className="space-y-2.5">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#888888] flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-[#FFBF00]" />
                Recherches populaires
              </h3>
              <div className="flex flex-wrap gap-2">
                {popularTerms.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => onSelectQuery(term)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3F4F6] dark:bg-[#181818] hover:bg-[#FFBF00] text-[#E0E0E0] hover:text-[#0B0B0B] border border-[#E5E7EB] dark:border-[#282828] hover:border-[#FFBF00] text-xs font-semibold transition-all"
                  >
                    <Search className="w-3 h-3 opacity-70" />
                    <span>{term}</span>
                  </button>
                ))}
              </div>
            </section>

            {/* Thèmes rapides (Catégories réelles du catalogue) */}
            {quickTopics.length > 0 && (
              <section className="space-y-2.5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#888888] flex items-center gap-1.5">
                  <Hash className="w-3.5 h-3.5 text-[#FFBF00]" />
                  Thèmes rapides
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {quickTopics.map((topic) => (
                    <Link
                      key={topic.id}
                      href={topicHref(topic)}
                      onClick={onClose}
                      className="group flex items-center justify-between px-3 py-2.5 rounded-xl bg-white dark:bg-[#161616] hover:bg-[#1E1E1E] border border-[#E5E7EB] dark:border-[#242424] hover:border-[#FFBF00]/50 transition-all"
                    >
                      <span className="text-xs font-semibold text-[#E8E8E8] group-hover:text-[#FFBF00] truncate">
                        {decodeHtmlEntities(topic.name)}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#555555] group-hover:text-[#FFBF00] group-hover:translate-x-0.5 transition-all shrink-0 ml-1" />
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Émissions à découvrir (grille visuelle façon Netflix) */}
            {featuredPodcasts.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#888888] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#FFBF00]" />
                    Émissions populaires
                  </h3>
                  <Link
                    href={buildExploreSearchUrl({ view: "podcasts", lang: normalizedLang })}
                    onClick={onClose}
                    className="text-[11px] font-semibold text-[#FFBF00] hover:underline flex items-center gap-1"
                  >
                    <span>Tout le catalogue</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                  {featuredPodcasts.map((podcast) => (
                    <PodcastPosterCard
                      key={podcast.id}
                      podcast={podcast}
                      onSelect={() => navigateTo(`/podcasts/${encodeURIComponent(podcast.slug)}`)}
                    />
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {/* ÉTAT RÉSULTATS EN DIRECT */}
        {hasQuery && (
          <>
            {/* Correction orthographique douce si faute détectée */}
            {suggestedCorrection && (
              <div className="flex items-center gap-2 text-xs text-[#6B7280] dark:text-[#A0A0A0] bg-white dark:bg-[#161616] border border-[#E5E7EB] dark:border-[#262626] rounded-xl px-3.5 py-2">
                <span>Essayez aussi :</span>
                <button
                  type="button"
                  onClick={() => onSelectQuery(suggestedCorrection)}
                  className="font-bold text-[#FFBF00] hover:underline"
                >
                  {suggestedCorrection}
                </button>
              </div>
            )}

            {/* Squelette de chargement initial */}
            {isInitialLoading && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="space-y-2 animate-pulse">
                      <div className="aspect-square rounded-xl bg-[#1D1D1D]" />
                      <div className="h-3 bg-[#1D1D1D] rounded w-4/5" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Aucun résultat */}
            {!isInitialLoading && totalCount === 0 && (
              <div className="py-8 text-center space-y-4">
                <Radio className="w-10 h-10 text-[#3A3A3A] mx-auto" />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-white">
                    Aucun résultat pour « {query.trim()} »
                  </p>
                  <p className="text-xs text-[#888888]">
                    Essayez un autre mot-clé ou explorez une thématique populaire.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  {popularTerms.slice(0, 5).map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => onSelectQuery(term)}
                      className="px-3 py-1.5 rounded-full bg-[#F3F4F6] dark:bg-[#181818] hover:bg-[#FFBF00] text-[#D8D8D8] hover:text-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2B2B2B] text-xs font-semibold transition-colors"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 1. THÈMES & CATÉGORIES */}
            {topics.length > 0 && (
              <section className="space-y-2.5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#FFBF00] flex items-center gap-1.5">
                  <Hash className="w-3.5 h-3.5" />
                  Thèmes & Catégories
                </h3>
                <div className="flex flex-wrap gap-2">
                  {topics.map((topic) => (
                    <Link
                      key={`${topic.kind}-${topic.id}`}
                      href={topicHref(topic)}
                      onClick={() => {
                        addRecent(query);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3F4F6] dark:bg-[#181818] hover:bg-[#FFBF00] text-white hover:text-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] hover:border-[#FFBF00] text-xs font-semibold transition-all"
                    >
                      <span className="opacity-70">#</span>
                      <span>{decodeHtmlEntities(topic.name)}</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* 2. ÉMISSIONS (PODCASTS) — Grille visuelle façon Netflix */}
            {podcasts.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#FFBF00] flex items-center gap-1.5">
                    <Mic className="w-3.5 h-3.5" />
                    Émissions ({podcasts.length})
                  </h3>
                  <Link
                    href={allPodcastsUrl}
                    onClick={() => {
                      addRecent(query);
                      onClose();
                    }}
                    className="text-[11px] font-semibold text-[#6B7280] dark:text-[#A0A0A0] hover:text-[#FFBF00] flex items-center gap-1 transition-colors"
                  >
                    <span>Voir les émissions</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                  {podcasts.map((podcast) => (
                    <PodcastPosterCard
                      key={podcast.id}
                      podcast={podcast}
                      onSelect={() =>
                        navigateTo(`/podcasts/${encodeURIComponent(podcast.slug)}`, query)
                      }
                    />
                  ))}
                </div>
              </section>
            )}

            {/* 3. ÉPISODES — Cartes visuelles avec lecture directe */}
            {episodes.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#FFBF00] flex items-center gap-1.5">
                    <Headphones className="w-3.5 h-3.5" />
                    Épisodes ({episodes.length})
                  </h3>
                  <Link
                    href={allResultsUrl}
                    onClick={() => {
                      addRecent(query);
                      onClose();
                    }}
                    className="text-[11px] font-semibold text-[#6B7280] dark:text-[#A0A0A0] hover:text-[#FFBF00] flex items-center gap-1 transition-colors"
                  >
                    <span>Voir les épisodes</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {episodes.map((ep) => {
                    const duration = formatSearchDuration(ep.durationSeconds);
                    const detailUrl = `/podcasts/${encodeURIComponent(
                      ep.podcast?.slug || "podcast"
                    )}/episodes/${encodeURIComponent(ep.slug || ep.id)}`;
                    const coverSrc = ep.cover || ep.podcast?.cover || "/images/default-cover.jpg";

                    return (
                      <Link
                        key={ep.id}
                        href={detailUrl}
                        onClick={() => {
                          addRecent(query);
                          onClose();
                        }}
                        className="group flex items-center gap-3 p-2.5 rounded-xl bg-white dark:bg-[#161616] hover:bg-[#1E1E1E] border border-[#E5E7EB] dark:border-[#242424] hover:border-[#FFBF00]/40 transition-all"
                      >
                        {/* Pochette + bouton lecture instantanée */}
                        <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-lg overflow-hidden shrink-0 bg-[#F3F4F6] dark:bg-[#1F1F1F] border border-[#E5E7EB] dark:border-[#2A2A2A]">
                          <Image
                            unoptimized
                            src={coverSrc}
                            alt={decodeHtmlEntities(ep.title)}
                            fill
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <button
                            type="button"
                            onClick={(e) => handlePlayEpisode(e, ep)}
                            aria-label={`Lire ${decodeHtmlEntities(ep.title)}`}
                            className="absolute inset-0 bg-black/45 flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                          >
                            <span className="w-8 h-8 rounded-full bg-[#FFBF00] text-[#0B0B0B] flex items-center justify-center shadow-lg">
                              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                            </span>
                          </button>
                        </div>

                        {/* Titre, émission, durée */}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-1.5 text-[10px] text-[#6B7280] dark:text-[#8A8A8A]">
                            {ep.videoAvailable ? (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#F3F4F6] dark:bg-[#222222] text-[#D0D0D0] font-semibold">
                                <Video className="w-2.5 h-2.5 text-[#FFBF00]" />
                                Vidéo
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#F3F4F6] dark:bg-[#222222] text-[#D0D0D0] font-semibold">
                                <Headphones className="w-2.5 h-2.5 text-[#FFBF00]" />
                                Audio
                              </span>
                            )}
                            {ep.podcast?.name && (
                              <span className="truncate font-medium">
                                {decodeHtmlEntities(ep.podcast.name)}
                              </span>
                            )}
                          </div>

                          <h4 className="text-xs sm:text-[13px] font-bold text-white group-hover:text-[#FFBF00] transition-colors line-clamp-1">
                            {decodeHtmlEntities(ep.title)}
                          </h4>

                          {duration && (
                            <p className="text-[11px] text-[#7A7A7A] font-medium flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span>{duration}</span>
                            </p>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </div>

      {/* Barre d'action en pied de panneau */}
      {hasQuery && (
        <div className="border-t border-[#E5E7EB] dark:border-[#222222] bg-white dark:bg-[#141414] px-4 py-2.5 flex items-center justify-between gap-3">
          <span className="text-[11px] text-[#757575] hidden sm:inline">
            Appuyez sur <kbd className="px-1.5 py-0.5 rounded bg-[#F3F4F6] dark:bg-[#222222] text-[#374151] dark:text-[#CCCCCC]">Entrée</kbd> pour afficher le catalogue complet
          </span>
          <button
            type="button"
            onClick={() => navigateTo(allResultsUrl, query)}
            className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] text-xs font-bold transition-colors"
          >
            <span>Voir tous les résultats pour « {query.trim()} »</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};

function PodcastPosterCard({
  podcast,
  onSelect,
}: {
  podcast: SearchPodcastItem;
  onSelect: () => void;
}) {
  const title = decodeHtmlEntities(podcast.name);
  const subtitle = formatPodcastSubtitle(podcast);
  const epCount = podcast._count?.episodes ?? podcast.episodesCount;
  const category = podcast.categories?.[0]?.category?.name || podcast.categories?.[0]?.name;

  return (
    <button
      type="button"
      onClick={onSelect}
      className="group text-left rounded-xl bg-white dark:bg-[#161616] hover:bg-[#1E1E1E] border border-[#E5E7EB] dark:border-[#242424] hover:border-[#FFBF00]/60 p-2 transition-all flex flex-col gap-2"
    >
      <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-[#1D1D1D] border border-[#E5E7EB] dark:border-[#2A2A2A]">
        <Image
          unoptimized
          src={podcast.cover || "/images/default-cover.jpg"}
          alt={title}
          fill
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {typeof epCount === "number" && epCount > 0 && (
          <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 text-[10px] font-bold text-[#FFBF00] backdrop-blur-sm">
            {epCount} ép.
          </span>
        )}
      </div>
      <div className="min-w-0 space-y-0.5 px-0.5">
        <p className="text-xs font-bold text-white group-hover:text-[#FFBF00] transition-colors line-clamp-1">
          {title}
        </p>
        <p className="text-[10px] text-[#808080] truncate">
          {subtitle || (category ? decodeHtmlEntities(category) : "Émission")}
        </p>
      </div>
    </button>
  );
}
