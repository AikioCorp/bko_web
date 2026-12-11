"use client";
import { AdminPageAccess } from "@/components/admin/AdminAccess";
import { AdminAction } from "@/components/admin/AdminAccess";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { adminApi } from "@/lib/api";
import useSWR from "swr";
import { ChevronLeft, Save, Upload, Plus, Trash2, Youtube, Headphones, CheckCircle2, Play, Image as ImageIcon, Loader2, Link2, X, RefreshCw } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { LanguageMultiSelect } from "@/components/ui/LanguageMultiSelect";
import { buildLanguagePayload, extractLanguageCodes } from "@/lib/languages";
import dynamic from "next/dynamic";

const ReactPlayer = dynamic(() => import("react-player"), { ssr: false });

export default function AdminEditEpisodePage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();

  const fetcher = (url: string) => adminApi(url).then(res => res.data);
  const { data: episode, mutate, error } = useSWR(`/admin/episodes/${id}`, fetcher);
  const { data: languagesData } = useSWR("/admin/languages", fetcher);

  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Form states
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(["fr"]);
  const [seasonNumber, setSeasonNumber] = useState<number | "">("");
  const [episodeNumber, setEpisodeNumber] = useState<number | "">("");
  const [episodeType, setEpisodeType] = useState("FULL");
  const [explicit, setExplicit] = useState(false);
  const [coverUrl, setCoverUrl] = useState("");

  // Source Audio states
  const [audioUrlInput, setAudioUrlInput] = useState("");
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Source YouTube states
  const [youtubeUrlInput, setYoutubeUrlInput] = useState("");
  const [checkingYoutube, setCheckingYoutube] = useState(false);
  const [youtubePreview, setYoutubePreview] = useState<any>(null);

  // Preview states
  const [previewMode, setPreviewMode] = useState<"AUDIO" | "YOUTUBE" | null>(null);

  // Derived source states
  const audioSource = episode?.sources?.audio;
  const audioStatus = episode?.sources?.audioState || episode?.audioStatus || (audioSource ? "READY" : "NONE");
  const effectiveAudioUrl = audioSource?.url || episode?.audioUrl || "";
  const audioProcessing = audioStatus === "PROCESSING" || audioStatus === "UPLOADING";
  const hasAudioReady = audioStatus === "READY" || !!effectiveAudioUrl;

  const youtubeSource = episode?.sources?.youtube;
  const effectiveYoutubeId = youtubeSource?.videoId || episode?.youtubeId || "";
  const hasYoutubeReady = !!effectiveYoutubeId;
  const hasSource = hasAudioReady || hasYoutubeReady;

  useEffect(() => {
    if (episode) {
      setTitle(episode.title || "");
      setSummary(episode.summary || "");
      setDescription(episode.description || "");
      setSelectedLanguages(
        extractLanguageCodes(
          episode,
          episode.podcast?.primaryLanguageCode || episode.podcast?.language || "fr"
        )
      );
      setSeasonNumber(episode.seasonNumber ?? episode.season?.number ?? "");
      setEpisodeNumber(episode.episodeNumber ?? "");
      setEpisodeType(episode.episodeType || "FULL");
      setExplicit(episode.explicit || false);
      setCoverUrl(episode.cover || episode.coverUrl || episode.podcast?.cover || episode.podcast?.coverUrl || "");

      const ytId = episode.sources?.youtube?.videoId || episode.youtubeId;
      const aUrl = episode.sources?.audio?.url || episode.audioUrl;
      const aStatus = episode.sources?.audioState || episode.audioStatus;

      setPreviewMode((prev) => {
        if (prev) return prev;
        if (ytId) return "YOUTUBE";
        if (aUrl || aStatus === "READY") return "AUDIO";
        return null;
      });
    }
  }, [episode]);

  if (!episode && !error) {
    return <div className="p-12 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-[#6B7280] dark:text-[#757575]" /></div>;
  }
  if (error) {
    return <div className="p-12 text-center text-red-600 dark:text-red-500">Erreur lors du chargement de l'épisode.</div>;
  }

  const podcast = episode?.podcast;

  const handleSaveInfo = async (
    overrides?: Partial<{
      languages: string[];
      episodeType: string;
      explicit: boolean;
    }>
  ) => {
    setSaving(true);
    setSaveError(null);
    setSaveMessage(null);
    try {
      const nextLanguages = overrides?.languages ?? selectedLanguages;
      const nextEpisodeType = overrides?.episodeType ?? episodeType;
      const nextExplicit = overrides?.explicit ?? explicit;
      const langPayload = buildLanguagePayload(nextLanguages, "fr");

      const res = await adminApi(`/admin/episodes/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          title,
          summary,
          description,
          ...langPayload,
          cover: coverUrl,
          seasonNumber: seasonNumber === "" ? null : Number(seasonNumber),
          episodeNumber: episodeNumber === "" ? null : Number(episodeNumber),
          episodeType: nextEpisodeType,
          explicit: nextExplicit,
        }),
      });
      if (res?.data) {
        await mutate(res.data, { revalidate: true });
      } else {
        await mutate();
      }
      setSaveMessage("Modifications enregistrées.");
    } catch (err: any) {
      console.error(err);
      setSaveError(err.message || "Erreur lors de l'enregistrement");
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async (status: "PUBLISHED" | "DRAFT" | "SCHEDULED", scheduledAt?: string) => {
    setPublishing(true);
    await handleSaveInfo(); // Save info first
    try {
      if (status === "DRAFT") {
        await adminApi(`/admin/episodes/${id}`, {
          method: "PATCH",
          body: JSON.stringify({ status: "DRAFT" })
        });
      } else {
        await adminApi(`/admin/episodes/${id}/publish`, {
          method: "POST",
          body: JSON.stringify({
            mode: status === "SCHEDULED" ? "schedule" : "now",
            publishAt: scheduledAt,
          })
        });
      }
      mutate();
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Erreur lors de la publication");
    } finally {
      setPublishing(false);
    }
  };

  const handleSetAudioUrl = async () => {
    if (!audioUrlInput) return;
    try {
      await adminApi(`/admin/episodes/${id}/audio/url`, {
        method: "POST",
        body: JSON.stringify({ url: audioUrlInput })
      });
      setAudioUrlInput("");
      mutate();
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Erreur ou URL invalide");
    }
  };

  const handleRemoveAudio = async () => {
    if (!confirm("Retirer la source audio ?")) return;
    try {
      await adminApi(`/admin/episodes/${id}/audio`, { method: "DELETE" });
      mutate();
    } catch (err: any) { console.error(err); }
  };

  const handlePreviewYoutube = async () => {
    if (!youtubeUrlInput) return;
    setCheckingYoutube(true);
    setYoutubePreview(null);
    try {
      const res = await adminApi(`/admin/media/youtube/preview`, {
        method: "POST",
        body: JSON.stringify({ url: youtubeUrlInput })
      });
      if (res.success && res.data) {
        setYoutubePreview(res.data);
      } else {
        alert("Vidéo introuvable ou privée.");
      }
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Vidéo introuvable ou privée.");
    } finally {
      setCheckingYoutube(false);
    }
  };

  const handleConfirmYoutube = async () => {
    if (!youtubePreview) return;
    try {
      await adminApi(`/admin/episodes/${id}/youtube`, {
        method: "POST",
        body: JSON.stringify({
          url: youtubePreview.watchUrl || youtubeUrlInput,
          durationSeconds: youtubePreview.durationSeconds
        })
      });
      setYoutubePreview(null);
      setYoutubeUrlInput("");
      mutate();
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Erreur lors de l'association YouTube");
    }
  };

  const handleRemoveYoutube = async () => {
    if (!confirm("Retirer la vidéo YouTube ?")) return;
    try {
      await adminApi(`/admin/episodes/${id}/youtube`, { method: "DELETE" });
      mutate();
    } catch (err: any) { console.error(err); }
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAudio(true);
    setUploadProgress(0);
    try {
      const res = await adminApi(`/admin/episodes/${id}/audio/uploads`, {
        method: "POST",
        body: JSON.stringify({ filename: file.name, mimeType: file.type || "audio/mpeg", sizeBytes: file.size })
      });
      if (!res.success) throw new Error(res.message || "Impossible de créer la session d'envoi");

      const { uploadUrl, uploadId } = res.data;

      const xhr = new XMLHttpRequest();
      xhr.open("PUT", uploadUrl, true);
      xhr.setRequestHeader("Content-Type", file.type || "audio/mpeg");
      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable) {
          setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      };

      await new Promise((resolve, reject) => {
        xhr.onload = () => { if (xhr.status >= 200 && xhr.status < 300) resolve(true); else reject(new Error("Échec du transfert vers le stockage (S3/R2)")); };
        xhr.onerror = () => reject(new Error("Erreur réseau lors de l'envoi du fichier"));
        xhr.send(file);
      });

      await adminApi(`/admin/episodes/${id}/audio/uploads/${uploadId}/complete`, { method: "POST" });
      mutate();
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Erreur lors de l'envoi");
    } finally {
      setUploadingAudio(false);
      setUploadProgress(0);
    }
  };

  // Conditions de publication
  const hasTitle = !!title.trim() && title.trim() !== "Nouvel épisode";
  const hasPodcast = !!podcast;
  const hasLanguage = selectedLanguages.length > 0;
  const canPublish = hasTitle && hasPodcast && hasLanguage && hasSource && !audioProcessing;

  return (
    <div className="w-full">
      <div className="mb-6 flex items-center gap-4 text-sm text-[#6B7280] dark:text-[#757575]">
        <AdminPageAccess href="/admin/podcasts"><Link href="/admin/podcasts" className="hover:text-[#0B0B0B] dark:hover:text-white transition-colors">Podcasts</Link></AdminPageAccess>
        <span>/</span>
        <AdminPageAccess href={`/admin/podcasts/${podcast?.slug || podcast?.id}`}><Link href={`/admin/podcasts/${podcast?.slug || podcast?.id}`} className="hover:text-[#0B0B0B] dark:hover:text-white transition-colors">{podcast?.title || "Podcast"}</Link></AdminPageAccess>
        <span>/</span>
        <span className="text-[#0B0B0B] dark:text-white">Édition de l'épisode</span>
      </div>

      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#0B0B0B] dark:text-white mb-1">{title || "Nouvel épisode"}</h1>
          <p className="text-sm text-[#6B7280] dark:text-[#757575]">
            État : {episode.status === "PUBLISHED" ? <span className="text-green-600 dark:text-green-500">Publié</span> : episode.status === "SCHEDULED" ? <span className="text-amber-600 dark:text-yellow-500">Programmé</span> : "Brouillon"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <AdminAction permission="catalog.edit"><Button variant="outline" className="border-[#E5E7EB] dark:border-[#2A2A2A] text-[#0B0B0B] dark:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#1A1A1A]" onClick={() => handlePublish("DRAFT")}>
            Enregistrer le brouillon
          </Button></AdminAction>
          <AdminAction permission="catalog.edit"><Button
            className="bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-bold"
            disabled={!canPublish || publishing}
            onClick={() => handlePublish("PUBLISHED")}
          >
            {publishing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            Publier maintenant
          </Button></AdminAction>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* COLONNE GAUCHE : Formulaires */}
        <div className="flex-1 space-y-8">

          {/* 1. Informations de l'épisode */}
          <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <h2 className="text-lg font-bold text-[#0B0B0B] dark:text-white">1. Informations de l&apos;épisode</h2>
              <AdminAction permission="catalog.edit">
                <Button
                  type="button"
                  size="sm"
                  disabled={saving}
                  onClick={() => handleSaveInfo()}
                  className="bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-bold text-xs"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : <Save className="w-3.5 h-3.5 mr-1.5" />}
                  {saving ? "Enregistrement..." : "Enregistrer"}
                </Button>
              </AdminAction>
            </div>
            {saveError && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 text-xs text-red-700 dark:text-red-400">
                {saveError}
              </div>
            )}
            {saveMessage && (
              <div className="mb-4 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-xs text-emerald-700 dark:text-emerald-400">
                {saveMessage}
              </div>
            )}

            <div className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-2">Titre *</label>
                <input type="text" value={title} onChange={e => setTitle(e.target.value)} onBlur={() => handleSaveInfo()} className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white" />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-2">Résumé court</label>
                <input type="text" value={summary} onChange={e => setSummary(e.target.value)} onBlur={() => handleSaveInfo()} className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white" placeholder="Utilisé dans les cartes (optionnel)" />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-2">Description</label>
                <textarea value={description} onChange={e => setDescription(e.target.value)} onBlur={() => handleSaveInfo()} className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white h-32 resize-y" placeholder="Présentation complète, liens et intervenants" />
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-2">Langues de l&apos;épisode</label>
                  <LanguageMultiSelect
                    value={selectedLanguages}
                    options={languagesData}
                    onChange={(next) => {
                      setSelectedLanguages(next);
                      void handleSaveInfo({ languages: next });
                    }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-2">Type d&apos;épisode</label>
                  <select
                    value={episodeType}
                    onChange={e => {
                      const nextType = e.target.value;
                      setEpisodeType(nextType);
                      void handleSaveInfo({ episodeType: nextType });
                    }}
                    className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white appearance-none"
                  >
                    <option value="FULL">Épisode complet</option>
                    <option value="TRAILER">Bande-annonce</option>
                    <option value="BONUS">Bonus</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-2">Saison (opt.)</label>
                  <input type="number" value={seasonNumber} onChange={e => setSeasonNumber(e.target.value ? Number(e.target.value) : "")} onBlur={() => handleSaveInfo()} className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-2">Numéro (opt.)</label>
                  <input type="number" value={episodeNumber} onChange={e => setEpisodeNumber(e.target.value ? Number(e.target.value) : "")} onBlur={() => handleSaveInfo()} className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white" />
                </div>
              </div>

              <div className="pt-2 flex items-center gap-3">
                <input type="checkbox" id="explicit" checked={explicit} onChange={e => { const nextExplicit = e.target.checked; setExplicit(nextExplicit); void handleSaveInfo({ explicit: nextExplicit }); }} className="w-4 h-4 bg-[#F8F9FA] dark:bg-[#0B0B0B] border-[#E5E7EB] dark:border-[#2A2A2A] rounded accent-[#FFBF00]" />
                <label htmlFor="explicit" className="text-sm text-[#0B0B0B] dark:text-white">Contenu explicite (langage injurieux, etc.)</label>
              </div>
            </div>
          </div>

          {/* 2. Sources de lecture */}
          <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-6">
            <h2 className="text-lg font-bold text-[#0B0B0B] dark:text-white mb-6">2. Sources de lecture</h2>

            <div className="space-y-8">
              {/* AUDIO */}
              <div className="bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg p-5">
                <div className="flex items-center gap-3 mb-4">
                  <Headphones className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <h3 className="font-bold text-[#0B0B0B] dark:text-white">Version audio</h3>
                </div>

                {audioProcessing && (
                  <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 text-blue-700 dark:text-blue-400 p-4 rounded-lg flex items-center gap-3">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <div>
                      <p className="font-bold text-sm">Traitement en cours</p>
                      <p className="text-xs opacity-80">Votre fichier audio est en cours d'optimisation.</p>
                    </div>
                  </div>
                )}

                {hasAudioReady && (
                  <div className="bg-white dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#2A2A2A] p-4 rounded-lg flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-[#F3F4F6] dark:bg-[#2A2A2A] rounded-full flex items-center justify-center">
                        <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-500" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#0B0B0B] dark:text-white">{effectiveAudioUrl?.split('/').pop() || audioSource?.filename || "Fichier audio prêt"}</p>
                        <p className="text-xs text-[#6B7280] dark:text-[#757575]">Fichier prêt • {Math.round(audioSource?.durationSeconds ? audioSource.durationSeconds / 60 : ((episode.durationMs || 0) / 60000))} min</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="border-[#E5E7EB] dark:border-[#2A2A2A] text-[#0B0B0B] dark:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#2A2A2A]" onClick={() => setPreviewMode("AUDIO")}>Écouter</Button>
                      <AdminAction permission="catalog.edit"><Button variant="outline" size="sm" className="border-[#E5E7EB] dark:border-[#2A2A2A] text-red-600 dark:text-red-500 hover:bg-red-50 dark:hover:bg-[#2A2A2A] hover:text-red-700 dark:hover:text-red-400" onClick={handleRemoveAudio}>Retirer</Button></AdminAction>
                    </div>
                  </div>
                )}

                {!hasAudioReady && !audioProcessing && (
                  <div className="space-y-4">
                    <div className="border-2 border-dashed border-[#D1D5DB] dark:border-[#2A2A2A] rounded-lg p-6 text-center hover:border-[#FFBF00] transition-colors relative cursor-pointer">
                      <input type="file" accept="audio/*" onChange={handleAudioUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" disabled={uploadingAudio} />
                      <Upload className="w-6 h-6 text-[#6B7280] dark:text-[#757575] mx-auto mb-2" />
                      <p className="text-sm text-[#0B0B0B] dark:text-white font-bold mb-1">
                        {uploadingAudio ? `Envoi en cours... ${uploadProgress}%` : "Déposer un fichier audio ou parcourir"}
                      </p>
                      <p className="text-xs text-[#6B7280] dark:text-[#757575]">MP3, M4A, WAV (Max 250 Mo)</p>

                      {uploadingAudio && (
                        <div className="mt-4 h-1.5 w-full bg-[#E5E7EB] dark:bg-[#2A2A2A] rounded-full overflow-hidden">
                          <div className="h-full bg-[#FFBF00]" style={{ width: `${uploadProgress}%` }} />
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="h-px bg-[#E5E7EB] dark:bg-[#2A2A2A] flex-1"></div>
                      <span className="text-xs text-[#6B7280] dark:text-[#757575] font-bold uppercase">Ou utiliser une adresse directe</span>
                      <div className="h-px bg-[#E5E7EB] dark:bg-[#2A2A2A] flex-1"></div>
                    </div>

                    <div className="flex gap-2">
                      <input type="url" value={audioUrlInput} onChange={e => setAudioUrlInput(e.target.value)} placeholder="https://..." className="flex-1 bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white" />
                      <AdminAction permission="catalog.edit"><Button onClick={handleSetAudioUrl} disabled={!audioUrlInput} className="bg-[#F3F4F6] dark:bg-[#2A2A2A] text-[#0B0B0B] dark:text-white hover:bg-[#E5E7EB] dark:hover:bg-[#333]">Valider</Button></AdminAction>
                    </div>
                  </div>
                )}
              </div>

              {/* YOUTUBE */}
              <div className="bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg p-5">
                <div className="flex items-center gap-3 mb-4">
                  <Youtube className="w-5 h-5 text-red-600 dark:text-red-500" />
                  <h3 className="font-bold text-[#0B0B0B] dark:text-white">Vidéo YouTube <span className="text-[#6B7280] dark:text-[#757575] font-normal">— facultative</span></h3>
                </div>

                {hasYoutubeReady && !youtubePreview && (
                  <div className="bg-white dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#2A2A2A] p-4 rounded-lg flex flex-col sm:flex-row items-center gap-4 justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-24 h-14 bg-black rounded overflow-hidden relative flex-shrink-0">
                        <img src={`https://i.ytimg.com/vi/${effectiveYoutubeId}/mqdefault.jpg`} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                          <Play className="w-6 h-6 text-white opacity-80" />
                        </div>
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#0B0B0B] dark:text-white line-clamp-1">{episode.title}</p>
                        <p className="text-xs text-[#6B7280] dark:text-[#757575]">ID: {effectiveYoutubeId}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="border-[#E5E7EB] dark:border-[#2A2A2A] text-[#0B0B0B] dark:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#2A2A2A]" onClick={() => setPreviewMode("YOUTUBE")}>Regarder</Button>
                      <AdminAction permission="catalog.edit"><Button variant="outline" size="sm" className="border-[#E5E7EB] dark:border-[#2A2A2A] text-red-600 dark:text-red-500 hover:bg-red-50 dark:hover:bg-[#2A2A2A] hover:text-red-700 dark:hover:text-red-400" onClick={handleRemoveYoutube}>Retirer</Button></AdminAction>
                    </div>
                  </div>
                )}

                {!hasYoutubeReady && !youtubePreview && (
                  <div className="space-y-3">
                    <label className="block text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase">Adresse de la vidéo</label>
                    <div className="flex gap-2">
                      <input type="url" value={youtubeUrlInput} onChange={e => setYoutubeUrlInput(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." className="flex-1 bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white" />
                      <AdminAction permission="catalog.edit"><Button onClick={handlePreviewYoutube} disabled={!youtubeUrlInput || checkingYoutube} className="bg-[#F3F4F6] dark:bg-[#2A2A2A] text-[#0B0B0B] dark:text-white hover:bg-[#E5E7EB] dark:hover:bg-[#333]">
                        {checkingYoutube ? <Loader2 className="w-4 h-4 animate-spin" /> : "Vérifier la vidéo"}
                      </Button></AdminAction>
                    </div>
                  </div>
                )}

                {youtubePreview && (
                  <div className="bg-white dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#2A2A2A] p-4 rounded-lg flex flex-col items-center text-center">
                    <img src={youtubePreview.thumbnailUrl || youtubePreview.thumbnail} className="w-48 rounded-lg shadow-lg mb-3" />
                    <h4 className="text-sm font-bold text-[#0B0B0B] dark:text-white mb-1">{youtubePreview.title}</h4>
                    <p className="text-xs text-[#6B7280] dark:text-[#757575] mb-4">{youtubePreview.channelTitle || youtubePreview.channel}</p>
                    <div className="flex gap-3">
                      <Button variant="outline" onClick={() => setYoutubePreview(null)} className="border-[#E5E7EB] dark:border-[#2A2A2A] text-[#0B0B0B] dark:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#2A2A2A]">Annuler</Button>
                      <AdminAction permission="catalog.edit"><Button onClick={handleConfirmYoutube} className="bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-bold">Confirmer cette vidéo</Button></AdminAction>
                    </div>
                  </div>
                )}

              </div>
            </div>
          </div>
        </div>

        {/* COLONNE DROITE : Aperçu & Checklist */}
        <div className="w-full lg:w-[380px] space-y-6">

          <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-5 sticky top-6">
            <h3 className="text-sm font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-4">Aperçu public</h3>

            <div className="bg-[#F8F9FA] dark:bg-[#0B0B0B] rounded-xl overflow-hidden border border-[#E5E7EB] dark:border-[#2A2A2A]">
              {/* Cover area */}
              <div className="aspect-video bg-[#E5E7EB] dark:bg-[#2A2A2A] relative flex items-center justify-center overflow-hidden">
                {coverUrl ? (
                  <img src={coverUrl} className="absolute inset-0 w-full h-full object-cover blur-sm opacity-50" />
                ) : null}

                {previewMode === "YOUTUBE" && hasYoutubeReady ? (
                  <div className="absolute inset-0 z-10 bg-black">
                     <ReactPlayer
                        src={`https://www.youtube.com/watch?v=${effectiveYoutubeId}`}
                        width="100%"
                        height="100%"
                        controls
                        playing
                      />
                  </div>
                ) : (
                  <img src={coverUrl || "https://placehold.co/400x400/171717/333333?text=Cover"} className="w-24 h-24 rounded-lg shadow-2xl relative z-10 object-cover" />
                )}
              </div>

              <div className="p-4">
                <p className="text-[#9E6500] dark:text-[#FFBF00] text-xs font-bold mb-1 uppercase tracking-wider">{podcast?.title}</p>
                <h4 className="text-[#0B0B0B] dark:text-white font-bold text-lg leading-tight mb-2">{title || "Titre de l'épisode"}</h4>
                <p className="text-[#6B7280] dark:text-[#757575] text-xs line-clamp-2 mb-4">{summary || description || "Le résumé de l'épisode apparaîtra ici."}</p>

                {/* Audio Player if active */}
                {previewMode === "AUDIO" && hasAudioReady && effectiveAudioUrl && (
                  <div className="mb-4">
                    <audio src={effectiveAudioUrl} controls className="w-full h-10" />
                  </div>
                )}

                {/* Source Toggles */}
                <div className="flex gap-2">
                  {hasAudioReady && (
                    <Button
                      variant={previewMode === "AUDIO" ? "default" : "outline"}
                      size="sm"
                      className={`flex-1 ${previewMode === "AUDIO" ? "bg-[#0B0B0B] text-white hover:bg-[#1F2937] dark:bg-white dark:text-black dark:hover:bg-gray-200" : "border-[#E5E7EB] dark:border-[#2A2A2A] text-[#0B0B0B] dark:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#1A1A1A]"}`}
                      onClick={() => setPreviewMode("AUDIO")}
                    >
                      <Headphones className="w-4 h-4 mr-2" /> Écouter
                    </Button>
                  )}
                  {hasYoutubeReady && (
                    <Button
                      variant={previewMode === "YOUTUBE" ? "default" : "outline"}
                      size="sm"
                      className={`flex-1 ${previewMode === "YOUTUBE" ? "bg-[#0B0B0B] text-white hover:bg-[#1F2937] dark:bg-white dark:text-black dark:hover:bg-gray-200" : "border-[#E5E7EB] dark:border-[#2A2A2A] text-[#0B0B0B] dark:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#1A1A1A]"}`}
                      onClick={() => setPreviewMode("YOUTUBE")}
                    >
                      <Youtube className="w-4 h-4 mr-2" /> Regarder
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* Checklist */}
            <div className="mt-6 border-t border-[#E5E7EB] dark:border-[#2A2A2A] pt-6">
              <h3 className="text-sm font-bold text-[#0B0B0B] dark:text-white mb-4">Prêt pour publication ?</h3>
              <ul className="space-y-3">
                <li className="flex items-center gap-3 text-sm">
                  {hasTitle ? <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-500" /> : <div className="w-4 h-4 rounded-full border-2 border-[#D1D5DB] dark:border-[#2A2A2A]" />}
                  <span className={hasTitle ? "text-[#374151] dark:text-[#B8B8B8]" : "text-[#6B7280] dark:text-[#757575]"}>Titre renseigné</span>
                </li>
                <li className="flex items-center gap-3 text-sm">
                  {hasPodcast ? <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-500" /> : <div className="w-4 h-4 rounded-full border-2 border-[#D1D5DB] dark:border-[#2A2A2A]" />}
                  <span className={hasPodcast ? "text-[#374151] dark:text-[#B8B8B8]" : "text-[#6B7280] dark:text-[#757575]"}>Podcast sélectionné</span>
                </li>
                <li className="flex items-center gap-3 text-sm">
                  {hasLanguage ? <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-500" /> : <div className="w-4 h-4 rounded-full border-2 border-[#D1D5DB] dark:border-[#2A2A2A]" />}
                  <span className={hasLanguage ? "text-[#374151] dark:text-[#B8B8B8]" : "text-[#6B7280] dark:text-[#757575]"}>Langue renseignée</span>
                </li>
                <li className="flex items-center gap-3 text-sm">
                  {hasSource ? <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-500" /> : <div className="w-4 h-4 rounded-full border-2 border-[#D1D5DB] dark:border-[#2A2A2A]" />}
                  <span className={hasSource ? "text-[#374151] dark:text-[#B8B8B8]" : "text-[#6B7280] dark:text-[#757575]"}>Une source de lecture disponible</span>
                </li>
                {audioProcessing && (
                  <li className="flex items-center gap-3 text-sm">
                    <Loader2 className="w-4 h-4 text-blue-600 dark:text-blue-500 animate-spin" />
                    <span className="text-blue-600 dark:text-blue-400">Traitement audio en cours</span>
                  </li>
                )}
              </ul>
            </div>

          </div>

        </div>
      </div>
    </div>
  );
}
