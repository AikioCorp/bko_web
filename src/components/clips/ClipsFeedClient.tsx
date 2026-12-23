"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Headphones,
  Heart,
  Loader2,
  MessageCircle,
  Pause,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Share2,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  buildYoutubeClipEmbedUrl,
  cleanClipTitle,
  clearSeenClips,
  fetchClipById,
  fetchClips,
  formatClipDuration,
  formatCompactCount,
  getClipDestinationHref,
  getLocalSeenClipIds,
  hasSeenClipsOnboarding,
  interleaveClipsByPodcast,
  markClipsOnboardingSeen,
  markLocalClipSeen,
  parseYoutubePlayerMessage,
  recordClipView,
  resolveClipThumbnail,
  selectExcludeClipIds,
  toggleClipLike,
  type ClipDTO,
} from "@/lib/clips";
import { ClipCommentsDrawer } from "@/components/clips/ClipCommentsDrawer";
import { fetchApi } from "@/lib/api";
import { decodeHtmlEntities } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import { usePlayerStore, type PlayerEpisode } from "@/store/playerStore";
import { useAuthActions } from "@/hooks/useAuthActions";

const FALLBACK_SHOW_COVER =
  "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?q=80&w=300&auto=format&fit=crop";

const YT_ORIGIN = "https://www.youtube.com";
// Si la lecture ne démarre pas dans ce délai, on suppose que le navigateur bloque le son.
const AUTOPLAY_FALLBACK_MS = 2500;

interface HeartBurst {
  id: number;
  x: number;
  y: number;
}

interface ClipSlideProps {
  clip: ClipDTO;
  isActive: boolean;
  isPaused: boolean;
  shouldPreloadVideo: boolean;
  mountPlayer: boolean;
  muted: boolean;
  onAutoplayBlocked: () => void;
  onTogglePaused: () => void;
  onToggleMute: () => void;
  onToggleLike: (clip: ClipDTO) => void;
  onDoubleTapLike: (clip: ClipDTO) => void;
  onOpenComments: (clip: ClipDTO) => void;
  onToggleFollow: (podcastId: string) => void;
  isFollowingPodcast: boolean;
  isFollowBusy: boolean;
  onShare: (clip: ClipDTO) => void;
  onOpenEpisode: (clip: ClipDTO) => void;
  copiedClipId: string | null;
}

