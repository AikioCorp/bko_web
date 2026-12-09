"use client";
import { AdminPageAccess } from "@/components/admin/AdminAccess";
import { AdminAction } from "@/components/admin/AdminAccess";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import {
  Search, Headphones, Loader2, ChevronLeft, ChevronRight, Edit2, Trash2,
  Eye, CheckCircle2, FileEdit, Clock, Archive, Plus, AlertTriangle, ImageIcon,
  ArrowUpDown, Filter, Bookmark, DownloadCloud,
} from "lucide-react";
import { adminApi } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";

const STATUS: Record<string, { label: string; cls: string }> = {
  PUBLISHED: { label: "Publié", cls: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20" },
  DRAFT: { label: "Brouillon", cls: "bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB] dark:bg-[#262626] dark:text-[#A3A3A3] dark:border-[#333333]" },
  SCHEDULED: { label: "Programmé", cls: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20" },
  PENDING_REVIEW: { label: "À valider", cls: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20" },
  REJECTED: { label: "Refusé", cls: "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20" },
  ARCHIVED: { label: "Archivé", cls: "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20" },
};

const TABS = [
  { id: "", label: "Tous", countKey: "ALL" },
  { id: "PUBLISHED", label: "Publiés", countKey: "PUBLISHED" },
  { id: "DRAFT", label: "Brouillons", countKey: "DRAFT" },
  { id: "PENDING_REVIEW", label: "À valider", countKey: "PENDING_REVIEW" },
  { id: "SCHEDULED", label: "Programmés", countKey: "SCHEDULED" },
  { id: "ARCHIVED", label: "Archivés", countKey: "ARCHIVED" },
];

const SORT_OPTIONS = [
  { id: "newest", label: "Plus récents" },
  { id: "most_listened", label: "Les plus écoutés" },
  { id: "most_saved", label: "Les plus téléchargés" },
  { id: "duration_desc", label: "Durée la plus longue" },
  { id: "duration_asc", label: "Durée la plus courte" },
  { id: "oldest", label: "Plus anciens" },
];

const LIMIT = 25;

function fmtDuration(s?: number | null) {
  if (!s) return "—";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}

export default function AdminEpisodesPage() {
  const { isAuthenticated } = useAuthStore();
  const [status, setStatus] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [podcastId, setPodcastId] = useState("");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debounced, status, sortBy, podcastId]);

  const key = isAuthenticated ? ["/admin/episodes", debounced, status, sortBy, podcastId, page] : null;
  const { data, isLoading, error, mutate } = useSWR(key, ([url, q, s, sb, pid, p]: any) =>
    adminApi(
      `${url}?page=${p}&limit=${LIMIT}&search=${encodeURIComponent(q)}&status=${s}&sortBy=${sb}&podcastId=${pid}`
    ).then((r: any) => {
      if (!r.success) throw new Error(r.message);
      return r.data;
    })
  );

  const items: any[] = data?.data || [];
  const total: number = data?.total || 0;
  const counts: Record<string, number> = data?.counts || {};
  const podcasts: Array<{ id: string; name: string; slug: string }> = data?.podcasts || [];
  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  const notify = (type: "success" | "error", text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4000);
  };

  const publish = async (ep: any) => {
    setBusyId(ep.id);
    try {
      const r = await adminApi(`/admin/episodes/${ep.id}/publish`, { method: "POST" });
      if (!r.success) throw new Error(r.message);
      notify("success", `« ${ep.title} » publié.`);
      mutate();
    } catch (e: any) {
      notify("error", e.message || "Publication impossible.");
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      const r = await adminApi(`/admin/episodes/${toDelete.id}`, { method: "DELETE" });
      if (!r.success) throw new Error(r.message);
      notify("success", "Épisode supprimé.");
      setToDelete(null);
      mutate();
    } catch (e: any) {
      notify("error", e.message || "Suppression impossible.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 w-full pb-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#222222] pb-5">
        <div>
          <h1 className="text-2xl font-bold text-[#0B0B0B] dark:text-white flex items-center gap-3">
            <Headphones className="w-6 h-6 text-[#9E6500] dark:text-[#FFBF00]" />
            Épisodes
          </h1>
          <p className="text-sm text-[#6B7280] dark:text-[#888888] mt-1">
            {total.toLocaleString("fr-FR")} épisode{total > 1 ? "s" : ""} sur l&apos;ensemble du catalogue.
          </p>
        </div>
        <AdminPageAccess href="/admin/podcasts"><Link
          href="/admin/podcasts"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFBF00] hover:bg-[#E5A800] text-[#0B0B0B] text-xs font-bold self-start sm:self-auto transition-colors"
        >
          <Plus className="w-4 h-4" />
          Ajouter via une émission
        </Link></AdminPageAccess>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs font-bold border ${
            feedback.type === "success"
              ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-[#238636]/15 dark:text-[#3fb950] dark:border-[#238636]/30"
              : "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Onglets de Statut avec compteurs dynamiques */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {TABS.map((t) => {
          const tabCount = counts[t.countKey];
          return (
            <button
              key={t.id}
              onClick={() => setStatus(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 border transition-colors flex items-center gap-1.5 ${
                status === t.id
                  ? "bg-[#0B0B0B] text-white border-[#0B0B0B] dark:bg-white dark:text-black dark:border-white"
                  : "bg-white dark:bg-[#141414] text-[#6B7280] dark:text-[#888888] hover:text-[#0B0B0B] dark:hover:text-white border-[#E5E7EB] dark:border-[#262626]"
              }`}
            >
              <span>{t.label}</span>
              {typeof tabCount === "number" && (
                <span
                  className={`px-1.5 py-0.2 rounded-md text-[10px] font-bold ${
                    status === t.id
                      ? "bg-white/20 text-white dark:bg-black/10 dark:text-black"
                      : "bg-[#F3F4F6] text-[#4B5563] dark:bg-[#202020] dark:text-[#AAAAAA]"
                  }`}
                >
                  {tabCount.toLocaleString("fr-FR")}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Barre de Filtres & Recherche */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Recherche */}
        <div className="relative sm:col-span-2 lg:col-span-2">
          <Search className="w-4 h-4 text-[#6B7280] dark:text-[#666666] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un épisode ou une émission…"
            className="w-full bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#262626] rounded-xl py-2.5 pl-10 pr-3 text-xs text-[#0B0B0B] dark:text-white outline-none focus:border-[#FFBF00] transition-colors"
          />
        </div>

        {/* Filtrer par Émission */}
        <div className="relative">
          <select
            value={podcastId}
            onChange={(e) => setPodcastId(e.target.value)}
            className="w-full bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#262626] rounded-xl py-2.5 px-3 text-xs text-[#0B0B0B] dark:text-white outline-none focus:border-[#FFBF00] appearance-none cursor-pointer"
          >
            <option value="">Toutes les émissions</option>
            {podcasts.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <Filter className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#666666] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Trier par */}
        <div className="relative">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="w-full bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#262626] rounded-xl py-2.5 px-3 text-xs text-[#0B0B0B] dark:text-white outline-none focus:border-[#FFBF00] appearance-none cursor-pointer"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
          <ArrowUpDown className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#666666] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* Tableau des épisodes */}
      <div className="bg-white dark:bg-[#111111] border border-[#E5E7EB] dark:border-[#222222] rounded-2xl overflow-hidden">
        {isLoading ? (
          <div className="h-64 flex items-center justify-center">
            <Loader2 className="w-7 h-7 text-[#9E6500] dark:text-[#FFBF00] animate-spin" />
          </div>
        ) : error ? (
          <div className="h-48 flex items-center justify-center text-sm text-red-600 dark:text-red-400">
            Erreur de chargement des épisodes.
          </div>
        ) : items.length === 0 ? (
          <div className="h-48 flex flex-col items-center justify-center text-center gap-2">
            <Headphones className="w-7 h-7 text-[#9CA3AF] dark:text-[#555555]" />
            <p className="text-sm text-[#0B0B0B] dark:text-white font-bold">Aucun épisode trouvé</p>
            <p className="text-xs text-[#6B7280] dark:text-[#888888]">Modifiez votre recherche ou vos filtres.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] dark:border-[#222222] bg-[#F8F9FA] dark:bg-transparent text-[#6B7280] dark:text-[#777777] uppercase tracking-wider text-[10px]">
                  <th className="px-5 py-3 font-semibold">Épisode</th>
                  <th className="px-3 py-3 font-semibold hidden md:table-cell">Émission</th>
                  <th className="px-3 py-3 font-semibold">Statut</th>
                  <th className="px-3 py-3 font-semibold hidden lg:table-cell">Durée</th>
                  <th className="px-3 py-3 font-semibold hidden lg:table-cell">Écoutes</th>
                  <th className="px-3 py-3 font-semibold hidden xl:table-cell">Téléchargements</th>
                  <th className="px-3 py-3 font-semibold hidden xl:table-cell">Créé le</th>
                  <th className="px-5 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#1A1A1A]">
                {items.map((ep) => {
                  const st = STATUS[ep.status] || {
                    label: ep.status,
                    cls: "bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB] dark:bg-[#262626] dark:text-[#A3A3A3] dark:border-[#333333]",
                  };
                  const cover = ep.coverImageUrl || ep.cover || ep.podcast?.cover;
                  const listens = ep.plays ?? ep._count?.plays ?? ep._count?.histories ?? 0;
                  const downloads = ep._count?.savedBy ?? 0;

                  return (
                    <tr key={ep.id} className="hover:bg-[#F3F4F6] dark:hover:bg-[#151515] transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-lg bg-[#F3F4F6] dark:bg-[#1C1C1C] border border-[#E5E7EB] dark:border-[#2A2A2A] overflow-hidden shrink-0 flex items-center justify-center">
                            {cover ? (
                              <img src={cover} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <ImageIcon className="w-4 h-4 text-[#9CA3AF] dark:text-[#555555]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <AdminPageAccess href={`/admin/episodes/${ep.id}`}><Link
                              href={`/admin/episodes/${ep.id}`}
                              className="font-bold text-[#0B0B0B] dark:text-white hover:text-[#9E6500] dark:hover:text-[#FFBF00] truncate block max-w-[260px]"
                            >
                              {ep.title}
                            </Link></AdminPageAccess>
                            {ep.isPremium && (
                              <span className="text-[10px] font-bold text-[#9E6500] dark:text-[#FFBF00]">PREMIUM</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-[#4B5563] dark:text-[#AAAAAA] hidden md:table-cell truncate max-w-[180px]">
                        {ep.podcast?.name || "—"}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold ${st.cls}`}
                        >
                          {st.label}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-[#4B5563] dark:text-[#AAAAAA] hidden lg:table-cell">
                        {fmtDuration(ep.durationSeconds)}
                      </td>
                      <td className="px-3 py-3 text-[#0B0B0B] dark:text-white font-medium hidden lg:table-cell">
                        {listens.toLocaleString("fr-FR")}
                      </td>
                      <td className="px-3 py-3 text-[#4B5563] dark:text-[#AAAAAA] hidden xl:table-cell">
                        {downloads.toLocaleString("fr-FR")}
                      </td>
                      <td className="px-3 py-3 text-[#6B7280] dark:text-[#777777] hidden xl:table-cell">
                        {ep.createdAt ? new Date(ep.createdAt).toLocaleDateString("fr-FR") : "—"}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {ep.status !== "PUBLISHED" && (
                            <AdminAction permission="catalog.edit"><button
                              onClick={() => publish(ep)}
                              disabled={busyId === ep.id}
                              title="Publier"
                              className="p-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 dark:text-emerald-400 disabled:opacity-50 transition-colors"
                            >
                              {busyId === ep.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              )}
                            </button></AdminAction>
                          )}
                          {ep.podcast?.slug && ep.status === "PUBLISHED" && (
                            <Link
                              href={`/podcasts/${ep.podcast.slug}/episodes/${ep.slug}`}
                              target="_blank"
                              title="Voir sur le site"
                              className="p-2 rounded-lg bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#4B5563] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] dark:text-[#AAAAAA] transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </Link>
                          )}
                          <AdminPageAccess href={`/admin/episodes/${ep.id}`}><Link
                            href={`/admin/episodes/${ep.id}`}
                            title="Modifier"
                            className="p-2 rounded-lg bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#9E6500] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] dark:text-[#FFBF00] transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </Link></AdminPageAccess>
                          <AdminAction permission="catalog.delete"><button
                            onClick={() => setToDelete(ep)}
                            title="Supprimer"
                            className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-500/10 dark:hover:bg-red-500/20 dark:text-red-400 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button></AdminAction>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {total > LIMIT && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-[#E5E7EB] dark:border-[#222222] text-xs text-[#6B7280] dark:text-[#888888]">
            <span>
              Page {page} / {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="p-2 rounded-lg bg-[#F3F4F6] dark:bg-[#1C1C1C] disabled:opacity-40 hover:bg-[#E5E7EB] dark:hover:bg-[#262626] text-[#0B0B0B] dark:text-white transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="p-2 rounded-lg bg-[#F3F4F6] dark:bg-[#1C1C1C] disabled:opacity-40 hover:bg-[#E5E7EB] dark:hover:bg-[#262626] text-[#0B0B0B] dark:text-white transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal confirmation suppression */}
      {toDelete && (
        <div
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) setToDelete(null);
          }}
          className="fixed inset-0 z-50 bg-black/60 dark:bg-black/80 flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#262626] rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-600 dark:text-red-400">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="font-bold text-[#0B0B0B] dark:text-white text-base">Supprimer cet épisode ?</h3>
            </div>
            <p className="text-xs text-[#6B7280] dark:text-[#888888] leading-relaxed">
              Vous êtes sur le point de supprimer définitivement « <span className="text-[#0B0B0B] dark:text-white font-semibold">{toDelete.title}</span> ». Cette action est irréversible.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setToDelete(null)}
                className="px-4 py-2 rounded-xl bg-[#F3F4F6] hover:bg-[#E5E7EB] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-xs font-semibold text-[#0B0B0B] dark:text-white transition-colors"
              >
                Annuler
              </button>
              <AdminAction permission="catalog.delete"><button
                onClick={confirmDelete}
                disabled={deleting}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-semibold text-white flex items-center gap-2 disabled:opacity-50 transition-colors"
              >
                {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Supprimer
              </button></AdminAction>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
