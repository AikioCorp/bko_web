"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import {
  ArrowLeft,
  ExternalLink,
  RefreshCw,
  Save,
  Youtube,
  Pause,
  Play,
  Trash2,
  Send,
  Settings2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sliders,
  X,
  Image as ImageIcon,
  Camera,
} from "lucide-react";
import { fetchApi } from "@/lib/api";
import { AdminAction, useAdminAccess } from "@/components/admin/AdminAccess";
import { hasPermission } from "@/lib/admin-permissions";
import { LanguageMultiSelect } from "@/components/ui/LanguageMultiSelect";
import { buildLanguagePayload, extractLanguageCodes } from "@/lib/languages";
import { CoverImageUploader, uploadImageFile } from "@/components/media/CoverImageUploader";
import { CategoryIcon } from "@/components/ui/CategoryIcon";

type ChannelDraft = {
  channelTitle: string;
  channelDescription: string;
  syncEnabled: boolean;
  autoPublish: boolean;
  excludeShorts: boolean;
  keepManualEdits: boolean;
  filterKeywords: string;
  excludeKeywords: string;
};

type PodcastForm = {
  name: string;
  shortDescription: string;
  description: string;
  languages: string[];
  status: string;
  cover: string;
  categoryIds: string[];
};

const fromChannel = (c: any): ChannelDraft => ({
  channelTitle: c.channelTitle || "",
  channelDescription: c.channelDescription || "",
  syncEnabled: !!c.syncEnabled,
  autoPublish: c.importSettings?.autoPublish === true,
  excludeShorts: c.importSettings?.excludeShorts !== false,
  keepManualEdits: c.importSettings?.keepManualEdits !== false,
  filterKeywords: (c.importSettings?.filterKeywords || c.importSettings?.includeKeywords || []).join(", "),
  excludeKeywords: (c.importSettings?.excludeKeywords || []).join(", "),
});

const fromPodcast = (p: any): PodcastForm => ({
  name: p?.name || "",
  shortDescription: p?.shortDescription || "",
  description: p?.description || "",
  languages: extractLanguageCodes(p, "fr"),
  status: p?.status || "DRAFT",
  cover: p?.cover || "",
  categoryIds: Array.isArray(p?.categories) ? p.categories.map((c: any) => c.categoryId) : [],
});

const statusLabel = (status: string) =>
  ({
    IDLE: "À jour",
    PENDING: "En attente",
    RUNNING: "En cours",
    SYNCING: "Synchronisation",
    SUCCESS: "Terminée",
    PARTIAL: "Résultat partiel",
    ERROR: "Erreur",
    FAILED: "Échec",
    PAUSED: "Suspendue",
  }[status] || status);

const formatDate = (value?: string | null) =>
  value ? new Date(value).toLocaleString("fr-FR") : "Jamais";

const fetcher = (url: string) => fetchApi(url).then((r) => r.data);

