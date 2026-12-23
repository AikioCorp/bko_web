"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import {
  Archive,
  Check,
  Clapperboard,
  ExternalLink,
  Eye,
  Heart,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  UploadCloud,
  Video,
  X,
  Youtube,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { fetchApi } from "@/lib/api";
import {
  createManagedClip,
  deleteManagedClip,
  extractYoutubeVideoId,
  fetchManagedClips,
  formatClipDuration,
  formatCompactCount,
  requestClipUploadUrl,
  resolveClipThumbnail,
  updateManagedClip,
  type ClipDTO,
  type ClipSourceType,
  type ClipStatus,
} from "@/lib/clips";
import { decodeHtmlEntities } from "@/lib/utils";

interface PodcastOption {
  id: string;
  slug: string;
  name: string;
}

interface EpisodeOption {
  id: string;
  slug: string;
  title: string;
}

const FALLBACK_THUMB =
  "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?q=80&w=300&auto=format&fit=crop";

const inputCls =
  "w-full rounded-xl border border-[#E5E7EB] dark:border-[#2A2A2E] bg-white dark:bg-[#141417] px-3.5 py-2.5 text-sm text-[#0B0B0B] dark:text-white placeholder-[#9CA3AF] dark:placeholder-[#6B7280] focus:border-[#FFBF00] focus:outline-none transition-colors";

function probeVideoDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    try {
      const url = URL.createObjectURL(file);
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () => {
        const d = Number.isFinite(video.duration) ? Math.round(video.duration) : null;
        URL.revokeObjectURL(url);
        resolve(d && d > 0 ? d : null);
      };
      video.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      video.src = url;
    } catch {
      resolve(null);
    }
  });
}

