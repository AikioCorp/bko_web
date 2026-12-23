export type ClipSourceType = "YOUTUBE_SHORT" | "UPLOADED_VIDEO";

export type ClipStatus = "PUBLISHED" | "DRAFT" | "ARCHIVED" | string;

export interface ClipPodcastSummary {
  id: string;
  slug: string;
  name: string;
  cover?: string | null;
}

export interface ClipEpisodeSummary {
  id: string;
  slug: string;
  title: string;
  durationSeconds?: number | null;
  audioUrl?: string | null;
  cover?: string | null;
}

export interface ClipDTO {
  id: string;
  title: string;
  description?: string | null;
  sourceType: ClipSourceType;
  youtubeVideoId?: string | null;
  videoUrl?: string | null;
  thumbnailUrl?: string | null;
  durationSeconds?: number | null;
  viewsCount: number;
  likesCount: number;
  liked: boolean;
  isFeatured: boolean;
  status?: ClipStatus;
  publishedAt?: string | null;
  podcast: ClipPodcastSummary | null;
  episode: ClipEpisodeSummary | null;
}

export interface ClipsListResponse {
  items: ClipDTO[];
  nextCursor: string | null;
  total: number;
  totalAvailable: number;
  unseenTotal: number;
}

export const SEEN_CLIPS_STORAGE_KEY = "bko_seen_clip_ids";
export const MAX_LOCAL_SEEN_CLIPS = 500;
export const MAX_EXCLUDE_CLIP_IDS = 150;

export interface ClipUploadUrlResponse {
  uploadUrl: string;
  videoUrl?: string;
  publicUrl?: string;
  fileUrl?: string;
  storageKey?: string;
  key?: string;
  headers?: Record<string, string>;
}

export interface CreateClipInput {
  title: string;
  description?: string;
  sourceType: ClipSourceType;
  youtubeUrl?: string;
  youtubeVideoId?: string;
  videoUrl?: string;
  storageKey?: string;
  thumbnailUrl?: string;
  durationSeconds?: number;
  podcastId?: string | null;
  episodeId?: string | null;
  isFeatured?: boolean;
  status?: ClipStatus;
}

export interface UpdateClipInput {
  title?: string;
  description?: string | null;
  thumbnailUrl?: string | null;
  durationSeconds?: number | null;
  podcastId?: string | null;
  episodeId?: string | null;
  isFeatured?: boolean;
  status?: ClipStatus;
}

/**
 * Extrait un ID vidéo YouTube depuis une URL Short, watch, youtu.be ou un ID brut (11 caractères).
 */
export function extractYoutubeVideoId(input?: string | null): string | null {
  const raw = (input || "").trim();
  if (!raw) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) {
    return raw;
  }

  try {
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    const url = new URL(normalized);
    const host = url.hostname.replace(/^www\./i, "").toLowerCase();

    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0] || "";
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      const segments = url.pathname.split("/").filter(Boolean);
      if ((segments[0] === "shorts" || segments[0] === "embed" || segments[0] === "live") && segments[1]) {
        return /^[a-zA-Z0-9_-]{11}$/.test(segments[1]) ? segments[1] : null;
      }
      const v = url.searchParams.get("v") || "";
      if (/^[a-zA-Z0-9_-]{11}$/.test(v)) {
        return v;
      }
    }
  } catch {
    // Fall through to regex fallback
  }

  const fallback = raw.match(/(?:shorts\/|youtu\.be\/|v=|embed\/)([a-zA-Z0-9_-]{11})/);
  return fallback ? fallback[1] : null;
}

/**
 * Construit l'URL d'intégration YouTube pour un Clip vertical.
 */
export function buildYoutubeClipEmbedUrl(youtubeVideoId: string, muted: boolean): string {
  const id = encodeURIComponent(youtubeVideoId);
  return `https://www.youtube.com/embed/${id}?autoplay=1&mute=${muted ? 1 : 0}&playsinline=1&loop=1&playlist=${id}&rel=0&modestbranding=1`;
}

