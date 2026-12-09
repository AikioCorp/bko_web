"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Clock,
  Flame,
  Headphones,
  Languages as LanguagesIcon,
  Pause,
  Play,
  Radio,
  RefreshCw,
  Sparkles,
  Trophy,
  Video,
} from "lucide-react";
import { fetchApi } from "@/lib/api";
import {
  normalizeExploreText,
  pickCategoryVisual,
  pickLanguageVisual,
  SPECIAL_EXPLORE_VISUALS,
} from "@/lib/explore-visuals";
import { getLanguageLabel, normalizeLanguageCode } from "@/lib/languages";
import { decodeHtmlEntities, formatPodcastSubtitle } from "@/lib/utils";
import { usePlayerStore, type PlayerEpisode } from "@/store/playerStore";

const fetcher = (url: string) => fetchApi(url);

type HubMode = "category" | "language" | "charts" | "videos";

interface ExploreTaxonomyHubProps {
  mode: HubMode;
  identifier?: string;
}

interface ReligionSubthemeRule {
  id: string;
  title: string;
  description: string;
  keywords: string[];
}

const RELIGION_SUBTHEMES: ReligionSubthemeRule[] = [
  {
    id: "coran-tafsir",
    title: "Coran & Tafsir",
    description: "Exégèse, lecture commentée et enseignements coraniques",
    keywords: ["coran", "tafsir", "sourate", "verset", "qur", "ramadan", "recitation"],
  },
  {
    id: "preches-sermons",
    title: "Prêches & Sermons",
    description: "Conférences, sermons du vendredi et interventions d'imams et prédicateurs",
    keywords: ["preche", "sermon", "khutba", "imam", "cheikh", "cherif", "haidara", "conference", "zikr", "maouloud"],
  },
  {
    id: "spiritualite-foi",
    title: "Spiritualité & Vie quotidienne",
    description: "Sagesse, prière, famille et repères spirituels au quotidien",
    keywords: ["spirit", "foi", "priere", "doua", "sagesse", "islam", "musulm", "chretien", "bible", "evangile", "eglise", "moral", "hadith", "sunna"],
  },
];

