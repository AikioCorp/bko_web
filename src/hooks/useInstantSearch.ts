"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import useSWR from "swr";
import { API_BASE_URL, fetchApi } from "@/lib/api";
import { matchesLanguage, normalizeLanguage } from "@/lib/catalog-filters";
import {
  buildGroupedSearchResults,
  clearRecentSearches,
  POPULAR_SEARCH_TERMS,
  readRecentSearches,
  removeRecentSearch,
  saveRecentSearch,
  SearchCatalogData,
  SearchEpisodeItem,
  SearchPodcastItem,
  SearchTopicItem,
} from "@/lib/search-utils";

const swrFetcher = (url: string) => fetchApi(url);

function extractArray(payload: any): any[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.data)) return payload.data;
  if (Array.isArray(payload.data?.items)) return payload.data.items;
  if (Array.isArray(payload.items)) return payload.items;
  return [];
}

interface UseInstantSearchOptions {
  query: string;
  language?: string | null;
  enabled: boolean;
  debounceMs?: number;
  limits?: { podcasts?: number; episodes?: number; topics?: number };
}

export function useInstantSearch({
  query,
  language = "ALL",
  enabled,
  debounceMs = 200,
  limits,
}: UseInstantSearchOptions) {
  const normalizedLang = normalizeLanguage(language);
  const [debouncedQuery, setDebouncedQuery] = useState(query.trim());
  const [remoteResults, setRemoteResults] = useState<Partial<SearchCatalogData> | null>(null);
  const [isRemoteLoading, setIsRemoteLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  // Charger les recherches récentes côté client à l'ouverture
  useEffect(() => {
    if (enabled) {
      setRecentSearches(readRecentSearches());
    }
  }, [enabled]);

  // Debounce léger (~200ms) pour les requêtes distantes
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setDebouncedQuery("");
      setRemoteResults(null);
      setIsRemoteLoading(false);
      return;
    }

    const timer = setTimeout(() => {
      setDebouncedQuery(trimmed);
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [query, debounceMs]);

  // Index local léger (chargé paresseusement dès le premier focus et mis en cache par SWR)
  const swrConfig = {
    revalidateOnFocus: false,
    revalidateIfStale: false,
    dedupingInterval: 120_000,
  };

  const { data: exploreRes, isLoading: loadingExplore } = useSWR(
    enabled ? "/explore" : null,
    swrFetcher,
    swrConfig
  );
  const { data: podcastsRes, isLoading: loadingPodcasts } = useSWR(
    enabled ? "/podcasts?limit=150" : null,
    swrFetcher,
    swrConfig
  );
  const { data: episodesRes, isLoading: loadingEpisodes } = useSWR(
    enabled ? "/episodes/catalog?limit=80&sort=recent" : null,
    swrFetcher,
    swrConfig
  );

  // Construire le catalogue local normalisé
  const localCatalog = useMemo<SearchCatalogData>(() => {
    const taxonomies = exploreRes?.data || exploreRes;
    const rawCategories = Array.isArray(taxonomies?.categories) ? taxonomies.categories : [];
    const rawTopics = Array.isArray(taxonomies?.topics) ? taxonomies.topics : [];

    const topics: SearchTopicItem[] = [
      ...rawCategories.map((c: any) => ({
        id: String(c.id || c.slug),
        slug: c.slug,
        name: c.name,
        kind: "category" as const,
        description: c.description || null,
        count: c._count?.podcasts ?? c.podcastsCount,
      })),
      ...rawTopics.map((t: any) => ({
        id: String(t.id || t.slug),
        slug: t.slug,
        name: t.name,
        kind: "topic" as const,
        description: t.description || null,
        aliases: t.aliases || [],
        count: (t._count?.podcasts ?? 0) + (t._count?.episodes ?? 0),
      })),
    ];

    const podcasts: SearchPodcastItem[] = extractArray(podcastsRes);
    const episodes: SearchEpisodeItem[] = extractArray(episodesRes);

    return { podcasts, episodes, topics };
  }, [exploreRes, podcastsRes, episodesRes]);

  // Recherche distante debouncée avec annulation automatique (AbortController)
  useEffect(() => {
    if (!enabled || !debouncedQuery) {
      setRemoteResults(null);
      setIsRemoteLoading(false);
      return;
    }

    const controller = new AbortController();
    setIsRemoteLoading(true);

    const run = async () => {
      try {
        const epParams = new URLSearchParams();
        epParams.set("q", debouncedQuery);
        epParams.set("limit", "12");
        if (normalizedLang !== "ALL") {
          epParams.set("lang", normalizedLang);
        }

        const [searchRes, catalogEpRes] = await Promise.allSettled([
          fetch(`${API_BASE_URL}/search?q=${encodeURIComponent(debouncedQuery)}`, {
            signal: controller.signal,
            credentials: "include",
          }).then((r) => (r.ok ? r.json() : null)),
          fetch(`${API_BASE_URL}/episodes/catalog?${epParams.toString()}`, {
            signal: controller.signal,
            credentials: "include",
          }).then((r) => (r.ok ? r.json() : null)),
        ]);

        if (controller.signal.aborted) return;

        const searchData =
          searchRes.status === "fulfilled" && searchRes.value?.success
            ? searchRes.value.data
            : null;
        const catalogEps =
          catalogEpRes.status === "fulfilled" ? extractArray(catalogEpRes.value) : [];

        const remotePodcasts: SearchPodcastItem[] = Array.isArray(searchData?.podcasts)
          ? searchData.podcasts
          : [];
        const remoteEpisodes: SearchEpisodeItem[] = [
          ...(Array.isArray(searchData?.episodes) ? searchData.episodes : []),
          ...catalogEps,
        ];
        const remoteTopics: SearchTopicItem[] = Array.isArray(searchData?.topics)
          ? searchData.topics.map((t: any) => ({
              id: String(t.id || t.slug),
              slug: t.slug,
              name: t.name,
              kind: "topic" as const,
              description: t.description || null,
              aliases: t.aliases || [],
              count: (t._count?.podcasts ?? 0) + (t._count?.episodes ?? 0),
            }))
          : [];

        setRemoteResults({
          podcasts: remotePodcasts,
          episodes: remoteEpisodes,
          topics: remoteTopics,
        });
      } catch {
        if (!controller.signal.aborted) {
          setRemoteResults(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsRemoteLoading(false);
        }
      }
    };

    run();
    return () => controller.abort();
  }, [enabled, debouncedQuery, normalizedLang]);

  // Fusion locale instantanée + distante, tolérante aux accents, casse et fautes
  const results = useMemo(
    () =>
      buildGroupedSearchResults(query, {
        localCatalog,
        remoteResults,
        language: normalizedLang,
        limits,
      }),
    [query, localCatalog, remoteResults, normalizedLang, limits]
  );

  // Émissions populaires à afficher quand le champ est vide mais focusé
  const featuredPodcasts = useMemo(() => {
    const filtered =
      normalizedLang === "ALL"
        ? localCatalog.podcasts
        : localCatalog.podcasts.filter((p) => matchesLanguage(p, normalizedLang));
    return [...filtered]
      .sort((a, b) => (b._count?.episodes ?? 0) - (a._count?.episodes ?? 0))
      .slice(0, 6);
  }, [localCatalog.podcasts, normalizedLang]);

  // Thèmes / catégories rapides pour l'état vide
  const quickTopics = useMemo(() => {
    return localCatalog.topics.filter((t) => t.kind === "category").slice(0, 8);
  }, [localCatalog.topics]);

  const addRecent = useCallback((term: string) => {
    setRecentSearches(saveRecentSearch(term));
  }, []);

  const deleteRecent = useCallback((term: string) => {
    setRecentSearches(removeRecentSearch(term));
  }, []);

  const clearRecent = useCallback(() => {
    setRecentSearches(clearRecentSearches());
  }, []);

  return {
    results,
    featuredPodcasts,
    quickTopics,
    popularTerms: POPULAR_SEARCH_TERMS,
    recentSearches,
    addRecent,
    deleteRecent,
    clearRecent,
    isRemoteLoading,
    isCatalogLoading: loadingExplore || loadingPodcasts || loadingEpisodes,
    hasQuery: query.trim().length > 0,
  };
}
