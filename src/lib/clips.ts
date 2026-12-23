import { fetchApi } from "@/lib/api";
import {
  clearLocalSeenClips,
  normalizeClipComment,
  normalizeClipCommentsResponse,
  normalizeClipsListResponse,
  selectExcludeClipIds,
  unwrapClipPayload,
  type ClipCommentDTO,
  type ClipCommentsListResponse,
  type ClipDTO,
  type ClipsListResponse,
  type ClipUploadUrlResponse,
  type CreateClipInput,
  type UpdateClipInput,
} from "./clips-helpers";

export * from "./clips-helpers";

/**
 * Récupère la liste publique des clips.
 * Résilient : renvoie une liste vide en cas de 404 ou d'erreur réseau pour ne jamais casser l'accueil.
 */
export async function fetchClips(params: {
  limit?: number;
  cursor?: string | null;
  podcastId?: string | null;
  excludeSeen?: boolean;
  excludeIds?: string[];
} = {}): Promise<ClipsListResponse> {
  const qs = new URLSearchParams();
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.cursor) qs.set("cursor", params.cursor);
  if (params.podcastId) qs.set("podcastId", params.podcastId);
  if (params.excludeSeen) qs.set("excludeSeen", "true");
  if (params.excludeIds && params.excludeIds.length > 0) {
    const cappedIds = selectExcludeClipIds(params.excludeIds);
    if (cappedIds.length > 0) {
      qs.set("excludeIds", cappedIds.join(","));
    }
  }
  const query = qs.toString();

  try {
    const res = await fetchApi<ClipsListResponse>(`/clips${query ? `?${query}` : ""}`);
    return normalizeClipsListResponse(res);
  } catch {
    return { items: [], nextCursor: null, total: 0, totalAvailable: 0, unseenTotal: 0 };
  }
}

export async function fetchClipById(id: string): Promise<ClipDTO | null> {
  try {
    const res = await fetchApi<{ clip?: ClipDTO } | ClipDTO>(`/clips/${encodeURIComponent(id)}`);
    const payload = unwrapClipPayload<any>(res);
    if (!payload) return null;
    return (payload.clip || payload) as ClipDTO;
  } catch {
    return null;
  }
}

