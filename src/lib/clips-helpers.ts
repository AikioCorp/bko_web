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
  youtubeVideoId?: string | null;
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
  commentsCount?: number;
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
export const CLIPS_ONBOARDING_STORAGE_KEY = "bko_clips_onboarding_seen_v1";
export const MAX_LOCAL_SEEN_CLIPS = 500;
export const MAX_EXCLUDE_CLIP_IDS = 150;

export const QUICK_COMMENT_EMOJIS = ["🔥", "❤️", "👏", "😂", "🙌"] as const;

export interface ClipCommentAuthor {
  id: string;
  name: string;
  avatar?: string | null;
}

export interface ClipCommentDTO {
  id: string;
  clipId: string;
  parentId: string | null;
  content: string;
  likesCount: number;
  liked: boolean;
  repliesCount: number;
  replies: ClipCommentDTO[];
  canDelete: boolean;
  createdAt: string;
  author: ClipCommentAuthor;
}

export interface ClipCommentsListResponse {
  items: ClipCommentDTO[];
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
  return `https://www.youtube.com/embed/${id}?autoplay=1&mute=${muted ? 1 : 0}&playsinline=1&rel=0&modestbranding=1&controls=0&fs=0&iv_load_policy=3&disablekb=1&enablejsapi=1`;
}

export interface YoutubePlayerMessage {
  /** -1 non démarré, 0 terminé, 1 lecture, 2 pause, 3 mise en mémoire, 5 prêt */
  state?: number;
  currentTime?: number;
  duration?: number;
}

/**
 * Lit un message postMessage envoyé par l'iframe YouTube (API enablejsapi).
 * Retourne null si le message n'est pas un état de lecteur exploitable.
 */