function formatDuration(seconds: number | null | undefined): string {
  if (!seconds || seconds <= 0) return "";
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hours}h ${remMins} min` : `${hours}h`;
}

function formatShortDate(dateString: string | null | undefined): string {
  if (!dateString) return "";
  try {
    return new Date(dateString).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

function getPodcastEpisodeCount(podcast: any): number {
  if (typeof podcast?._count?.episodes === "number") return podcast._count.episodes;
  if (typeof podcast?.episodesCount === "number") return podcast.episodesCount;
  if (Array.isArray(podcast?.episodes)) return podcast.episodes.length;
  return 0;
}

function getPodcastFollowerCount(podcast: any): number {
  if (typeof podcast?._count?.followers === "number") return podcast._count.followers;
  if (typeof podcast?.followersCount === "number") return podcast.followersCount;
  return 0;
}

function getLatestEpisodeDateMs(podcast: any): number {
  const raw = podcast?.episodes?.[0]?.publishedAt || podcast?.updatedAt || podcast?.createdAt;
  if (!raw) return 0;
  const ms = new Date(raw).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

function scorePodcastForRanking(podcast: any): number {
  const followers = getPodcastFollowerCount(podcast);
  const episodes = getPodcastEpisodeCount(podcast);
  const latestMs = getLatestEpisodeDateMs(podcast);
  const ageDays = latestMs > 0 ? Math.max(0, (Date.now() - latestMs) / 86_400_000) : 365;
  const recencyBonus = ageDays < 30 ? Math.max(0, 30 - ageDays) * 0.5 : 0;
  return followers * 5 + episodes * 2 + recencyBonus;
}

function scoreEpisodeForPopularity(ep: any): number {
  const likes = Number(ep?._count?.EpisodeLike || ep?.likesCount || 0);
  const comments = Number(ep?._count?.Comment || ep?.commentsCount || 0);
  const plays = Number(ep?.playsCount || ep?.playCount || 0);
  return plays + likes * 5 + comments * 3;
}

function toPlayerEpisode(ep: any): PlayerEpisode {
  return {
    id: ep.id,
    slug: ep.slug || ep.id,
    title: decodeHtmlEntities(ep.title || ""),
    cover: ep.cover || ep.podcast?.cover || "/images/default-cover.jpg",
    durationSeconds: ep.durationSeconds || 1800,
    podcast: {
      id: ep.podcast?.id || ep.podcastId,
      slug: ep.podcast?.slug || "podcast",
      name: decodeHtmlEntities(ep.podcast?.name || ep.showName || ""),
      cover: ep.podcast?.cover || ep.cover || "/images/default-cover.jpg",
    },
    mediaSources: ep.mediaSources || [],
  };
}

function PodcastSquareCard({ podcast }: { podcast: any }) {
  const subtitle = formatPodcastSubtitle(podcast);
  const episodeCount = getPodcastEpisodeCount(podcast);

  return (
    <Link
      href={`/podcasts/${podcast.slug}`}
      className="group flex flex-col rounded-2xl bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#222222] hover:border-[#FFBF00]/50 hover:bg-[#191919] p-3 transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00]"
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[#F3F4F6] dark:bg-[#1F1F1F] mb-3">
        {podcast.cover ? (
          <img
            src={podcast.cover}
            alt={decodeHtmlEntities(podcast.name)}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[#555555]">
            <Radio className="h-10 w-10" />
          </div>
        )}
        {episodeCount > 0 && (
          <span className="absolute bottom-2 right-2 rounded-lg bg-black/75 backdrop-blur-sm px-2 py-0.5 text-[10px] font-bold text-white/90">
            {episodeCount} ép.
          </span>
        )}
      </div>

      <h3 className="text-sm font-bold text-white group-hover:text-[#FFBF00] transition-colors line-clamp-2 leading-snug">
        {decodeHtmlEntities(podcast.name)}
      </h3>
      {subtitle && (
        <p className="mt-1 text-xs text-[#6B7280] dark:text-[#8E8E8E] truncate">
          {subtitle}
        </p>
      )}
    </Link>
  );
}

function EpisodeCompactRow({
  episode,
  isCurrentPlaying,
  onPlay,
}: {
  episode: any;
  isCurrentPlaying: boolean;
  onPlay: (ep: any) => void;
}) {
  const durationLabel = formatDuration(episode.durationSeconds);
  const dateLabel = formatShortDate(episode.publishedAt);
  const podcastSlug = episode.podcast?.slug;
  const episodeHref = podcastSlug
    ? `/podcasts/${podcastSlug}/episodes/${episode.slug || episode.id}`
    : "/explore";

  return (
    <div className="group flex items-center gap-3 rounded-2xl bg-white dark:bg-[#141414] border border-[#202020] hover:border-[#333333] hover:bg-[#191919] p-3 transition-all">
      <button
        type="button"
        onClick={() => onPlay(episode)}
        aria-label={
          isCurrentPlaying
            ? `Mettre en pause ${decodeHtmlEntities(episode.title)}`
            : `Lire ${decodeHtmlEntities(episode.title)}`
        }
        className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#F3F4F6] dark:bg-[#222222] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00]"
      >
        <img
          src={episode.cover || episode.podcast?.cover || "/images/default-cover.jpg"}
          alt={decodeHtmlEntities(episode.title)}
          loading="lazy"
          className="h-full w-full object-cover"
        />
        <span
          className={`absolute inset-0 flex items-center justify-center transition-opacity ${
            isCurrentPlaying
              ? "bg-black/60 opacity-100"
              : "bg-black/50 opacity-0 group-hover:opacity-100"
          }`}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFBF00] text-[#0B0B0B] shadow-md">
            {isCurrentPlaying ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="h-4 w-4 fill-current ml-0.5" />
            )}
          </span>
        </span>
      </button>

      <div className="min-w-0 flex-1 space-y-1">
        <Link
          href={episodeHref}
          className="block text-sm font-bold text-white hover:text-[#FFBF00] transition-colors line-clamp-2 leading-snug"
        >
          {decodeHtmlEntities(episode.title)}
        </Link>

        {episode.podcast?.name && (
          <Link
            href={podcastSlug ? `/podcasts/${podcastSlug}` : "/explore"}
            className="block text-xs font-medium text-[#6B7280] dark:text-[#9A9A9A] hover:text-white truncate"
          >
            {decodeHtmlEntities(episode.podcast.name)}
          </Link>
        )}

        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#757575]">
          {dateLabel && <span>{dateLabel}</span>}
          {durationLabel && (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {durationLabel}
            </span>
          )}
          {episode.videoAvailable && (
            <span className="inline-flex items-center gap-1 rounded bg-[#FFBF00]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#FFBF00]">
              <Video className="h-2.5 w-2.5" />
              Vidéo
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function ExploreTaxonomyHub({ mode, identifier = "" }: ExploreTaxonomyHubProps) {
  const { currentEpisode, isPlaying, playEpisode, togglePlay } = usePlayerStore();
  const [episodeFormat, setEpisodeFormat] = useState<"ALL" | "AUDIO" | "VIDEO">("ALL");

  const isSpecialMode = mode === "charts" || mode === "videos";

  const normalizedCode = useMemo(
    () => (mode === "language" ? normalizeLanguageCode(identifier) || identifier.toLowerCase() : identifier),
    [mode, identifier]
  );

  const detailEndpoint =
    mode === "category"
      ? `/categories/${encodeURIComponent(identifier)}`
      : mode === "language"
        ? `/languages/${encodeURIComponent(normalizedCode)}`
        : null;

  const podcastsEndpoint =
    mode === "category"
      ? `/podcasts?category=${encodeURIComponent(identifier)}&sort=popular&limit=50`
      : mode === "language"
        ? `/podcasts?language=${encodeURIComponent(normalizedCode)}&sort=popular&limit=50`
        : mode === "videos"
          ? `/podcasts?sort=popular&limit=100`
          : `/podcasts?sort=popular&limit=50`;

  const episodesEndpoint =
    mode === "category"
      ? `/episodes/catalog?category=${encodeURIComponent(identifier)}&sort=recent&limit=48`
      : mode === "language"
        ? `/episodes/catalog?lang=${encodeURIComponent(normalizedCode)}&sort=recent&limit=48`
        : mode === "videos"
          ? `/episodes/catalog?mediaType=VIDEO&sort=recent&limit=60`
          : `/episodes/catalog?sort=popular&limit=48`;

  const trendingEndpoint = mode === "charts" ? "/recommendations/trending?limit=12" : null;

  const {
    data: detailRes,
    error: detailError,
    isLoading: isDetailLoading,
    mutate: mutateDetail,
  } = useSWR(detailEndpoint, fetcher);

  const {
    data: podcastsRes,
    error: podcastsError,
    isLoading: isPodcastsLoading,
    mutate: mutatePodcasts,
  } = useSWR(podcastsEndpoint, fetcher);

  const {
    data: episodesRes,
    error: episodesError,
    isLoading: isEpisodesLoading,
    mutate: mutateEpisodes,
  } = useSWR(episodesEndpoint, fetcher);

  const { data: trendingRes, mutate: mutateTrending } = useSWR(trendingEndpoint, fetcher);

  const { data: exploreRes } = useSWR("/explore", fetcher);

  const entity = detailRes?.data || null;
  const exploreData = exploreRes?.data || exploreRes;
  const allCategories: any[] = Array.isArray(exploreData?.categories) ? exploreData.categories : [];
  const allLanguages: any[] = Array.isArray(exploreData?.languages) ? exploreData.languages : [];

  const episodes = useMemo<any[]>(() => {
    const raw = Array.isArray(episodesRes?.data) ? episodesRes.data : [];
    if (mode === "videos") {
      return raw.filter((ep: any) => ep?.videoAvailable !== false);
    }
    return raw;
  }, [episodesRes, mode]);

  // Fusionner les podcasts provenant de /podcasts et de la fiche catégorie/langue (dédupliqués)
  const podcasts = useMemo<any[]>(() => {
    const fromList = Array.isArray(podcastsRes?.data) ? podcastsRes.data : [];

    if (mode === "videos") {
      const catalogById = new Map<string, any>();
      for (const p of fromList) {
        if (p?.id) catalogById.set(p.id, p);
      }

      const videoPodcastMap = new Map<string, any>();
      const videoCountByPodcast = new Map<string, number>();

      for (const ep of episodes) {
        const pid = ep?.podcastId || ep?.podcast?.id;
        if (!pid) continue;
        videoCountByPodcast.set(pid, (videoCountByPodcast.get(pid) || 0) + 1);
        if (!videoPodcastMap.has(pid)) {
          const full = catalogById.get(pid);
          if (full) {
            videoPodcastMap.set(pid, full);
          } else if (ep?.podcast?.id && ep?.podcast?.slug) {
            videoPodcastMap.set(pid, ep.podcast);
          }
        }
      }

      for (const p of fromList) {
        if (!p?.id || videoPodcastMap.has(p.id)) continue;
        const hasVideoFlag =
          Boolean(p.videoAvailable) ||
          (Array.isArray(p.episodes) && p.episodes.some((e: any) => e?.videoAvailable));
        if (hasVideoFlag) {
          videoPodcastMap.set(p.id, p);
        }
      }

      return Array.from(videoPodcastMap.values()).map((p) => ({
        ...p,
        _videoEpisodeCount: videoCountByPodcast.get(p.id) || 0,
      }));
    }

    const map = new Map<string, any>();
    for (const p of fromList) {
      if (p?.id) map.set(p.id, p);
    }
    if (mode === "category" && Array.isArray(entity?.podcasts)) {
      for (const entry of entity.podcasts) {
        const p = entry?.podcast || entry;
        if (p?.id && !map.has(p.id)) map.set(p.id, p);
      }
    }
    if (mode === "language") {
      const langPodcasts = Array.isArray(entity?.podcasts)
        ? entity.podcasts
        : Array.isArray(entity?.primaryPodcasts)
          ? entity.primaryPodcasts
          : [];
      for (const p of langPodcasts) {
        if (p?.id && !map.has(p.id)) map.set(p.id, p);
      }
    }
    return Array.from(map.values());
  }, [podcastsRes, entity, mode, episodes]);

  const totalPodcasts =
    mode === "videos"
      ? podcasts.length
      : ((podcastsRes as any)?.meta?.pagination?.total ?? podcasts.length);
  const totalEpisodes =
    (episodesRes as any)?.meta?.total ?? episodes.length;

  // Filtrage Audio/Vidéo sur les épisodes uniquement si les deux formats existent
  const hasAudioEpisodes = useMemo(
    () => episodes.some((ep) => ep.audioAvailable || !ep.videoAvailable),
    [episodes]
  );
  const hasVideoEpisodes = useMemo(
    () => episodes.some((ep) => ep.videoAvailable),
    [episodes]
  );
  const showFormatSwitcher = mode !== "videos" && hasAudioEpisodes && hasVideoEpisodes;

  const filteredEpisodes = useMemo(() => {
    if (episodeFormat === "ALL") return episodes;
    if (episodeFormat === "VIDEO") return episodes.filter((ep) => ep.videoAvailable);
    return episodes.filter((ep) => ep.audioAvailable || !ep.videoAvailable);
  }, [episodes, episodeFormat]);

  // 1. Classement des séries (1, 2, 3…)
  const rankedPodcasts = useMemo(() => {
    return [...podcasts]
      .sort((a, b) => scorePodcastForRanking(b) - scorePodcastForRanking(a))
      .slice(0, 9);
  }, [podcasts]);

  // 2. Émissions populaires / Les indispensables (sans répétition artificielle)
  const essentialPodcasts = useMemo(() => {
    if (isSpecialMode || podcasts.length <= 3) return [];
    const topThreeIds = new Set(rankedPodcasts.slice(0, 3).map((p) => p.id));
    const candidates = podcasts
      .filter((p) => !topThreeIds.has(p.id))
      .sort((a, b) => {
        const diffEp = getPodcastEpisodeCount(b) - getPodcastEpisodeCount(a);
        if (diffEp !== 0) return diffEp;
        return getPodcastFollowerCount(b) - getPodcastFollowerCount(a);
      });
    return candidates.slice(0, 8);
  }, [isSpecialMode, podcasts, rankedPodcasts]);

  // 3. Épisodes populaires (colonnes de 3, diversifiés par émission)
  const popularEpisodes = useMemo(() => {
    const scored = [...filteredEpisodes].sort((a, b) => {
      const diff = scoreEpisodeForPopularity(b) - scoreEpisodeForPopularity(a);
      if (diff !== 0) return diff;
      const dateB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
      const dateA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
      return dateB - dateA;
    });

    // Diversifier : max 2 épisodes par émission dans le top 9 si plusieurs émissions existent
    const uniquePodcastIds = new Set(scored.map((e) => e.podcastId || e.podcast?.id).filter(Boolean));
    if (uniquePodcastIds.size <= 1) return scored.slice(0, 9);

    const picked: any[] = [];
    const counts = new Map<string, number>();
    for (const ep of scored) {
      if (picked.length >= 9) break;
      const pid = ep.podcastId || ep.podcast?.id || "unknown";
      const current = counts.get(pid) || 0;
      if (current < 2) {
        picked.push(ep);
        counts.set(pid, current + 1);
      }
    }
    return picked;
  }, [filteredEpisodes]);

  // 3b. Tendances (pour la page Classements)
  const trendingEpisodes = useMemo(() => {
    if (mode !== "charts") return [];
    const trendingPayload = trendingRes as any;
    const remoteRaw =
      trendingPayload?.items ||
      trendingPayload?.data?.items ||
      (Array.isArray(trendingPayload?.data) ? trendingPayload.data : []);
    const remote = Array.isArray(remoteRaw)
      ? Array.from(
          new Map(
            remoteRaw
              .filter((ep: any) => Boolean(ep?.id))
              .map((ep: any) => [ep.id, ep] as const)
          ).values()
        )
      : [];

    if (remote.length > 0) {
      return remote.slice(0, 9);
    }

    // Fallback : épisodes récents et populaires distincts du Top Épisodes
    const popularIds = new Set(popularEpisodes.map((e) => e.id));
    return [...filteredEpisodes]
      .filter((e) => !popularIds.has(e.id))
      .sort((a, b) => {
        const dateB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
        const dateA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
        return dateB - dateA;
      })
      .slice(0, 9);
  }, [mode, trendingRes, filteredEpisodes, popularEpisodes]);

  // 4. Nouveautés : épisodes récents distincts + nouvelles émissions distinctes
  const newEpisodes = useMemo(() => {
    const popularIds = new Set(popularEpisodes.map((e) => e.id));
    return [...filteredEpisodes]
      .filter((e) => !popularIds.has(e.id))
      .sort((a, b) => {
        const dateB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
        const dateA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
        return dateB - dateA;
      })
      .slice(0, 6);
  }, [filteredEpisodes, popularEpisodes]);

  const newPodcasts = useMemo(() => {
    if (podcasts.length <= 4) return [];
    const alreadyFeatured = new Set([
      ...rankedPodcasts.slice(0, 4).map((p) => p.id),
      ...essentialPodcasts.slice(0, 4).map((p) => p.id),
    ]);
    const sortedByDate = [...podcasts].sort((a, b) => {
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      return dateB - dateA;
    });
    const fresh = sortedByDate.filter((p) => !alreadyFeatured.has(p.id));
    return fresh.slice(0, 6);
  }, [podcasts, rankedPodcasts, essentialPodcasts]);

  // 5. Sous-sections pertinentes selon les vrais contenus
  const isReligionCategory = useMemo(() => {
    if (mode !== "category") return false;
    const text = normalizeExploreText(`${identifier} ${entity?.name || ""}`);
    return text.includes("relig") || text.includes("spirit");
  }, [mode, identifier, entity]);

  // 5a. Pour une catégorie : sous-thèmes réels (topics en base) ou sous-thèmes Religion basés sur les vrais contenus
  const categorySubSections = useMemo(() => {
    if (mode !== "category") return [];

    // 1) Topics réels attachés aux émissions de la catégorie
    const topicGroups = new Map<string, { id: string; title: string; subtitle?: string; podcasts: any[] }>();
    for (const p of podcasts) {
      const topics = Array.isArray(p.topics) ? p.topics : [];
      for (const entry of topics) {
        const t = entry?.topic || entry;
        if (!t?.slug && !t?.name) continue;
        const key = t.slug || t.name;
        if (!topicGroups.has(key)) {
          topicGroups.set(key, { id: `topic-${key}`, title: t.name, podcasts: [] });
        }
        const group = topicGroups.get(key)!;
        if (!group.podcasts.some((x) => x.id === p.id)) {
          group.podcasts.push(p);
        }
      }
    }

    const realTopicSections = Array.from(topicGroups.values())
      .filter((g) => g.podcasts.length >= 1)
      .sort((a, b) => b.podcasts.length - a.podcasts.length)
      .slice(0, 4);

    if (realTopicSections.length > 0) {
      return realTopicSections.map((s) => ({
        id: s.id,
        title: s.title,
        subtitle: `${s.podcasts.length} émission${s.podcasts.length > 1 ? "s" : ""}`,
        podcasts: s.podcasts.slice(0, 8),
        episodes: [] as any[],
      }));
    }

    // 2) Sous-thèmes thématiques Religion basés uniquement sur les vrais contenus correspondants
    if (isReligionCategory) {
      const matchedGroups: Array<{
        id: string;
        title: string;
        subtitle: string;
        podcasts: any[];
        episodes: any[];
      }> = [];

      for (const rule of RELIGION_SUBTHEMES) {
        const matchingPodcasts = podcasts.filter((p) => {
          const hay = normalizeExploreText(`${p.name || ""} ${p.description || ""}`);
          return rule.keywords.some((kw) => hay.includes(kw));
        });
        const matchingEpisodes = episodes.filter((ep) => {
          const hay = normalizeExploreText(`${ep.title || ""} ${ep.description || ""} ${ep.podcast?.name || ""}`);
          return rule.keywords.some((kw) => hay.includes(kw));
        });
        if (matchingPodcasts.length > 0 || matchingEpisodes.length > 0) {
          matchedGroups.push({
            id: rule.id,
            title: rule.title,
            subtitle: rule.description,
            podcasts: matchingPodcasts.slice(0, 4),
            episodes: matchingPodcasts.length > 0 ? [] : matchingEpisodes.slice(0, 3),
          });
        }
      }
      return matchedGroups;
    }

    return [];
  }, [mode, podcasts, episodes, isReligionCategory]);

  // 5b. Langues actives présentes dans cette catégorie (si >= 2 langues distinctes)
  const categoryLanguages = useMemo(() => {
    if (mode !== "category") return [];
    const map = new Map<string, { code: string; name: string; count: number }>();
    for (const p of podcasts) {
      const code = normalizeLanguageCode(p.primaryLanguage?.code || p.primaryLanguageCode || p.language);
      if (!code) continue;
      const existing = map.get(code);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(code, {
          code,
          name: p.primaryLanguage?.name || getLanguageLabel(code, allLanguages),
          count: 1,
        });
      }
    }
    const list = Array.from(map.values()).sort((a, b) => b.count - a.count);
    return list.length >= 2 ? list : [];
  }, [mode, podcasts, allLanguages]);

  // 5c. Pour une page Langue ou Vidéo : regroupement par catégories actives
  const activeCategoryGroups = useMemo(() => {
    if (mode !== "language" && mode !== "videos") return [];
    const map = new Map<string, { slug: string; name: string; podcasts: any[] }>();
    for (const p of podcasts) {
      const cats = Array.isArray(p.categories) ? p.categories : [];
      for (const entry of cats) {
        const c = entry?.category || entry;
        if (!c?.slug || !c?.name) continue;
        if (!map.has(c.slug)) {
          map.set(c.slug, { slug: c.slug, name: c.name, podcasts: [] });
        }
        const group = map.get(c.slug)!;
        if (!group.podcasts.some((x) => x.id === p.id)) {
          group.podcasts.push(p);
        }
      }
    }
    return Array.from(map.values())
      .filter((g) => g.podcasts.length > 0)
      .sort((a, b) => b.podcasts.length - a.podcasts.length);
  }, [mode, podcasts]);

  // 6. « Explorez plus de catégories » en bas
  const otherCategories = useMemo(() => {
    return [...allCategories]
      .filter((c) => c?.slug && (mode !== "category" || c.slug !== identifier))
      .sort((a, b) => (b?._count?.podcasts || 0) - (a?._count?.podcasts || 0))
      .slice(0, 8);
  }, [allCategories, mode, identifier]);

  const otherLanguages = useMemo(() => {
    if (mode !== "language") return [];
    return [...allLanguages]
      .filter((l) => {
        const code = normalizeLanguageCode(l?.code);
        if (!code || code === normalizedCode) return false;
        const count =
          (l?._count?.primaryPodcasts || 0) +
          (l?._count?.secondaryPodcasts || 0) +
          (l?._count?.episodes || 0);
        return count > 0;
      })
      .sort((a, b) => {
        const countB = (b?._count?.primaryPodcasts || 0) + (b?._count?.episodes || 0);
        const countA = (a?._count?.primaryPodcasts || 0) + (a?._count?.episodes || 0);
        return countB - countA;
      })
      .slice(0, 6);
  }, [allLanguages, mode, normalizedCode]);

  // Visuel de l'en-tête (exactement le même que la tuile sur /explore)
  const displayTitle = useMemo(() => {
    if (mode === "charts") return "Classements";
    if (mode === "videos") return "Vidéo";
    if (mode === "category") {
      return entity?.name || identifier.replace(/-/g, " ");
    }
    return entity?.name || getLanguageLabel(normalizedCode, allLanguages);
  }, [mode, entity, identifier, normalizedCode, allLanguages]);

  const visual = useMemo(() => {
    if (mode === "charts") return SPECIAL_EXPLORE_VISUALS.charts;
    if (mode === "videos") return SPECIAL_EXPLORE_VISUALS.video;
    if (mode === "category") {
      return pickCategoryVisual(entity?.name || identifier);
    }
    return pickLanguageVisual(normalizedCode || entity?.name || identifier);
  }, [mode, entity, identifier, normalizedCode]);

  const HeaderIcon = visual.Icon;

  const isLoading = isSpecialMode
    ? isPodcastsLoading && isEpisodesLoading
    : isDetailLoading && isPodcastsLoading && isEpisodesLoading;
  const isNotFound =
    !isSpecialMode &&
    !isDetailLoading &&
    !entity &&
    podcasts.length === 0 &&
    episodes.length === 0 &&
    ((detailError as any)?.status === 404 || (!detailError && !podcastsError && !episodesError));
  const hasNetworkError =
    !isLoading &&
    !isNotFound &&
    Boolean((isSpecialMode ? true : detailError) && podcastsError && episodesError);

  const handlePlayToggle = (ep: any) => {
    if (currentEpisode?.id === ep.id) {
      togglePlay();
      return;
    }
    const modePref = mode === "videos" || ep.videoAvailable ? "VIDEO" : "AUDIO";
    playEpisode(toPlayerEpisode(ep), modePref);
  };

  const handleRetryAll = () => {
    if (detailEndpoint) mutateDetail();
    mutatePodcasts();
    mutateEpisodes();
    if (trendingEndpoint) mutateTrending();
  };

  // État chargement
  if (isLoading) {
    return (
      <div className="p-4 sm:p-6 md:p-8 w-full space-y-8 pb-36 bg-[#F8F9FA] dark:bg-[#0B0B0B] min-h-screen">
        <div className="h-5 w-28 rounded-lg bg-[#F3F4F6] dark:bg-[#1A1A1A] animate-pulse" />
        <div className="h-44 sm:h-52 w-full rounded-3xl bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#222222] animate-pulse" />
        <div className="space-y-4">
          <div className="h-6 w-52 rounded-lg bg-[#F3F4F6] dark:bg-[#1A1A1A] animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-20 rounded-2xl bg-white dark:bg-[#141414] border border-[#202020] animate-pulse" />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <div className="h-6 w-44 rounded-lg bg-[#F3F4F6] dark:bg-[#1A1A1A] animate-pulse" />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-56 rounded-2xl bg-white dark:bg-[#141414] border border-[#202020] animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // État erreur réseau
  if (hasNetworkError) {
    return (
      <div className="p-4 sm:p-6 md:p-8 w-full min-h-[70vh] flex flex-col items-center justify-center text-center space-y-4 pb-36">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#262626] text-[#FFBF00]">
          <Radio className="h-8 w-8" />
        </div>
        <h1 className="text-xl font-black text-white">Impossible de charger cette page</h1>
        <p className="text-sm text-[#6B7280] dark:text-[#8E8E8E] max-w-md">
          Une erreur est survenue lors du chargement du catalogue. Vérifiez votre connexion et réessayez.
        </p>
        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleRetryAll}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FFBF00] px-5 py-2.5 text-xs font-black text-[#0B0B0B] hover:brightness-105 transition"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Réessayer
          </button>
          <Link
            href="/explore"
            className="inline-flex items-center gap-2 rounded-xl bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#2A2A2A] px-5 py-2.5 text-xs font-bold text-white hover:border-[#444444] transition"
          >
            Retour à Explorer
          </Link>
        </div>
      </div>
    );
  }

  // État introuvable (404)
  if (isNotFound) {
    return (
      <div className="p-4 sm:p-6 md:p-8 w-full space-y-10 pb-36">
        <div className="rounded-3xl bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#242424] p-10 sm:p-14 text-center space-y-4">
          <Radio className="h-14 w-14 text-[#FFBF00]/60 mx-auto" />
          <h1 className="text-2xl font-black text-white">
            {mode === "category" ? "Catégorie introuvable" : "Langue introuvable"}
          </h1>
          <p className="text-sm text-[#6B7280] dark:text-[#8E8E8E] max-w-md mx-auto">
            {mode === "category"
              ? "Cette catégorie n'existe pas ou n'est plus disponible."
              : "Cette langue n'est pas encore référencée sur Bamako Podcast."}
          </p>
          <div className="pt-2">
            <Link
              href="/explore"
              className="inline-flex items-center gap-2 rounded-xl bg-[#FFBF00] px-5 py-2.5 text-xs font-black text-[#0B0B0B] hover:brightness-105 transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Retour à Explorer
            </Link>
          </div>
        </div>

        {otherCategories.length > 0 && (
          <ExploreMoreCategoriesSection categories={otherCategories} />
        )}
      </div>
    );
  }

  const exploreFilterHref =
    mode === "charts"
      ? "/explore?sort=popular"
      : mode === "videos"
        ? "/explore?format=VIDEO"
        : mode === "category"
          ? `/explore?category=${encodeURIComponent(entity?.slug || identifier)}`
          : `/explore?lang=${encodeURIComponent(normalizedCode)}`;

  const headerBadgeLabel =
    mode === "charts"
      ? "Classements"
      : mode === "videos"
        ? "Podcasts filmés"
        : mode === "category"
          ? "Catégorie"
          : "Langue";

  const headerDescription =
    entity?.description ||
    (mode === "charts"
      ? "Les émissions les plus écoutées, les épisodes du moment et les tendances sur Bamako Podcast."
      : mode === "videos"
        ? "Les émissions filmées, épisodes vidéo populaires et nouveautés vidéo sur Bamako Podcast."
        : mode === "category"
          ? `Émissions, classements et épisodes récents de la catégorie ${displayTitle}.`
          : `Toutes les émissions et épisodes disponibles en ${displayTitle} sur Bamako Podcast.`);

  const rankingHeading =
    mode === "charts"
      ? "Top Émissions"
      : mode === "videos"
        ? "Top Émissions Vidéo"
        : "Classement des séries";

  const popularEpisodesHeading =
    mode === "charts"
      ? "Top Épisodes"
      : mode === "videos"
        ? "Épisodes Vidéo populaires"
        : "Épisodes populaires";

  const hasAnyContent = podcasts.length > 0 || episodes.length > 0;

  return (
    <div className="p-4 sm:p-6 md:p-8 w-full space-y-10 text-white pb-36 animate-fade-in">
      {/* Fil d'Ariane / Retour */}
      <nav aria-label="Fil d'Ariane" className="flex items-center justify-between gap-3">
        <Link
          href="/explore"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#6B7280] dark:text-[#A0A0A0] hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Explorer</span>
        </Link>

        <Link
          href={exploreFilterHref}
          className="inline-flex items-center gap-1.5 rounded-full bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#262626] hover:border-[#FFBF00]/50 px-3.5 py-1.5 text-xs font-semibold text-[#C4C4C4] hover:text-white transition-colors"
        >
          <span>Filtrer dans Explorer</span>
          <ArrowRight className="h-3.5 w-3.5 text-[#FFBF00]" />
        </Link>
      </nav>

      {/* 1. EN-TÊTE COLORÉ REPRENANT LA COULEUR ET L'ICÔNE DE LA TUILE */}
      <header
        className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${visual.gradient} p-6 sm:p-8 md:p-10 border border-white/10 shadow-2xl shadow-black/40`}
      >
        {/* Halo lumineux doux */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -left-12 -top-12 h-48 w-48 rounded-full bg-white/15 blur-3xl"
        />

        {/* Icône en filigrane fidèle à la tuile */}
        <HeaderIcon
          aria-hidden="true"
          strokeWidth={1.5}
          className="pointer-events-none absolute -bottom-6 -right-6 h-40 w-40 sm:h-52 sm:w-52 -rotate-12 text-white/20"
        />

        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-black/25 backdrop-blur-sm border border-white/15 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-white/95">
            <HeaderIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{headerBadgeLabel}</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-headline font-black tracking-tight text-white drop-shadow-sm">
              {displayTitle}
            </h1>
            {mode === "language" && entity?.nativeName && entity.nativeName !== entity.name && (
              <p className="text-sm font-bold text-white/80">{entity.nativeName}</p>
            )}
            <p className="text-sm sm:text-base text-white/85 max-w-2xl leading-relaxed">
              {headerDescription}
            </p>
          </div>

          {/* Compteurs réels + bouton lecture rapide */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {totalPodcasts > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/30 px-3 py-1.5 text-xs font-bold text-white">
                <Radio className="h-3.5 w-3.5 text-[#FFBF00]" />
                {totalPodcasts} émission{totalPodcasts > 1 ? "s" : ""}
              </span>
            )}
            {totalEpisodes > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/30 px-3 py-1.5 text-xs font-bold text-white">
                <Headphones className="h-3.5 w-3.5 text-[#FFBF00]" />
                {totalEpisodes} épisode{totalEpisodes > 1 ? "s" : ""}
              </span>
            )}
            {episodes.length > 0 && (
              <button
                type="button"
                onClick={() => handlePlayToggle(episodes[0])}
                className="inline-flex items-center gap-2 rounded-full bg-[#FFBF00] hover:brightness-105 text-[#0B0B0B] px-4 py-1.5 text-xs font-black shadow-lg transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Écouter le dernier épisode</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* État vide si aucun contenu publié */}
      {!hasAnyContent && (
        <section className="rounded-3xl bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#222222] p-12 text-center space-y-3">
          <Radio className="h-12 w-12 text-[#444444] mx-auto" />
          <h2 className="text-lg font-black text-white">Aucun contenu publié pour le moment</h2>
          <p className="text-sm text-[#6B7280] dark:text-[#8E8E8E] max-w-md mx-auto">
            {mode === "charts"
              ? "Aucun classement n'est encore disponible."
              : mode === "videos"
                ? "Aucun podcast vidéo n'est encore publié pour le moment."
                : mode === "category"
                  ? `Aucune émission n'est encore publiée dans la catégorie ${displayTitle}.`
                  : `Aucune émission n'est encore publiée en ${displayTitle}.`}
          </p>
          <div className="pt-2">
            <Link
              href="/explore"
              className="inline-flex items-center gap-2 rounded-xl bg-[#FFBF00] px-5 py-2.5 text-xs font-black text-[#0B0B0B]"
            >
              Explorer tout le catalogue
            </Link>
          </div>
        </section>
      )}

      {/* 2. CLASSEMENT DES SÉRIES (1, 2, 3…) */}
      {rankedPodcasts.length > 0 && (
        <section aria-labelledby="section-ranking" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              {mode === "videos" ? (
                <Video className="h-5 w-5 text-[#FFBF00]" aria-hidden="true" />
              ) : (
                <Trophy className="h-5 w-5 text-[#FFBF00]" aria-hidden="true" />
              )}
              <h2 id="section-ranking" className="text-xl sm:text-2xl font-black tracking-tight text-white">
                {rankingHeading}
              </h2>
            </div>
            <span className="text-xs font-semibold text-[#7A7A7A]">
              Top {rankedPodcasts.length}
            </span>
          </div>

          <ol className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {rankedPodcasts.map((podcast, idx) => {
              const subtitle = formatPodcastSubtitle(podcast);
              const epCount = getPodcastEpisodeCount(podcast);
              return (
                <li key={podcast.id}>
                  <Link
                    href={`/podcasts/${podcast.slug}`}
                    className="group flex items-center gap-3.5 rounded-2xl bg-white dark:bg-[#141414] border border-[#202020] hover:border-[#FFBF00]/50 hover:bg-[#191919] p-3 transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00]"
                  >
                    <span
                      className={`w-7 shrink-0 text-center font-black tabular-nums ${
                        idx < 3 ? "text-xl text-[#FFBF00]" : "text-lg text-[#666666]"
                      }`}
                    >
                      {idx + 1}
                    </span>

                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#F3F4F6] dark:bg-[#222222]">
                      {podcast.cover ? (
                        <img
                          src={podcast.cover}
                          alt={decodeHtmlEntities(podcast.name)}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[#555555]">
                          <Radio className="h-6 w-6" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-white group-hover:text-[#FFBF00] transition-colors truncate">
                        {decodeHtmlEntities(podcast.name)}
                      </h3>
                      {subtitle && (
                        <p className="text-xs text-[#6B7280] dark:text-[#8E8E8E] truncate mt-0.5">{subtitle}</p>
                      )}
                      {epCount > 0 && (
                        <p className="text-[11px] font-semibold text-[#6E6E6E] mt-0.5">
                          {epCount} épisode{epCount > 1 ? "s" : ""}
                        </p>
                      )}
                    </div>

                    <ChevronRight className="h-4 w-4 shrink-0 text-[#555555] group-hover:text-[#FFBF00] transition-colors" />
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {/* 3. ÉMISSIONS POPULAIRES / LES INDISPENSABLES (affichée uniquement si émissions distinctes) */}
      {essentialPodcasts.length > 0 && (
        <section aria-labelledby="section-essentials" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-5 w-5 text-[#FFBF00]" aria-hidden="true" />
              <h2 id="section-essentials" className="text-xl sm:text-2xl font-black tracking-tight text-white">
                Les indispensables
              </h2>
            </div>
            <Link
              href={`${exploreFilterHref}&view=podcasts`}
              className="text-xs font-bold text-[#FFBF00] hover:underline"
            >
              Tout voir
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {essentialPodcasts.map((podcast) => (
              <PodcastSquareCard key={podcast.id} podcast={podcast} />
            ))}
          </div>
        </section>
      )}

      {/* 4. ÉPISODES POPULAIRES (COLONNES DE 3) */}
      {popularEpisodes.length > 0 && (
        <section aria-labelledby="section-popular-episodes" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="section-popular-episodes" className="text-xl sm:text-2xl font-black tracking-tight text-white">
              {popularEpisodesHeading}
            </h2>

            {showFormatSwitcher && (
              <div className="flex items-center p-1 rounded-xl bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#222222]">
                {(["ALL", "AUDIO", "VIDEO"] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setEpisodeFormat(fmt)}
                    aria-pressed={episodeFormat === fmt}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                      episodeFormat === fmt
                        ? "bg-[#262626] text-white"
                        : "text-[#888888] hover:text-white"
                    }`}
                  >
                    {fmt === "ALL" ? "Tout" : fmt === "AUDIO" ? "Audio" : "Vidéo"}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {popularEpisodes.map((ep) => (
              <EpisodeCompactRow
                key={ep.id}
                episode={ep}
                isCurrentPlaying={currentEpisode?.id === ep.id && isPlaying}
                onPlay={handlePlayToggle}
              />
            ))}
          </div>
        </section>
      )}

      {/* 4B. TENDANCES (POUR LA PAGE CLASSEMENTS) */}
      {mode === "charts" && trendingEpisodes.length > 0 && (
        <section aria-labelledby="section-trending" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Flame className="h-5 w-5 text-[#FFBF00]" aria-hidden="true" />
              <h2 id="section-trending" className="text-xl sm:text-2xl font-black tracking-tight text-white">
                Tendances
              </h2>
            </div>
            <Link
              href="/explore?sort=popular"
              className="text-xs font-bold text-[#FFBF00] hover:underline"
            >
              Voir tout
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {trendingEpisodes.map((ep) => (
              <EpisodeCompactRow
                key={ep.id}
                episode={ep}
                isCurrentPlaying={currentEpisode?.id === ep.id && isPlaying}
                onPlay={handlePlayToggle}
              />
            ))}
          </div>
        </section>
      )}

      {/* 5. NOUVEAUTÉS (ÉPISODES & ÉMISSIONS DISTINCTS) */}
      {mode !== "charts" && (newEpisodes.length > 0 || newPodcasts.length > 0) && (
        <section aria-labelledby="section-new" className="space-y-6">
          <div className="flex items-center justify-between gap-2">
            <h2 id="section-new" className="text-xl sm:text-2xl font-black tracking-tight text-white">
              {mode === "videos" ? "Nouveautés Vidéo" : "Nouveautés"}
            </h2>
            <Link
              href={exploreFilterHref}
              className="text-xs font-bold text-[#FFBF00] hover:underline"
            >
              Voir tout
            </Link>
          </div>

          {newEpisodes.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-[#6B7280] dark:text-[#8E8E8E]">
                {mode === "videos" ? "Derniers épisodes vidéo publiés" : "Derniers épisodes publiés"}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {newEpisodes.map((ep) => (
                  <EpisodeCompactRow
                    key={ep.id}
                    episode={ep}
                    isCurrentPlaying={currentEpisode?.id === ep.id && isPlaying}
                    onPlay={handlePlayToggle}
                  />
                ))}
              </div>
            </div>
          )}

          {newPodcasts.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-[#6B7280] dark:text-[#8E8E8E]">
                {mode === "videos" ? "Nouvelles émissions vidéo" : "Nouvelles émissions"}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
                {newPodcasts.map((podcast) => (
                  <PodcastSquareCard key={podcast.id} podcast={podcast} />
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 6A. SOUS-SECTIONS PERTINENTES POUR UNE CATÉGORIE (Topics réels / Sous-thèmes Religion) */}
      {mode === "category" && categorySubSections.length > 0 && (
        <div className="space-y-8">
          {categorySubSections.map((sub) => (
            <section key={sub.id} className="space-y-4">
              <div>
                <h2 className="text-lg sm:text-xl font-black tracking-tight text-white">
                  {sub.title}
                </h2>
                {sub.subtitle && (
                  <p className="text-xs text-[#6B7280] dark:text-[#8E8E8E] mt-0.5">{sub.subtitle}</p>
                )}
              </div>

              {sub.podcasts.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
                  {sub.podcasts.map((podcast: any) => (
                    <PodcastSquareCard key={podcast.id} podcast={podcast} />
                  ))}
                </div>
              )}

              {sub.episodes.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {sub.episodes.map((ep: any) => (
                    <EpisodeCompactRow
                      key={ep.id}
                      episode={ep}
                      isCurrentPlaying={currentEpisode?.id === ep.id && isPlaying}
                      onPlay={handlePlayToggle}
                    />
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      )}

      {/* 6B. LANGUES PRÉSENTES DANS CETTE CATÉGORIE (si multilingue) */}
      {mode === "category" && categoryLanguages.length > 0 && (
        <section aria-label="Langues dans cette catégorie" className="space-y-3">
          <h2 className="text-sm font-black uppercase tracking-wider text-[#6B7280] dark:text-[#9A9A9A]">
            Langues représentées dans {displayTitle}
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {categoryLanguages.map((lang) => (
              <Link
                key={lang.code}
                href={`/explore/lang/${encodeURIComponent(lang.code)}`}
                className="inline-flex items-center gap-2 rounded-full bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#262626] hover:border-[#FFBF00]/60 px-4 py-2 text-xs font-bold text-white transition-colors"
              >
                <LanguagesIcon className="h-3.5 w-3.5 text-[#FFBF00]" />
                <span>{lang.name}</span>
                <span className="text-[#7A7A7A]">({lang.count})</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 6C. POUR UNE PAGE LANGUE OU VIDÉO : REGROUPEMENT PAR CATÉGORIES ACTIVES */}
      {(mode === "language" || mode === "videos") && activeCategoryGroups.length > 0 && (
        <div className="space-y-8">
          {mode === "videos" && (
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                Catégories vidéo actives
              </h2>
              <span className="text-xs font-semibold text-[#7A7A7A]">
                {activeCategoryGroups.length} catégorie{activeCategoryGroups.length > 1 ? "s" : ""}
              </span>
            </div>
          )}
          {activeCategoryGroups.map((group, idx) => {
            const catVisual = pickCategoryVisual(group.name, idx);
            const CatIcon = catVisual.Icon;
            return (
              <section key={group.slug} className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br ${catVisual.gradient} text-white shadow`}
                    >
                      <CatIcon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-lg sm:text-xl font-black tracking-tight text-white">
                        {mode === "videos" ? `${group.name} en vidéo` : `${group.name} en ${displayTitle}`}
                      </h3>
                      <p className="text-[11px] text-[#7A7A7A]">
                        {group.podcasts.length} émission{group.podcasts.length > 1 ? "s" : ""}
                      </p>
                    </div>
                  </div>

                  <Link
                    href={`/categories/${encodeURIComponent(group.slug)}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#FFBF00] hover:underline"
                  >
                    <span>Voir la catégorie</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
                  {group.podcasts.slice(0, 8).map((podcast: any) => (
                    <PodcastSquareCard key={podcast.id} podcast={podcast} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* 7. AUTRES LANGUES ACTIVES (sur page Langue) */}
      {mode === "language" && otherLanguages.length > 0 && (
        <section aria-labelledby="section-other-languages" className="space-y-4 pt-2 border-t border-[#1D1D1D]">
          <h2 id="section-other-languages" className="text-lg sm:text-xl font-black tracking-tight text-white">
            Explorer d&apos;autres langues
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {otherLanguages.map((lang: any) => {
              const langCode = normalizeLanguageCode(lang.code) || lang.code;
              const langVisual = pickLanguageVisual(langCode);
              const LangIcon = langVisual.Icon;
              return (
                <Link
                  key={langCode}
                  href={`/explore/lang/${encodeURIComponent(langCode)}`}
                  className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br ${langVisual.gradient} p-4 h-[92px] border border-white/10 transition-all hover:scale-[1.02] hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00]`}
                >
                  <LangIcon
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-3 -right-3 h-16 w-16 -rotate-12 text-white/25 transition-transform duration-300 group-hover:scale-110"
                  />
                  <span className="relative z-10 text-base font-black text-white leading-tight">
                    {lang.name || getLanguageLabel(langCode, allLanguages)}
                  </span>
                  <span className="relative z-10 text-[11px] font-semibold text-white/80 truncate max-w-[80%]">
                    {lang.nativeName && lang.nativeName !== lang.name
                      ? lang.nativeName
                      : langVisual.defaultSubtitle}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 8. EXPLOREZ PLUS DE CATÉGORIES */}
      {otherCategories.length > 0 && (
        <ExploreMoreCategoriesSection categories={otherCategories} />
      )}
    </div>
  );
}

function ExploreMoreCategoriesSection({ categories }: { categories: any[] }) {
  return (
    <section
      aria-labelledby="section-more-categories"
      className="space-y-4 pt-4 border-t border-[#1D1D1D]"
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          id="section-more-categories"
          className="text-lg sm:text-xl font-black tracking-tight text-white"
        >
          Explorez plus de catégories
        </h2>
        <Link
          href="/explore"
          className="text-xs font-bold text-[#FFBF00] hover:underline"
        >
          Tout explorer
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-3.5">
        {categories.map((cat, idx) => {
          const { gradient, Icon, defaultSubtitle } = pickCategoryVisual(cat.name || cat.slug, idx);
          const count = cat?._count?.podcasts || 0;
          return (
            <Link
              key={cat.slug}
              href={`/categories/${encodeURIComponent(cat.slug)}`}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br ${gradient} p-4 h-[98px] sm:h-[108px] border border-white/10 transition-all duration-200 hover:scale-[1.02] hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00]`}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -left-8 -top-8 h-20 w-20 rounded-full bg-white/15 blur-2xl"
              />
              <Icon
                aria-hidden="true"
                strokeWidth={1.75}
                className="pointer-events-none absolute -bottom-3 -right-3 h-20 w-20 -rotate-12 text-white/25 transition-all duration-300 group-hover:scale-110 group-hover:-rotate-6 group-hover:text-white/35"
              />
              <span className="relative z-10 text-base font-black tracking-tight text-white leading-tight line-clamp-2 drop-shadow-sm">
                {cat.name}
              </span>
              <span className="relative z-10 text-[11px] font-semibold text-white/80 truncate max-w-[78%]">
                {count > 0 ? `${count} émission${count > 1 ? "s" : ""}` : defaultSubtitle}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
