"use client";

import React, { useMemo, useState } from "react";
import useSWR from "swr";
import {
  BadgeCheck,
  CheckCircle2,
  XCircle,
  Radio,
  Mic2,
  RefreshCw,
  Search,
  Clock,
  AlertCircle,
  Inbox,
} from "lucide-react";
import { fetchApi } from "@/lib/api";
import { AdminAction } from "@/components/admin/AdminAccess";

type TabFilter = "all" | "podcasts" | "episodes";

export default function ReviewsPage() {
  const { data, error, isLoading, mutate } = useSWR("/admin/reviews", (url) =>
    fetchApi(url).then((r) => r.data)
  );
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState("");
  const [tab, setTab] = useState<TabFilter>("all");
  const [search, setSearch] = useState("");

  const podcasts: any[] = Array.isArray(data?.podcasts) ? data.podcasts : [];
  const episodes: any[] = Array.isArray(data?.episodes) ? data.episodes : [];
  const totalPending = podcasts.length + episodes.length;

  const filteredSections = useMemo(() => {
    const q = search.trim().toLowerCase();
    const matchItem = (item: any) => {
      if (!q) return true;
      const hay = `${item.title || ""} ${item.name || ""} ${item.podcast?.name || ""} ${item.description || ""}`.toLowerCase();
      return hay.includes(q);
    };

    const sections: Array<{
      type: "podcasts" | "episodes";
      title: string;
      icon: React.ComponentType<{ className?: string }>;
      items: any[];
    }> = [];

    if (tab === "all" || tab === "podcasts") {
      sections.push({
        type: "podcasts",
        title: "Émissions en attente",
        icon: Radio,
        items: podcasts.filter(matchItem),
      });
    }
    if (tab === "all" || tab === "episodes") {
      sections.push({
        type: "episodes",
        title: "Épisodes en attente",
        icon: Mic2,
        items: episodes.filter(matchItem),
      });
    }
    return sections;
  }, [podcasts, episodes, tab, search]);

  async function decide(type: string, id: string, decision: "APPROVE" | "REJECT") {
    setFailure("");
    setSuccess("");
    if (decision === "REJECT" && !notes[id]?.trim()) {
      setFailure("Précisez un motif dans la note avant de refuser ce contenu.");
      return;
    }
    setBusy(id);
    try {
      await fetchApi(`/admin/reviews/${type}/${id}`, {
        method: "POST",
        body: JSON.stringify({ decision, note: notes[id] }),
      });
      setSuccess(
        decision === "APPROVE"
          ? "Contenu approuvé et publié avec succès."
          : "Contenu refusé et créateur notifié."
      );
      await mutate();
    } catch (e: any) {
      setFailure(e.message || "Erreur lors de la validation.");
    } finally {
      setBusy("");
    }
  }

  return (
    <section className="max-w-6xl mx-auto space-y-6 text-[#0B0B0B] dark:text-white">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E5E7EB] dark:border-[#242424]">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#FFBF00]/15 border border-[#FFBF00]/40 text-[#9E6500] dark:text-[#FFBF00] flex items-center justify-center">
              <BadgeCheck className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#0B0B0B] dark:text-white">
              Contenus à valider
            </h1>
          </div>
          <p className="text-sm text-[#6B7280] dark:text-[#A1A1AA]">
            Examinez, approuvez ou refusez les émissions et épisodes soumis par les créateurs avant leur diffusion.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void mutate()}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#262626] text-xs font-semibold text-[#374151] dark:text-[#D4D4D8] hover:border-[#FFBF00] transition-colors self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-[#FFBF00]" : ""}`} />
          Actualiser
        </button>
      </div>

      {/* Cartes récapitulatives */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#242424]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#8E8E8E]">
            Total en attente
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#0B0B0B] dark:text-white tabular-nums">
            {totalPending}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#242424]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#8E8E8E]">
            Émissions à valider
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#9E6500] dark:text-[#FFBF00] tabular-nums">
            {podcasts.length}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#242424]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#8E8E8E]">
            Épisodes à valider
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#0B0B0B] dark:text-white tabular-nums">
            {episodes.length}
          </p>
        </div>
      </div>

      {/* Filtres & Recherche */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-[#F3F4F6] dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#242424] self-start">
          {(
            [
              { id: "all", label: `Tout (${totalPending})` },
              { id: "podcasts", label: `Émissions (${podcasts.length})` },
              { id: "episodes", label: `Épisodes (${episodes.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                tab === t.id
                  ? "bg-[#FFBF00] text-[#0B0B0B] shadow-sm"
                  : "text-[#4B5563] dark:text-[#9A9A9A] hover:text-[#0B0B0B] dark:hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrer par titre ou émission..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#242424] text-xs text-[#0B0B0B] dark:text-white placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#FFBF00]"
          />
        </div>
      </div>

      {/* Alertes */}
      {(failure || error) && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs font-semibold text-red-700 dark:text-red-300 flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{failure || "Impossible de charger la file de validation."}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Liste */}
      {!data && !error ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-xs text-[#6B7280] dark:text-[#8E8E8E]">
          <RefreshCw className="w-5 h-5 animate-spin text-[#FFBF00]" />
          <span>Chargement de la file de validation...</span>
        </div>
      ) : totalPending === 0 ? (
        <div className="py-16 px-6 text-center rounded-2xl bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#242424] space-y-2">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Inbox className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-[#0B0B0B] dark:text-white">
            Aucun contenu en attente
          </h2>
          <p className="text-xs text-[#6B7280] dark:text-[#8E8E8E] max-w-md mx-auto">
            Toutes les émissions et tous les épisodes soumis ont déjà été traités. Les nouvelles soumissions apparaîtront ici automatiquement.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {filteredSections.map((section) => {
            const Icon = section.icon;
            return (
              <div key={section.type} className="space-y-3">
                <div className="flex items-center gap-2">
                  <Icon className="w-4 h-4 text-[#9E6500] dark:text-[#FFBF00]" />
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#374151] dark:text-[#D4D4D8]">
                    {section.title} ({section.items.length})
                  </h2>
                </div>

                {section.items.length === 0 ? (
                  <p className="py-6 px-4 text-xs text-[#6B7280] dark:text-[#8E8E8E] rounded-2xl bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#242424]">
                    Aucun élément dans cette catégorie.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {section.items.map((item: any) => {
                      const cover = item.cover || item.podcast?.cover;
                      const createdAt = item.createdAt
                        ? new Date(item.createdAt).toLocaleDateString("fr-FR", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : null;

                      return (
                        <article
                          key={item.id}
                          className="p-5 rounded-2xl bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#242424] space-y-4"
                        >
                          <div className="flex items-start gap-4">
                            {cover ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={cover}
                                alt=""
                                className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[#E5E7EB] dark:border-[#262626] bg-[#F3F4F6] dark:bg-[#1A1A1A]"
                              />
                            ) : (
                              <div className="w-16 h-16 rounded-xl shrink-0 bg-[#F3F4F6] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#262626] flex items-center justify-center text-[#9E6500] dark:text-[#FFBF00]">
                                <Icon className="w-6 h-6" />
                              </div>
                            )}

                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="px-2 py-0.5 rounded-full bg-[#FFBF00]/15 text-[#9E6500] dark:text-[#FFBF00] text-[10px] font-bold uppercase tracking-wider">
                                  {section.type === "podcasts" ? "Émission" : "Épisode"}
                                </span>
                                {createdAt && (
                                  <span className="inline-flex items-center gap-1 text-[11px] text-[#6B7280] dark:text-[#8E8E8E]">
                                    <Clock className="w-3 h-3" />
                                    {createdAt}
                                  </span>
                                )}
                              </div>

                              <h3 className="text-base font-bold text-[#0B0B0B] dark:text-white">
                                {item.title || item.name}
                              </h3>

                              {item.podcast?.name && (
                                <p className="text-xs font-semibold text-[#9E6500] dark:text-[#FFBF00]">
                                  {item.podcast.name}
                                </p>
                              )}

                              {item.description && (
                                <p className="text-xs text-[#4B5563] dark:text-[#A1A1AA] line-clamp-2 leading-relaxed">
                                  {item.description}
                                </p>
                              )}
                            </div>
                          </div>

                          <AdminAction permission="reviews.edit">
                            <div className="pt-3 border-t border-[#E5E7EB] dark:border-[#242424] space-y-3">
                              <label className="block text-xs font-semibold text-[#374151] dark:text-[#D4D4D8]">
                                Note de validation ou motif du refus
                                <textarea
                                  rows={2}
                                  maxLength={2000}
                                  placeholder="Optionnel pour approuver, obligatoire en cas de refus..."
                                  value={notes[item.id] || ""}
                                  onChange={(e) =>
                                    setNotes((n) => ({ ...n, [item.id]: e.target.value }))
                                  }
                                  className="mt-1.5 block w-full rounded-xl border border-[#E5E7EB] dark:border-[#2A2A2A] bg-[#F8F9FA] dark:bg-[#0E0E0E] p-3 text-xs text-[#0B0B0B] dark:text-white placeholder:text-[#9CA3AF] outline-none focus:border-[#FFBF00]"
                                />
                              </label>

                              <div className="flex flex-wrap items-center gap-2.5">
                                <button
                                  type="button"
                                  disabled={!!busy}
                                  onClick={() => void decide(section.type, item.id, "APPROVE")}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFBF00] hover:bg-[#E5AB00] px-4 py-2 text-xs font-extrabold text-[#0B0B0B] transition-colors disabled:opacity-50"
                                >
                                  <CheckCircle2 className="w-4 h-4" />
                                  Approuver et publier
                                </button>
                                <button
                                  type="button"
                                  disabled={!!busy}
                                  onClick={() => void decide(section.type, item.id, "REJECT")}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/60 px-4 py-2 text-xs font-bold text-red-700 dark:text-red-300 transition-colors disabled:opacity-50"
                                >
                                  <XCircle className="w-4 h-4" />
                                  Refuser
                                </button>
                              </div>
                            </div>
                          </AdminAction>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