export function parseYoutubePlayerMessage(raw: unknown): YoutubePlayerMessage | null {
  let data: any = raw;
  if (typeof raw === "string") {
    try {
      data = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!data || typeof data !== "object") return null;

  const out: YoutubePlayerMessage = {};
  if (data.event === "onStateChange" && typeof data.info === "number") {
    out.state = data.info;
  } else if (data.event === "infoDelivery" && data.info && typeof data.info === "object") {
    if (typeof data.info.playerState === "number") out.state = data.info.playerState;
    if (typeof data.info.currentTime === "number") out.currentTime = data.info.currentTime;
    if (typeof data.info.duration === "number") out.duration = data.info.duration;
  } else {
    return null;
  }
  return Object.keys(out).length > 0 ? out : null;
}

/**
 * Nettoie un titre de clip en retirant les tags #shorts / #short en fin de titre.
 */
export function cleanClipTitle(title?: string | null): string {
  const raw = (title || "").trim();
  if (!raw) return "";
  const cleaned = raw
    .replace(/(?:\s*[-–—|•·]*\s*#shorts?\b)+\s*$/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  return cleaned || raw;
}

/**
 * Réordonne une liste de clips en round-robin par émission afin d'éviter
 * d'enchaîner deux clips de la même émission lorsque plusieurs émissions sont disponibles.
 */
export function interleaveClipsByPodcast<
  T extends Pick<ClipDTO, "id"> & { podcast?: { id: string } | null }
>(
  clips: T[],
  options?: { pinnedFirstId?: string | null; previousPodcastId?: string | null }
): T[] {
  if (!Array.isArray(clips) || clips.length <= 1) {
    return Array.isArray(clips) ? [...clips] : [];
  }

  const pinnedFirstId = options?.pinnedFirstId?.trim() || null;
  let pinnedClip: T | null = null;
  const working: T[] = [];

  for (const clip of clips) {
    if (pinnedFirstId && !pinnedClip && clip.id === pinnedFirstId) {
      pinnedClip = clip;
    } else {
      working.push(clip);
    }
  }

  const queues = new Map<string, T[]>();
  for (const clip of working) {
    const key = clip.podcast?.id ? String(clip.podcast.id) : "__no_podcast__";
    const bucket = queues.get(key);
    if (bucket) {
      bucket.push(clip);
    } else {
      queues.set(key, [clip]);
    }
  }

  const result: T[] = [];
  let lastKey: string | null = pinnedClip
    ? pinnedClip.podcast?.id
      ? String(pinnedClip.podcast.id)
      : "__no_podcast__"
    : options?.previousPodcastId
    ? String(options.previousPodcastId)
    : null;

  if (pinnedClip) {
    result.push(pinnedClip);
  }

  const keys = Array.from(queues.keys());
  let remaining = working.length;

  while (remaining > 0) {
    let pickedKey: string | null = null;

    // 1er passage : choisir la prochaine émission disponible différente de la précédente
    for (const key of keys) {
      const bucket = queues.get(key);
      if (bucket && bucket.length > 0 && key !== lastKey) {
        pickedKey = key;
        break;
      }
    }

    // 2e passage : s'il ne reste qu'une seule émission, on la prend
    if (!pickedKey) {
      for (const key of keys) {
        const bucket = queues.get(key);
        if (bucket && bucket.length > 0) {
          pickedKey = key;
          break;
        }
      }
    }

    if (!pickedKey) break;

    const bucket = queues.get(pickedKey)!;
    const nextClip = bucket.shift()!;
    result.push(nextClip);
    lastKey = pickedKey;
    remaining--;

    // Déplace la clé utilisée en fin de liste pour garantir un vrai tour de rôle (round-robin)
    const idx = keys.indexOf(pickedKey);
    if (idx >= 0) {
      keys.splice(idx, 1);
      if (bucket.length > 0) {
        keys.push(pickedKey);
      }
    }
  }

  return result;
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

/**
 * Indique si l'utilisateur a déjà vu le tuto animé de 1ère visite sur /clips.
 */
export function hasSeenClipsOnboarding(storage?: Partial<StorageLike> | null): boolean {
  const store = resolveStorage(storage);
  if (!store?.getItem) return false;
  try {
    return store.getItem(CLIPS_ONBOARDING_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * Marque le tuto animé de 1ère visite sur /clips comme vu.
 */
export function markClipsOnboardingSeen(storage?: Partial<StorageLike> | null): void {
  const store = resolveStorage(storage);
  if (!store?.setItem) return;
  try {
    store.setItem(CLIPS_ONBOARDING_STORAGE_KEY, "1");
  } catch {
    // Ignore storage errors
  }
}

/**
 * Formate une date ISO de commentaire en date relative courte en français (ex: "il y a 5 min").
 */
export function formatRelativeCommentTime(
  isoDate?: string | null,
  nowInput?: Date | number
): string {
  if (!isoDate) return "";
  const timestamp = Date.parse(isoDate);
  if (!Number.isFinite(timestamp)) return "";
  const now =
    typeof nowInput === "number"
      ? nowInput
      : nowInput instanceof Date
      ? nowInput.getTime()
      : Date.now();
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));

  if (diffSec < 45) return "À l'instant";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `il y a ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `il y a ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `il y a ${diffDays} j`;
  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks < 5) return `il y a ${diffWeeks} sem`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `il y a ${diffMonths} mois`;
  const diffYears = Math.floor(diffDays / 365);
  return `il y a ${diffYears} an${diffYears > 1 ? "s" : ""}`;
}

export function normalizeClipComment(raw: any): ClipCommentDTO | null {
  if (!raw || typeof raw !== "object" || !raw.id) return null;
  const repliesRaw = Array.isArray(raw.replies) ? raw.replies : [];
  const replies = repliesRaw
    .map((reply: any) => normalizeClipComment(reply))
    .filter((reply: ClipCommentDTO | null): reply is ClipCommentDTO => Boolean(reply));

  const authorRaw = raw.author && typeof raw.author === "object" ? raw.author : {};
  const authorName =
    typeof authorRaw.name === "string" && authorRaw.name.trim()
      ? authorRaw.name.trim()
      : "Auditeur";

  return {
    id: String(raw.id),
    clipId: String(raw.clipId ?? ""),
    parentId: raw.parentId ? String(raw.parentId) : null,
    content: typeof raw.content === "string" ? raw.content : "",
    likesCount:
      typeof raw.likesCount === "number" && Number.isFinite(raw.likesCount)
        ? Math.max(0, Math.floor(raw.likesCount))
        : 0,
    liked: Boolean(raw.liked),
    repliesCount:
      typeof raw.repliesCount === "number" && Number.isFinite(raw.repliesCount)
        ? Math.max(replies.length, Math.floor(raw.repliesCount))
        : replies.length,
    replies,
    canDelete: Boolean(raw.canDelete),
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : new Date().toISOString(),
    author: {
      id: String(authorRaw.id ?? ""),
      name: authorName,
      avatar: typeof authorRaw.avatar === "string" && authorRaw.avatar ? authorRaw.avatar : null,
    },
  };
}

export function normalizeClipCommentsResponse(raw: any): ClipCommentsListResponse {
  const payload = unwrapClipPayload<any>(raw);
  if (!payload || typeof payload !== "object") {
    return { items: [], nextCursor: null, total: 0 };
  }
  const rawItems = Array.isArray(payload.items)
    ? payload.items
    : Array.isArray(payload)
    ? payload
    : [];
  const items = rawItems
    .map((item: any) => normalizeClipComment(item))
    .filter((item: ClipCommentDTO | null): item is ClipCommentDTO => Boolean(item));
  const total =
    typeof payload.total === "number" && Number.isFinite(payload.total)
      ? Math.max(0, Math.floor(payload.total))
      : items.length;
  return {
    items,
    nextCursor:
      typeof payload.nextCursor === "string" && payload.nextCursor ? payload.nextCursor : null,
    total,
  };
}

/**
 * Insère un nouveau commentaire racine ou une réponse dans l'arbre des commentaires.
 */
export function insertClipComment(
  comments: ClipCommentDTO[],
  comment: ClipCommentDTO
): ClipCommentDTO[] {
  if (!comment.parentId) {
    if (comments.some((c) => c.id === comment.id)) return comments;
    return [comment, ...comments];
  }
  return comments.map((item) => {
    if (item.id !== comment.parentId) return item;
    if (item.replies.some((r) => r.id === comment.id)) return item;
    return {
      ...item,
      repliesCount: item.repliesCount + 1,
      replies: [...item.replies, comment],
    };
  });
}

/**
 * Supprime un commentaire racine ou une réponse dans l'arbre des commentaires.
 */
export function removeClipComment(
  comments: ClipCommentDTO[],
  commentId: string
): ClipCommentDTO[] {
  const withoutRoot = comments.filter((item) => item.id !== commentId);
  if (withoutRoot.length !== comments.length) {
    return withoutRoot;
  }
  return comments.map((item) => {
    if (!item.replies.some((r) => r.id === commentId)) return item;
    const nextReplies = item.replies.filter((r) => r.id !== commentId);
    return {
      ...item,
      repliesCount: Math.max(nextReplies.length, item.repliesCount - 1),
      replies: nextReplies,
    };
  });
}

/**
 * Met à jour l'état J'aime d'un commentaire racine ou d'une réponse.
 */
export function updateClipCommentLike(
  comments: ClipCommentDTO[],
  commentId: string,
  liked: boolean,
  likesCount: number
): ClipCommentDTO[] {
  return comments.map((item) => {
    if (item.id === commentId) {
      return { ...item, liked, likesCount: Math.max(0, Math.floor(likesCount)) };
    }
    if (!item.replies.some((r) => r.id === commentId)) return item;
    return {
      ...item,
      replies: item.replies.map((reply) =>
        reply.id === commentId
          ? { ...reply, liked, likesCount: Math.max(0, Math.floor(likesCount)) }
          : reply
      ),
    };
  });
}
