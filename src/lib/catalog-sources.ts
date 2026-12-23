/** Helpers « sources » du catalogue (RSS / YouTube / RSS + YouTube / Manuel). Tolérants au contrat API. */

export type CatalogSource = "RSS" | "YOUTUBE" | "BOTH" | "MANUAL";
export type SyncStatus = "OK" | "ERROR" | "RUNNING" | "NEVER";

export const SOURCE_LABELS: Record<CatalogSource, string> = {
  RSS: "RSS",
  YOUTUBE: "YouTube",
  BOTH: "RSS + YouTube",
  MANUAL: "Manuel",
};

export function resolveSource(p: any): { source: CatalogSource; hasRss: boolean; hasYoutube: boolean } {
  const hasRss = Boolean(p?.sources?.hasRss ?? p?.hasRss ?? p?.rssFeed ?? p?.rssFeedUrl);
  const hasYoutube = Boolean(p?.sources?.hasYoutube ?? p?.hasYoutube ?? p?.youtubeChannel ?? p?.youtubeChannelId);
  const declared = String(p?.sources?.source ?? p?.source ?? "").toUpperCase();
  if (declared === "RSS" || declared === "YOUTUBE" || declared === "BOTH" || declared === "MANUAL") {
    return { source: declared as CatalogSource, hasRss: hasRss || declared === "RSS" || declared === "BOTH", hasYoutube: hasYoutube || declared === "YOUTUBE" || declared === "BOTH" };
  }
  const source: CatalogSource = hasRss && hasYoutube ? "BOTH" : hasRss ? "RSS" : hasYoutube ? "YOUTUBE" : "MANUAL";
  return { source, hasRss, hasYoutube };
}

export function resolveSyncStatus(p: any): { status: SyncStatus; at: string | null; error?: string | null } {
  const raw = String(p?.syncStatus ?? p?.rssFeed?.lastStatus ?? "").toUpperCase();
  const at: string | null = p?.lastSyncAt ?? p?.rssFeed?.lastFetchedAt ?? p?.youtubeChannel?.lastSyncedAt ?? null;
  const error = p?.lastSyncError ?? p?.rssFeed?.lastError ?? null;
  let status: SyncStatus = "NEVER";
  if (raw === "RUNNING" || raw === "SYNCING") status = "RUNNING";
  else if (raw === "ERROR" || raw === "FAILED" || error) status = "ERROR";
  else if (raw === "OK" || raw === "SUCCESS" || at) status = "OK";
  return { status, at, error };
}

export function resolveClipsCount(p: any): number {
  return Number(p?.clipsCount ?? p?._count?.clips ?? 0) || 0;
}

export function resolveEpisodesCount(p: any): number {
  return Number(p?.episodesCount ?? p?._count?.episodes ?? 0) || 0;
}

export function timeAgoFr(iso?: string | null): string {
  if (!iso) return "Jamais";
  const diff = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diff)) return "—";
  const min = Math.floor(diff / 60000);
  if (min < 1) return "À l'instant";
  if (min < 60) return `Il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `Il y a ${h} h`;
  return `Il y a ${Math.floor(h / 24)} j`;
}
