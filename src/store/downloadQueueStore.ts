import { create } from "zustand";
import { fetchApi } from "@/lib/api";

interface DownloadQueueItem {
  id?: string;
  episodeId?: string;
  episode?: { id?: string };
  status?: string;
}

interface DownloadQueueResult {
  ok: boolean;
  message?: string;
  hasActiveMobile?: boolean;
}

interface DownloadQueueState {
  queuedEpisodeIds: Set<string>;
  pendingEpisodeIds: Set<string>;
  isLoaded: boolean;
  isLoading: boolean;
  loadQueue: () => Promise<void>;
  enqueueEpisode: (episodeId: string) => Promise<DownloadQueueResult>;
  cancelEpisode: (episodeId: string) => Promise<DownloadQueueResult>;
  isQueued: (episodeId: string) => boolean;
  isPending: (episodeId: string) => boolean;
  reset: () => void;
}

function extractQueuedIds(payload: unknown): string[] {
  const list: DownloadQueueItem[] = Array.isArray(payload)
    ? payload
    : Array.isArray((payload as { items?: DownloadQueueItem[] } | null)?.items)
    ? ((payload as { items: DownloadQueueItem[] }).items ?? [])
    : [];

  const ids: string[] = [];
  for (const item of list) {
    if (typeof item === "string") {
      ids.push(item);
      continue;
    }
    const status = (item?.status || "").toUpperCase();
    if (status && ["COMPLETED", "DONE", "CANCELLED", "CANCELED", "FAILED"].includes(status)) {
      continue;
    }
    const id = item?.episodeId || item?.episode?.id;
    if (typeof id === "string" && id.trim()) {
      ids.push(id);
    }
  }
  return ids;
}

export const useDownloadQueueStore = create<DownloadQueueState>((set, get) => ({
  queuedEpisodeIds: new Set<string>(),
  pendingEpisodeIds: new Set<string>(),
  isLoaded: false,
  isLoading: false,

  loadQueue: async () => {
    if (get().isLoading) return;
    set({ isLoading: true });
    try {
      const res = await fetchApi<unknown>("/me/download-queue");
      const ids = extractQueuedIds(res?.data);
      set({ queuedEpisodeIds: new Set(ids), isLoaded: true, isLoading: false });
    } catch {
      set({ isLoaded: true, isLoading: false });
    }
  },

  enqueueEpisode: async (episodeId: string) => {
    const prevQueued = get().queuedEpisodeIds;
    const nextQueued = new Set(prevQueued);
    nextQueued.add(episodeId);

    const nextPending = new Set(get().pendingEpisodeIds);
    nextPending.add(episodeId);

    set({ queuedEpisodeIds: nextQueued, pendingEpisodeIds: nextPending });

    try {
      const res = await fetchApi<{ message?: string; hasActiveMobile?: boolean }>(
        "/me/download-queue",
        {
          method: "POST",
          body: JSON.stringify({ episodeId }),
        }
      );
      return {
        ok: true,
        message: res?.data?.message || res?.message || "En attente sur ton téléphone",
        hasActiveMobile: res?.data?.hasActiveMobile,
      };
    } catch (err: any) {
      set({ queuedEpisodeIds: prevQueued });
      return {
        ok: false,
        message: err?.message || "Impossible d'envoyer le téléchargement sur ton téléphone.",
      };
    } finally {
      const cleanedPending = new Set(get().pendingEpisodeIds);
      cleanedPending.delete(episodeId);
      set({ pendingEpisodeIds: cleanedPending });
    }
  },

  cancelEpisode: async (episodeId: string) => {
    const prevQueued = get().queuedEpisodeIds;
    const nextQueued = new Set(prevQueued);
    nextQueued.delete(episodeId);

    const nextPending = new Set(get().pendingEpisodeIds);
    nextPending.add(episodeId);

    set({ queuedEpisodeIds: nextQueued, pendingEpisodeIds: nextPending });

    try {
      const res = await fetchApi<{ message?: string }>(
        `/me/download-queue/${encodeURIComponent(episodeId)}`,
        { method: "DELETE" }
      );
      return {
        ok: true,
        message: res?.data?.message || res?.message || "Téléchargement annulé sur ton téléphone",
      };
    } catch (err: any) {
      set({ queuedEpisodeIds: prevQueued });
      return {
        ok: false,
        message: err?.message || "Impossible d'annuler le téléchargement.",
      };
    } finally {
      const cleanedPending = new Set(get().pendingEpisodeIds);
      cleanedPending.delete(episodeId);
      set({ pendingEpisodeIds: cleanedPending });
    }
  },

  isQueued: (episodeId: string) => get().queuedEpisodeIds.has(episodeId),
  isPending: (episodeId: string) => get().pendingEpisodeIds.has(episodeId),

  reset: () =>
    set({
      queuedEpisodeIds: new Set<string>(),
      pendingEpisodeIds: new Set<string>(),
      isLoaded: false,
      isLoading: false,
    }),
}));