export async function recordClipView(
  id: string
): Promise<{ viewsCount: number; seen?: boolean } | null> {
  try {
    const res = await fetchApi<{ viewsCount: number; seen?: boolean }>(
      `/clips/${encodeURIComponent(id)}/view`,
      {
        method: "POST",
      }
    );
    const payload = unwrapClipPayload<any>(res);
    if (payload && typeof payload.viewsCount === "number") {
      return {
        viewsCount: payload.viewsCount,
        ...(typeof payload.seen === "boolean" ? { seen: payload.seen } : {}),
      };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Réinitialise l'historique des clips vus (localStorage + API si connecté).
 */
export async function clearSeenClips(options?: {
  isAuthenticated?: boolean;
}): Promise<{ cleared: number }> {
  clearLocalSeenClips();
  if (options?.isAuthenticated === false) {
    return { cleared: 0 };
  }
  try {
    const res = await fetchApi<{ cleared?: number }>("/clips/seen", {
      method: "DELETE",
    });
    const payload = unwrapClipPayload<any>(res);
    return {
      cleared: typeof payload?.cleared === "number" ? payload.cleared : 0,
    };
  } catch {
    return { cleared: 0 };
  }
}

export async function toggleClipLike(id: string): Promise<{ liked: boolean; likesCount: number }> {
  const res = await fetchApi<{ liked: boolean; likesCount: number }>(
    `/clips/${encodeURIComponent(id)}/like`,
    { method: "POST" }
  );
  const payload = unwrapClipPayload<any>(res);
  return {
    liked: Boolean(payload?.liked),
    likesCount: typeof payload?.likesCount === "number" ? payload.likesCount : 0,
  };
}

// --- API Commentaires Clips ---

export async function fetchClipComments(
  clipId: string,
  params: { limit?: number; cursor?: string | null } = {}
): Promise<ClipCommentsListResponse> {
  const qs = new URLSearchParams();
  qs.set("limit", String(params.limit ?? 20));
  if (params.cursor) qs.set("cursor", params.cursor);

  try {
    const res = await fetchApi<ClipCommentsListResponse>(
      `/clips/${encodeURIComponent(clipId)}/comments?${qs.toString()}`
    );
    return normalizeClipCommentsResponse(res);
  } catch {
    return { items: [], nextCursor: null, total: 0 };
  }
}

export async function createClipComment(
  clipId: string,
  input: { content: string; parentId?: string | null }
): Promise<{ comment: ClipCommentDTO; commentsCount: number }> {
  const body: { content: string; parentId?: string } = {
    content: input.content.trim(),
  };
  if (input.parentId) {
    body.parentId = input.parentId;
  }
  const res = await fetchApi<{ comment: ClipCommentDTO; commentsCount: number }>(
    `/clips/${encodeURIComponent(clipId)}/comments`,
    {
      method: "POST",
      body: JSON.stringify(body),
    }
  );
  const payload = unwrapClipPayload<any>(res);
  const normalized = normalizeClipComment(payload?.comment);
  if (!normalized) {
    throw new Error("Réponse commentaire invalide");
  }
  return {
    comment: normalized,
    commentsCount:
      typeof payload?.commentsCount === "number" && Number.isFinite(payload.commentsCount)
        ? Math.max(0, Math.floor(payload.commentsCount))
        : 0,
  };
}

export async function toggleClipCommentLike(
  clipId: string,
  commentId: string
): Promise<{ liked: boolean; likesCount: number }> {
  const res = await fetchApi<{ liked: boolean; likesCount: number }>(
    `/clips/${encodeURIComponent(clipId)}/comments/${encodeURIComponent(commentId)}/like`,
    { method: "POST" }
  );
  const payload = unwrapClipPayload<any>(res);
  return {
    liked: Boolean(payload?.liked),
    likesCount: typeof payload?.likesCount === "number" ? Math.max(0, payload.likesCount) : 0,
  };
}

export async function deleteClipComment(
  clipId: string,
  commentId: string
): Promise<{ deleted: boolean; commentsCount: number }> {
  const res = await fetchApi<{ deleted: boolean; commentsCount: number }>(
    `/clips/${encodeURIComponent(clipId)}/comments/${encodeURIComponent(commentId)}`,
    { method: "DELETE" }
  );
  const payload = unwrapClipPayload<any>(res);
  return {
    deleted: Boolean(payload?.deleted ?? true),
    commentsCount:
      typeof payload?.commentsCount === "number" && Number.isFinite(payload.commentsCount)
        ? Math.max(0, Math.floor(payload.commentsCount))
        : 0,
  };
}

// --- API Admin & Créateur ---

type ManageScope = "admin" | "creator";

function scopeBasePath(scope: ManageScope): string {
  return scope === "admin" ? "/admin/clips" : "/creator/clips";
}

export async function fetchManagedClips(
  scope: ManageScope,
  params: { limit?: number; cursor?: string | null; status?: string; search?: string } = {}
): Promise<ClipsListResponse> {
  const qs = new URLSearchParams();
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.cursor) qs.set("cursor", params.cursor);
  if (params.status && params.status !== "ALL") qs.set("status", params.status);
  if (params.search?.trim()) {
    qs.set("q", params.search.trim());
    qs.set("search", params.search.trim());
  }
  const query = qs.toString();

  const res = await fetchApi<ClipsListResponse>(`${scopeBasePath(scope)}${query ? `?${query}` : ""}`);
  return normalizeClipsListResponse(res);
}

export async function createManagedClip(scope: ManageScope, input: CreateClipInput): Promise<ClipDTO> {
  const res = await fetchApi<{ clip?: ClipDTO } | ClipDTO>(scopeBasePath(scope), {
    method: "POST",
    body: JSON.stringify(input),
  });
  const payload = unwrapClipPayload<any>(res);
  return (payload?.clip || payload) as ClipDTO;
}

export async function updateManagedClip(
  scope: ManageScope,
  id: string,
  input: UpdateClipInput
): Promise<ClipDTO> {
  const res = await fetchApi<{ clip?: ClipDTO } | ClipDTO>(
    `${scopeBasePath(scope)}/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    }
  );
  const payload = unwrapClipPayload<any>(res);
  return (payload?.clip || payload) as ClipDTO;
}

export async function deleteManagedClip(scope: ManageScope, id: string): Promise<void> {
  await fetchApi(`${scopeBasePath(scope)}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function requestClipUploadUrl(
  scope: ManageScope,
  params: { filename: string; contentType: string; sizeBytes?: number; kind?: "video" | "thumbnail" }
): Promise<ClipUploadUrlResponse> {
  const res = await fetchApi<ClipUploadUrlResponse>(`${scopeBasePath(scope)}/upload-url`, {
    method: "POST",
    body: JSON.stringify({
      kind: params.kind ?? (params.contentType.startsWith("image/") ? "thumbnail" : "video"),
      mimeType: params.contentType,
      contentType: params.contentType,
      filename: params.filename,
      ...(params.sizeBytes ? { sizeBytes: params.sizeBytes } : {}),
    }),
  });
  return unwrapClipPayload<ClipUploadUrlResponse>(res);
}
