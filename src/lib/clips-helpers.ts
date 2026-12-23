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
}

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
    return { items: [], nextCursor: null, total: 0 };
  }
  const items = Array.isArray(payload.items)
    ? payload.items
    : Array.isArray(payload)
    ? payload
    : [];
  return {
    items: items as ClipDTO[],
    nextCursor: typeof payload.nextCursor === "string" && payload.nextCursor ? payload.nextCursor : null,
    total: typeof payload.total === "number" ? payload.total : items.length,
  };
}
