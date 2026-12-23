"use client";

import { normalizeLanguage, matchesLanguage, matchesCategory } from "@/lib/catalog-filters";
import { useAuthActions } from "@/hooks/useAuthActions";

import { useCallback, useEffect, useMemo, useState, Suspense, useRef } from "react";
import Link from "next/link";
import useSWR from "swr";
import { API_BASE_URL, fetchApi } from "@/lib/api";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { usePlayerStore } from "@/store/playerStore";
import { HeroBanner } from "@/components/home/HeroBanner";
import { QuickAccessShowsGrid } from "@/components/home/QuickAccessShowsGrid";
import { TopShowsCarousel } from "@/components/home/TopShowsCarousel";
import { ClipsHomeShelf } from "@/components/home/ClipsHomeShelf";
import { AppDownloadModal } from "@/components/modals/AppDownloadModal";
import { AddToPlaylistModal } from "@/components/modals/AddToPlaylistModal";
import { VisitorSuggestions } from "@/components/home/VisitorSuggestions";
import { TrendingEpisodes } from "@/components/home/TrendingEpisodes";
import { SmartRecommendationShelves } from "@/components/home/SmartRecommendationShelves";
import { LanguageTabsShelf, type LanguageTabGroup } from "@/components/home/LanguageTabsShelf";
import { createVisitSeed } from "@/lib/recommendations";
import { UnifiedEpisodeCard } from "@/components/public/UnifiedEpisodeCard";
import { isLocallyHidden, useVisitorPreferencesStore } from "@/store/visitorPreferencesStore";
import SuggestBanner from "@/components/ui/SuggestBanner";
import { TrackedCard } from "@/components/home/TrackedCard";
import { recordRecommendationInteraction } from "@/lib/playTracking";
import {
  formatPodcastSubtitle,
  decodeHtmlEntities,
  formatDisplayTitle,
  normalizeHomeCopy,
} from "@/lib/utils";
import { formatDuration } from "@/lib/playback";
import {
  Play,
  Pause,
  Clock,
  Mic,
  Briefcase,
  Users,
  Globe,
  Cpu,
  BookOpen,
  Music,
  Newspaper,
  Radio,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Check,
} from "lucide-react";
import { useLikesStore } from "@/store/likesStore";

function HomeSkeleton() {
  return (
    <div className="animate-pulse space-y-10 pb-28 bg-[#F8F9FA] dark:bg-[#0B0B0B] min-h-screen px-4 md:px-10 pt-5">
      <div className="h-[260px] lg:h-[288px] bg-white dark:bg-[#141414] rounded-2xl border border-[#1E1E1E] w-full" />
      <div className="flex gap-2.5 overflow-hidden">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-9 w-28 shrink-0 rounded-full bg-white dark:bg-[#161616]" />
        ))}
      </div>
      <div className="space-y-4">
        <div className="h-6 bg-[#F3F4F6] dark:bg-[#1C1C1C] rounded w-44" />
        <div className="flex gap-4 overflow-hidden">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="w-[180px] shrink-0 space-y-2.5">
              <div className="aspect-square rounded-2xl bg-white dark:bg-[#161616]" />
              <div className="h-3.5 bg-[#F3F4F6] dark:bg-[#1C1C1C] rounded w-3/4" />
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-[116px] bg-white dark:bg-[#141414] rounded-2xl border border-[#1E1E1E]" />
        ))}
      </div>
    </div>
  );
}

