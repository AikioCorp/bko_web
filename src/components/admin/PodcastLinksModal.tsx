"use client";

import React, { useState } from "react";
import useSWR from "swr";
import { Link2, Link2Off, X, Loader2, Headphones, Video, Clapperboard } from "lucide-react";
import { adminApi } from "@/lib/api";

type EpLite = { id: string; title: string; hasAudio?: boolean; hasVideo?: boolean; linkedEpisodeId?: string | null; linkedEpisodeTitle?: string | null };
type ClipLite = { id: string; title: string; episodeId?: string | null; episode?: { id: string; title: string } | null };

/** Lier / délier épisode audio ↔ vidéo et Clip ↔ épisode pour une émission. */
export function PodcastLinksModal({ podcast, onClose }: { podcast: { id: string; name: string }; onClose: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  const { data: links, mutate: mutateLinks, isLoading: l1 } = useSWR<EpLite[]>(
    `/admin/podcasts/${podcast.id}/episode-links`,
    (u: string) => adminApi(u).then((r: any) => (Array.isArray(r.data) ? r.data : r.data?.items) || []).catch(() => []),
    { revalidateOnFocus: false }
  );
  const { data: clips, mutate: mutateClips, isLoading: l2 } = useSWR<ClipLite[]>(
    `/podcasts/${podcast.id}/clips`,
    (u: string) => adminApi(u).then((r: any) => (Array.isArray(r.data) ? r.data : r.data?.items) || []).catch(() => []),
    { revalidateOnFocus: false }
  );

  const episodes = links || [];
  const run = async (key: string, fn: () => Promise<any>) => {
    setBusy(key);
    setError("");
    try {
      await fn();
      await Promise.all([mutateLinks(), mutateClips()]);
    } catch (e: any) {
      setError(e.message || "Action impossible.");
    } finally {
      setBusy(null);
    }
  };

  const select = "bg-[#0B0B0B] border border-[#2A2A2A] rounded-md h-8 px-2 text-xs text-white outline-none focus:border-[#FFBF00] max-w-[220px]";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[#141414] border border-[#2A2A2A] text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 flex items-center justify-between px-5 py-4 border-b border-[#2A2A2A] bg-[#141414]">
          <div>
            <h2 className="text-base font-extrabold">Liens — {podcast.name}</h2>
            <p className="text-xs text-[#888888]">Audio ↔ vidéo et Clips ↔ épisode</p>
          </div>
          <button onClick={onClose} aria-label="Fermer" className="p-2 rounded-lg hover:bg-[#262626]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          {error && <p className="text-xs text-red-400">{error}</p>}

          <section className="space-y-2">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Headphones className="w-4 h-4 text-[#FFBF00]" /> Épisodes audio ↔ vidéo
            </h3>
            {l1 ? (
              <Loader2 className="w-5 h-5 animate-spin text-[#FFBF00]" />
            ) : episodes.length === 0 ? (
              <p className="text-xs text-[#757575]">Aucun épisode à relier.</p>
            ) : (
              episodes.map((ep) => {
                const others = episodes.filter((o) => o.id !== ep.id && !o.linkedEpisodeId);
                return (
                  <div key={ep.id} className="flex items-center gap-2 rounded-lg bg-[#171717] border border-[#2A2A2A] p-2.5">
                    <span className="shrink-0 text-[#FFBF00]">{ep.hasVideo && !ep.hasAudio ? <Video className="w-4 h-4" /> : <Headphones className="w-4 h-4" />}</span>
                    <span className="flex-1 min-w-0 text-xs font-semibold truncate">{ep.title}</span>
                    {ep.linkedEpisodeId ? (
                      <>
                        <span className="text-[11px] text-[#B8B8B8] truncate max-w-[200px]">↔ {ep.linkedEpisodeTitle || ep.linkedEpisodeId}</span>
                        <button
                          disabled={busy === ep.id}
                          onClick={() => run(ep.id, () => adminApi(`/admin/episodes/${ep.id}/unlink`, { method: "POST" }))}
                          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md border border-[#2A2A2A] text-xs hover:bg-[#262626] disabled:opacity-50"
                        >
                          <Link2Off className="w-3.5 h-3.5" /> Délier
                        </button>
                      </>
                    ) : (
                      <select
                        className={select}
                        defaultValue=""
                        disabled={busy === ep.id || others.length === 0}
                        onChange={(e) => {
                          const target = e.target.value;
                          if (target) run(ep.id, () => adminApi(`/admin/episodes/${ep.id}/link`, { method: "POST", body: JSON.stringify({ targetEpisodeId: target }) }));
                        }}
                      >
                        <option value="">Lier à…</option>
                        {others.map((o) => (
                          <option key={o.id} value={o.id}>{o.title}</option>
                        ))}
                      </select>
                    )}
                  </div>
                );
              })
            )}
          </section>

          <section className="space-y-2">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Clapperboard className="w-4 h-4 text-[#FFBF00]" /> Clips ↔ épisode
            </h3>
            {l2 ? (
              <Loader2 className="w-5 h-5 animate-spin text-[#FFBF00]" />
            ) : (clips || []).length === 0 ? (
              <p className="text-xs text-[#757575]">Aucun clip pour cette émission.</p>
            ) : (
              (clips || []).map((c) => {
                const current = c.episodeId || c.episode?.id || "";
                return (
                  <div key={c.id} className="flex items-center gap-2 rounded-lg bg-[#171717] border border-[#2A2A2A] p-2.5">
                    <span className="flex-1 min-w-0 text-xs font-semibold truncate">{c.title}</span>
                    <select
                      className={select}
                      value={current}
                      disabled={busy === c.id}
                      onChange={(e) =>
                        run(c.id, () => adminApi(`/admin/clips/${c.id}`, { method: "PUT", body: JSON.stringify({ episodeId: e.target.value || null }) }))
                      }
                    >
                      <option value="">Aucun épisode</option>
                      {episodes.map((o) => (
                        <option key={o.id} value={o.id}>{o.title}</option>
                      ))}
                    </select>
                    {current && (
                      <Link2 className="w-3.5 h-3.5 text-[#FFBF00]" aria-label="Lié" />
                    )}
                  </div>
                );
              })
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