function uploadFileWithProgress(
  uploadUrl: string,
  file: File,
  contentType: string,
  extraHeaders: Record<string, string> | undefined,
  onProgress: (pct: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", uploadUrl, true);
    xhr.setRequestHeader("Content-Type", contentType);
    if (extraHeaders) {
      for (const [k, v] of Object.entries(extraHeaders)) {
        if (k.toLowerCase() !== "content-type") {
          xhr.setRequestHeader(k, v);
        }
      }
    }
    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable) {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        reject(new Error(`Échec de l'envoi vidéo (${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new Error("Erreur réseau pendant l'envoi vidéo."));
    xhr.send(file);
  });
}

export function ClipsManagerClient({ scope }: { scope: "admin" | "creator" }) {
  const isAdmin = scope === "admin";

  const [clips, setClips] = useState<ClipDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  // Formulaire de création
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [sourceType, setSourceType] = useState<ClipSourceType>("YOUTUBE_SHORT");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [youtubeInput, setYoutubeInput] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [durationSeconds, setDurationSeconds] = useState<string>("");
  const [podcastId, setPodcastId] = useState<string>("");
  const [episodeId, setEpisodeId] = useState<string>("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [initialStatus, setInitialStatus] = useState<ClipStatus>("PUBLISHED");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);

  // Actions ligne
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const flash = useCallback((msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3000);
  }, []);

  const loadClips = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetchManagedClips(scope, {
        limit: 50,
        status: statusFilter,
        search,
      });
      setClips(res.items);
      setTotal(res.total);
    } catch (e: any) {
      setLoadError(e?.message || "Impossible de charger les clips.");
    } finally {
      setLoading(false);
    }
  }, [scope, search, statusFilter]);

  useEffect(() => {
    loadClips();
  }, [loadClips]);

  // Liste des podcasts disponibles pour l'association
  const podcastsEndpoint = isAdmin ? "/admin/podcasts?limit=100" : "/creator/podcasts";
  const { data: podcastsRaw } = useSWR(
    podcastsEndpoint,
    (url: string) => fetchApi<any>(url).then((r) => r.data),
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );

  const podcasts: PodcastOption[] = useMemo(() => {
    const arr = Array.isArray(podcastsRaw)
      ? podcastsRaw
      : Array.isArray(podcastsRaw?.items)
      ? podcastsRaw.items
      : [];
    return arr
      .filter((p: any) => p?.id)
      .map((p: any) => ({
        id: String(p.id),
        slug: String(p.slug || p.id),
        name: decodeHtmlEntities(String(p.name || p.title || "Émission")),
      }));
  }, [podcastsRaw]);

  const selectedPodcast = useMemo(
    () => podcasts.find((p) => p.id === podcastId) || null,
    [podcastId, podcasts]
  );

  // Liste des épisodes du podcast sélectionné
  const { data: podcastDetailRaw } = useSWR(
    selectedPodcast?.slug ? `/podcasts/${encodeURIComponent(selectedPodcast.slug)}` : null,
    (url: string) => fetchApi<any>(url).then((r) => r.data),
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );

  const episodes: EpisodeOption[] = useMemo(() => {
    const arr = Array.isArray(podcastDetailRaw?.episodes) ? podcastDetailRaw.episodes : [];
    return arr
      .filter((ep: any) => ep?.id)
      .map((ep: any) => ({
        id: String(ep.id),
        slug: String(ep.slug || ep.id),
        title: decodeHtmlEntities(String(ep.title || "Épisode")),
      }));
  }, [podcastDetailRaw]);

  const parsedYoutubeId = useMemo(
    () => extractYoutubeVideoId(youtubeInput),
    [youtubeInput]
  );

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setYoutubeInput("");
    setVideoFile(null);
    setDurationSeconds("");
    setPodcastId("");
    setEpisodeId("");
    setIsFeatured(false);
    setInitialStatus("PUBLISHED");
    setUploadProgress(0);
    setFormError(null);
  };

  const handleVideoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormError(null);
    const selected = e.target.files?.[0] || null;
    setVideoFile(selected);
    if (selected) {
      const detected = await probeVideoDuration(selected);
      if (detected) setDurationSeconds(String(detected));
      if (!title.trim()) {
        setTitle(selected.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim());
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError("Ajoute un titre pour ce clip.");
      return;
    }

    if (sourceType === "YOUTUBE_SHORT" && !parsedYoutubeId) {
      setFormError("Colle un lien YouTube Short valide (ex: https://youtube.com/shorts/...).");
      return;
    }

    if (sourceType === "UPLOADED_VIDEO" && !videoFile) {
      setFormError("Sélectionne un fichier vidéo MP4 à envoyer.");
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(0);

    try {
      let uploadedVideoUrl: string | undefined;
      let uploadedStorageKey: string | undefined;

      if (sourceType === "UPLOADED_VIDEO" && videoFile) {
        const contentType = videoFile.type || "video/mp4";
        const uploadMeta = await requestClipUploadUrl(scope, {
          filename: videoFile.name,
          contentType,
          sizeBytes: videoFile.size,
        });
        if (!uploadMeta?.uploadUrl) {
          throw new Error("Impossible d'obtenir le lien d'envoi vidéo.");
        }
        await uploadFileWithProgress(
          uploadMeta.uploadUrl,
          videoFile,
          contentType,
          uploadMeta.headers,
          setUploadProgress
        );
        uploadedVideoUrl = uploadMeta.videoUrl || uploadMeta.publicUrl || uploadMeta.fileUrl;
        uploadedStorageKey = uploadMeta.storageKey || uploadMeta.key;
      }

      const durationNum = durationSeconds ? Math.max(1, Math.round(Number(durationSeconds))) : undefined;

      const created = await createManagedClip(scope, {
        title: trimmedTitle,
        description: description.trim() || undefined,
        sourceType,
        ...(sourceType === "YOUTUBE_SHORT"
          ? {
              youtubeUrl: youtubeInput.trim(),
              youtubeVideoId: parsedYoutubeId || undefined,
            }
          : {
              videoUrl: uploadedVideoUrl,
              storageKey: uploadedStorageKey,
            }),
        durationSeconds: Number.isFinite(durationNum) ? durationNum : undefined,
        podcastId: podcastId || null,
        episodeId: episodeId || null,
        ...(isAdmin ? { isFeatured } : {}),
        status: initialStatus,
      });

      setClips((prev) => [created, ...prev]);
      setTotal((prev) => prev + 1);
      resetForm();
      setIsFormOpen(false);
      flash("Clip ajouté avec succès");
    } catch (err: any) {
      setFormError(err?.message || "Erreur lors de la création du clip.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const withBusy = async (id: string, fn: () => Promise<void>) => {
    setBusyIds((prev) => new Set(prev).add(id));
    try {
      await fn();
    } finally {
      setBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const handleToggleFeatured = (clip: ClipDTO) => {
    if (!isAdmin) return;
    withBusy(clip.id, async () => {
      const updated = await updateManagedClip(scope, clip.id, {
        isFeatured: !clip.isFeatured,
      });
      setClips((prev) =>
        prev.map((c) => (c.id === clip.id ? { ...c, ...updated, isFeatured: !clip.isFeatured } : c))
      );
      flash(!clip.isFeatured ? "Clip mis en avant" : "Mise en avant retirée");
    }).catch((err) => flash(err?.message || "Action impossible"));
  };

  const handleTogglePublish = (clip: ClipDTO) => {
    const isCurrentlyPublished = (clip.status || "PUBLISHED") === "PUBLISHED";
    const nextStatus: ClipStatus = isCurrentlyPublished ? "ARCHIVED" : "PUBLISHED";

    withBusy(clip.id, async () => {
      const updated = await updateManagedClip(scope, clip.id, { status: nextStatus });
      setClips((prev) =>
        prev.map((c) => (c.id === clip.id ? { ...c, ...updated, status: nextStatus } : c))
      );
      flash(nextStatus === "PUBLISHED" ? "Clip publié" : "Clip archivé");
    }).catch((err) => flash(err?.message || "Action impossible"));
  };

  const handleDelete = (clip: ClipDTO) => {
    withBusy(clip.id, async () => {
      await deleteManagedClip(scope, clip.id);
      setClips((prev) => prev.filter((c) => c.id !== clip.id));
      setTotal((prev) => Math.max(0, prev - 1));
      setConfirmDeleteId(null);
      flash("Clip supprimé");
    }).catch((err) => flash(err?.message || "Suppression impossible"));
  };

  return (
    <div className="space-y-6 pb-12">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFBF00]/15 border border-[#FFBF00]/40 text-[#E5A800] dark:text-[#FFBF00]">
              <Clapperboard className="h-5 w-5" />
            </span>
            <h1 className="text-2xl font-black tracking-tight text-[#0B0B0B] dark:text-white">
              {isAdmin ? "Gestion des Clips" : "Mes Clips"}
            </h1>
          </div>
          <p className="mt-1 text-sm text-[#6B7280] dark:text-[#9A9A9A]">
            {isAdmin
              ? "Publie, mets en avant et gère les vidéos courtes verticales de la plateforme."
              : "Partage les meilleurs extraits vidéo (9:16) de tes émissions pour attirer de nouveaux auditeurs."}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            href="/clips"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#2A2A2E] bg-white dark:bg-[#141417] px-3.5 py-2.5 text-xs font-semibold text-[#374151] dark:text-[#D4D4D8] hover:border-[#FFBF00] transition-colors"
          >
            <span>Voir la page Clips</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>

          <button
            type="button"
            onClick={() => {
              setIsFormOpen((v) => !v);
              setFormError(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] px-4 py-2.5 text-xs font-extrabold transition-colors shadow-sm"
          >
            {isFormOpen ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span>{isFormOpen ? "Fermer" : "Nouveau clip"}</span>
          </button>
        </div>
      </div>

      {/* Formulaire de création */}
      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#E5E7EB] dark:border-[#242428] bg-white dark:bg-[#111114] p-5 md:p-6 space-y-5 shadow-sm"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#E5E7EB] dark:border-[#222226] pb-3.5">
            <h2 className="text-base font-bold text-[#0B0B0B] dark:text-white">
              Ajouter un nouveau clip
            </h2>
            <div className="inline-flex rounded-xl bg-[#F3F4F6] dark:bg-[#1A1A1E] p-1 border border-[#E5E7EB] dark:border-[#2A2A2E]">
              <button
                type="button"
                onClick={() => setSourceType("YOUTUBE_SHORT")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  sourceType === "YOUTUBE_SHORT"
                    ? "bg-[#FFBF00] text-[#0B0B0B]"
                    : "text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#0B0B0B] dark:hover:text-white"
                }`}
              >
                <Youtube className="h-3.5 w-3.5" />
                <span>YouTube Short</span>
              </button>
              <button
                type="button"
                onClick={() => setSourceType("UPLOADED_VIDEO")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  sourceType === "UPLOADED_VIDEO"
                    ? "bg-[#FFBF00] text-[#0B0B0B]"
                    : "text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#0B0B0B] dark:hover:text-white"
                }`}
              >
                <UploadCloud className="h-3.5 w-3.5" />
                <span>Vidéo MP4</span>
              </button>
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-xs font-medium text-red-700 dark:text-red-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Colonne champs */}
            <div className="lg:col-span-8 space-y-4">
              {sourceType === "YOUTUBE_SHORT" ? (
                <div className="space-y-1.5">
                  <label
                    htmlFor="clip-youtube"
                    className="block text-xs font-bold text-[#374151] dark:text-[#D4D4D8]"
                  >
                    Lien YouTube Short <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="clip-youtube"
                    type="text"
                    value={youtubeInput}
                    onChange={(e) => setYoutubeInput(e.target.value)}
                    placeholder="https://www.youtube.com/shorts/XXXXXXXXXXX"
                    className={inputCls}
                    required
                  />
                  {youtubeInput.trim() && (
                    <p
                      className={`text-[11px] font-medium ${
                        parsedYoutubeId
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      {parsedYoutubeId
                        ? `ID YouTube détecté : ${parsedYoutubeId}`
                        : "Lien YouTube non reconnu — vérifie le format"}
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label
                    htmlFor="clip-file"
                    className="block text-xs font-bold text-[#374151] dark:text-[#D4D4D8]"
                  >
                    Fichier vidéo vertical (MP4 / WebM / MOV) <span className="text-red-500">*</span>
                  </label>
                  <label
                    htmlFor="clip-file"
                    className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#D1D5DB] dark:border-[#2E2E34] bg-[#F9FAFB] dark:bg-[#141418] hover:border-[#FFBF00] p-6 cursor-pointer transition-colors text-center"
                  >
                    <UploadCloud className="h-7 w-7 text-[#E5A800] dark:text-[#FFBF00]" />
                    <span className="text-xs font-bold text-[#0B0B0B] dark:text-white">
                      {videoFile ? videoFile.name : "Clique pour choisir ta vidéo MP4"}
                    </span>
                    <span className="text-[11px] text-[#6B7280] dark:text-[#8E8E8E]">
                      Format 9:16 recommandé · jusqu&apos;à 3 minutes
                    </span>
                    <input
                      id="clip-file"
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                      onChange={handleVideoFileChange}
                      className="sr-only"
                    />
                  </label>
                  {isSubmitting && uploadProgress > 0 && (
                    <div className="space-y-1 pt-1">
                      <div className="flex justify-between text-[11px] font-semibold text-[#6B7280] dark:text-[#A1A1AA]">
                        <span>Envoi de la vidéo…</span>
                        <span className="tabular-nums">{uploadProgress}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#E5E7EB] dark:bg-[#26262A] overflow-hidden">
                        <div
                          className="h-full bg-[#FFBF00] transition-all"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="clip-title"
                  className="block text-xs font-bold text-[#374151] dark:text-[#D4D4D8]"
                >
                  Titre du clip <span className="text-red-500">*</span>
                </label>
                <input
                  id="clip-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex : Le secret des entrepreneurs à Bamako en 45 secondes"
                  className={inputCls}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="clip-description"
                  className="block text-xs font-bold text-[#374151] dark:text-[#D4D4D8]"
                >
                  Description courte (optionnel)
                </label>
                <textarea
                  id="clip-description"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Un résumé rapide du moment fort…"
                  className={`${inputCls} resize-y`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="clip-podcast"
                    className="block text-xs font-bold text-[#374151] dark:text-[#D4D4D8]"
                  >
                    Émission associée
                  </label>
                  <select
                    id="clip-podcast"
                    value={podcastId}
                    onChange={(e) => {
                      setPodcastId(e.target.value);
                      setEpisodeId("");
                    }}
                    className={inputCls}
                  >
                    <option value="">Aucune émission liée</option>
                    {podcasts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="clip-episode"
                    className="block text-xs font-bold text-[#374151] dark:text-[#D4D4D8]"
                  >
                    Épisode associé (optionnel)
                  </label>
                  <select
                    id="clip-episode"
                    value={episodeId}
                    onChange={(e) => setEpisodeId(e.target.value)}
                    disabled={!podcastId || episodes.length === 0}
                    className={`${inputCls} disabled:opacity-50`}
                  >
                    <option value="">
                      {!podcastId
                        ? "Choisis d'abord une émission"
                        : episodes.length === 0
                        ? "Aucun épisode trouvé"
                        : "Aucun épisode spécifique"}
                    </option>
                    {episodes.map((ep) => (
                      <option key={ep.id} value={ep.id}>
                        {ep.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <div className="space-y-1.5">
                  <label
                    htmlFor="clip-duration"
                    className="block text-xs font-bold text-[#374151] dark:text-[#D4D4D8]"
                  >
                    Durée (secondes)
                  </label>
                  <input
                    id="clip-duration"
                    type="number"
                    min={1}
                    max={300}
                    value={durationSeconds}
                    onChange={(e) => setDurationSeconds(e.target.value)}
                    placeholder="Ex : 45"
                    className={inputCls}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="clip-status"
                    className="block text-xs font-bold text-[#374151] dark:text-[#D4D4D8]"
                  >
                    Statut
                  </label>
                  <select
                    id="clip-status"
                    value={initialStatus}
                    onChange={(e) => setInitialStatus(e.target.value)}
                    className={inputCls}
                  >
                    <option value="PUBLISHED">Publié</option>
                    <option value="DRAFT">Brouillon</option>
                  </select>
                </div>

                {isAdmin && (
                  <label className="flex items-center gap-2.5 rounded-xl border border-[#E5E7EB] dark:border-[#2A2A2E] bg-[#F9FAFB] dark:bg-[#141418] px-3.5 py-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={isFeatured}
                      onChange={(e) => setIsFeatured(e.target.checked)}
                      className="h-4 w-4 accent-[#FFBF00] rounded"
                    />
                    <span className="text-xs font-bold text-[#0B0B0B] dark:text-white">
                      Mettre en avant
                    </span>
                  </label>
                )}
              </div>
            </div>

            {/* Aperçu 9:16 */}
            <div className="lg:col-span-4 flex flex-col items-center justify-center">
              <div className="w-[180px] aspect-[9/16] rounded-2xl overflow-hidden bg-[#0F0F12] border border-[#E5E7EB] dark:border-[#2A2A2E] relative shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    sourceType === "YOUTUBE_SHORT" && parsedYoutubeId
                      ? `https://i.ytimg.com/vi/${encodeURIComponent(parsedYoutubeId)}/hqdefault.jpg`
                      : FALLBACK_THUMB
                  }
                  alt="Aperçu"
                  className="h-full w-full object-cover opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                {durationSeconds && Number(durationSeconds) > 0 && (
                  <span className="absolute top-2.5 right-2.5 rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-bold text-white tabular-nums">
                    {formatClipDuration(Number(durationSeconds))}
                  </span>
                )}
                <div className="absolute inset-x-0 bottom-0 p-3 space-y-1">
                  {selectedPodcast && (
                    <p className="text-[10px] font-extrabold text-[#FFBF00] truncate">
                      {selectedPodcast.name}
                    </p>
                  )}
                  <p className="text-xs font-bold text-white line-clamp-2 leading-snug">
                    {title.trim() || "Aperçu de ta carte 9:16"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E5E7EB] dark:border-[#222226]">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setIsFormOpen(false);
              }}
              className="rounded-xl border border-[#E5E7EB] dark:border-[#2A2A2E] px-4 py-2.5 text-xs font-semibold text-[#4B5563] dark:text-[#A1A1AA] hover:text-[#0B0B0B] dark:hover:text-white transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] px-5 py-2.5 text-xs font-extrabold transition-colors disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Enregistrement…</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Enregistrer le clip</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Barre de recherche et filtres */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9CA3AF]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un clip par titre…"
            className={`${inputCls} pl-10`}
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filtrer par statut"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={`${inputCls} w-auto min-w-[140px]`}
          >
            <option value="ALL">Tous les statuts</option>
            <option value="PUBLISHED">Publiés</option>
            <option value="DRAFT">Brouillons</option>
            <option value="ARCHIVED">Archivés</option>
          </select>

          <button
            type="button"
            onClick={loadClips}
            aria-label="Actualiser la liste"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5E7EB] dark:border-[#2A2A2E] bg-white dark:bg-[#141417] text-[#4B5563] dark:text-[#A1A1AA] hover:border-[#FFBF00] hover:text-[#0B0B0B] dark:hover:text-white transition-colors"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Compteur */}
      <p className="text-xs font-medium text-[#6B7280] dark:text-[#8E8E8E]">
        {total} clip{total > 1 ? "s" : ""} au total
      </p>

      {/* Liste */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-44 rounded-2xl border border-[#E5E7EB] dark:border-[#222226] bg-white dark:bg-[#121215] animate-pulse"
            />
          ))}
        </div>
      ) : loadError ? (
        <div className="rounded-2xl border border-red-300 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 p-6 text-center space-y-3">
          <p className="text-sm font-bold text-red-700 dark:text-red-300">{loadError}</p>
          <button
            type="button"
            onClick={loadClips}
            className="rounded-xl bg-[#FFBF00] text-[#0B0B0B] px-4 py-2 text-xs font-extrabold"
          >
            Réessayer
          </button>
        </div>
      ) : clips.length === 0 ? (
        <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#242428] bg-white dark:bg-[#121215] p-10 text-center space-y-3">
          <Clapperboard className="h-9 w-9 mx-auto text-[#9CA3AF]" />
          <h3 className="text-base font-bold text-[#0B0B0B] dark:text-white">
            Aucun clip pour le moment
          </h3>
          <p className="text-xs text-[#6B7280] dark:text-[#8E8E8E] max-w-md mx-auto">
            Ajoute un YouTube Short ou une vidéo MP4 verticale pour lancer la rubrique Clips.
          </p>
          <button
            type="button"
            onClick={() => setIsFormOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] px-4 py-2.5 text-xs font-extrabold transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Ajouter mon premier clip</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {clips.map((clip) => {
            const thumb = resolveClipThumbnail(clip) || FALLBACK_THUMB;
            const durationLabel = formatClipDuration(clip.durationSeconds);
            const busy = busyIds.has(clip.id);
            const status = clip.status || "PUBLISHED";
            const isPublished = status === "PUBLISHED";

            return (
              <article
                key={clip.id}
                className="flex gap-3.5 rounded-2xl border border-[#E5E7EB] dark:border-[#242428] bg-white dark:bg-[#121215] p-3.5 hover:border-[#FFBF00]/60 transition-colors"
              >
                {/* Miniature 9:16 */}
                <Link
                  href={`/clips?start=${encodeURIComponent(clip.id)}`}
                  target="_blank"
                  className="relative w-[84px] aspect-[9/16] shrink-0 rounded-xl overflow-hidden bg-black border border-black/10 dark:border-white/10 group"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={thumb}
                    alt={decodeHtmlEntities(clip.title)}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                  />
                  {durationLabel && (
                    <span className="absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                      {durationLabel}
                    </span>
                  )}
                </Link>

                {/* Infos & actions */}
                <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isPublished
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : status === "ARCHIVED"
                            ? "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                        }`}
                      >
                        {isPublished ? "Publié" : status === "ARCHIVED" ? "Archivé" : "Brouillon"}
                      </span>

                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F3F4F6] dark:bg-[#1D1D22] px-2 py-0.5 text-[10px] font-semibold text-[#4B5563] dark:text-[#A1A1AA]">
                        {clip.sourceType === "YOUTUBE_SHORT" ? (
                          <>
                            <Youtube className="h-3 w-3 text-red-500" />
                            <span>Short</span>
                          </>
                        ) : (
                          <>
                            <Video className="h-3 w-3 text-[#FFBF00]" />
                            <span>MP4</span>
                          </>
                        )}
                      </span>

                      {clip.isFeatured && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FFBF00]/20 px-2 py-0.5 text-[10px] font-bold text-[#B38300] dark:text-[#FFBF00]">
                          <Star className="h-2.5 w-2.5 fill-current" />
                          <span>En avant</span>
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm font-bold text-[#0B0B0B] dark:text-white line-clamp-2 leading-snug">
                      {decodeHtmlEntities(clip.title)}
                    </h3>

                    {clip.podcast && (
                      <p className="text-xs font-semibold text-[#E5A800] dark:text-[#FFBF00] truncate">
                        {decodeHtmlEntities(clip.podcast.name)}
                      </p>
                    )}

                    <div className="flex items-center gap-3 text-[11px] text-[#6B7280] dark:text-[#8E8E8E] tabular-nums pt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5" />
                        {formatCompactCount(clip.viewsCount)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Heart className="h-3.5 w-3.5" />
                        {formatCompactCount(clip.likesCount)}
                      </span>
                    </div>
                  </div>

                  {/* Boutons d'action */}
                  <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-[#F3F4F6] dark:border-[#1E1E22]">
                    {isAdmin && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleToggleFeatured(clip)}
                        title={clip.isFeatured ? "Retirer de la mise en avant" : "Mettre en avant"}
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                          clip.isFeatured
                            ? "bg-[#FFBF00]/20 text-[#B38300] dark:text-[#FFBF00]"
                            : "bg-[#F3F4F6] dark:bg-[#1B1B20] text-[#4B5563] dark:text-[#A1A1AA] hover:text-[#0B0B0B] dark:hover:text-white"
                        }`}
                      >
                        <Star className={`h-3 w-3 ${clip.isFeatured ? "fill-current" : ""}`} />
                        <span>Avant</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleTogglePublish(clip)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#F3F4F6] dark:bg-[#1B1B20] px-2 py-1 text-[11px] font-semibold text-[#4B5563] dark:text-[#A1A1AA] hover:text-[#0B0B0B] dark:hover:text-white transition-colors"
                    >
                      <Archive className="h-3 w-3" />
                      <span>{isPublished ? "Archiver" : "Publier"}</span>
                    </button>

                    {confirmDeleteId === clip.id ? (
                      <div className="inline-flex items-center gap-1 ml-auto">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDelete(clip)}
                          className="rounded-lg bg-red-600 hover:bg-red-700 px-2 py-1 text-[11px] font-bold text-white"
                        >
                          Confirmer
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg bg-[#F3F4F6] dark:bg-[#1B1B20] px-2 py-1 text-[11px] font-semibold text-[#4B5563] dark:text-[#A1A1AA]"
                        >
                          Non
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmDeleteId(clip.id)}
                        aria-label="Supprimer le clip"
                        className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-[#141414] border border-white/15 px-4 py-2.5 text-xs font-semibold text-white shadow-xl"
        >
          <Check className="h-4 w-4 text-[#FFBF00] shrink-0" />
          <span>{notice}</span>
        </div>
      )}
    </div>
  );
}