export default function AdminYoutubeChannelPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { access } = useAdminAccess();
  const canEdit = hasPermission(access, "catalog.edit");

  const endpoint = `/admin/podcasts/${encodeURIComponent(id)}/youtube`;

  const { data: channel, error, isLoading, mutate } = useSWR(endpoint, fetcher, {
    refreshInterval: 10000,
  });
  const { data: podcastData, mutate: mutatePodcast } = useSWR(
    id ? `/admin/podcasts/${encodeURIComponent(id)}` : null,
    fetcher
  );
  const { data: episodesData, mutate: mutateEpisodes } = useSWR(
    id ? `/admin/podcasts/${encodeURIComponent(id)}/episodes` : null,
    (url: string) => fetchApi(url).then((r) => (Array.isArray(r.data) ? r.data : []))
  );
  const { data: categories } = useSWR("/admin/categories", (url: string) =>
    fetchApi(url).then((r) => (Array.isArray(r.data) ? r.data : []))
  );
  const { data: languages } = useSWR("/admin/languages", (url: string) =>
    fetchApi(url).then((r) => (Array.isArray(r.data) ? r.data : []))
  );

  const [tab, setTab] = useState<"overview" | "podcast" | "videos" | "settings" | "history">("overview");
  const [draft, setDraft] = useState<ChannelDraft | null>(null);
  const [baseline, setBaseline] = useState<ChannelDraft | null>(null);

  const [podcastForm, setPodcastForm] = useState<PodcastForm | null>(null);
  const [podcastBaseline, setPodcastBaseline] = useState<PodcastForm | null>(null);

  const [busy, setBusy] = useState("");
  const [failure, setFailure] = useState("");
  const [message, setMessage] = useState("");
  const [showPublishModal, setShowPublishModal] = useState(false);
  const headerCoverInputRef = useRef<HTMLInputElement | null>(null);

  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const {
    data: videos,
    error: videosError,
    isLoading: loadingVideos,
    mutate: mutateVideos,
  } = useSWR(
    tab === "videos" ? `${endpoint}/videos?page=${page}&q=${encodeURIComponent(query)}` : null,
    fetcher
  );

  const dirtyChannel = !!draft && JSON.stringify(draft) !== JSON.stringify(baseline);
  const dirtyPodcast =
    !!podcastForm && JSON.stringify(podcastForm) !== JSON.stringify(podcastBaseline);
  const dirty = dirtyChannel || dirtyPodcast;

  const episodes = Array.isArray(episodesData) ? episodesData : [];
  const draftEpisodes = episodes.filter((ep: any) => ep.status === "DRAFT");
  const draftCount = draftEpisodes.length;
  const isAutoPublish = channel?.importSettings?.autoPublish === true;

  useEffect(() => {
    if (channel && draft === null) {
      const next = fromChannel(channel);
      setDraft(next);
      setBaseline(next);
    }
  }, [channel, draft]);

  useEffect(() => {
    if (podcastData && podcastForm === null) {
      const next = fromPodcast(podcastData);
      setPodcastForm(next);
      setPodcastBaseline(next);
    }
  }, [podcastData, podcastForm]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const guardNavigation = (e: React.MouseEvent) => {
    if (dirty && !confirm("Quitter cette fiche sans enregistrer vos modifications ?")) {
      e.preventDefault();
    }
  };

  function changeChannel<K extends keyof ChannelDraft>(key: K, value: ChannelDraft[K]) {
    setDraft((previous) => (previous ? { ...previous, [key]: value } : previous));
    setMessage("");
  }

  function changePodcast<K extends keyof PodcastForm>(key: K, value: PodcastForm[K]) {
    setPodcastForm((previous) => (previous ? { ...previous, [key]: value } : previous));
    setMessage("");
  }

  function toggleCategory(catId: string) {
    setPodcastForm((prev) => {
      if (!prev) return prev;
      const exists = prev.categoryIds.includes(catId);
      return {
        ...prev,
        categoryIds: exists
          ? prev.categoryIds.filter((c) => c !== catId)
          : [...prev.categoryIds, catId],
      };
    });
    setMessage("");
  }

  async function saveChannelSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit || !draft || !baseline) return;
    setBusy("save");
    setFailure("");
    setMessage("");
    try {
      const body: any = {};
      for (const key of ["channelTitle", "channelDescription", "syncEnabled"] as const) {
        if (draft[key] !== baseline[key]) body[key] = draft[key];
      }
      const settings: any = {};
      for (const key of [
        "autoPublish",
        "excludeShorts",
        "keepManualEdits",
        "filterKeywords",
        "excludeKeywords",
      ] as const) {
        if (draft[key] !== baseline[key]) {
          settings[key] = key.endsWith("Keywords")
            ? (draft[key] as string)
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)
            : draft[key];
        }
      }
      if (Object.keys(settings).length) body.settings = settings;
      const result = await fetchApi(endpoint + "/settings", {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      const next = fromChannel(result.data);
      setDraft(next);
      setBaseline(next);
      await mutate();
      setMessage("Les réglages de la chaîne ont été enregistrés.");
    } catch (err: any) {
      setFailure(err.message);
    } finally {
      setBusy("");
    }
  }

  async function handleQuickCoverUpload(file: File) {
    if (!canEdit || busy) return;
    setBusy("upload-cover");
    setFailure("");
    setMessage("");
    try {
      const publicUrl = await uploadImageFile(file, "covers");
      await fetchApi(`/admin/podcasts/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify({ cover: publicUrl }),
      });
      setPodcastForm((prev) => (prev ? { ...prev, cover: publicUrl } : prev));
      setPodcastBaseline((prev) => (prev ? { ...prev, cover: publicUrl } : prev));
      await Promise.all([mutatePodcast(), mutate()]);
      setMessage("Le logo de l'émission a été mis à jour.");
    } catch (err: any) {
      setFailure(err?.message || "Impossible de mettre à jour le logo.");
    } finally {
      setBusy("");
      if (headerCoverInputRef.current) headerCoverInputRef.current.value = "";
    }
  }

  async function savePodcastInfo(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit || !podcastForm) return;
    setBusy("save-podcast");
    setFailure("");
    setMessage("");
    try {
      await fetchApi(`/admin/podcasts/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify({
          name: podcastForm.name.trim(),
          shortDescription: podcastForm.shortDescription.trim(),
          description: podcastForm.description.trim(),
          ...buildLanguagePayload(podcastForm.languages, "fr"),
          status: podcastForm.status,
          cover: podcastForm.cover.trim() || undefined,
          categoryIds: podcastForm.categoryIds,
        }),
      });
      setPodcastBaseline(podcastForm);
      await Promise.all([mutatePodcast(), mutate()]);
      setMessage("Les informations de l'émission liée ont été enregistrées.");
    } catch (err: any) {
      setFailure(err.message || "Erreur lors de l'enregistrement de l'émission.");
    } finally {
      setBusy("");
    }
  }

  async function toggleAutoPublish(nextAutoPublish: boolean) {
    if (!canEdit || !channel || busy || isAutoPublish === nextAutoPublish) return;
    setBusy("autoPublish");
    setFailure("");
    setMessage("");
    try {
      await fetchApi(endpoint + "/settings", {
        method: "PATCH",
        body: JSON.stringify({ settings: { autoPublish: nextAutoPublish } }),
      });
      setDraft((d) => (d ? { ...d, autoPublish: nextAutoPublish } : d));
      setBaseline((d) => (d ? { ...d, autoPublish: nextAutoPublish } : d));
      await mutate();
      setMessage(
        nextAutoPublish
          ? "Mode passé en « Publication automatique » pour les prochains imports."
          : "Mode passé en « Brouillons » pour les prochains imports."
      );
    } catch (err: any) {
      setFailure(err.message || "Impossible de modifier le mode de publication.");
    } finally {
      setBusy("");
    }
  }

  async function publishAllDrafts() {
    if (!canEdit || draftCount === 0 || busy) return;
    setBusy("publish-drafts");
    setFailure("");
    setMessage("");
    try {
      const ids = draftEpisodes.map((ep: any) => ep.id);
      await fetchApi("/admin/episodes/bulk-publish", {
        method: "POST",
        body: JSON.stringify({ ids }),
      });
      setShowPublishModal(false);
      await Promise.all([mutateEpisodes(), mutate(), mutateVideos()]);
      setMessage(
        `${ids.length} brouillon${ids.length > 1 ? "s" : ""} publié${ids.length > 1 ? "s" : ""} avec succès.`
      );
    } catch (err: any) {
      setFailure(err.message || "Impossible de publier les brouillons.");
    } finally {
      setBusy("");
    }
  }

  async function synchronize() {
    setBusy("sync");
    setFailure("");
    setMessage("");
    try {
      await fetchApi(endpoint + "/sync", { method: "POST" });
      setMessage("Synchronisation placée en file d’attente. Son résultat apparaîtra dans l’historique.");
      await mutate();
    } catch (err: any) {
      setFailure(err.message);
    } finally {
      setBusy("");
    }
  }

  async function toggleSync() {
    setBusy("toggle");
    setFailure("");
    try {
      const next = !channel.syncEnabled;
      await fetchApi(endpoint + "/settings", {
        method: "PATCH",
        body: JSON.stringify({ syncEnabled: next }),
      });
      setDraft((d) => (d ? { ...d, syncEnabled: next } : d));
      setBaseline((d) => (d ? { ...d, syncEnabled: next } : d));
      await mutate();
      setMessage(
        next
          ? "Synchronisation automatique réactivée."
          : "Synchronisation automatique suspendue."
      );
    } catch (err: any) {
      setFailure(err.message);
    } finally {
      setBusy("");
    }
  }

  async function disconnect() {
    if (
      !confirm(
        "Déconnecter cette chaîne ? Les épisodes déjà importés seront conservés et la synchronisation s’arrêtera."
      )
    )
      return;
    setBusy("disconnect");
    setFailure("");
    try {
      await fetchApi(endpoint, { method: "DELETE" });
      router.push("/admin/podcasts/import-youtube");
    } catch (err: any) {
      setFailure(err.message);
      setBusy("");
    }
  }

  const inputCls =
    "mt-2 w-full rounded-xl border border-[#E5E7EB] dark:border-[#2A2A2A] bg-[#F8F9FA] dark:bg-[#0B0B0B] px-3.5 py-2.5 text-sm text-[#0B0B0B] dark:text-white outline-none focus:border-[#FFBF00] disabled:opacity-60";

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24 text-[#6B7280] dark:text-[#757575]" role="status">
        <Loader2 className="w-6 h-6 animate-spin mr-2 text-[#9E6500] dark:text-[#FFBF00]" />
        Chargement de la chaîne…
      </div>
    );
  }

  if (!channel) {
    return (
      <section className="py-10 max-w-xl">
        <h1 className="text-xl font-bold text-[#0B0B0B] dark:text-white">
          {error ? "Impossible de charger cette chaîne" : "Aucune chaîne connectée"}
        </h1>
        <p className="mt-3 text-sm text-[#6B7280] dark:text-white/60">
          {error ? error.message : "Cette émission ne possède plus de connexion YouTube."}
        </p>
        <div className="mt-5 flex items-center gap-4">
          {error && (
            <button onClick={() => void mutate()} className="text-sm font-semibold text-[#9E6500] dark:text-[#FFBF00]">
              Réessayer
            </button>
          )}
          <Link className="text-sm font-semibold text-[#9E6500] dark:text-[#FFBF00] hover:underline" href="/admin/podcasts/import-youtube">
            Retour aux chaînes
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="mx-auto max-w-6xl pb-14 text-[#0B0B0B] dark:text-white">
      <Link
        href="/admin/podcasts/import-youtube"
        onClick={guardNavigation}
        className="mb-6 inline-flex items-center gap-2 text-sm text-[#6B7280] dark:text-white/60 hover:text-[#0B0B0B] dark:hover:text-white transition-colors"
      >
        <ArrowLeft size={16} />
        Toutes les chaînes YouTube
      </Link>

      {/* En-tête */}
      <header className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start gap-4 min-w-0">
          <input
            ref={headerCoverInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            disabled={!canEdit || !!busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleQuickCoverUpload(file);
            }}
          />
          {canEdit ? (
            <button
              type="button"
              onClick={() => headerCoverInputRef.current?.click()}
              disabled={!!busy}
              title="Cliquer pour changer le logo de l'émission"
              className="relative h-20 w-20 rounded-2xl overflow-hidden bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] hover:border-[#FFBF00] flex items-center justify-center shrink-0 group transition-colors cursor-pointer"
            >
              {podcastForm?.cover || podcastData?.cover || channel.thumbnailUrl ? (
                <img
                  src={podcastForm?.cover || podcastData?.cover || channel.thumbnailUrl}
                  alt={podcastData?.name || channel.channelTitle}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Youtube className="h-10 w-10 text-[#9E6500] dark:text-[#FFBF00]" />
              )}
              {busy === "upload-cover" ? (
                <span className="absolute inset-0 bg-black/75 flex items-center justify-center">
                  <Loader2 className="h-5 w-5 text-[#FFBF00] animate-spin" />
                </span>
              ) : (
                <span className="absolute inset-0 bg-black/65 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold text-white">
                  <Camera className="w-4 h-4 text-[#FFBF00]" />
                  <span>Changer</span>
                </span>
              )}
            </button>
          ) : podcastForm?.cover || podcastData?.cover || channel.thumbnailUrl ? (
            <img
              src={podcastForm?.cover || podcastData?.cover || channel.thumbnailUrl}
              alt={podcastData?.name || channel.channelTitle}
              className="h-20 w-20 rounded-2xl object-cover border border-[#E5E7EB] dark:border-[#2A2A2A] shrink-0"
            />
          ) : (
            <div className="h-20 w-20 rounded-2xl bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] flex items-center justify-center shrink-0">
              <Youtube className="h-10 w-10 text-[#9E6500] dark:text-[#FFBF00]" />
            </div>
          )}
          <div className="min-w-0">
            <p className="mb-1 text-xs font-bold uppercase tracking-wider text-[#9E6500] dark:text-[#FFBF00]">
              Chaîne YouTube
            </p>
            <h1 className="text-2xl font-extrabold text-[#0B0B0B] dark:text-white truncate">{channel.channelTitle}</h1>
            <p className="mt-1.5 text-sm text-[#4B5563] dark:text-[#B8B8B8]">
              Émission liée :{" "}
              <span className="text-[#0B0B0B] dark:text-white font-semibold">
                {podcastData?.name || channel.podcast?.name || "Émission"}
              </span>
            </p>
            <p className="mt-1 break-all text-xs text-[#6B7280] dark:text-white/45 font-mono">{channel.channelId}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href={`/admin/podcasts/${encodeURIComponent(id)}`}
            onClick={guardNavigation}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B0B0B] text-white hover:bg-[#222222] dark:bg-white dark:text-[#0B0B0B] dark:hover:bg-[#E5E5E5] px-4 py-2.5 text-xs font-bold transition-colors"
          >
            <Settings2 size={15} />
            Gérer l&apos;émission complète
          </Link>

          <AdminAction permission="catalog.edit">
            <button
              disabled={!!busy}
              onClick={() => void synchronize()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#FFBF00] hover:bg-[#E5AB00] px-4 py-2.5 text-xs font-bold text-[#0B0B0B] disabled:opacity-50 transition-colors"
            >
              <RefreshCw size={14} className={busy === "sync" ? "animate-spin" : ""} />
              {busy === "sync" ? "Planification…" : "Synchroniser"}
            </button>
          </AdminAction>

          <AdminAction permission="catalog.edit">
            <button
              disabled={!!busy}
              onClick={() => void toggleSync()}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] dark:border-[#2A2A2A] bg-[#F8F9FA] dark:bg-[#0B0B0B] hover:bg-[#F3F4F6] dark:hover:bg-[#222222] px-3.5 py-2.5 text-xs font-semibold text-[#0B0B0B] dark:text-white disabled:opacity-50 transition-colors"
            >
              {channel.syncEnabled ? <Pause size={14} /> : <Play size={14} />}
              {channel.syncEnabled ? "Suspendre" : "Reprendre"}
            </button>
          </AdminAction>

          <a
            href={`https://www.youtube.com/channel/${encodeURIComponent(channel.channelId)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#2A2A2A] bg-[#F8F9FA] dark:bg-[#0B0B0B] hover:bg-[#F3F4F6] dark:hover:bg-[#222222] px-3.5 py-2.5 text-xs font-semibold text-[#4B5563] dark:text-white/80 hover:text-[#0B0B0B] dark:hover:text-white transition-colors"
          >
            YouTube
            <ExternalLink size={13} />
          </a>
        </div>
      </header>

      {/* Bannière publication & brouillons */}
      <div className="mt-5 bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#888888]">
            Mode de publication :
          </span>
          <AdminAction permission="catalog.edit">
            <div className="inline-flex rounded-xl bg-[#F3F4F6] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] p-1">
              <button
                type="button"
                disabled={!!busy}
                onClick={() => void toggleAutoPublish(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  isAutoPublish
                    ? "bg-[#FFBF00] text-[#0B0B0B]"
                    : "text-[#4B5563] dark:text-[#A0A0A0] hover:text-[#0B0B0B] dark:hover:text-white"
                }`}
              >
                Publication automatique
              </button>
              <button
                type="button"
                disabled={!!busy}
                onClick={() => void toggleAutoPublish(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  !isAutoPublish
                    ? "bg-white dark:bg-[#262626] text-[#0B0B0B] dark:text-white border border-[#E5E7EB] dark:border-transparent"
                    : "text-[#4B5563] dark:text-[#A0A0A0] hover:text-[#0B0B0B] dark:hover:text-white"
                }`}
              >
                Brouillons
              </button>
            </div>
          </AdminAction>
          {busy === "autoPublish" && (
            <Loader2 className="w-4 h-4 animate-spin text-[#9E6500] dark:text-[#FFBF00]" />
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-[#4B5563] dark:text-[#A0A0A0]">
            {draftCount > 0
              ? `${draftCount} brouillon${draftCount > 1 ? "s" : ""} en attente`
              : "Aucun brouillon en attente"}
          </span>
          <AdminAction permission="catalog.edit">
            <button
              type="button"
              disabled={draftCount === 0 || !!busy}
              onClick={() => setShowPublishModal(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-[#E5E7EB] dark:disabled:bg-[#262626] disabled:text-[#9CA3AF] dark:disabled:text-[#666666] px-4 py-2 text-xs font-bold text-white transition-colors"
            >
              <Send size={14} />
              Publier les brouillons{draftCount > 0 ? ` (${draftCount})` : ""}
            </button>
          </AdminAction>
        </div>
      </div>

      {/* Alertes */}
      {(failure || error) && (
        <div
          role="alert"
          className="mt-4 p-4 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 text-sm text-red-700 dark:text-red-400 flex items-center gap-2.5"
        >
          <AlertCircle size={16} className="shrink-0" />
          <span>
            {failure || "Actualisation impossible. Les dernières données connues restent affichées."}
          </span>
        </div>
      )}
      {message && (
        <div
          role="status"
          className="mt-4 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-2.5"
        >
          <CheckCircle2 size={16} className="shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {dirty && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 dark:bg-[#FFBF00]/10 border border-amber-200 dark:border-[#FFBF00]/30 p-4 text-sm text-[#9E6500] dark:text-[#FFBF00]">
          <p>Modifications non enregistrées.</p>
          <button
            type="button"
            onClick={() => {
              if (channel) {
                const next = fromChannel(channel);
                setDraft(next);
                setBaseline(next);
              }
              if (podcastData) {
                const nextP = fromPodcast(podcastData);
                setPodcastForm(nextP);
                setPodcastBaseline(nextP);
              }
            }}
            className="underline font-semibold"
          >
            Annuler les modifications
          </button>
        </div>
      )}

      {/* Onglets */}
      <nav
        aria-label="Sections de la chaîne"
        className="mt-6 flex gap-6 overflow-x-auto border-b border-[#E5E7EB] dark:border-[#2A2A2A]"
      >
        {(
          [
            ["overview", "Vue d’ensemble"],
            ["podcast", "Émission liée"],
            ["videos", "Vidéos importées"],
            ["settings", "Réglages YouTube"],
            ["history", "Historique"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-current={tab === key ? "page" : undefined}
            onClick={() => setTab(key)}
            className={`shrink-0 border-b-2 pb-3 text-sm font-semibold transition-colors ${
              tab === key
                ? "border-[#9E6500] dark:border-[#FFBF00] text-[#9E6500] dark:text-[#FFBF00]"
                : "border-transparent text-[#6B7280] dark:text-[#757575] hover:text-[#0B0B0B] dark:hover:text-white"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* ONGLET: VUE D'ENSEMBLE */}
      {tab === "overview" && (
        <section className="mt-7 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["État", statusLabel(channel.syncStatus)],
              ["Synchronisation auto", channel.syncEnabled ? "Activée" : "Désactivée"],
              ["Vidéos référencées", channel._count?.importedVideos ?? 0],
              ["Dernière synchronisation", formatDate(channel.lastSyncAt)],
            ].map(([label, value]) => (
              <div
                key={String(label)}
                className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-4"
              >
                <p className="text-xs text-[#6B7280] dark:text-[#757575]">{label}</p>
                <p className="mt-1.5 text-lg font-bold text-[#0B0B0B] dark:text-white">{value}</p>
              </div>
            ))}
          </div>

          {channel.errorMessage && (
            <div className="rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 p-4">
              <p className="font-semibold text-red-700 dark:text-red-400 text-sm">Dernière erreur</p>
              <p className="mt-1.5 whitespace-pre-wrap break-words text-sm text-red-600 dark:text-red-300">
                {channel.errorMessage}
              </p>
            </div>
          )}

          <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-5 space-y-3">
            <h2 className="text-base font-bold text-[#0B0B0B] dark:text-white">À propos de cette connexion</h2>
            <p className="whitespace-pre-wrap break-words text-sm leading-6 text-[#4B5563] dark:text-[#B8B8B8]">
              {channel.channelDescription || "Aucune description renseignée."}
            </p>
            <div className="pt-3 border-t border-[#E5E7EB] dark:border-[#2A2A2A] flex flex-wrap gap-6 text-xs text-[#4B5563] dark:text-[#A0A0A0]">
              <span>
                Nouveaux épisodes :{" "}
                <strong className="text-[#0B0B0B] dark:text-white">
                  {isAutoPublish ? "Publication automatique" : "Brouillon"}
                </strong>
              </span>
              <span>
                Prochaine vérification :{" "}
                <strong className="text-[#0B0B0B] dark:text-white">
                  {channel.syncEnabled
                    ? channel.nextSyncAt
                      ? formatDate(channel.nextSyncAt)
                      : "En attente"
                    : "Désactivée"}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <AdminAction permission="catalog.edit">
              <Link
                href={`/admin/podcasts/import-youtube?podcastId=${encodeURIComponent(id)}&archives=1`}
                onClick={guardNavigation}
                className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] dark:border-[#2A2A2A] bg-white dark:bg-[#171717] hover:bg-[#F3F4F6] dark:hover:bg-[#222222] px-4 py-2.5 text-sm font-semibold text-[#0B0B0B] dark:text-white transition-colors"
              >
                Parcourir et importer les archives
              </Link>
            </AdminAction>
            <button
              type="button"
              onClick={() => setTab("podcast")}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] dark:border-[#2A2A2A] bg-white dark:bg-[#171717] hover:bg-[#F3F4F6] dark:hover:bg-[#222222] px-4 py-2.5 text-sm font-semibold text-[#9E6500] dark:text-[#FFBF00] transition-colors"
            >
              <Sliders size={15} />
              Modifier les infos de l&apos;émission liée
            </button>
          </div>
        </section>
      )}

      {/* ONGLET: ÉMISSION LIÉE */}
      {tab === "podcast" && (
        <section className="mt-7 max-w-3xl">
          {!podcastForm ? (
            <div className="py-12 flex items-center text-sm text-[#6B7280] dark:text-[#757575]">
              <Loader2 className="w-5 h-5 animate-spin mr-2 text-[#9E6500] dark:text-[#FFBF00]" />
              Chargement des informations de l&apos;émission…
            </div>
          ) : (
            <form
              onSubmit={savePodcastInfo}
              className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] dark:border-[#2A2A2A] pb-4">
                <div>
                  <h2 className="text-base font-bold text-[#0B0B0B] dark:text-white">Informations de l&apos;émission liée</h2>
                  <p className="text-xs text-[#6B7280] dark:text-[#757575] mt-0.5">
                    Modifiez directement la fiche publique de l&apos;émission sans quitter cette page.
                  </p>
                </div>
                <Link
                  href={`/admin/podcasts/${encodeURIComponent(id)}`}
                  onClick={guardNavigation}
                  className="text-xs font-bold text-[#9E6500] dark:text-[#FFBF00] hover:underline"
                >
                  Ouvrir la fiche complète →
                </Link>
              </div>

              <fieldset disabled={!canEdit || !!busy} className="space-y-5 disabled:opacity-70">
                <div>
                  <label className="block text-xs font-bold text-[#4B5563] dark:text-[#A0A0A0] uppercase tracking-wider">
                    Titre de l&apos;émission *
                  </label>
                  <input
                    required
                    type="text"
                    value={podcastForm.name}
                    onChange={(e) => changePodcast("name", e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#4B5563] dark:text-[#A0A0A0] uppercase tracking-wider">
                    Description courte
                  </label>
                  <input
                    type="text"
                    value={podcastForm.shortDescription}
                    onChange={(e) => changePodcast("shortDescription", e.target.value)}
                    placeholder="Une phrase résumant l'émission…"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#4B5563] dark:text-[#A0A0A0] uppercase tracking-wider">
                    Description complète
                  </label>
                  <textarea
                    rows={4}
                    value={podcastForm.description}
                    onChange={(e) => changePodcast("description", e.target.value)}
                    className={inputCls}
                  />
                </div>

                <CoverImageUploader
                  label="Logo / Image de couverture"
                  value={podcastForm.cover}
                  onChange={(url) => changePodcast("cover", url)}
                  folder="covers"
                  disabled={!canEdit || !!busy}
                />

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-[#4B5563] dark:text-[#A0A0A0] uppercase tracking-wider mb-2">
                      Langues de l&apos;émission
                    </label>
                    <LanguageMultiSelect
                      value={podcastForm.languages}
                      options={languages}
                      disabled={!canEdit || !!busy}
                      onChange={(next) => changePodcast("languages", next)}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#4B5563] dark:text-[#A0A0A0] uppercase tracking-wider">
                      Statut de l&apos;émission
                    </label>
                    <select
                      value={podcastForm.status}
                      onChange={(e) => changePodcast("status", e.target.value)}
                      className={inputCls}
                    >
                      <option value="PUBLISHED">Publié</option>
                      <option value="DRAFT">Brouillon</option>
                      <option value="PENDING">En attente</option>
                      <option value="SUSPENDED">Suspendu</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#4B5563] dark:text-[#A0A0A0] uppercase tracking-wider mb-2.5">
                    Catégories
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {categories?.map((c: any) => {
                      const selected = podcastForm.categoryIds.includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => toggleCategory(c.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                            selected
                              ? "bg-[#FFBF00]/15 border-[#FFBF00] text-[#9E6500] dark:text-[#FFBF00]"
                              : "bg-[#F8F9FA] dark:bg-[#0B0B0B] border-[#E5E7EB] dark:border-[#2A2A2A] text-[#4B5563] dark:text-[#B8B8B8] hover:border-[#D1D5DB] dark:hover:border-[#555555]"
                          }`}
                        >
                          <CategoryIcon icon={c.icon} name={c.name} />
                          <span>{c.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </fieldset>

              <AdminAction permission="catalog.edit">
                <div className="pt-3 border-t border-[#E5E7EB] dark:border-[#2A2A2A] flex items-center justify-end">
                  <button
                    type="submit"
                    disabled={!dirtyPodcast || !!busy || !podcastForm.name.trim()}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#FFBF00] hover:bg-[#E5AB00] px-5 py-2.5 text-sm font-bold text-[#0B0B0B] disabled:opacity-40 transition-colors"
                  >
                    {busy === "save-podcast" ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Save size={16} />
                    )}
                    {busy === "save-podcast" ? "Enregistrement…" : "Enregistrer l'émission"}
                  </button>
                </div>
              </AdminAction>
            </form>
          )}
        </section>
      )}

      {/* ONGLET: VIDÉOS IMPORTÉES */}
      {tab === "videos" && (
        <section className="mt-6">
          <label className="block max-w-md text-xs font-bold uppercase tracking-wider text-[#4B5563] dark:text-[#A0A0A0]">
            Rechercher une vidéo
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Titre de la vidéo…"
              className={inputCls}
            />
          </label>
          {loadingVideos && (
            <p role="status" className="py-6 text-sm text-[#6B7280] dark:text-[#757575]">
              Chargement…
            </p>
          )}
          {videosError && (
            <p role="alert" className="py-6 text-sm text-red-600 dark:text-red-400">
              Impossible de charger les vidéos.
            </p>
          )}
          <div className="mt-5 bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl divide-y divide-[#E5E7EB] dark:divide-[#2A2A2A]">
            {videos?.items?.map((video: any) => (
              <article
                key={video.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4"
              >
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-semibold text-[#0B0B0B] dark:text-white truncate">
                    {video.localEpisode?.title || video.videoTitle}
                  </h2>
                  <p className="mt-1 text-xs text-[#6B7280] dark:text-white/50">
                    {video.localEpisode?.status || "Épisode local absent"} ·{" "}
                    {formatDate(video.publishedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {video.localEpisode && (
                    <Link
                      href={`/admin/episodes/${video.localEpisode.id}`}
                      onClick={guardNavigation}
                      className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2A2A] bg-[#F8F9FA] dark:bg-[#0B0B0B] hover:bg-[#F3F4F6] dark:hover:bg-[#222222] px-3 py-1.5 text-xs font-semibold text-[#0B0B0B] dark:text-white transition-colors"
                    >
                      Ouvrir l’épisode
                    </Link>
                  )}
                  <a
                    href={`https://www.youtube.com/watch?v=${encodeURIComponent(video.videoId)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Voir ${video.videoTitle} sur YouTube`}
                    className="p-2 text-[#6B7280] dark:text-white/60 hover:text-[#0B0B0B] dark:hover:text-white"
                  >
                    <ExternalLink size={16} />
                  </a>
                </div>
              </article>
            ))}
            {videos?.total === 0 && (
              <p className="p-8 text-center text-sm text-[#6B7280] dark:text-white/50">
                Aucune vidéo correspondant à cette recherche.
              </p>
            )}
          </div>
          {videos && videos.total > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-5 text-sm text-[#4B5563] dark:text-[#B8B8B8]">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
                className="disabled:opacity-30 hover:text-[#0B0B0B] dark:hover:text-white"
              >
                Précédent
              </button>
              <span>
                Page {page} · {videos.total} vidéos
              </span>
              <button
                type="button"
                disabled={page * videos.pageSize >= videos.total}
                onClick={() => setPage((p) => p + 1)}
                className="disabled:opacity-30 hover:text-[#0B0B0B] dark:hover:text-white"
              >
                Suivant
              </button>
            </div>
          )}
        </section>
      )}

      {/* ONGLET: RÉGLAGES YOUTUBE */}
      {tab === "settings" && draft && (
        <form
          onSubmit={saveChannelSettings}
          className="mt-7 max-w-3xl bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl p-6 space-y-6"
        >
          <p className="text-sm leading-6 text-[#6B7280] dark:text-white/60">
            Ces réglages concernent Bamako Podcast. Le nom de la chaîne sur YouTube et les épisodes
            déjà publiés ne sont pas modifiés.
          </p>
          <fieldset disabled={!canEdit || !!busy} className="space-y-5 disabled:opacity-70">
            <label className="block text-sm font-semibold text-[#0B0B0B] dark:text-white">
              Nom affiché de la chaîne
              <input
                required
                maxLength={200}
                value={draft.channelTitle}
                onChange={(e) => changeChannel("channelTitle", e.target.value)}
                className={inputCls}
              />
            </label>
            <label className="block text-sm font-semibold text-[#0B0B0B] dark:text-white">
              Description de la connexion
              <textarea
                maxLength={5000}
                rows={4}
                value={draft.channelDescription}
                onChange={(e) => changeChannel("channelDescription", e.target.value)}
                className={inputCls}
              />
            </label>
            <div className="space-y-3 pt-1">
              {(
                [
                  ["syncEnabled", "Importer automatiquement les prochaines publications"],
                  ["autoPublish", "Publier directement les nouveaux épisodes"],
                  ["excludeShorts", "Exclure les Shorts présumés"],
                  ["keepManualEdits", "Protéger les titres et descriptions modifiés localement"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-3 text-sm text-[#1F2937] dark:text-white/90">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[#FFBF00]"
                    checked={draft[key] as boolean}
                    onChange={(e) => changeChannel(key, e.target.checked)}
                  />
                  {label}
                </label>
              ))}
            </div>
            <p className="text-xs text-[#6B7280] dark:text-white/50">
              Si la publication directe est désactivée, les imports sont créés en brouillon.
            </p>
            <label className="block text-sm font-semibold text-[#0B0B0B] dark:text-white">
              Mots-clés à inclure
              <input
                maxLength={2000}
                placeholder="Entretien, culture…"
                value={draft.filterKeywords}
                onChange={(e) => changeChannel("filterKeywords", e.target.value)}
                className={inputCls}
              />
            </label>
            <label className="block text-sm font-semibold text-[#0B0B0B] dark:text-white">
              Mots-clés à exclure
              <input
                maxLength={2000}
                value={draft.excludeKeywords}
                onChange={(e) => changeChannel("excludeKeywords", e.target.value)}
                className={inputCls}
              />
            </label>
            <p className="text-xs text-[#6B7280] dark:text-white/50">
              Séparez les mots-clés par des virgules. Au maximum 30 expressions de 100 caractères
              par liste.
            </p>
          </fieldset>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#E5E7EB] dark:border-[#2A2A2A]">
            <AdminAction permission="catalog.delete">
              <button
                type="button"
                disabled={!!busy}
                onClick={() => void disconnect()}
                className="inline-flex items-center gap-2 text-xs font-semibold text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300"
              >
                <Trash2 size={15} />
                Déconnecter la chaîne
              </button>
            </AdminAction>

            <AdminAction permission="catalog.edit">
              <button
                type="submit"
                disabled={!dirtyChannel || !!busy}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FFBF00] hover:bg-[#E5AB00] px-5 py-2.5 text-sm font-bold text-[#0B0B0B] disabled:opacity-40 transition-colors"
              >
                <Save size={16} />
                {busy === "save" ? "Enregistrement…" : "Enregistrer les réglages"}
              </button>
            </AdminAction>
          </div>
        </form>
      )}

      {/* ONGLET: HISTORIQUE */}
      {tab === "history" && (
        <section className="mt-7">
          <h2 className="text-base font-bold text-[#0B0B0B] dark:text-white">Les 10 dernières synchronisations</h2>
          <div className="mt-4 bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl divide-y divide-[#E5E7EB] dark:divide-[#2A2A2A]">
            {channel.syncRuns?.map((run: any) => (
              <article key={run.id} className="p-4">
                <div className="flex flex-wrap justify-between gap-3 text-sm">
                  <p className="font-semibold text-[#0B0B0B] dark:text-white">{statusLabel(run.status)}</p>
                  <p className="text-xs text-[#6B7280] dark:text-white/50">{formatDate(run.startedAt)}</p>
                </div>
                <p className="mt-2 text-xs text-[#4B5563] dark:text-white/60">
                  {run.videosDiscovered} découvertes · {run.videosImported} importées ·{" "}
                  {run.videosUpdated} mises à jour · {run.videosSkipped} ignorées ·{" "}
                  {run.videosFailed} erreurs
                </p>
                {run.errorMessage && (
                  <p className="mt-2 whitespace-pre-wrap break-words text-xs text-red-600 dark:text-red-400">
                    {run.errorMessage}
                  </p>
                )}
              </article>
            ))}
            {!channel.syncRuns?.length && (
              <p className="p-8 text-center text-sm text-[#6B7280] dark:text-white/50">
                Aucune synchronisation enregistrée.
              </p>
            )}
          </div>
        </section>
      )}

      {/* MODAL CONFIRMATION PUBLICATION BROUILLONS */}
      {showPublishModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !busy && setShowPublishModal(false)}
        >
          <div
            className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl max-w-md w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#0B0B0B] dark:text-white">Publier les brouillons</h3>
              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                className="text-[#6B7280] dark:text-[#757575] hover:text-[#0B0B0B] dark:hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-sm text-[#4B5563] dark:text-[#B8B8B8]">
              Vous allez publier{" "}
              <strong className="text-[#0B0B0B] dark:text-white">
                {draftCount} épisode{draftCount > 1 ? "s" : ""} en brouillon
              </strong>{" "}
              de cette émission. Ils seront immédiatement visibles sur Bamako Podcast.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={!!busy}
                onClick={() => setShowPublishModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#4B5563] dark:text-[#A0A0A0] hover:text-[#0B0B0B] dark:hover:text-white"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={!!busy}
                onClick={() => void publishAllDrafts()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white disabled:opacity-50"
              >
                {busy === "publish-drafts" ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Send size={14} />
                )}
                Confirmer la publication
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