function ClipSlide({
  clip,
  isActive,
  isPaused,
  shouldPreloadVideo,
  mountPlayer,
  muted,
  onAutoplayBlocked,
  onTogglePaused,
  onToggleMute,
  onToggleLike,
  onDoubleTapLike,
  onOpenComments,
  onToggleFollow,
  isFollowingPodcast,
  isFollowBusy,
  onShare,
  onOpenEpisode,
  copiedClipId,
}: ClipSlideProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const mediaSurfaceRef = useRef<HTMLDivElement | null>(null);
  const singleClickTimerRef = useRef<number | null>(null);
  const lastTapTimeRef = useRef<number>(0);
  const nextHeartIdRef = useRef<number>(1);

  const [hearts, setHearts] = useState<HeartBurst[]>([]);
  // Icône brève (YouTube) après un clic volontaire : "pause" | "play" | null
  const [flashIcon, setFlashIcon] = useState<"pause" | "play" | null>(null);

  const isYoutube = clip.sourceType === "YOUTUBE_SHORT" && Boolean(clip.youtubeVideoId);
  const thumb = resolveClipThumbnail(clip) || FALLBACK_SHOW_COVER;
  const title = cleanClipTitle(decodeHtmlEntities(clip.title || "Clip vidéo")) || "Clip vidéo";
  const showName = clip.podcast?.name ? decodeHtmlEntities(clip.podcast.name) : null;
  const durationLabel = formatClipDuration(clip.durationSeconds);
  const destinationHref = getClipDestinationHref(clip);
  const commentsCount = typeof clip.commentsCount === "number" ? clip.commentsCount : 0;

  // Annule un éventuel clic en attente au changement de clip ou perte d'activité
  useEffect(() => {
    if (singleClickTimerRef.current !== null) {
      window.clearTimeout(singleClickTimerRef.current);
      singleClickTimerRef.current = null;
    }
  }, [isActive, clip.id]);

  // Nettoyage du timer au démontage
  useEffect(() => {
    return () => {
      if (singleClickTimerRef.current !== null) {
        window.clearTimeout(singleClickTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || isYoutube) return;

    video.muted = muted;
    if (isActive && !isPaused) {
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {});
      }
    } else {
      video.pause();
      if (!isActive) {
        video.currentTime = 0;
      }
    }
  }, [isActive, isPaused, isYoutube, muted]);

  // ── Lecteur YouTube piloté par l'API (aucun rechargement de l'iframe) ──
  const [ytLoaded, setYtLoaded] = useState(false);
  const [ytState, setYtState] = useState<number>(-2);
  const [revealed, setRevealed] = useState(false);
  const [activationNonce, setActivationNonce] = useState(0);
  const ytStateRef = useRef<number>(-2);
  const activatedRef = useRef(false);
  const preparedRef = useRef(false);
  const loopGuardRef = useRef(0);
  const isActiveRef = useRef(isActive);
  const isPausedRef = useRef(isPaused);
  const mutedRef = useRef(muted);
  isActiveRef.current = isActive;
  isPausedRef.current = isPaused;
  mutedRef.current = muted;

  const postYoutube = useCallback((func: string, args: unknown[] = []) => {
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func, args }),
      YT_ORIGIN
    );
  }, []);

  const handleIframeLoad = useCallback(() => {
    setYtLoaded(true);
    // Abonnement aux événements du lecteur (répété car l'iframe peut être lente à répondre)
    const listen = () =>
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: "listening", id: 1, channel: "widget" }),
        YT_ORIGIN
      );
    listen();
    window.setTimeout(listen, 300);
    window.setTimeout(listen, 1000);
  }, []);

  // Le lecteur n'est monté que pour le clip actif et le suivant : on remet tout à zéro au démontage
  useEffect(() => {
    if (mountPlayer) return;
    activatedRef.current = false;
    preparedRef.current = false;
    ytStateRef.current = -2;
    setYtLoaded(false);
    setYtState(-2);
    setRevealed(false);
  }, [mountPlayer]);

  // Écoute de l'état réel du lecteur
  useEffect(() => {
    if (!isYoutube || !mountPlayer) return;
    const onMessage = (e: MessageEvent) => {
      if (e.source !== iframeRef.current?.contentWindow) return;
      const msg = parseYoutubePlayerMessage(e.data);
      if (!msg) return;

      if (typeof msg.state === "number" && msg.state !== ytStateRef.current) {
        ytStateRef.current = msg.state;
        setYtState(msg.state);
        if (msg.state === 0) {
          // Fin de lecture : boucle gérée ici, miniature par-dessus le temps du redémarrage
          postYoutube("seekTo", [0, true]);
          postYoutube("playVideo");
          if (isActiveRef.current) {
            setRevealed(false);
            setActivationNonce((n) => n + 1);
          }
        }
      }

      // Boucle propre : on revient à 0 juste avant la fin pour éviter l'écran de fin YouTube
      if (
        typeof msg.currentTime === "number" &&
        typeof msg.duration === "number" &&
        msg.duration > 1 &&
        msg.currentTime >= msg.duration - 0.3 &&
        Date.now() - loopGuardRef.current > 1500
      ) {
        loopGuardRef.current = Date.now();
        postYoutube("seekTo", [0, true]);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [isYoutube, mountPlayer, postYoutube]);

  // Activation / désactivation du clip : retour à 0, son selon le réglage, sans recharger
  useEffect(() => {
    if (!isYoutube || !mountPlayer || !ytLoaded) return;

    if (!isActive) {
      // Clip suivant préparé : muet, il joue caché sous sa miniature
      activatedRef.current = false;
      postYoutube("mute");
      return;
    }
    if (activatedRef.current) return;
    activatedRef.current = true;

    setRevealed(false);
    // Pas de seekTo ici : un saut de lecture fait réapparaître l'interface YouTube.
    // Un clip préparé est déjà en pause à 0 ; un clip à froid vient de démarrer à 0.
    if (mutedRef.current) postYoutube("mute");
    else postYoutube("unMute");
    if (isPausedRef.current) postYoutube("pauseVideo");
    else postYoutube("playVideo");
    setActivationNonce((n) => n + 1);

    // Filet de sécurité : lecture bloquée (souvent à cause du son) → on relance en muet
    const timer = window.setTimeout(() => {
      if (!isActiveRef.current || isPausedRef.current) return;
      if (ytStateRef.current === 1) return;
      if (!mutedRef.current) {
        postYoutube("mute");
        onAutoplayBlocked();
      }
      postYoutube("playVideo");
    }, AUTOPLAY_FALLBACK_MS);
    return () => window.clearTimeout(timer);
  }, [isYoutube, mountPlayer, ytLoaded, isActive, postYoutube, onAutoplayBlocked]);

  // Clip suivant : dès qu'il démarre (caché), on le remet à 0 en pause, prêt à partir sans saut.
  // L'interface YouTube qui s'affiche à ce moment disparaît pendant que le clip actif est regardé.
  useEffect(() => {
    if (!isYoutube || !mountPlayer || isActive || !ytLoaded || ytState !== 1) return;
    if (preparedRef.current) return;
    preparedRef.current = true;
    postYoutube("seekTo", [0, true]);
    postYoutube("pauseVideo");
  }, [isYoutube, mountPlayer, isActive, ytLoaded, ytState, postYoutube]);

  // Son : commande API, jamais de rechargement
  useEffect(() => {
    if (!isYoutube || !isActive || !ytLoaded || !activatedRef.current) return;
    postYoutube(muted ? "mute" : "unMute");
  }, [isYoutube, isActive, ytLoaded, muted, postYoutube]);

  // Pause / lecture voulue par l'utilisateur
  useEffect(() => {
    if (!isYoutube || !isActive || !ytLoaded || !activatedRef.current) return;
    postYoutube(isPaused ? "pauseVideo" : "playVideo");
  }, [isYoutube, isActive, ytLoaded, isPaused, postYoutube]);

  // La miniature évite le noir pendant le chargement et se retire dès que la lecture tourne vraiment
  useEffect(() => {
    if (!isYoutube || !isActive || !ytLoaded) return;
    if (ytState === 1) {
      setRevealed(true);
      return;
    }
    if (ytState === -1 || ytState === 5 || ytState === 0) {
      setRevealed(false);
    }
  }, [isYoutube, isActive, ytLoaded, ytState, activationNonce]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  // Pas d'icône résiduelle au changement de clip
  useEffect(() => {
    setFlashIcon(null);
  }, [isActive, clip.id]);

  const toggleVideoPlay = useCallback(() => {
    if (isYoutube && !isPaused && ytStateRef.current !== 1 && ytStateRef.current !== 3) {
      // Lecture pas encore démarrée (autoplay refusé par le navigateur) : le toucher la lance, sans icône
      postYoutube("mute");
      postYoutube("playVideo");
      return;
    }
    if (isYoutube) {
      // L'icône montre le NOUVEL état, ~1 s seulement
      setFlashIcon(isPaused ? "play" : "pause");
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = window.setTimeout(() => {
        flashTimerRef.current = null;
        setFlashIcon(null);
      }, 1000);
    }
    onTogglePaused();
  }, [isYoutube, isPaused, onTogglePaused, postYoutube]);

  // Clic sur Son : commande envoyée dans le geste, puis retour en muet si le navigateur bloque la lecture
  const handleMuteClick = useCallback(() => {
    const goingUnmuted = mutedRef.current;
    if (isYoutube && ytLoaded) postYoutube(goingUnmuted ? "unMute" : "mute");
    onToggleMute();
    if (isYoutube && goingUnmuted) {
      window.setTimeout(() => {
        if (!isActiveRef.current || isPausedRef.current || mutedRef.current) return;
        if (ytStateRef.current === 1 || ytStateRef.current === 3) return;
        postYoutube("mute");
        postYoutube("playVideo");
        onAutoplayBlocked();
      }, 1500);
    }
  }, [isYoutube, ytLoaded, postYoutube, onToggleMute, onAutoplayBlocked]);

  const spawnHeartAt = useCallback((clientX: number, clientY: number) => {
    const surface = mediaSurfaceRef.current;
    if (!surface) return;
    const rect = surface.getBoundingClientRect();
    const x = Math.max(24, Math.min(rect.width - 24, clientX - rect.left));
    const y = Math.max(24, Math.min(rect.height - 24, clientY - rect.top));
    const id = nextHeartIdRef.current++;

    setHearts((prev) => [...prev, { id, x, y }]);
    window.setTimeout(() => {
      setHearts((prev) => prev.filter((item) => item.id !== id));
    }, 860);
  }, []);

  const handleVideoSurfaceClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const now = Date.now();
      const elapsed = now - lastTapTimeRef.current;

      if (elapsed > 0 && elapsed < 240) {
        // Double-clic / double-tap détecté : annule la pause simple et déclenche le cœur
        lastTapTimeRef.current = 0;
        if (singleClickTimerRef.current !== null) {
          window.clearTimeout(singleClickTimerRef.current);
          singleClickTimerRef.current = null;
        }
        spawnHeartAt(e.clientX, e.clientY);
        onDoubleTapLike(clip);
        return;
      }

      lastTapTimeRef.current = now;
      if (singleClickTimerRef.current !== null) {
        window.clearTimeout(singleClickTimerRef.current);
      }
      singleClickTimerRef.current = window.setTimeout(() => {
        singleClickTimerRef.current = null;
        toggleVideoPlay();
      }, 220);
    },
    [clip, onDoubleTapLike, spawnHeartAt, toggleVideoPlay]
  );

  return (
    <div className="relative flex h-full w-full items-center justify-center snap-start snap-always py-2 sm:py-4">
      <div
        ref={mediaSurfaceRef}
        className="relative h-full w-full sm:w-auto sm:aspect-[9/16] sm:max-h-[calc(100vh-140px)] sm:rounded-[28px] overflow-hidden bg-black sm:border sm:border-black/15 dark:sm:border-white/10 shadow-2xl select-none"
      >
        {/* Média vidéo */}
        {isYoutube && clip.youtubeVideoId ? (
          <div
            className="relative h-full w-full bg-black"
            onClick={isActive ? handleVideoSurfaceClick : undefined}
          >
            {mountPlayer && (
              <iframe
                ref={iframeRef}
                key={clip.id}
                src={buildYoutubeClipEmbedUrl(clip.youtubeVideoId, true)}
                title={title}
                className="absolute inset-0 h-full w-full border-0 pointer-events-none"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                onLoad={handleIframeLoad}
              />
            )}
            {/* Miniature par-dessus le lecteur tant que la lecture n'est pas stable : jamais d'écran noir */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={thumb}
              alt={title}
              className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${
                isActive && revealed ? "opacity-0" : "opacity-100"
              }`}
            />
            {isActive && <div className="absolute inset-0 cursor-pointer" aria-hidden="true" />}
            {flashIcon && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-black/65 backdrop-blur-md text-white border border-white/25 shadow-xl animate-in fade-in zoom-in-95">
                  {flashIcon === "pause" ? (
                    <Pause className="h-7 w-7 fill-current stroke-none" />
                  ) : (
                    <Play className="h-7 w-7 fill-current stroke-none ml-1" />
                  )}
                </span>
              </div>
            )}
          </div>
        ) : clip.videoUrl ? (
          <div className="relative h-full w-full" onClick={handleVideoSurfaceClick}>
            <video
              ref={videoRef}
              src={clip.videoUrl}
              poster={thumb}
              preload={isActive || shouldPreloadVideo ? "auto" : "metadata"}
              playsInline
              loop
              autoPlay={isActive}
              muted={muted}
              className="h-full w-full object-cover cursor-pointer"
            />
            {isActive && isPaused && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-black/65 backdrop-blur-md text-white border border-white/25 shadow-xl">
                  <Play className="h-7 w-7 fill-current stroke-none ml-1" />
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="relative h-full w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumb} alt={title} className="h-full w-full object-cover opacity-80" />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="rounded-full bg-black/70 px-4 py-2 text-xs font-semibold text-white">
                Vidéo indisponible
              </span>
            </div>
          </div>
        )}

        {/* Cœurs animés au double-clic / double-tap */}
        {hearts.map((heart) => (
          <div
            key={heart.id}
            aria-hidden="true"
            style={{ left: `${heart.x}px`, top: `${heart.y}px` }}
            className="pointer-events-none absolute z-30 animate-bko-heart-pop"
          >
            <Heart className="h-24 w-24 fill-[#FF2D55] text-[#FFBF00] stroke-[1.5] drop-shadow-[0_10px_24px_rgba(255,45,85,0.65)]" />
          </div>
        ))}

        {/* Dégradés haut & bas légers pour lisibilité des contrôles */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/60 via-black/20 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/75 via-black/30 to-transparent"
        />

        {/* Barre haute : durée + bouton discret Son / Muet en haut à droite */}
        <div
          className="absolute top-3.5 inset-x-3.5 flex items-center justify-between gap-2 z-20"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold text-white drop-shadow sm:hidden">Clips</span>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 px-3 py-1 text-[11px] font-bold text-white">
              <Clapperboard className="h-3.5 w-3.5 text-[#FFBF00]" />
              <span>Clip</span>
              {durationLabel && <span className="text-white/75 tabular-nums">· {durationLabel}</span>}
            </span>
          </div>

          <button
            type="button"
            onClick={handleMuteClick}
            aria-label={muted ? "Activer le son" : "Couper le son"}
            className="flex h-10 items-center justify-center gap-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 px-3 sm:w-10 sm:px-0 text-white hover:bg-black/80 transition-colors"
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-[#FFBF00] sm:text-white" />
            ) : (
              <Volume2 className="h-4 w-4 text-white sm:text-[#FFBF00]" />
            )}
            <span className={`text-xs font-semibold sm:hidden ${muted ? "text-[#FFBF00]" : ""}`}>
              {muted ? "Muet" : "Son"}
            </span>
          </button>
        </div>

        {/* Colonne d'actions à droite façon TikTok : Avatar + Suivre · J'aime · Commentaires · Partager */}
        <div
          className="absolute right-3 bottom-3.5 sm:bottom-16 z-20 flex flex-col items-center gap-4"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Avatar de l'émission + badge + jaune Suivre */}
          {clip.podcast && (
            <div className="relative mb-1 flex flex-col items-center">
              <Link
                href={`/podcasts/${encodeURIComponent(clip.podcast.slug)}`}
                aria-label={showName ? `Voir l'émission ${showName}` : "Voir l'émission"}
                className="block rounded-full p-[2px] bg-white/90 shadow-lg hover:scale-105 transition-transform"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={clip.podcast.cover || FALLBACK_SHOW_COVER}
                  alt={showName || "Émission"}
                  className="h-11 w-11 rounded-full object-cover bg-black"
                />
              </Link>
              {!isFollowingPodcast && (
                <button
                  type="button"
                  disabled={isFollowBusy}
                  onClick={() => onToggleFollow(clip.podcast!.id)}
                  aria-label={showName ? `Suivre ${showName}` : "Suivre cette émission"}
                  title="Suivre l'émission"
                  className="absolute -bottom-2 left-1/2 -translate-x-1/2 flex h-5 w-5 items-center justify-center rounded-full bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] border-2 border-black shadow-md transition-transform hover:scale-110 disabled:opacity-60"
                >
                  <Plus className="h-3 w-3 stroke-[3]" />
                </button>
              )}
            </div>
          )}

          {/* J'aime */}
          <button
            type="button"
            onClick={() => onToggleLike(clip)}
            aria-label={clip.liked ? "Retirer le J'aime" : "Aimer ce clip"}
            aria-pressed={clip.liked}
            className="group flex flex-col items-center gap-1 text-white"
          >
            <span
              className={`flex h-12 w-12 items-center justify-center rounded-full backdrop-blur-md border transition-all ${
                clip.liked
                  ? "bg-[#FFBF00] border-[#FFBF00] text-[#0B0B0B] scale-105"
                  : "bg-black/55 border-white/20 text-white hover:bg-black/75"
              }`}
            >
              <Heart className={`h-5 w-5 ${clip.liked ? "fill-current" : ""}`} />
            </span>
            <span className="text-[11px] font-bold tabular-nums drop-shadow">
              {formatCompactCount(clip.likesCount)}
            </span>
          </button>

          {/* Commentaires */}
          <button
            type="button"
            onClick={() => onOpenComments(clip)}
            aria-label="Ouvrir les commentaires"
            className="group flex flex-col items-center gap-1 text-white"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-white hover:bg-black/75 transition-colors">
              <MessageCircle className="h-5 w-5" />
            </span>
            <span className="text-[11px] font-bold tabular-nums drop-shadow">
              {formatCompactCount(commentsCount)}
            </span>
          </button>

          {/* Partager */}
          <button
            type="button"
            onClick={() => onShare(clip)}
            aria-label="Partager ce clip"
            className="group flex flex-col items-center gap-1 text-white"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-white hover:bg-black/75 transition-colors">
              {copiedClipId === clip.id ? (
                <Check className="h-5 w-5 text-[#FFBF00]" />
              ) : (
                <Share2 className="h-5 w-5" />
              )}
            </span>
            <span className="text-[11px] font-bold drop-shadow">
              {copiedClipId === clip.id ? "Copié" : "Partager"}
            </span>
          </button>
        </div>

        {/* Téléphone : carte de l'épisode + titre du clip, comme dans l'appli */}
        {clip.episode && (
          <div
            className="sm:hidden absolute inset-x-0 bottom-0 z-20 space-y-2 px-3.5 pb-3.5 pt-2 pr-[76px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-2 rounded-[14px] border border-[#E5E7EB] dark:border-[#2B2B2B] bg-white dark:bg-[#181818] p-2.5">
              <div className="flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={clip.episode.cover || clip.podcast?.cover || FALLBACK_SHOW_COVER}
                  alt=""
                  className="h-12 w-12 shrink-0 rounded-lg object-cover bg-[#E5E7EB] dark:bg-[#2B2B2B]"
                />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-[13px] font-bold leading-snug text-[#0B0B0B] dark:text-white">
                    {decodeHtmlEntities(clip.episode.title)}
                  </p>
                  <p className="line-clamp-1 text-[11px] text-[#4B5563] dark:text-[#B8B8B8]">
                    {[
                      showName,
                      clip.episode.durationSeconds && clip.episode.durationSeconds > 0
                        ? `${Math.ceil(clip.episode.durationSeconds / 60)} min`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenEpisode(clip)}
                className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#FFBF00] px-2 text-[13px] font-bold text-[#0B0B0B] transition-colors active:bg-[#E5AB00]"
              >
                <Headphones className="h-4 w-4 shrink-0" />
                <span className="truncate">Écouter l&apos;épisode complet</span>
              </button>
            </div>
            <h2 className="line-clamp-2 text-[13px] font-medium leading-snug text-white/95 drop-shadow">
              {title}
            </h2>
          </div>
        )}

        {/* Bloc minimaliste compact tout en bas à gauche */}
        <div
          className={`absolute inset-x-0 bottom-0 z-20 px-3.5 pb-3.5 pt-2 pr-16 sm:pr-20 space-y-1.5 ${
            clip.episode ? "hidden sm:block" : ""
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Nom de l'émission */}
          {clip.podcast && (
            <div className="flex items-center gap-1.5 min-w-0">
              <Link
                href={`/podcasts/${encodeURIComponent(clip.podcast.slug)}`}
                className="text-xs font-extrabold text-white/95 hover:text-[#FFBF00] transition-colors truncate drop-shadow"
              >
                {showName}
              </Link>
              {isFollowingPodcast && (
                <span className="shrink-0 rounded-full bg-white/15 backdrop-blur-sm px-1.5 py-0.5 text-[10px] font-semibold text-white/90">
                  Suivi
                </span>
              )}
            </div>
          )}

          {/* Titre propre (max 2 lignes) */}
          <h2 className="text-sm font-bold text-white leading-snug line-clamp-2 drop-shadow">
            {title}
          </h2>

          {/* Titre de l'épisode complet auquel le clip est lié */}
          {clip.episode?.title && (
            <p className="text-[11px] text-white/80 leading-snug line-clamp-1 drop-shadow">
              Épisode complet : <span className="font-semibold text-white">{clip.episode.title}</span>
            </p>
          )}

          {/* Bouton d'action compact et discret */}
          {clip.episode ? (
            <button
              type="button"
              onClick={() => onOpenEpisode(clip)}
              className="mt-0.5 inline-flex max-w-full items-center gap-1.5 rounded-full bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-bold text-xs px-3.5 py-1.5 shadow-md transition-colors"
            >
              <Headphones className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Écouter l&apos;épisode</span>
            </button>
          ) : destinationHref ? (
            <Link
              href={destinationHref}
              className="mt-0.5 inline-flex max-w-full items-center gap-1.5 rounded-full bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-bold text-xs px-3.5 py-1.5 shadow-md transition-colors"
            >
              <Radio className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Voir l&apos;émission</span>
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function ClipsFeedClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const startId = searchParams.get("start");

  const { isAuthenticated, isLoading: authLoading } = useAuthStore();
  const pauseGlobalPlayer = usePlayerStore((s) => s.pause);
  const playEpisode = usePlayerStore((s) => s.playEpisode);

  const [clips, setClips] = useState<ClipDTO[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [totalAvailable, setTotalAvailable] = useState(0);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isResettingSeen, setIsResettingSeen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [pausedClipId, setPausedClipId] = useState<string | null>(null);
  // Toujours muet au départ : les navigateurs mobiles bloquent une lecture avec son sans geste.
  // Le son ne s'active qu'après un vrai clic sur le bouton Son, puis reste pour les clips suivants.
  const [muted, setMuted] = useState(true);
  const [copiedClipId, setCopiedClipId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [followedPodcastIds, setFollowedPodcastIds] = useState<Set<string>>(new Set());
  const [followBusyIds, setFollowBusyIds] = useState<Set<string>>(new Set());
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [isDesktopPointer, setIsDesktopPointer] = useState(false);
  const activeClipId = clips[activeIndex]?.id ?? null;
  // La pause est liée à l'id du clip : en changeant de clip, le nouveau part toujours en lecture
  const isActivePaused = activeClipId !== null && pausedClipId === activeClipId;
  const togglePausedFor = useCallback(
    (clipId: string | null) => setPausedClipId((cur) => (clipId && cur !== clipId ? clipId : null)),
    []
  );
  const handleAutoplayBlocked = useCallback(() => setMuted(true), []);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewedIdsRef = useRef<Set<string>>(new Set());
  const preloadedThumbsRef = useRef<Set<string>>(new Set());
  const didScrollToStartRef = useRef(false);
  // Pendant un défilement lancé par un bouton/clavier, on ignore le calcul d'index du scroll
  // (sinon l'index repasse brièvement sur l'ancien clip et recharge les lecteurs)
  const programmaticScrollUntilRef = useRef(0);
  const sessionFilterRef = useRef<{ excludeSeen: boolean; excludeIds: string[] }>({
    excludeSeen: false,
    excludeIds: [],
  });
  const initialStartIdRef = useRef<string | null>(startId);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }, []);

  // Met en pause le lecteur audio global dès l'ouverture du flux Clips
  useEffect(() => {
    pauseGlobalPlayer();
  }, [pauseGlobalPlayer]);

  // Détecte ordinateur (souris + écran >= md) vs mobile/tactile et affiche le tuto à la 1ère visite
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(pointer: fine) and (min-width: 768px)");
    const updatePointer = () => setIsDesktopPointer(mq.matches);
    updatePointer();

    if (!hasSeenClipsOnboarding()) {
      setShowOnboarding(true);
    }

    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", updatePointer);
      return () => mq.removeEventListener("change", updatePointer);
    }
    mq.addListener(updatePointer);
    return () => mq.removeListener(updatePointer);
  }, []);

  const dismissOnboarding = useCallback(() => {
    setShowOnboarding((prev) => {
      if (!prev) return false;
      markClipsOnboardingSeen();
      return false;
    });
  }, []);

  // Chargement initial + filtrage des déjà vus + résolution de ?start=<id>
  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;

    async function loadInitial() {
      setIsInitialLoading(true);
      didScrollToStartRef.current = false;

      const requestedStartId = initialStartIdRef.current;
      const excludeSeen = isAuthenticated;
      const excludeIds = isAuthenticated
        ? []
        : selectExcludeClipIds(getLocalSeenClipIds(), { keepId: requestedStartId });

      sessionFilterRef.current = { excludeSeen, excludeIds };

      const res = await fetchClips({
        limit: 15,
        excludeSeen,
        excludeIds,
      });
      if (cancelled) return;

      let list = res.items || [];
      let initialIdx = 0;

      if (requestedStartId) {
        const foundIdx = list.findIndex((c) => c.id === requestedStartId);
        if (foundIdx < 0) {
          const single = await fetchClipById(requestedStartId);
          if (!cancelled && single) {
            list = [single, ...list.filter((c) => c.id !== single.id)];
          }
        }
      }

      // Filet de sécurité : alternance round-robin par émission (en gardant ?start= en premier si demandé)
      list = interleaveClipsByPodcast(list, { pinnedFirstId: requestedStartId });
      if (requestedStartId) {
        const pinnedIdx = list.findIndex((c) => c.id === requestedStartId);
        if (pinnedIdx >= 0) {
          initialIdx = pinnedIdx;
        }
      }

      const resolvedAvailable = Math.max(res.totalAvailable ?? res.total, list.length);

      setClips(list);
      setNextCursor(res.nextCursor);
      setTotalAvailable(resolvedAvailable);
      setActiveIndex(initialIdx);
      setIsInitialLoading(false);
    }

    loadInitial();
    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated]);

  // Scroll initial vers le clip ?start= si présent et différent de 0
  useEffect(() => {
    if (isInitialLoading || didScrollToStartRef.current || activeIndex <= 0) return;
    const container = containerRef.current;
    if (!container) return;
    didScrollToStartRef.current = true;
    const target = container.children[activeIndex] as HTMLElement | undefined;
    if (target) {
      target.scrollIntoView({ behavior: "auto" });
    }
  }, [isInitialLoading, activeIndex]);

  // Chargement des émissions suivies par l'utilisateur connecté
  useEffect(() => {
    if (!isAuthenticated) {
      setFollowedPodcastIds(new Set());
      return;
    }
    let active = true;
    fetchApi<any>("/me/following")
      .then((res) => {
        if (!active) return;
        const raw = res?.data;
        const list = Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : [];
        const ids = new Set<string>();
        for (const item of list) {
          const pid = item?.podcastId || item?.podcast?.id || item?.id;
          if (pid) ids.add(String(pid));
        }
        setFollowedPodcastIds(ids);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  // Enregistrement de la vue + marquage « vu » après 3 secondes sur le clip actif
  const activeClip = clips[activeIndex] || null;
  useEffect(() => {
    const clipId = activeClip?.id;
    if (!clipId) return;
    pauseGlobalPlayer();

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (url.searchParams.get("start") !== clipId) {
        url.searchParams.set("start", clipId);
        window.history.replaceState({}, "", url.toString());
      }
    }

    if (viewedIdsRef.current.has(clipId)) return;

    const timer = window.setTimeout(() => {
      if (viewedIdsRef.current.has(clipId)) return;
      viewedIdsRef.current.add(clipId);
      markLocalClipSeen(clipId);

      recordClipView(clipId).then((res) => {
        if (res && typeof res.viewsCount === "number") {
          setClips((prev) =>
            prev.map((c) => (c.id === clipId ? { ...c, viewsCount: res.viewsCount } : c))
          );
        }
      });
    }, 3000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [activeClip?.id, pauseGlobalPlayer]);

  // Chargement infini quand on approche de la fin (en conservant le filtre de session)
  const loadMore = useCallback(async () => {
    if (!nextCursor || isLoadingMore) return;
    setIsLoadingMore(true);
    const { excludeSeen, excludeIds } = sessionFilterRef.current;
    const res = await fetchClips({
      limit: 15,
      cursor: nextCursor,
      excludeSeen,
      excludeIds,
    });
    setClips((prev) => {
      const seen = new Set(prev.map((c) => c.id));
      const added = res.items.filter((c) => !seen.has(c.id));
      const lastPodcastId = prev[prev.length - 1]?.podcast?.id ?? null;
      const interleavedAdded = interleaveClipsByPodcast(added, {
        previousPodcastId: lastPodcastId,
      });
      return [...prev, ...interleavedAdded];
    });
    if (res.totalAvailable > 0 || res.total > 0) {
      setTotalAvailable((prev) => Math.max(prev, res.totalAvailable ?? res.total));
    }
    setNextCursor(res.nextCursor);
    setIsLoadingMore(false);
  }, [isLoadingMore, nextCursor]);

  const handleReviewAllClips = useCallback(async () => {
    if (isResettingSeen) return;
    setIsResettingSeen(true);
    try {
      await clearSeenClips({ isAuthenticated });
      viewedIdsRef.current.clear();
      sessionFilterRef.current = { excludeSeen: false, excludeIds: [] };
      initialStartIdRef.current = null;
      didScrollToStartRef.current = false;

      const res = await fetchClips({ limit: 15 });
      const list = interleaveClipsByPodcast(res.items || []);
      const resolvedTotal = Math.max(res.totalAvailable ?? res.total, list.length);

      setClips(list);
      setNextCursor(res.nextCursor);
      setTotalAvailable(resolvedTotal);
      setActiveIndex(0);
    } finally {
      setIsResettingSeen(false);
    }
  }, [isAuthenticated, isResettingSeen]);

  // Préchargement anticipé de la page suivante dès qu'il reste moins de 8 clips devant l'utilisateur
  useEffect(() => {
    const remainingAhead = clips.length - 1 - activeIndex;
    if (clips.length > 0 && remainingAhead < 8 && nextCursor && !isLoadingMore) {
      loadMore();
    }
  }, [activeIndex, clips.length, nextCursor, isLoadingMore, loadMore]);

  // Préchargement en arrière-plan des miniatures des 5 clips suivants
  useEffect(() => {
    if (typeof window === "undefined" || clips.length === 0) return;
    const end = Math.min(clips.length - 1, activeIndex + 5);
    for (let i = activeIndex + 1; i <= end; i++) {
      const thumbUrl = resolveClipThumbnail(clips[i]);
      if (thumbUrl && !preloadedThumbsRef.current.has(thumbUrl)) {
        preloadedThumbsRef.current.add(thumbUrl);
        const img = new window.Image();
        img.src = thumbUrl;
      }
    }
  }, [activeIndex, clips]);

  // Détection du slide actif au scroll
  const handleScroll = useCallback(() => {
    dismissOnboarding();
    if (Date.now() < programmaticScrollUntilRef.current) return;
    const el = containerRef.current;
    if (!el || el.clientHeight === 0) return;
    const idx = Math.round(el.scrollTop / el.clientHeight);
    if (idx >= 0 && idx < clips.length && idx !== activeIndex) {
      setActiveIndex(idx);
    }
  }, [activeIndex, clips.length, dismissOnboarding]);

  const scrollToIndex = useCallback(
    (index: number) => {
      dismissOnboarding();
      const clamped = Math.max(0, Math.min(clips.length - 1, index));
      const el = containerRef.current;
      if (!el) return;
      programmaticScrollUntilRef.current = Date.now() + 800;
      el.scrollTo({
        top: clamped * el.clientHeight,
        behavior: "smooth",
      });
      setActiveIndex(clamped);
    },
    [clips.length, dismissOnboarding]
  );

  // Navigation clavier : Flèches Haut / Bas, Espace (Pause/Lecture), M (muet)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (commentsOpen) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) {
        return;
      }
      if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        scrollToIndex(activeIndex + 1);
      } else if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        scrollToIndex(activeIndex - 1);
      } else if (e.key === " " || e.code === "Space") {
        e.preventDefault();
        dismissOnboarding();
        togglePausedFor(activeClipId);
      } else if (e.key.toLowerCase() === "m") {
        dismissOnboarding();
        setMuted((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, activeClipId, commentsOpen, dismissOnboarding, scrollToIndex, togglePausedFor]);

  const executeLike = useCallback(
    async (clipId: string) => {
      const target = clips.find((c) => c.id === clipId);
      if (!target) return;

      const optimisticLiked = !target.liked;
      const optimisticCount = Math.max(0, target.likesCount + (optimisticLiked ? 1 : -1));
      setClips((prev) =>
        prev.map((c) =>
          c.id === clipId ? { ...c, liked: optimisticLiked, likesCount: optimisticCount } : c
        )
      );

      try {
        const res = await toggleClipLike(clipId);
        setClips((prev) =>
          prev.map((c) =>
            c.id === clipId ? { ...c, liked: res.liked, likesCount: res.likesCount } : c
          )
        );
      } catch {
        setClips((prev) =>
          prev.map((c) =>
            c.id === clipId ? { ...c, liked: target.liked, likesCount: target.likesCount } : c
          )
        );
        showToast("Impossible de mettre à jour ton J'aime");
      }
    },
    [clips, showToast]
  );

  const executeFollow = useCallback(
    async (podcastId: string) => {
      if (followBusyIds.has(podcastId)) return;
      const currentlyFollowing = followedPodcastIds.has(podcastId);
      const next = !currentlyFollowing;

      setFollowBusyIds((prev) => new Set(prev).add(podcastId));
      setFollowedPodcastIds((prev) => {
        const copy = new Set(prev);
        if (next) copy.add(podcastId);
        else copy.delete(podcastId);
        return copy;
      });

      try {
        await fetchApi(`/podcasts/${encodeURIComponent(podcastId)}/follow`, {
          method: next ? "POST" : "DELETE",
        });
        showToast(next ? "Tu suis maintenant cette émission" : "Abonnement retiré");
      } catch {
        setFollowedPodcastIds((prev) => {
          const copy = new Set(prev);
          if (currentlyFollowing) copy.add(podcastId);
          else copy.delete(podcastId);
          return copy;
        });
        showToast("Impossible de mettre à jour ton abonnement");
      } finally {
        setFollowBusyIds((prev) => {
          const copy = new Set(prev);
          copy.delete(podcastId);
          return copy;
        });
      }
    },
    [followBusyIds, followedPodcastIds, showToast]
  );

  const promptAuth = useAuthActions(
    "clips",
    {
      like: (clipId: string) => executeLike(clipId),
      follow: (podcastId: string) => executeFollow(podcastId),
      comment: () => setCommentsOpen(true),
    },
    !authLoading && !isInitialLoading
  );

  const handleToggleLike = useCallback(
    (clip: ClipDTO) => {
      if (!isAuthenticated) {
        promptAuth("like", [clip.id], "aimer ce clip");
        return;
      }
      executeLike(clip.id);
    },
    [executeLike, isAuthenticated, promptAuth]
  );

  // Double-tap / double-clic TikTok : aime si pas encore aimé, ne retire jamais le J'aime si déjà aimé
  const handleDoubleTapLike = useCallback(
    (clip: ClipDTO) => {
      dismissOnboarding();
      if (!isAuthenticated) {
        promptAuth("like", [clip.id], "aimer ce clip");
        return;
      }
      if (!clip.liked) {
        executeLike(clip.id);
      }
    },
    [dismissOnboarding, executeLike, isAuthenticated, promptAuth]
  );

  const handleOpenComments = useCallback(
    (_clip: ClipDTO) => {
      dismissOnboarding();
      setCommentsOpen(true);
    },
    [dismissOnboarding]
  );

  const handleCommentsCountChange = useCallback((clipId: string, nextCount: number) => {
    setClips((prev) =>
      prev.map((c) => (c.id === clipId ? { ...c, commentsCount: Math.max(0, nextCount) } : c))
    );
  }, []);

  const handleRequireCommentAuth = useCallback(
    (reason: string) => {
      promptAuth("comment", [], reason);
    },
    [promptAuth]
  );

  const handleToggleFollow = useCallback(
    (podcastId: string) => {
      if (!isAuthenticated) {
        promptAuth("follow", [podcastId], "suivre cette émission");
        return;
      }
      executeFollow(podcastId);
    },
    [executeFollow, isAuthenticated, promptAuth]
  );

  const handleShare = useCallback(
    async (clip: ClipDTO) => {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const shareUrl = `${origin}/clips?start=${encodeURIComponent(clip.id)}`;

      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(shareUrl);
        }
        setCopiedClipId(clip.id);
        showToast("Lien du clip copié");
        setTimeout(() => {
          setCopiedClipId((curr) => (curr === clip.id ? null : curr));
        }, 2000);
      } catch {
        showToast("Copie le lien depuis la barre d'adresse");
      }
    },
    [showToast]
  );

  const handleOpenEpisode = useCallback(
    (clip: ClipDTO) => {
      const destination = getClipDestinationHref(clip);
      if ((clip.episode?.audioUrl || clip.episode?.youtubeVideoId) && clip.podcast) {
        const playerEp: PlayerEpisode = {
          id: clip.episode.id,
          slug: clip.episode.slug,
          title: clip.episode.title,
          cover: clip.episode.cover || clip.podcast.cover || null,
          durationSeconds: clip.episode.durationSeconds || 0,
          podcast: {
            id: clip.podcast.id,
            slug: clip.podcast.slug,
            name: clip.podcast.name,
            cover: clip.podcast.cover || FALLBACK_SHOW_COVER,
          },
          mediaSources: [
            ...(clip.episode.audioUrl
              ? [
                  {
                    id: `clip-audio-${clip.episode.id}`,
                    type: "AUDIO" as const,
                    sourceType: "EXTERNAL" as const,
                    playbackMode: "NATIVE" as const,
                    externalUrl: clip.episode.audioUrl,
                    durationSeconds: clip.episode.durationSeconds || null,
                    isPrimaryAudio: true,
                  },
                ]
              : []),
            ...(clip.episode.youtubeVideoId
              ? [
                  {
                    id: `clip-video-${clip.episode.id}`,
                    type: "VIDEO" as const,
                    sourceType: "EXTERNAL" as const,
                    provider: "YOUTUBE",
                    playbackMode: "EMBED" as const,
                    externalUrl: `https://www.youtube.com/watch?v=${clip.episode.youtubeVideoId}`,
                    embedUrl: `https://www.youtube.com/embed/${clip.episode.youtubeVideoId}`,
                    durationSeconds: clip.episode.durationSeconds || null,
                    isPrimaryVideo: true,
                  },
                ]
              : []),
          ],
        };
        playEpisode(playerEp, clip.episode.audioUrl ? "AUDIO" : "VIDEO", 0);
      }
      if (destination) {
        router.push(destination);
      }
    },
    [playEpisode, router]
  );

  const canGoPrev = activeIndex > 0;
  const canGoNext = activeIndex < clips.length - 1;

  if (isInitialLoading) {
    return (
      <div className="flex h-[calc(100vh-110px)] w-full items-center justify-center bg-[#F8F9FA] dark:bg-[#0B0B0B]">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#FFBF00]" />
          <p className="text-sm font-medium text-[#6B7280] dark:text-[#9A9A9A]">
            Chargement des clips…
          </p>
        </div>
      </div>
    );
  }

  if (clips.length === 0 && totalAvailable > 0) {
    return (
      <div className="flex min-h-[calc(100vh-140px)] w-full items-center justify-center bg-[#F8F9FA] dark:bg-[#0B0B0B] px-4 py-12">
        <div className="max-w-md w-full rounded-3xl border border-[#E5E7EB] dark:border-[#242424] bg-white dark:bg-[#121212] p-8 text-center space-y-5 shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FFFBEB] dark:bg-[#1C180B] border border-[#FFBF00]/40 text-[#E5A800] dark:text-[#FFBF00]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-black text-[#0B0B0B] dark:text-white tracking-tight">
              Tu as tout vu !
            </h1>
            <p className="text-sm text-[#6B7280] dark:text-[#9A9A9A] leading-relaxed">
              Tu as regardé tous les clips disponibles.
            </p>
          </div>
          <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <button
              type="button"
              disabled={isResettingSeen}
              onClick={handleReviewAllClips}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-extrabold text-xs sm:text-sm px-6 py-2.5 shadow-sm transition-colors disabled:opacity-60"
            >
              {isResettingSeen ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RotateCcw className="h-4 w-4" />
              )}
              <span>Revoir les clips</span>
            </button>
            <Link
              href="/"
              className="w-full sm:w-auto rounded-full border border-[#E5E7EB] dark:border-[#2B2B2B] bg-[#F8F9FA] dark:bg-[#181818] text-[#0B0B0B] dark:text-white font-bold text-xs sm:text-sm px-5 py-2.5 hover:border-[#FFBF00] transition-colors"
            >
              Retour à l&apos;accueil
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (clips.length === 0) {
    return (
      <div className="flex min-h-[calc(100vh-140px)] w-full items-center justify-center bg-[#F8F9FA] dark:bg-[#0B0B0B] px-4 py-12">
        <div className="max-w-md w-full rounded-3xl border border-[#E5E7EB] dark:border-[#242424] bg-white dark:bg-[#121212] p-8 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFFBEB] dark:bg-[#1C180B] border border-[#FFBF00]/40 text-[#E5A800] dark:text-[#FFBF00]">
            <Clapperboard className="h-7 w-7" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-black text-[#0B0B0B] dark:text-white tracking-tight">
              Aucun clip publié pour l&apos;instant
            </h1>
            <p className="text-sm text-[#6B7280] dark:text-[#9A9A9A] leading-relaxed">
              Les meilleurs moments vidéo de tes émissions préférées arrivent très vite ici.
            </p>
          </div>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/"
              className="rounded-full bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-extrabold text-xs px-5 py-2.5 transition-colors"
            >
              Retour à l&apos;accueil
            </Link>
            <Link
              href="/explore"
              className="rounded-full border border-[#E5E7EB] dark:border-[#2B2B2B] bg-[#F8F9FA] dark:bg-[#181818] text-[#0B0B0B] dark:text-white font-bold text-xs px-5 py-2.5 hover:border-[#FFBF00] transition-colors"
            >
              Explorer les podcasts
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-full lg:h-[calc(100vh-64px)] w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] overflow-hidden pb-[calc(80px+env(safe-area-inset-bottom))] lg:pb-0">
      {/* Scène principale du flux vertical */}
      <div className="relative flex-1 min-w-0 h-full overflow-hidden">
        {/* Flux vertical snap */}
        <div
          ref={containerRef}
          onScroll={handleScroll}
          onWheel={dismissOnboarding}
          onTouchMove={dismissOnboarding}
          className="h-full w-full overflow-y-scroll snap-y snap-mandatory scrollbar-hide"
        >
          {clips.map((clip, idx) => (
            <ClipSlide
              key={clip.id}
              clip={clip}
              isActive={idx === activeIndex}
              isPaused={idx === activeIndex ? isActivePaused : false}
              shouldPreloadVideo={idx > activeIndex && idx <= activeIndex + 2}
              mountPlayer={idx === activeIndex || idx === activeIndex + 1}
              muted={muted}
              onAutoplayBlocked={handleAutoplayBlocked}
              onTogglePaused={() => togglePausedFor(clip.id)}
              onToggleMute={() => setMuted((v) => !v)}
              onToggleLike={handleToggleLike}
              onDoubleTapLike={handleDoubleTapLike}
              onOpenComments={handleOpenComments}
              onToggleFollow={handleToggleFollow}
              isFollowingPodcast={Boolean(clip.podcast?.id && followedPodcastIds.has(clip.podcast.id))}
              isFollowBusy={Boolean(clip.podcast?.id && followBusyIds.has(clip.podcast.id))}
              onShare={handleShare}
              onOpenEpisode={handleOpenEpisode}
              copiedClipId={copiedClipId}
            />
          ))}
        </div>

        {/* Boutons Précédent / Suivant sur desktop */}
        <div className="hidden md:flex absolute right-6 top-1/2 -translate-y-1/2 z-30 flex-col items-center gap-3">
          <button
            type="button"
            disabled={!canGoPrev}
            onClick={() => scrollToIndex(activeIndex - 1)}
            aria-label="Clip précédent"
            className="flex h-12 w-12 items-center justify-center rounded-full border border-[#E5E7EB] dark:border-[#2A2A2A] bg-white/95 dark:bg-[#161616]/95 text-[#0B0B0B] dark:text-white shadow-lg transition-all hover:border-[#FFBF00] hover:text-[#E5A800] dark:hover:text-[#FFBF00] disabled:opacity-35 disabled:cursor-not-allowed"
          >
            <ChevronUp className="h-5 w-5" />
          </button>

          <button
            type="button"
            disabled={!canGoNext && !nextCursor}
            onClick={() => scrollToIndex(activeIndex + 1)}
            aria-label="Clip suivant"
            className="flex h-12 w-12 items-center justify-center rounded-full border border-[#E5E7EB] dark:border-[#2A2A2A] bg-white/95 dark:bg-[#161616]/95 text-[#0B0B0B] dark:text-white shadow-lg transition-all hover:border-[#FFBF00] hover:text-[#E5A800] dark:hover:text-[#FFBF00] disabled:opacity-35 disabled:cursor-not-allowed"
          >
            {isLoadingMore && !canGoNext ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#FFBF00]" />
            ) : (
              <ChevronDown className="h-5 w-5" />
            )}
          </button>
        </div>

        {/* Superposition d'aide à la 1ère visite (adaptée ordinateur vs mobile) */}
        {showOnboarding && (
          <div
            role="dialog"
            aria-label="Astuces de navigation Clips"
            onClick={dismissOnboarding}
            onTouchStart={dismissOnboarding}
            className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 backdrop-blur-[2px] px-5 animate-fade-in"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="clips-onboarding-card w-full max-w-xs rounded-3xl border border-white/15 bg-black/85 backdrop-blur-xl px-6 py-6 text-center text-white shadow-2xl space-y-5"
            >
              {isDesktopPointer ? (
                <>
                  <div className="space-y-1">
                    <p className="text-sm font-extrabold text-white">
                      Naviguer dans les clips
                    </p>
                    <p className="text-xs text-white/65">
                      Tes raccourcis sur ordinateur
                    </p>
                  </div>

                  <ul className="space-y-2.5 text-left text-xs text-white/90">
                    <li className="flex items-center justify-between gap-3 rounded-xl bg-white/10 px-3 py-2">
                      <span className="font-semibold text-white">Clip suivant / précédent</span>
                      <span className="shrink-0 rounded-md bg-white/15 px-2 py-0.5 font-mono text-[11px] font-bold text-[#FFBF00]">
                        Molette / ↑ ↓
                      </span>
                    </li>
                    <li className="flex items-center justify-between gap-3 rounded-xl bg-white/10 px-3 py-2">
                      <span className="font-semibold text-white">Aimer un clip</span>
                      <span className="shrink-0 inline-flex items-center gap-1 rounded-md bg-white/15 px-2 py-0.5 text-[11px] font-bold text-white">
                        <Heart className="h-3 w-3 fill-[#FF2D55] text-[#FF2D55]" />
                        <span>À droite</span>
                      </span>
                    </li>
                    <li className="flex items-center justify-between gap-3 rounded-xl bg-white/10 px-3 py-2">
                      <span className="font-semibold text-white">Pause / Lecture</span>
                      <span className="shrink-0 rounded-md bg-white/15 px-2 py-0.5 font-mono text-[11px] font-bold text-[#FFBF00]">
                        Espace
                      </span>
                    </li>
                    <li className="flex items-center justify-between gap-3 rounded-xl bg-white/10 px-3 py-2">
                      <span className="font-semibold text-white">Couper / remettre le son</span>
                      <span className="shrink-0 rounded-md bg-white/15 px-2 py-0.5 font-mono text-[11px] font-bold text-[#FFBF00]">
                        M
                      </span>
                    </li>
                  </ul>
                </>
              ) : (
                <>
                  {/* Animation douce de flèches qui glissent vers le haut */}
                  <div className="mx-auto flex h-16 w-16 flex-col items-center justify-center rounded-full bg-white/10 border border-white/15">
                    <div className="flex flex-col items-center animate-bko-swipe-up text-[#FFBF00]">
                      <ChevronUp className="h-6 w-6 -mb-2.5" />
                      <ChevronUp className="h-6 w-6 opacity-75" />
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <p className="text-sm font-extrabold leading-snug text-white">
                      Glisse vers le haut pour voir le clip suivant
                    </p>
                    <div className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/90">
                      <Heart className="h-3.5 w-3.5 fill-[#FF2D55] text-[#FF2D55]" />
                      <span>Touche ❤️ pour aimer</span>
                    </div>
                  </div>
                </>
              )}

              <button
                type="button"
                onClick={dismissOnboarding}
                className="w-full rounded-full bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-extrabold text-xs px-5 py-2.5 transition-colors"
              >
                Compris
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Tiroir / Panneau latéral Commentaires TikTok */}
      <ClipCommentsDrawer
        clip={activeClip}
        open={commentsOpen}
        onClose={() => setCommentsOpen(false)}
        onCommentsCountChange={handleCommentsCountChange}
        onRequireAuth={handleRequireCommentAuth}
        onShowToast={showToast}
      />

      {/* Toast discret */}
      {toast && (
        <div
          role="status"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-[#141414] border border-white/15 px-4 py-2 text-xs font-semibold text-white shadow-xl"
        >
          <Check className="h-4 w-4 text-[#FFBF00] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