/**
 * Résout la miniature d'un clip (miniature dédiée, vignette YouTube, pochette épisode ou émission).
 */
export function resolveClipThumbnail(clip: Partial<ClipDTO> | null | undefined): string | null {
  if (!clip) return null;
  if (clip.thumbnailUrl && clip.thumbnailUrl.trim()) return clip.thumbnailUrl.trim();
  if (clip.sourceType === "YOUTUBE_SHORT" && clip.youtubeVideoId) {
    return `https://i.ytimg.com/vi/${encodeURIComponent(clip.youtubeVideoId)}/hqdefault.jpg`;
  }
  if (clip.episode?.cover) return clip.episode.cover;
  if (clip.podcast?.cover) return clip.podcast.cover;
  return null;
}

/**
 * Formate une durée courte en mm:ss (ex: 45 -> "0:45", 95 -> "1:35").
 */
export function formatClipDuration(seconds?: number | null): string {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds <= 0) {
    return "";
  }
  const total = Math.round(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

/**
 * Formate un compteur compact en français (ex: 1200 -> "1,2 k").
 */
export function formatCompactCount(value?: number | null): string {
  const n = typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  if (n < 1000) return String(n);
  if (n < 1_000_000) {
    const k = n / 1000;
    return `${k >= 10 ? Math.round(k) : k.toFixed(1).replace(".", ",")} k`;
  }
  const m = n / 1_000_000;
  return `${m >= 10 ? Math.round(m) : m.toFixed(1).replace(".", ",")} M`;
}

/**
 * Construit le lien vers la page de l'épisode ou de l'émission associée au clip.
 */
export function getClipDestinationHref(clip: Pick<ClipDTO, "podcast" | "episode">): string | null {
  if (clip.episode?.slug && clip.podcast?.slug) {
    return `/podcasts/${encodeURIComponent(clip.podcast.slug)}/episodes/${encodeURIComponent(clip.episode.slug)}`;
  }
  if (clip.podcast?.slug) {
    return `/podcasts/${encodeURIComponent(clip.podcast.slug)}`;
  }
  return null;
}

export function unwrapClipPayload<T>(raw: any): T {
  if (raw && typeof raw === "object" && "data" in raw && raw.data !== undefined) {
    return raw.data as T;
  }
  return raw as T;
}

export function normalizeClipsListResponse(raw: any): ClipsListResponse {
  const payload = unwrapClipPayload<any>(raw);
  if (!payload || typeof payload !== "object") {
    return { items: [], nextCursor: null, total: 0, totalAvailable: 0, unseenTotal: 0 };
  }
  const items = Array.isArray(payload.items)
    ? payload.items
    : Array.isArray(payload)
    ? payload
    : [];
  const total = typeof payload.total === "number" && Number.isFinite(payload.total)
    ? Math.max(0, Math.floor(payload.total))
    : items.length;
  const totalAvailable =
    typeof payload.totalAvailable === "number" && Number.isFinite(payload.totalAvailable)
      ? Math.max(0, Math.floor(payload.totalAvailable))
      : total;
  const unseenTotal =
    typeof payload.unseenTotal === "number" && Number.isFinite(payload.unseenTotal)
      ? Math.max(0, Math.floor(payload.unseenTotal))
      : total;
  return {
    items: items as ClipDTO[],
    nextCursor: typeof payload.nextCursor === "string" && payload.nextCursor ? payload.nextCursor : null,
    total,
    totalAvailable,
    unseenTotal,
  };
}

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function resolveStorage(storage?: Partial<StorageLike> | null): Partial<StorageLike> | null {
  if (storage !== undefined) return storage;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Retourne la liste des IDs de clips déjà vus stockés localement (dédupliquée, du plus ancien au plus récent).
 */
export function getLocalSeenClipIds(storage?: Partial<StorageLike> | null): string[] {
  const store = resolveStorage(storage);
  if (!store?.getItem) return [];
  try {
    const raw = store.getItem(SEEN_CLIPS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const ids: string[] = [];
    for (const item of parsed) {
      if (typeof item === "string") {
        const trimmed = item.trim();
        if (trimmed && !seen.has(trimmed)) {
          seen.add(trimmed);
          ids.push(trimmed);
        }
      }
    }
    return ids.slice(-MAX_LOCAL_SEEN_CLIPS);
  } catch {
    return [];
  }
}

/**
 * Enregistre un clip comme vu en localStorage (plafonné aux 500 derniers IDs).
 */
export function markLocalClipSeen(
  id: string,
  storage?: Partial<StorageLike> | null
): string[] {
  const trimmed = (id || "").trim();
  const current = getLocalSeenClipIds(storage);
  if (!trimmed) return current;

  const next = [...current.filter((existing) => existing !== trimmed), trimmed].slice(
    -MAX_LOCAL_SEEN_CLIPS
  );

  const store = resolveStorage(storage);
  if (store?.setItem) {
    try {
      store.setItem(SEEN_CLIPS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota or privacy mode errors
    }
  }
  return next;
}

/**
 * Efface l'historique local des clips vus.
 */
export function clearLocalSeenClips(storage?: Partial<StorageLike> | null): void {
  const store = resolveStorage(storage);
  if (!store?.removeItem) return;
  try {
    store.removeItem(SEEN_CLIPS_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Sélectionne au maximum les 150 derniers IDs à envoyer dans `excludeIds` (en conservant un éventuel `startId`).
 */
export function selectExcludeClipIds(
  ids: string[],
  options?: { keepId?: string | null; max?: number }
): string[] {
  const max = options?.max ?? MAX_EXCLUDE_CLIP_IDS;
  const keepId = options?.keepId?.trim() || null;
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const raw of ids) {
    const id = typeof raw === "string" ? raw.trim() : "";
    if (!id || id === keepId || seen.has(id)) continue;
    seen.add(id);
    clean.push(id);
  }
  return clean.slice(-max);
}

/**
 * Formate le compteur réel de progression du flux (ex. "1 / 134").
 */
export function formatClipFeedCounter(
  activeIndex: number,
  totalCount: number,
  loadedCount: number
): string {
  const denominator = Math.max(
    Number.isFinite(totalCount) ? Math.floor(totalCount) : 0,
    Number.isFinite(loadedCount) ? Math.floor(loadedCount) : 0
  );
  if (denominator <= 0) return "";
  const current = Math.min(denominator, Math.max(1, Math.floor(activeIndex) + 1));
  return `${current} / ${denominator}`;
}

/**
 * Libellé discret du badge compteur pour la rangée Clips sur l'accueil.
 */
export function formatHomeClipsBadge(meta?: {
  total?: number;
  totalAvailable?: number;
  unseenTotal?: number;
} | null): string | null {
  if (!meta) return null;
  const totalAvailable =
    typeof meta.totalAvailable === "number" && meta.totalAvailable >= 0
      ? Math.floor(meta.totalAvailable)
      : typeof meta.total === "number" && meta.total >= 0
      ? Math.floor(meta.total)
      : 0;
  const unseenTotal =
    typeof meta.unseenTotal === "number" && meta.unseenTotal >= 0
      ? Math.floor(meta.unseenTotal)
      : totalAvailable;

  if (unseenTotal > 0 && totalAvailable > unseenTotal) {
    return `${formatCompactCount(unseenTotal)} nouveau${unseenTotal > 1 ? "x" : ""}`;
  }
  const count = unseenTotal > 0 ? unseenTotal : totalAvailable;
  if (count <= 0) return null;
  return `${formatCompactCount(count)} clip${count > 1 ? "s" : ""}`;
}