function ContinueListeningShelf({
  title = "Reprendre l'écoute",
  subtitle,
  items,
  handlePlay,
  currentEpisode,
  isPlaying,
}: {
  title?: string;
  subtitle?: string;
  items: any[];
  handlePlay: (ep: any, attribution?: any, startAt?: number) => void;
  currentEpisode: any;
  isPlaying: boolean;
}) {
  const shelfRef = useRef<HTMLDivElement | null>(null);

  if (!items || items.length === 0) return null;

  const scroll = (direction: "left" | "right") => {
    if (shelfRef.current) {
      const scrollAmount = Math.max(300, Math.floor(shelfRef.current.clientWidth * 0.75));
      shelfRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  return (
    <section aria-labelledby="continue-listening-heading" className="space-y-4">
      <div className="flex items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#222222] pb-3">
        <div>
          <Link
            href="/library?tab=history"
            className="group inline-flex items-center gap-2"
          >
            <Clock className="w-5 h-5 text-[#FFBF00] shrink-0" />
            <h2
              id="continue-listening-heading"
              className="text-xl md:text-2xl font-black text-[#0B0B0B] dark:text-white group-hover:text-[#E5A800] dark:group-hover:text-[#FFBF00] transition-colors tracking-tight"
            >
              {normalizeHomeCopy(formatDisplayTitle(title))}
            </h2>
            <ChevronRight className="w-4 h-4 text-[#757575] group-hover:text-[#FFBF00] group-hover:translate-x-0.5 transition-all" />
          </Link>
          {subtitle && (
            <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#8E8E8E] mt-0.5">
              {normalizeHomeCopy(formatDisplayTitle(subtitle))}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scroll("left")}
              aria-label="Faire défiler vers la gauche"
              className="w-9 h-9 rounded-full border border-[#E5E7EB] dark:border-[#242424] bg-white dark:bg-[#141414] hover:border-[#FFBF00]/50 hover:text-[#0B0B0B] dark:hover:text-white flex items-center justify-center text-[#6B7280] dark:text-[#9A9A9A] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scroll("right")}
              aria-label="Faire défiler vers la droite"
              className="w-9 h-9 rounded-full border border-[#E5E7EB] dark:border-[#242424] bg-white dark:bg-[#141414] hover:border-[#FFBF00]/50 hover:text-[#0B0B0B] dark:hover:text-white flex items-center justify-center text-[#6B7280] dark:text-[#9A9A9A] transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <Link
            href="/library?tab=history"
            className="text-xs font-bold text-[#E5A800] dark:text-[#FFBF00] hover:underline shrink-0 px-2 py-1"
          >
            Voir tout
          </Link>
        </div>
      </div>

      <div
        ref={shelfRef}
        className="flex gap-3.5 overflow-x-auto scrollbar-hide pb-2 snap-x scroll-smooth"
      >
        {items.map((item: any) => {
          const ep = item.episode || item;
          if (!ep?.id) return null;
          const pos = ep.positionSeconds || item.positionSeconds || 0;
          const duration =
            typeof ep.durationSeconds === "number" && ep.durationSeconds > 0
              ? ep.durationSeconds
              : typeof item.durationSeconds === "number" && item.durationSeconds > 0
              ? item.durationSeconds
              : 0;
          const progressPercent = duration > 0 ? Math.min(100, Math.max(0, (pos / duration) * 100)) : 0;
          const remainingSec = duration > 0 ? Math.max(0, duration - pos) : 0;
          const restLabel =
            duration > 0
              ? remainingSec > 0
                ? `Il reste ${formatDuration(remainingSec)}`
                : "Terminé"
              : "En cours";

          const isCurrentPlaying = currentEpisode?.id === ep.id && isPlaying;
          const podcastSlug = ep.podcast?.slug;
          const episodeHref =
            podcastSlug && ep.slug
              ? `/podcasts/${encodeURIComponent(podcastSlug)}/episodes/${encodeURIComponent(ep.slug)}`
              : podcastSlug
              ? `/podcasts/${encodeURIComponent(podcastSlug)}`
              : "#";

          return (
            <article
              key={ep.id}
              className="snap-start shrink-0 w-[290px] sm:w-[328px] bg-white dark:bg-[#121212] hover:bg-[#F9FAFB] dark:hover:bg-[#171717] rounded-2xl p-3.5 border border-[#E5E7EB] dark:border-[#222222] hover:border-[#D1D5DB] dark:hover:border-[#323232] transition-colors group"
            >
              <div className="flex items-center gap-3 mb-3">
                <button
                  type="button"
                  onClick={() => handlePlay(ep, item.attribution, pos)}
                  aria-label={`${isCurrentPlaying ? "Mettre en pause" : "Reprendre"} ${formatDisplayTitle(ep.title)}`}
                  className="w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-[#F3F4F6] dark:bg-[#161616] border border-black/5 dark:border-white/10 relative focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      ep.effectiveCover ||
                      ep.cover ||
                      ep.podcast?.cover ||
                      "https://images.unsplash.com/photo-1611162617474-5b21e879e113?q=80&w=200&auto=format&fit=crop"
                    }
                    alt=""
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute inset-0 bg-black/45 flex items-center justify-center">
                    <span className="w-8 h-8 rounded-full bg-[#FFBF00] text-[#0B0B0B] flex items-center justify-center">
                      {isCurrentPlaying ? (
                        <Pause className="w-4 h-4 fill-current stroke-none" />
                      ) : (
                        <Play className="w-4 h-4 fill-current stroke-none ml-0.5" />
                      )}
                    </span>
                  </span>
                </button>

                <div className="flex-1 min-w-0">
                  {podcastSlug ? (
                    <Link
                      href={`/podcasts/${encodeURIComponent(podcastSlug)}`}
                      className="text-[11px] font-bold text-[#E5A800] dark:text-[#FFBF00] hover:underline truncate block"
                    >
                      {decodeHtmlEntities(ep.podcast?.name || ep.podcast?.title || "Émission")}
                    </Link>
                  ) : (
                    <p className="text-[11px] font-bold text-[#E5A800] dark:text-[#FFBF00] truncate">
                      {decodeHtmlEntities(ep.podcast?.name || ep.podcast?.title || "Émission")}
                    </p>
                  )}
                  <h3 className="text-sm font-bold text-[#0B0B0B] dark:text-white line-clamp-1 leading-snug mt-0.5">
                    <Link
                      href={episodeHref}
                      className="hover:text-[#E5A800] dark:hover:text-[#FFBF00] transition-colors"
                    >
                      {formatDisplayTitle(ep.title)}
                    </Link>
                  </h3>
                  <p className="text-xs text-[#6B7280] dark:text-[#8E8E8E] mt-0.5 tabular-nums">
                    {restLabel}
                  </p>
                </div>
              </div>

              <div className="w-full bg-[#E5E7EB] dark:bg-[#242424] h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-[#FFBF00] h-full rounded-full transition-all"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function PodcastShelfRow({ sec }: { sec: any }) {
  const shelfRef = useRef<HTMLDivElement | null>(null);

  const scroll = (direction: "left" | "right") => {
    if (shelfRef.current) {
      const scrollAmount = Math.max(300, Math.floor(shelfRef.current.clientWidth * 0.75));
      shelfRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  const destinationUrl =
    sec.discoveryContext?.targetUrl?.startsWith("/discovery")
      ? sec.discoveryContext.targetUrl
      : `/discovery/sections/${sec.slug || sec.id}`;

  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#222222] pb-3">
        <div>
          <Link
            href={destinationUrl}
            className="group inline-flex items-center gap-1.5"
          >
            <h2 className="text-xl md:text-2xl font-black text-[#0B0B0B] dark:text-white group-hover:text-[#E5A800] dark:group-hover:text-[#FFBF00] transition-colors tracking-tight">
              {normalizeHomeCopy(formatDisplayTitle(sec.title))}
            </h2>
            <ChevronRight className="w-5 h-5 text-[#757575] group-hover:text-[#FFBF00] group-hover:translate-x-0.5 transition-all" />
          </Link>
          {sec.subtitle && (
            <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#8E8E8E] mt-0.5 max-w-2xl">
              {normalizeHomeCopy(formatDisplayTitle(sec.subtitle))}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scroll("left")}
              aria-label="Faire défiler vers la gauche"
              className="w-9 h-9 rounded-full border border-[#E5E7EB] dark:border-[#242424] bg-white dark:bg-[#141414] hover:border-[#FFBF00]/50 hover:text-[#0B0B0B] dark:hover:text-white flex items-center justify-center text-[#6B7280] dark:text-[#9A9A9A] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scroll("right")}
              aria-label="Faire défiler vers la droite"
              className="w-9 h-9 rounded-full border border-[#E5E7EB] dark:border-[#242424] bg-white dark:bg-[#141414] hover:border-[#FFBF00]/50 hover:text-[#0B0B0B] dark:hover:text-white flex items-center justify-center text-[#6B7280] dark:text-[#9A9A9A] transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <Link
            href={destinationUrl}
            className="text-xs font-bold text-[#E5A800] dark:text-[#FFBF00] hover:underline shrink-0 px-2 py-1"
          >
            Voir tout
          </Link>
        </div>
      </div>

      <div
        ref={shelfRef}
        className="flex gap-4 overflow-x-auto scrollbar-hide pb-2 snap-x scroll-smooth"
      >
        {sec.items.map((item: any) => {
          const pod = item.podcast || item.collection || item;
          const isCollection = !!item.collection;
          const targetUrl = isCollection
            ? `/discovery/sections/${pod.slug || pod.id}`
            : `/podcasts/${pod.slug || pod.id}`;
          const epCount =
            pod._count?.episodes ??
            pod.episodesCount ??
            pod.episodes?.length ??
            (isCollection ? pod._count?.items ?? 0 : 0);
          const podTitle = decodeHtmlEntities(pod.title || pod.name || "Émission");
          return (
            <TrackedCard
              key={item.id || pod.id}
              batchId={item.attribution?.batchId}
              sectionId={sec.id}
              sectionSlug={sec.slug}
              targetType={isCollection ? ("COLLECTION" as any) : "PODCAST"}
              targetId={pod.id}
              position={item.position ?? 0}
              reason={item.reason}
              className="snap-start shrink-0 w-[168px] sm:w-[196px] bg-white dark:bg-[#121212] hover:bg-[#FFFBEB] dark:hover:bg-[#171717] rounded-2xl p-3 border border-[#E5E7EB] dark:border-[#222222] hover:border-[#FFBF00] dark:hover:border-[#323232] transition-colors group"
            >
              <Link
                href={targetUrl}
                className="block"
                onClick={() => {
                  if (!isCollection) useVisitorPreferencesStore.getState().remember(pod, "PODCAST");
                }}
              >
                <div className="w-full aspect-square rounded-xl overflow-hidden bg-[#F3F4F6] dark:bg-[#161616] border border-black/5 dark:border-white/10 relative mb-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      pod.cover ||
                      pod.imageUrl ||
                      "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?q=80&w=300&auto=format&fit=crop"
                    }
                    alt={podTitle}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-black/5 dark:ring-white/10"
                  />
                </div>
                <h3 className="text-sm font-bold text-[#0B0B0B] dark:text-white group-hover:text-[#E5A800] dark:group-hover:text-[#FFBF00] transition-colors truncate">
                  {podTitle}
                </h3>
                {formatPodcastSubtitle(pod) && (
                  <p className="text-xs text-[#6B7280] dark:text-[#8E8E8E] truncate mt-0.5">
                    {formatPodcastSubtitle(pod)}
                  </p>
                )}
                <div className="flex items-center gap-1.5 mt-1.5 text-[11px] font-medium text-[#757575]">
                  <span>{epCount} épisode{epCount > 1 ? "s" : ""}</span>
                  {pod.language && (
                    <>
                      <span>•</span>
                      <span className="uppercase">{pod.language}</span>
                    </>
                  )}
                </div>
              </Link>
            </TrackedCard>
          );
        })}
      </div>
    </section>
  );
}

function HomeContent() {
  const router = useRouter();
  const preferences = useVisitorPreferencesStore();
  useEffect(() => {
    preferences.hydrate();
  }, [preferences.hydrate]);

  const searchParams = useSearchParams();
  const langFilter = normalizeLanguage(searchParams.get("lang"));
  const { user, isAuthenticated } = useAuthStore();
  const { playEpisode, currentEpisode, isPlaying, addToQueue, togglePlay } = usePlayerStore();
  const { isLiked, toggleLike, loadLikes, isLoaded: likesLoaded } = useLikesStore();
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [playlistEpisodeId, setPlaylistEpisodeId] = useState<string | null>(null);
  const [forYouIds, setForYouIds] = useState<string[]>([]);
  const [trendingIds, setTrendingIds] = useState<string[]>([]);
  const [visitSeed] = useState<string>(() => createVisitSeed());

  useEffect(() => {
    if (isAuthenticated && !likesLoaded) {
      loadLikes();
    }
  }, [isAuthenticated, likesLoaded, loadLikes]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2800);
  }, []);

  const handleToggleLike = useCallback(
    async (episodeId: string) => {
      if (!isAuthenticated) {
        promptAuth("like", [episodeId], "aimer cet épisode");
        return;
      }
      try {
        const nowLiked = await toggleLike(episodeId);
        showToast(nowLiked ? "Épisode ajouté à tes favoris" : "Épisode retiré de tes favoris");
      } catch {
        showToast("Erreur lors de la mise à jour des favoris");
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isAuthenticated, toggleLike, showToast]
  );

  const promptAuth = useAuthActions(
    "home",
    {
      like: (id: string) => (isLiked(id) ? undefined : handleToggleLike(id)),
      save: (id: string) => setPlaylistEpisodeId(id),
    },
    !useAuthStore((s) => s.isLoading) && (!isAuthenticated || likesLoaded)
  );

  const handleSaveEpisode = useCallback(
    (episodeId: string) => {
      if (!isAuthenticated) {
        promptAuth("save", [episodeId], "sauvegarder cet épisode");
        return;
      }
      setPlaylistEpisodeId(episodeId);
    },
    [isAuthenticated, promptAuth]
  );

  const handleAddToQueue = useCallback(
    (ep: any) => {
      if (!Array.isArray(ep.mediaSources) || ep.mediaSources.length === 0) {
        if (ep.podcast?.slug && ep.slug) {
          router.push(`/podcasts/${encodeURIComponent(ep.podcast.slug)}/episodes/${encodeURIComponent(ep.slug)}`);
        }
        return;
      }
      addToQueue(ep);
      showToast("Épisode ajouté à la file d'attente");
    },
    [addToQueue, router, showToast]
  );

  const handlePlay = useCallback(
    (ep: any, attribution?: any, startAt?: number) => {
      if (currentEpisode?.id === ep.id) {
        togglePlay();
      } else {
        // Recommendation cards deliberately omit media URLs. Open the existing
        // episode page, which resolves playback and premium access normally.
        if (!Array.isArray(ep.mediaSources)) {
          router.push(`/podcasts/${encodeURIComponent(ep.podcast.slug)}/episodes/${encodeURIComponent(ep.slug)}`);
          return;
        }
        const episodeWithAttribution = attribution ? { ...ep, attribution } : ep;
        playEpisode(episodeWithAttribution, undefined, startAt || 0);
        if (attribution?.batchId) {
          recordRecommendationInteraction(
            attribution.batchId,
            attribution.sectionId || "section",
            attribution.sectionSlug || "unknown",
            "EPISODE",
            ep.id,
            "PLAY_START"
          );
        }
      }
    },
    [currentEpisode?.id, playEpisode, router, togglePlay]
  );

  const [isAppModalOpen, setIsAppModalOpen] = useState(false);
  const selectedCategory = searchParams.get("category") || "all";
  const setSelectedCategory = (category: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (category === "all") params.delete("category");
    else params.set("category", category);
    router.replace(`/${params.size ? `?${params}` : ""}`, { scroll: false });
  };

  // Infinite scroll feed state
  const [feedItems, setFeedItems] = useState<any[]>([]);
  const [feedCursor, setFeedCursor] = useState<string | null>(null);
  const [feedHasMore, setFeedHasMore] = useState<boolean>(true);
  const [isLoadingFeed, setIsLoadingFeed] = useState<boolean>(false);
  const [feedError, setFeedError] = useState<string | null>(null);
  const observerRef = useRef<HTMLDivElement | null>(null);

  const fetcher = (url: string) => fetchApi(url).then((json) => json.data);
  const { data: historyData } = useSWR(user ? "/me/continue-listening" : null, fetcher);
  const homeLangQuery =
    langFilter !== "ALL"
      ? `&lang=${encodeURIComponent(langFilter)}&language=${encodeURIComponent(langFilter)}`
      : "";
  const { data: homeData, isLoading, mutate: mutateHome } = useSWR(
    [`${API_BASE_URL}/home?country=all&category=${selectedCategory}${homeLangQuery}`, user?.id || "anon"],
    () => fetcher(`/home?country=all&category=${selectedCategory}${homeLangQuery}`)
  );
  const { data: langPodcastsData, isLoading: isLoadingLangPodcasts } = useSWR(
    langFilter !== "ALL"
      ? `/podcasts?limit=24&language=${encodeURIComponent(langFilter)}${selectedCategory !== "all" ? `&category=${encodeURIComponent(selectedCategory)}` : ""}`
      : null,
    fetcher
  );
  const { data: langEpisodesData, isLoading: isLoadingLangEpisodes } = useSWR(
    langFilter !== "ALL"
      ? `/episodes/catalog?limit=24&lang=${encodeURIComponent(langFilter)}${selectedCategory !== "all" ? `&category=${encodeURIComponent(selectedCategory)}` : ""}`
      : null,
    fetcher
  );
  const { data: catData } = useSWR(`${API_BASE_URL}/categories`, fetcher);

  const resetLanguageFilter = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("lang");
    try {
      localStorage.removeItem("bko-catalog-lang");
    } catch {
      // Ignorer
    }
    const qs = params.toString();
    router.push(qs ? `/?${qs}` : "/", { scroll: false });
  };

  useEffect(() => {
    if (homeData?.feed) {
      setFeedItems(homeData.feed.items || []);
      setFeedCursor(homeData.feed.nextCursor || null);
      setFeedHasMore(homeData.feed.hasMore ?? false);
    }
  }, [homeData]);

  const loadMoreFeed = async () => {
    if (isLoadingFeed || !feedHasMore || !feedCursor) return;
    setIsLoadingFeed(true);
    setFeedError(null);
    try {
      const res = await fetcher(
        `/home/feed?country=all&category=${selectedCategory}${homeLangQuery}&cursor=${feedCursor}&limit=12`
      );
      if (res?.items) {
        setFeedItems((prev) => {
          const seen = new Set(prev.map((it: any) => it.episode?.id || it.id));
          const newOnes = res.items.filter((it: any) => !seen.has(it.episode?.id || it.id));
          return [...prev, ...newOnes];
        });
        setFeedCursor(res.nextCursor || null);
        setFeedHasMore(res.hasMore ?? false);
      }
    } catch {
      setFeedError("Impossible de charger la suite du catalogue");
    } finally {
      setIsLoadingFeed(false);
    }
  };

  useEffect(() => {
    if (!observerRef.current || !feedHasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !isLoadingFeed && feedHasMore && feedCursor) {
          loadMoreFeed();
        }
      },
      { rootMargin: "350px" }
    );
    observer.observe(observerRef.current);
    return () => observer.disconnect();
  }, [observerRef.current, isLoadingFeed, feedHasMore, feedCursor, selectedCategory]);

  const handleFeedback = useCallback(
    async (
      targetType: "EPISODE" | "PODCAST",
      targetId: string,
      action: "NOT_INTERESTED" | "HIDE_PODCAST"
    ) => {
      preferences.hide(targetType, targetId);
      showToast(action === "HIDE_PODCAST" ? "Émission masquée" : "Compris, moins de contenus comme ça");
      if (!isAuthenticated) return;
      try {
        await fetchApi("/recommendations/feedback", {
          method: "POST",
          body: JSON.stringify({ targetType, targetId, action }),
        });
        mutateHome();
      } catch (_) {}
    },
    [isAuthenticated, mutateHome, preferences, showToast]
  );

  const handleForYouIds = useCallback((ids: string[]) => setForYouIds(ids), []);
  const handleTrendingIds = useCallback((ids: string[]) => setTrendingIds(ids), []);

  const topEpisodeIds = useMemo(() => new Set([...forYouIds, ...trendingIds]), [forYouIds, trendingIds]);

  if (isLoading || !homeData) return <HomeSkeleton />;

  const visibleEpisode = (ep: any) =>
    !isLocallyHidden(ep, "EPISODE", preferences) &&
    matchesLanguage(ep, langFilter) &&
    matchesCategory(ep, selectedCategory);
  const visiblePodcast = (pod: any) =>
    !isLocallyHidden(pod, "PODCAST", preferences) &&
    matchesLanguage(pod, langFilter) &&
    matchesCategory(pod, selectedCategory);

  const data = {
    ...homeData,
    heroEpisode:
      homeData.heroEpisode && visibleEpisode(homeData.heroEpisode) ? homeData.heroEpisode : null,
    heroSlides: homeData.heroSlides?.filter(
      (slide: any) => slide.episode && visibleEpisode(slide.episode)
    ),
    latestEpisodes: homeData.latestEpisodes?.filter(visibleEpisode),
    trending: homeData.trending?.filter(visiblePodcast),
    categoryShelves: homeData.categoryShelves?.map((shelf: any) => ({
      ...shelf,
      podcasts: shelf.podcasts.filter(visiblePodcast),
    })),
    sections: homeData.sections?.map((section: any) => ({
      ...section,
      items: section.items?.filter((item: any) =>
        item.episode
          ? visibleEpisode(item.episode)
          : item.podcast
          ? visiblePodcast(item.podcast)
          : section.type === "EPISODE_ROW"
          ? visibleEpisode(item)
          : visiblePodcast(item)
      ),
    })),
  };

  const langCatalogPodcasts: any[] =
    langFilter === "ALL"
      ? []
      : Array.isArray(langPodcastsData)
      ? langPodcastsData
      : Array.isArray(langPodcastsData?.items)
      ? langPodcastsData.items
      : [];

  const langCatalogEpisodes: any[] =
    langFilter === "ALL"
      ? []
      : Array.isArray(langEpisodesData)
      ? langEpisodesData
      : Array.isArray(langEpisodesData?.items)
      ? langEpisodesData.items
      : [];

  const suggestionEpisodes = [
    ...(data.latestEpisodes || []),
    ...langCatalogEpisodes.filter(visibleEpisode),
    ...feedItems.filter((item: any) => visibleEpisode(item.episode || item)),
    ...(data.sections || [])
      .filter((section: any) => section.type === "EPISODE_ROW")
      .flatMap((section: any) => section.items || []),
  ].filter((item: any) => {
    const episode = item.episode || item;
    return matchesLanguage(episode, langFilter);
  });

  const { heroEpisode, trending } = data;
  const latestEpisodes = Array.from(
    new Map(
      [...(data.latestEpisodes || []), ...langCatalogEpisodes]
        .filter((ep: any) => ep?.id && visibleEpisode(ep))
        .map((ep: any) => [ep.id, ep])
    ).values()
  );
  const categoriesList = catData || [];

  const heroSlides =
    data.heroSlides && data.heroSlides.length > 0
      ? data.heroSlides
      : [heroEpisode, ...(latestEpisodes || [])]
          .filter(Boolean)
          .map((episode: any) => ({
            kind: "new",
            label: "Nouveauté",
            episode,
          }));

  // Reprendre l'écoute : priorité absolue s'il existe des écoutes en cours
  const continueSection = (data.sections || []).find(
    (sec: any) => sec.slug === "continue-listening" && sec.items?.length > 0
  );
  const resumeItems = (
    continueSection?.items?.length > 0
      ? continueSection.items
      : user && historyData?.length > 0
      ? historyData.map((h: any) => ({
          ...h.episode,
          positionSeconds: h.positionSeconds,
          completed: h.completed,
        }))
      : []
  ).filter((item: any) => visibleEpisode(item.episode || item));

  // Top Émissions numéroté : trending podcasts ou fallback sur les étagères/sections podcasts + catalogue filtré par langue
  const topShowsList = Array.from(
    new Map(
      [
        ...(trending || []),
        ...langCatalogPodcasts,
        ...(data.sections || [])
          .filter((sec: any) => sec.type === "PODCAST_ROW")
          .flatMap((sec: any) => (sec.items || []).map((it: any) => it.podcast || it)),
        ...(data.categoryShelves || []).flatMap((shelf: any) => shelf.podcasts || []),
      ]
        .filter((pod: any) => pod && (pod.id || pod.slug) && visiblePodcast(pod))
        .map((pod: any) => [String(pod.id || pod.slug), pod])
    ).values()
  );

  // Émissions récentes (depuis Reprendre l'écoute) pour les cartes raccourcis façon Spotify
  const recentShows = resumeItems
    .map((item: any) => item?.episode?.podcast || item?.podcast)
    .filter((pod: any) => pod && (pod.id || pod.slug) && visiblePodcast(pod));

  const rawDynamicSections = (data.sections || []).filter(
    (sec: any) =>
      sec.slug !== "for-you" &&
      sec.slug !== "continue-listening" &&
      sec.items &&
      sec.items.length > 0
  );

  // Détection et regroupement des sections par langue dans un seul bloc à onglets
  const LANGUAGE_RULES: Array<{ code: string; label: string; order: number; patterns: RegExp[] }> = [
    { code: "bm", label: "Bamanankan", order: 1, patterns: [/\bbamanankan\b/i, /\bbambara\b/i, /(^|[-_])(bm|bam)([-_]|$)/i] },
    { code: "fr", label: "Français", order: 2, patterns: [/\bfran[çc]ais\b/i, /(^|[-_])fr([-_]|$)/i] },
    { code: "ff", label: "Peul", order: 3, patterns: [/\bpeul\b/i, /\bfulfulde\b/i, /\bpulaar\b/i, /(^|[-_])(ff|pl|ful)([-_]|$)/i] },
    { code: "snk", label: "Soninké", order: 4, patterns: [/\bsonink[ée]\b/i, /(^|[-_])snk([-_]|$)/i] },
    { code: "en", label: "English", order: 5, patterns: [/\benglish\b/i, /\banglais\b/i, /(^|[-_])en([-_]|$)/i] },
    { code: "ses", label: "Songhaï", order: 6, patterns: [/\bsongha[ïi]\b/i, /(^|[-_])ses([-_]|$)/i] },
    { code: "tmh", label: "Tamasheq", order: 7, patterns: [/\btamasheq\b/i, /(^|[-_])tmh([-_]|$)/i] },
    { code: "ar", label: "Arabe", order: 8, patterns: [/\barabe\b/i, /\barabic\b/i, /(^|[-_])ar([-_]|$)/i] },
  ];

  const detectLanguageSection = (sec: any): { code: string; label: string; order: number } | null => {
    const slug = String(sec.slug || "").toLowerCase();
    const title = decodeHtmlEntities(String(sec.title || "")).trim();
    const looksLikeLangSection =
      slug.includes("lang") ||
      /^s[ée]lection\s+en\s+/i.test(title) ||
      /^(bamanankan|bambara|peul|fulfulde|english|anglais|sonink[ée]|fran[çc]ais|songha[ïi]|tamasheq|arabe)$/i.test(title) ||
      /^en\s+(bamanankan|bambara|peul|fulfulde|english|anglais|sonink[ée]|fran[çc]ais|songha[ïi]|tamasheq|arabe)$/i.test(title);

    if (!looksLikeLangSection) return null;

    for (const rule of LANGUAGE_RULES) {
      if (rule.patterns.some((rx) => rx.test(title) || rx.test(slug))) {
        return { code: rule.code, label: rule.label, order: rule.order };
      }
    }
    return null;
  };

  const languageGroupMap = new Map<string, LanguageTabGroup & { order: number }>();
  const nonLanguageSections: any[] = [];

  for (const sec of rawDynamicSections) {
    const langMatch = detectLanguageSection(sec);
    if (langMatch) {
      const existing = languageGroupMap.get(langMatch.code);
      const secType: "EPISODE_ROW" | "PODCAST_ROW" =
        sec.type === "PODCAST_ROW" || sec.type === "COLLECTION_ROW" ? "PODCAST_ROW" : "EPISODE_ROW";
      const seeAllHref =
        sec.discoveryContext?.targetUrl?.startsWith("/discovery")
          ? sec.discoveryContext.targetUrl
          : `/explore?lang=${encodeURIComponent(langMatch.code)}`;

      if (!existing) {
        languageGroupMap.set(langMatch.code, {
          code: langMatch.code,
          label: langMatch.label,
          order: langMatch.order,
          sectionId: sec.id,
          sectionSlug: sec.slug || `lang-${langMatch.code}`,
          type: secType,
          seeAllHref,
          items: [...(sec.items || [])],
        });
      } else if (existing.type === secType) {
        existing.items.push(...(sec.items || []));
      }
    } else {
      nonLanguageSections.push(sec);
    }
  }

  const languageGroups: LanguageTabGroup[] = Array.from(languageGroupMap.values())
    .sort((a, b) => a.order - b.order)
    .map(({ order: _order, ...group }) => group);

  // Déduplication entre rangées d'émissions (>50% d'émissions identiques -> on n'en garde qu'une)
  const getShowIds = (sec: any): Set<string> =>
    new Set(
      (sec.items || [])
        .map((it: any) => {
          const pod = it?.podcast || it?.collection || it;
          return pod?.id || pod?.slug ? String(pod.id || pod.slug) : "";
        })
        .filter(Boolean)
    );

  const retainedShowSets: Set<string>[] = [];
  const dedupedNonLangSections: any[] = [];

  for (const sec of nonLanguageSections) {
    if (sec.type === "PODCAST_ROW" || sec.type === "COLLECTION_ROW") {
      const currentIds = getShowIds(sec);
      if (currentIds.size === 0) continue;

      const isDuplicateShowRow = retainedShowSets.some((prevSet) => {
        let overlap = 0;
        currentIds.forEach((id) => {
          if (prevSet.has(id)) overlap += 1;
        });
        const ratio = overlap / Math.min(currentIds.size, prevSet.size);
        return ratio > 0.5;
      });

      if (isDuplicateShowRow) continue;
      retainedShowSets.push(currentIds);
      dedupedNonLangSections.push(sec);
    } else {
      dedupedNonLangSections.push(sec);
    }
  }

  // Plafonner à 2 sections éditoriales fortes max (ex. "Du nouveau dans tes émissions" + "Nouvelles émissions")
  // pour garder une page d'accueil aérée (~8-10 sections au total).
  const isFollowedNewSection = (sec: any) => {
    const key = `${sec.slug || ""} ${sec.title || ""}`.toLowerCase();
    return (
      key.includes("du nouveau") ||
      key.includes("following") ||
      key.includes("followed") ||
      key.includes("abonn") ||
      key.includes("suiv")
    );
  };

  const isNewShowsSection = (sec: any) => {
    const key = `${sec.slug || ""} ${sec.title || ""}`.toLowerCase();
    return (
      (sec.type === "PODCAST_ROW" || sec.type === "COLLECTION_ROW") &&
      (key.includes("nouvelles") || key.includes("new") || key.includes("voix"))
    );
  };

  const prioritizedSections: any[] = [];
  const seenSectionIds = new Set<string>();
  const pushSection = (sec: any | undefined) => {
    if (!sec || seenSectionIds.has(sec.id)) return;
    seenSectionIds.add(sec.id);
    prioritizedSections.push(sec);
  };

  pushSection(dedupedNonLangSections.find(isFollowedNewSection));
  pushSection(dedupedNonLangSections.find(isNewShowsSection));
  for (const sec of dedupedNonLangSections) {
    if (prioritizedSections.length >= 2) break;
    pushSection(sec);
  }

  const dynamicSections = prioritizedSections.slice(0, 2);

  // Déduplication du flux continu par rapport aux blocs supérieurs Pour toi & Tendances
  const dedupedFeedItems = Array.from(
    new Map(
      [
        ...feedItems,
        ...langCatalogEpisodes.map((ep: any) => ({ episode: ep })),
      ]
        .filter((item: any) => {
          const ep = item.episode || item;
          if (!ep?.id || !visibleEpisode(ep)) return false;
          return !topEpisodeIds.has(ep.id);
        })
        .map((item: any) => {
          const ep = item.episode || item;
          return [ep.id, item];
        })
    ).values()
  );

  const activeLangLabel =
    langFilter === "fr"
      ? "Français"
      : langFilter === "bm"
      ? "Bamanankan"
      : langFilter === "en"
      ? "English"
      : langFilter === "ff" || langFilter === "pl"
      ? "Peul"
      : langFilter === "snk"
      ? "Soninké"
      : langFilter.toUpperCase();
  const isLangCatalogLoading = langFilter !== "ALL" && (isLoadingLangPodcasts || isLoadingLangEpisodes);
  const hasAnyLangResults =
    topShowsList.length > 0 || latestEpisodes.length > 0 || dedupedFeedItems.length > 0 || dynamicSections.length > 0;

  const getCategoryIcon = (name: string) => {
    const n = name.toLowerCase();
    if (n.includes("business")) return <Briefcase className="w-3.5 h-3.5" />;
    if (n.includes("culture") || n.includes("société")) return <Users className="w-3.5 h-3.5" />;
    if (n.includes("diaspora")) return <Globe className="w-3.5 h-3.5" />;
    if (n.includes("tech") || n.includes("innov")) return <Cpu className="w-3.5 h-3.5" />;
    if (n.includes("tradition") || n.includes("histoire")) return <BookOpen className="w-3.5 h-3.5" />;
    if (n.includes("musique")) return <Music className="w-3.5 h-3.5" />;
    if (n.includes("actualité")) return <Newspaper className="w-3.5 h-3.5" />;
    return <Radio className="w-3.5 h-3.5" />;
  };

  return (
    <div className="pb-28 bg-[#F8F9FA] dark:bg-[#0B0B0B] min-h-screen text-[#6B7280] dark:text-[#B8B8B8] font-sans overflow-x-hidden">
      {/* 1. Bandeau éditorial compact */}
      <HeroBanner
        slides={heroSlides}
        onPlay={handlePlay}
        currentId={currentEpisode?.id}
        isPlaying={isPlaying}
      />

      <div className="px-4 md:px-10 space-y-12 pt-8">
        {/* Bandeau de filtre langue actif */}
        {langFilter !== "ALL" && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FFBF00]/30 bg-[#17140A] px-4 py-3 text-xs">
            <div className="flex items-center gap-2.5 text-white">
              <Globe className="w-4 h-4 text-[#FFBF00] shrink-0" />
              <span>
                Langue sélectionnée : <strong className="text-[#FFBF00]">{activeLangLabel}</strong>
                {!isLangCatalogLoading && (
                  <span className="text-[#6B7280] dark:text-[#A0A0A0] ml-2">
                    ({topShowsList.length} émission{topShowsList.length > 1 ? "s" : ""} · {latestEpisodes.length} épisode{latestEpisodes.length > 1 ? "s" : ""})
                  </span>
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={resetLanguageFilter}
              className="px-3 py-1 rounded-full bg-[#242014] hover:bg-[#FFBF00] text-[#FFBF00] hover:text-[#0B0B0B] font-bold transition-colors"
            >
              Afficher toutes les langues
            </button>
          </div>
        )}

        {langFilter !== "ALL" && !isLangCatalogLoading && !hasAnyLangResults && (
          <div className="py-12 px-6 rounded-2xl bg-white dark:bg-[#121212] border border-[#E5E7EB] dark:border-[#222222] text-center space-y-3">
            <Globe className="w-8 h-8 text-[#666666] mx-auto" />
            <h3 className="text-base font-bold text-white">
              Aucun contenu trouvé en {activeLangLabel}
            </h3>
            <p className="text-sm text-[#6B7280] dark:text-[#8E8E8E] max-w-md mx-auto">
              Aucune émission ou épisode publié ne correspond encore à cette langue.
            </p>
            <button
              type="button"
              onClick={resetLanguageFilter}
              className="px-5 py-2.5 bg-[#FFBF00] text-[#0B0B0B] font-extrabold text-xs rounded-full hover:bg-[#E5AB00] transition-colors"
            >
              Voir tout le catalogue
            </button>
          </div>
        )}

        {/* 1b. Grille de raccourcis 1 clic vers les 6 émissions récentes/populaires */}
        <QuickAccessShowsGrid recentShows={recentShows} popularShows={topShowsList} />

        {/* 2. Priorité absolue : Reprendre l'écoute si des écoutes sont en cours */}
        {resumeItems.length > 0 && (
          <ContinueListeningShelf
            title={continueSection?.title || "Reprendre l'écoute"}
            subtitle={continueSection?.subtitle || "Reprends exactement là où tu t'es arrêté"}
            items={resumeItems}
            handlePlay={handlePlay}
            currentEpisode={currentEpisode}
            isPlaying={isPlaying}
          />
        )}

        {/* 3. Rangée unique et épurée de thèmes */}
        <section aria-label="Thématiques" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#8E8E8E]">
              Thèmes
            </h2>
            {selectedCategory !== "all" && (
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className="text-xs font-semibold text-[#FFBF00] hover:underline"
              >
                Tout afficher
              </button>
            )}
          </div>
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              aria-pressed={selectedCategory === "all"}
              className={`shrink-0 min-h-[38px] px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors ${
                selectedCategory === "all"
                  ? "bg-[#FFBF00] text-[#0B0B0B]"
                  : "bg-white dark:bg-[#141414] hover:bg-[#F3F4F6] dark:hover:bg-[#1C1C1C] text-[#374151] dark:text-[#C8C8C8] hover:text-[#0B0B0B] dark:hover:text-white border border-[#E5E7EB] dark:border-[#242424]"
              }`}
            >
              <span>Tout</span>
            </button>
            {categoriesList.map((cat: any) => {
              const catKey = cat.slug || cat.id || cat.name;
              const isActive = selectedCategory === catKey || selectedCategory === cat.slug;
              return (
                <button
                  type="button"
                  key={cat.id || cat.name}
                  aria-pressed={isActive}
                  onClick={() => {
                    setSelectedCategory(isActive ? "all" : cat.slug || cat.id);
                    if (!isActive) preferences.remember({ category: cat }, "PODCAST");
                  }}
                  className={`shrink-0 min-h-[38px] px-4 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    isActive
                      ? "bg-[#FFBF00] text-[#0B0B0B] font-bold"
                      : "bg-white dark:bg-[#141414] hover:bg-[#F3F4F6] dark:hover:bg-[#1C1C1C] text-[#374151] dark:text-[#C8C8C8] hover:text-[#0B0B0B] dark:hover:text-white border border-[#E5E7EB] dark:border-[#242424]"
                  }`}
                >
                  {getCategoryIcon(cat.name)}
                  <span>{decodeHtmlEntities(cat.name)}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. Carrousel Top Émissions numéroté (1, 2, 3…) */}
        <TopShowsCarousel shows={topShowsList} />

        {/* 4b. Rangée Clips (vidéos courtes 9:16) */}
        <ClipsHomeShelf />

        {/* 5. Sélection Pour toi (cartes uniformisées + personnalisation discrète) */}
        <VisitorSuggestions
          categories={catData || []}
          episodes={suggestionEpisodes}
          onPlay={handlePlay}
          currentId={currentEpisode?.id}
          isPlaying={isPlaying}
          language={langFilter}
          visitSeed={visitSeed}
          isLiked={isLiked}
          onToggleLike={handleToggleLike}
          onSave={handleSaveEpisode}
          onAddToQueue={handleAddToQueue}
          onShareFeedback={showToast}
          onFeedback={handleFeedback}
          onDisplayedIdsChange={handleForYouIds}
        />

        {/* 6. Tendances / À découvrir sans doublons avec Pour toi */}
        <TrendingEpisodes
          fallback={suggestionEpisodes}
          language={langFilter}
          excludeIds={forYouIds}
          onPlay={handlePlay}
          currentId={currentEpisode?.id}
          isPlaying={isPlaying}
          isLiked={isLiked}
          onToggleLike={handleToggleLike}
          onSave={handleSaveEpisode}
          onAddToQueue={handleAddToQueue}
          onShareFeedback={showToast}
          onFeedback={handleFeedback}
          onDisplayedIdsChange={handleTrendingIds}
        />

        {/* 6b. Rangées dynamiques intelligentes (max 2 rangées pour garder l'accueil aéré) */}
        <SmartRecommendationShelves
          language={langFilter}
          selectedCategory={selectedCategory}
          visitSeed={visitSeed}
          excludeIds={[...forYouIds, ...trendingIds]}
          maxShelves={2}
          onPlay={handlePlay}
          currentId={currentEpisode?.id}
          isPlaying={isPlaying}
          isLiked={isLiked}
          onToggleLike={handleToggleLike}
          onSave={handleSaveEpisode}
          onAddToQueue={handleAddToQueue}
          onShareFeedback={showToast}
          onFeedback={handleFeedback}
        />

        {/* 7. Sections éditoriales sélectionnées (max 2 : ex. Du nouveau dans tes émissions + Nouvelles émissions) */}
        {dynamicSections.length > 0 ? (
          <div className="space-y-12">
            {dynamicSections.map((sec: any) => {
              if (sec.type === "EPISODE_ROW") {
                const destinationUrl = sec.discoveryContext?.targetUrl?.startsWith("/discovery")
                  ? sec.discoveryContext.targetUrl
                  : `/discovery/sections/${sec.slug || sec.id}`;

                const filteredSectionItems = (sec.items || []).filter(
                  (it: any) => it.episode && !topEpisodeIds.has(it.episode.id)
                );
                const rawPool =
                  filteredSectionItems.length > 0 ? filteredSectionItems : sec.items || [];

                // Max 1 épisode par émission dans les rangées de découverte (ou max 2 pour les abonnements si peu d'émissions)
                const isFollowed = isFollowedNewSection(sec);
                const perShowLimit = isFollowed ? 2 : 1;
                const showCounts = new Map<string, number>();
                const firstPass: any[] = [];
                const secondPass: any[] = [];
                for (const item of rawPool) {
                  const ep = item?.episode;
                  if (!ep?.id) continue;
                  const showKey = String(ep.podcast?.id || ep.podcast?.slug || ep.podcastId || ep.id);
                  const count = showCounts.get(showKey) || 0;
                  if (count === 0) {
                    showCounts.set(showKey, 1);
                    firstPass.push(item);
                  } else if (count < perShowLimit) {
                    showCounts.set(showKey, count + 1);
                    secondPass.push(item);
                  }
                }
                const itemsToRender = [...firstPass, ...secondPass].slice(0, 6);

                return (
                  <section key={sec.id} className="space-y-4">
                    <div className="flex items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#222222] pb-3">
                      <div>
                        <Link
                          href={destinationUrl}
                          className="group inline-flex items-center gap-1.5"
                        >
                          <h2 className="text-xl md:text-2xl font-black text-[#0B0B0B] dark:text-white group-hover:text-[#E5A800] dark:group-hover:text-[#FFBF00] transition-colors tracking-tight">
                            {normalizeHomeCopy(formatDisplayTitle(sec.title))}
                          </h2>
                          <ChevronRight className="w-5 h-5 text-[#757575] group-hover:text-[#FFBF00] group-hover:translate-x-0.5 transition-all" />
                        </Link>
                        {sec.subtitle && (
                          <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#8E8E8E] mt-0.5 max-w-2xl">
                            {normalizeHomeCopy(formatDisplayTitle(sec.subtitle))}
                          </p>
                        )}
                      </div>
                      <Link
                        href={destinationUrl}
                        className="text-xs font-bold text-[#E5A800] dark:text-[#FFBF00] hover:underline shrink-0 px-2 py-1"
                      >
                        Voir tout
                      </Link>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                      {itemsToRender.map((item: any) => {
                        const ep = item.episode;
                        if (!ep) return null;

                        return (
                          <TrackedCard
                            key={item.id}
                            batchId={item.attribution?.batchId}
                            sectionId={sec.id}
                            sectionSlug={sec.slug}
                            targetType="EPISODE"
                            targetId={ep.id}
                            position={item.position}
                            reason={item.reason}
                          >
                            <UnifiedEpisodeCard
                              episode={ep}
                              isCurrent={currentEpisode?.id === ep.id}
                              isPlaying={isPlaying}
                              isLiked={isLiked(ep.id)}
                              reason={item.reason}
                              onPlay={() => handlePlay(ep, item.attribution)}
                              onToggleLike={() => handleToggleLike(ep.id)}
                              onSave={() => handleSaveEpisode(ep.id)}
                              onAddToQueue={() => handleAddToQueue(ep)}
                              onShareFeedback={showToast}
                              onNotInterested={() => handleFeedback("EPISODE", ep.id, "NOT_INTERESTED")}
                              onHidePodcast={
                                ep.podcast?.id
                                  ? () => handleFeedback("PODCAST", ep.podcast.id, "HIDE_PODCAST")
                                  : undefined
                              }
                            />
                          </TrackedCard>
                        );
                      })}
                    </div>
                  </section>
                );
              }

              if (sec.type === "PODCAST_ROW" || sec.type === "COLLECTION_ROW") {
                return <PodcastShelfRow key={sec.id} sec={sec} />;
              }

              return null;
            })}
          </div>
        ) : (
          latestEpisodes.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#222222] pb-3">
                <div>
                  <h2 className="text-xl md:text-2xl font-black text-[#0B0B0B] dark:text-white tracking-tight">
                    Fraîchement publiés
                  </h2>
                  <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#8E8E8E] mt-0.5">
                    Les derniers épisodes ajoutés au catalogue
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                {latestEpisodes
                  .filter((ep: any) => !topEpisodeIds.has(ep.id))
                  .slice(0, 6)
                  .map((ep: any) => (
                    <UnifiedEpisodeCard
                      key={ep.id}
                      episode={ep}
                      isCurrent={currentEpisode?.id === ep.id}
                      isPlaying={isPlaying}
                      isLiked={isLiked(ep.id)}
                      onPlay={() => handlePlay(ep)}
                      onToggleLike={() => handleToggleLike(ep.id)}
                      onSave={() => handleSaveEpisode(ep.id)}
                      onAddToQueue={() => handleAddToQueue(ep)}
                      onShareFeedback={showToast}
                      onNotInterested={() => handleFeedback("EPISODE", ep.id, "NOT_INTERESTED")}
                      onHidePodcast={
                        ep.podcast?.id
                          ? () => handleFeedback("PODCAST", ep.podcast.id, "HIDE_PODCAST")
                          : undefined
                      }
                    />
                  ))}
              </div>
            </section>
          )
        )}

        {/* 7b. Bloc unique « Écouter par langue » à onglets */}
        {langFilter === "ALL" && languageGroups.length > 0 && (
          <LanguageTabsShelf
            groups={languageGroups}
            currentEpisode={currentEpisode}
            isPlaying={isPlaying}
            isLiked={isLiked}
            onPlay={handlePlay}
            onToggleLike={handleToggleLike}
            onSave={handleSaveEpisode}
            onAddToQueue={handleAddToQueue}
            onShareFeedback={showToast}
            onFeedback={handleFeedback}
          />
        )}

        {/* 8. Flux Continu d'Épisodes */}
        <section className="space-y-4 pt-6 border-t border-[#E5E7EB] dark:border-[#1F1F1F]">
          <div className="flex items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#222222] pb-3">
            <div>
              <h2 className="text-xl md:text-2xl font-black text-[#0B0B0B] dark:text-white tracking-tight">
                {selectedCategory === "all" ? "Plus d'épisodes" : `Épisodes · ${selectedCategory}`}
              </h2>
              <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#8E8E8E] mt-0.5">
                Parcours le reste du catalogue sans interruption
              </p>
            </div>
            <Link
              href={(() => {
                const p = new URLSearchParams({ view: "episodes" });
                if (selectedCategory !== "all") p.set("category", selectedCategory);
                if (langFilter !== "ALL") p.set("lang", langFilter);
                return `/explore?${p.toString()}`;
              })()}
              className="text-xs font-bold text-[#E5A800] dark:text-[#FFBF00] hover:underline shrink-0 px-2 py-1"
            >
              Voir tout
            </Link>
          </div>

          {!isLoading && feedItems.length === 0 && selectedCategory !== "all" && (
            <div className="py-12 flex flex-col items-center justify-center text-center p-6 bg-white dark:bg-[#121212] rounded-2xl border border-[#E5E7EB] dark:border-[#222222]">
              <Sparkles className="w-8 h-8 text-[#666666] mb-3" />
              <h3 className="text-base font-bold text-white mb-1">
                Aucun épisode dans cette thématique
              </h3>
              <p className="text-sm text-[#6B7280] dark:text-[#8E8E8E] max-w-md mb-5">
                Aucun épisode n&apos;est encore disponible pour « {selectedCategory} ».
              </p>
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className="px-5 py-2.5 bg-[#FFBF00] text-[#0B0B0B] font-extrabold text-xs rounded-full hover:bg-[#E5AB00] transition-colors"
              >
                Revenir à tout le catalogue
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {dedupedFeedItems.map((item: any, idx: number) => {
              const ep = item.episode || item;
              if (!ep) return null;

              return (
                <TrackedCard
                  key={`${item.id || ep.id}_${idx}`}
                  batchId={item.attribution?.batchId}
                  sectionId="infinite-feed"
                  sectionSlug="infinite-feed"
                  targetType="EPISODE"
                  targetId={ep.id}
                  position={item.position ?? idx}
                  reason={item.reason || "Catalogue"}
                >
                  <UnifiedEpisodeCard
                    episode={ep}
                    isCurrent={currentEpisode?.id === ep.id}
                    isPlaying={isPlaying}
                    isLiked={isLiked(ep.id)}
                    reason={item.reason}
                    onPlay={() => handlePlay(ep, item.attribution)}
                    onToggleLike={() => handleToggleLike(ep.id)}
                    onSave={() => handleSaveEpisode(ep.id)}
                    onAddToQueue={() => handleAddToQueue(ep)}
                    onShareFeedback={showToast}
                    onNotInterested={() => handleFeedback("EPISODE", ep.id, "NOT_INTERESTED")}
                    onHidePodcast={
                      ep.podcast?.id
                        ? () => handleFeedback("PODCAST", ep.podcast.id, "HIDE_PODCAST")
                        : undefined
                    }
                  />
                </TrackedCard>
              );
            })}
          </div>

          <div ref={observerRef} className="py-5 flex flex-col items-center justify-center min-h-[56px]">
            {isLoadingFeed && (
              <div className="flex items-center gap-2.5 text-xs text-[#FFBF00] font-bold">
                <div className="w-4 h-4 border-2 border-[#FFBF00] border-t-transparent rounded-full animate-spin" />
                Chargement des épisodes suivants…
              </div>
            )}
            {feedError && (
              <div className="flex flex-col items-center gap-2">
                <p className="text-xs text-red-400">{feedError}</p>
                <button
                  type="button"
                  onClick={loadMoreFeed}
                  className="px-4 py-2 bg-[#F3F4F6] dark:bg-[#1A1A1A] hover:bg-[#242424] text-white rounded-full text-xs font-bold transition-colors border border-[#E5E7EB] dark:border-[#2E2E2E]"
                >
                  Réessayer
                </button>
              </div>
            )}
            {!feedHasMore && feedItems.length > 0 && !isLoadingFeed && (
              <p className="text-xs text-[#6E6E6E] font-medium py-2">
                Fin du catalogue pour cette sélection
              </p>
            )}
          </div>
        </section>

        {/* 9. Suggestion & Invitation créateur sobre */}
        <div className="space-y-6 pt-2">
          <SuggestBanner />

          <div className="bg-white dark:bg-[#121212] border border-[#E5E7EB] dark:border-[#222222] rounded-2xl p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-4">
              <div className="w-12 h-12 shrink-0 rounded-xl bg-[#FFFBEB] dark:bg-[#1B170A] border border-[#FFBF00]/40 text-[#E5A800] dark:text-[#FFBF00] flex items-center justify-center">
                <Mic className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg md:text-xl font-black text-[#0B0B0B] dark:text-white tracking-tight">
                  Tu animes un podcast ?
                </h2>
                <p className="text-[#6B7280] dark:text-[#9A9A9A] text-sm mt-1 max-w-xl">
                  Importe ton flux RSS ou ta chaîne YouTube sans frais et diffuse ton émission sur le web et l&apos;application.
                </p>
              </div>
            </div>
            <Link
              href="/become-creator"
              className="shrink-0 bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-extrabold px-6 py-3 rounded-full text-sm transition-colors w-full md:w-auto text-center"
            >
              Devenir créateur
            </Link>
          </div>
        </div>
      </div>

      <AppDownloadModal isOpen={isAppModalOpen} onClose={() => setIsAppModalOpen(false)} />

      <AddToPlaylistModal
        episodeId={playlistEpisodeId}
        isOpen={Boolean(playlistEpisodeId)}
        onClose={() => setPlaylistEpisodeId(null)}
      />

      {/* Toast sobre */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-28 lg:bottom-24 right-4 sm:right-6 z-[90] px-4 py-2.5 rounded-xl bg-[#F3F4F6] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#2E2E2E] text-white text-xs font-semibold animate-fade-in flex items-center gap-2"
        >
          <Check className="w-4 h-4 text-[#FFBF00] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) return <HomeSkeleton />;

  return (
    <Suspense fallback={<HomeSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}
