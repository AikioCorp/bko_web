"use client";

import React, { useState, useEffect } from "react";
import { countryOptionLabel } from "@/lib/countries";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import {
  Youtube,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Calendar,
  Clock,
  Layers,
  ArrowRight,
  Plus,
  Sliders,
  ChevronLeft,
  Info,
  Radio,
  Image as ImageIcon,
  Send,
  ListVideo,
  ExternalLink,
  X,
  GitMerge,
} from "lucide-react";
import { fetchApi, API_BASE_URL } from "@/lib/api";
import { getAccessToken } from "@/lib/token";
import { Button } from "@/components/ui/button";
import { LanguageMultiSelect } from "@/components/ui/LanguageMultiSelect";
import { buildLanguagePayload } from "@/lib/languages";
import { CoverImageUploader } from "@/components/media/CoverImageUploader";

export default function StudioImportYoutube() {
  const router = useRouter();

  // Wizard state: 1: Saisie URL, 2: Analyse & Prévisualisation, 3: Destination & Réglages, 4: Confirmation
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Étape 1 : URL
  const [url, setUrl] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<any>(null);

  // Étape 2 : Choix destination ("new" vs "existing")
  const [targetMode, setTargetMode] = useState<"new" | "existing">("new");
  const [existingPodcastId, setExistingPodcastId] = useState("");

  // Métadonnées émission (préremplies)
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [cover, setCover] = useState("");
  const [countryId, setCountryId] = useState("");
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(["fr"]);
  const [createdPodcastId, setCreatedPodcastId] = useState<string | null>(null);

  // Étape 3 : Réglages d'importation
  const [discoveryMode, setDiscoveryMode] = useState<"STANDARD" | "ALL" | "SHORTS">("STANDARD");
  const [autoSync, setAutoSync] = useState(true);
  const [autoPublish, setAutoPublish] = useState(false);
  const [excludeShorts, setExcludeShorts] = useState(true);
  const [selectedVideoIds, setSelectedVideoIds] = useState<Set<string>>(new Set());
  const [includeKeywords, setIncludeKeywords] = useState("");
  const [excludeKeywords, setExcludeKeywords] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Actions sur chaînes déjà connectées
  const [connectedFeedback, setConnectedFeedback] = useState<string | null>(null);
  const [togglingPodcastId, setTogglingPodcastId] = useState<string | null>(null);
  const [publishingPodcastId, setPublishingPodcastId] = useState<string | null>(null);
  const [confirmPublishChannel, setConfirmPublishChannel] = useState<{
    podcastId: string;
    podcastName: string;
    channelTitle: string;
    draftCount: number;
  } | null>(null);

  // Données référentielles
  const { data: podcastsData } = useSWR("/creator/podcasts", (u) =>
    fetchApi(u).then((res: any) => {
      const d = res.data;
      return Array.isArray(d) ? d : d?.items || [];
    })
  );
  const { data: countriesData } = useSWR("/countries", (u) =>
    fetchApi(u).then((res: any) => res.data || [])
  );

  const existingPodcasts = podcastsData || [];
  const countries = countriesData || [];

  const connectedKey =
    existingPodcasts.length > 0
      ? ["youtube-connected", ...existingPodcasts.map((p: any) => p.id)]
      : null;

  const { data: connectedChannels, mutate: mutateConnectedChannels } = useSWR(
    connectedKey,
    async () => {
      const results = await Promise.all(
        existingPodcasts.map(async (p: any) => {
          try {
            const res = await fetchApi(`/creator/podcasts/${p.id}/youtube`);
            if (!res.success || !res.data) return null;
            const channel = res.data.channel || res.data;
            if (!channel?.channelId) return null;
            const draftCount =
              res.data.draftCount ??
              res.data.counts?.draftCount ??
              channel.draftCount ??
              0;
            const importedCount =
              res.data.counts?.imported ??
              res.data.counts?.importedVideos ??
              channel._count?.importedVideos ??
              0;
            return {
              podcastId: p.id as string,
              podcastName: p.name as string,
              channel,
              draftCount: Number(draftCount) || 0,
              importedCount: Number(importedCount) || 0,
            };
          } catch {
            return null;
          }
        })
      );
      return results.filter(Boolean) as Array<{
        podcastId: string;
        podcastName: string;
        channel: any;
        draftCount: number;
        importedCount: number;
      }>;
    }
  );

  const handleToggleConnectedAutoPublish = async (
    podcastId: string,
    nextAutoPublish: boolean
  ) => {
    if (togglingPodcastId) return;
    setTogglingPodcastId(podcastId);
    setError(null);
    setConnectedFeedback(null);
    try {
      const res = await fetchApi(`/creator/podcasts/${podcastId}/youtube/settings`, {
        method: "PATCH",
        body: JSON.stringify({ settings: { autoPublish: nextAutoPublish } }),
      });
      if (!res.success) {
        throw new Error(
          res.message || "Impossible de modifier le mode de publication."
        );
      }
      setConnectedFeedback(
        nextAutoPublish
          ? "Mode publication passé en « Publication automatique » pour les prochains imports."
          : "Mode publication passé en « Brouillons » pour les prochains imports."
      );
      await mutateConnectedChannels();
    } catch (err: any) {
      setError(err.message || "Erreur lors de la mise à jour du mode de publication.");
    } finally {
      setTogglingPodcastId(null);
    }
  };

  const handlePublishConnectedDrafts = async () => {
    if (!confirmPublishChannel || publishingPodcastId) return;
    const { podcastId } = confirmPublishChannel;
    setPublishingPodcastId(podcastId);
    setError(null);
    setConnectedFeedback(null);
    try {
      const res = await fetchApi(
        `/creator/podcasts/${podcastId}/youtube/publish-drafts`,
        {
          method: "POST",
          body: JSON.stringify({}),
        }
      );
      if (!res.success) {
        throw new Error(res.message || "Impossible de publier les brouillons.");
      }
      const publishedCount = res.data?.publishedCount ?? 0;
      setConnectedFeedback(
        res.data?.message ||
          `${publishedCount} épisode(s) publié(s) avec succès.`
      );
      setConfirmPublishChannel(null);
      await mutateConnectedChannels();
    } catch (err: any) {
      setError(err.message || "Erreur lors de la publication des brouillons.");
    } finally {
      setPublishingPodcastId(null);
    }
  };

  // Mettre à jour l'émission existante sélectionnée par défaut si disponible
  useEffect(() => {
    if (existingPodcasts.length > 0 && !existingPodcastId) {
      setExistingPodcastId(existingPodcasts[0].id);
    }
  }, [existingPodcasts, existingPodcastId]);

  // Analyse de la source
  const handleAnalyze = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!url.trim()) {
      setError("Veuillez renseigner une adresse ou identifiant de chaîne YouTube.");
      return;
    }

    setIsAnalyzing(true);
    setError(null);
    setPreviewData(null);
    setSelectedVideoIds(new Set());

    try {
      const res = await fetchApi("/creator/youtube/preview", {
        method: "POST",
        body: JSON.stringify({
          url: url.trim(),
          mode: discoveryMode,
        }),
      });

      if (!res.success) {
        throw new Error(res.message || "Impossible d'analyser cette chaîne YouTube.");
      }

      const data = res.data;
      setPreviewData(data);

      // Préremplissage automatique des métadonnées
      const channel = data.channel || {};
      setName(channel.title || channel.channelTitle || "");
      setDescription(channel.description || channel.channelDescription || "");
      setCover(channel.thumbnailUrl || "");

      // Sélection par défaut des vidéos éligibles
      const vids = new Set<string>();
      (data.videos || data.items || []).forEach((v: any) => {
        const id = v.youtubeVideoId || v.videoId;
        if (id && !v.isAlreadyImported && v.embeddable !== false) {
          if (!excludeShorts || !v.isLikelyShort) {
            vids.add(id);
          }
        }
      });
      setSelectedVideoIds(vids);
      setStep(2);
    } catch (err: any) {
      setError(err.message || "Erreur lors de l'analyse de la chaîne.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const toggleSelectAll = () => {
    const all = new Set<string>();
    const videos = previewData?.videos || previewData?.items || [];
    if (selectedVideoIds.size === videos.length) {
      setSelectedVideoIds(new Set());
    } else {
      videos.forEach((v: any) => {
        const id = v.youtubeVideoId || v.videoId;
        if (id) all.add(id);
      });
      setSelectedVideoIds(all);
    }
  };

  const toggleVideo = (id: string) => {
    const next = new Set(selectedVideoIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedVideoIds(next);
  };

  // Confirmation et connexion de la chaîne
  const handleConfirm = async () => {
    setError(null);
    setIsSubmitting(true);

    try {
      let podcastIdToUse = targetMode === "existing" ? existingPodcastId : createdPodcastId;

      // Étape 1 : Créer l'émission si mode "new" et pas encore créée
      if (targetMode === "new" && !podcastIdToUse) {
        if (!name.trim()) throw new Error("Le nom de l'émission est obligatoire.");
        if (!countryId) throw new Error("Veuillez sélectionner le pays de l'émission.");

        const createRes = await fetchApi("/creator/podcasts", {
          method: "POST",
          body: JSON.stringify({
            name: name.trim(),
            description: description.trim(),
            cover: cover.trim(),
            countryId,
            ...buildLanguagePayload(selectedLanguages, "fr"),
            status: "DRAFT",
          }),
        });

        if (!createRes.success || !createRes.data?.id) {
          throw new Error(createRes.message || "Échec de la création de l'émission.");
        }

        podcastIdToUse = createRes.data.id;
        setCreatedPodcastId(podcastIdToUse);
      }

      if (!podcastIdToUse) {
        throw new Error("Veuillez sélectionner une émission de destination.");
      }

      // Étape 2 : Connecter la chaîne YouTube à l'émission
      const channel = previewData.channel || {};
      const connectRes = await fetchApi(`/creator/podcasts/${podcastIdToUse}/youtube/connect`, {
        method: "POST",
        body: JSON.stringify({
          channelId: channel.channelId,
          channelTitle: channel.title || channel.channelTitle || name,
          channelDescription: channel.description || channel.channelDescription || description,
          thumbnailUrl: channel.thumbnailUrl || cover,
          feedUrl: channel.feedUrl,
          customUrl: channel.customUrl,
          selectedVideoIds: Array.from(selectedVideoIds),
          settings: {
            autoSyncFuture: autoSync,
            autoPublish,
            excludeShorts,
            keepManualEdits: true,
            includeKeywords: includeKeywords.split(",").map((s) => s.trim()).filter(Boolean),
            excludeKeywords: excludeKeywords.split(",").map((s) => s.trim()).filter(Boolean),
          },
        }),
      });

      if (!connectRes.success) {
        throw new Error(connectRes.message || "Échec de la connexion de la chaîne YouTube.");
      }

      // Succès : redirection vers le tableau de suivi de la connexion
      router.push(`/studio/podcasts/${podcastIdToUse}/youtube`);
    } catch (err: any) {
      setError(err.message || "Une erreur est survenue lors de la configuration.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const videos = previewData?.videos || previewData?.items || [];

  return (
    <div className="space-y-6 w-full max-w-5xl mx-auto pb-16">
      {/* En-tête avec navigation d'étapes */}
      <div className="border-b border-[#E5E7EB] dark:border-[#1F1F23] pb-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FFBF00]">
              Import & Synchronisation
            </span>
            <h1 className="text-2xl sm:text-3xl font-headline font-bold text-white tracking-tight mt-1 flex items-center gap-3">
              <Youtube className="w-6 h-6 text-[#FFBF00]" />
              Connecter une chaîne YouTube
            </h1>
            <p className="text-sm text-[#6B7280] dark:text-[#A1A1AA] mt-1">
              Analysez votre chaîne YouTube, visualisez ses vidéos et choisissez de créer une nouvelle émission ou d&apos;enrichir une émission existante.
            </p>
          </div>

          <Link
            href="/studio/episodes"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-[#111113] hover:bg-[#18181B] border border-[#27272A] text-white text-xs font-semibold transition-colors self-start shrink-0"
          >
            <ListVideo className="w-3.5 h-3.5 text-[#FFBF00]" />
            <span>Voir les épisodes</span>
          </Link>
        </div>

        {/* Indicateur d'étapes */}
        <div className="grid grid-cols-3 gap-2 mt-5 pt-4 border-t border-[#E5E7EB] dark:border-[#1F1F23]">
          <div
            className={`flex items-center gap-2 text-xs font-semibold ${
              step >= 1 ? "text-[#FFBF00]" : "text-[#52525B]"
            }`}
          >
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                step >= 1 ? "bg-[#FFBF00] text-[#09090B]" : "bg-[#18181B] text-[#71717A] border border-[#27272A]"
              }`}
            >
              1
            </span>
            <span>Source YouTube</span>
          </div>
          <div
            className={`flex items-center gap-2 text-xs font-semibold ${
              step >= 2 ? "text-[#FFBF00]" : "text-[#52525B]"
            }`}
          >
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                step >= 2 ? "bg-[#FFBF00] text-[#09090B]" : "bg-[#18181B] text-[#71717A] border border-[#27272A]"
              }`}
            >
              2
            </span>
            <span>Prévisualisation & Destination</span>
          </div>
          <div
            className={`flex items-center gap-2 text-xs font-semibold ${
              step >= 3 ? "text-[#FFBF00]" : "text-[#52525B]"
            }`}
          >
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                step >= 3 ? "bg-[#FFBF00] text-[#09090B]" : "bg-[#18181B] text-[#71717A] border border-[#27272A]"
              }`}
            >
              3
            </span>
            <span>Réglages & Confirmation</span>
          </div>
        </div>
      </div>

      {connectedFeedback && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{connectedFeedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setConnectedFeedback(null)}
            className="font-bold text-emerald-400 hover:underline"
          >
            Fermer
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400 flex items-center justify-between"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="font-bold text-red-400 hover:underline">
            Fermer
          </button>
        </div>
      )}

      {/* Chaînes déjà connectées */}
      {connectedChannels && connectedChannels.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6B7280] dark:text-[#A1A1AA]">
              Chaînes YouTube connectées ({connectedChannels.length})
            </h2>
          </div>

          <div className="space-y-3">
            {connectedChannels.map(
              ({ podcastId, podcastName, channel, draftCount, importedCount }) => {
                const isAutoPublish = Boolean(channel.importSettings?.autoPublish);
                const isToggling = togglingPodcastId === podcastId;
                const isPublishing = publishingPodcastId === podcastId;

                return (
                  <div
                    key={podcastId}
                    className="rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] p-5 space-y-4"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        {channel.thumbnailUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={channel.thumbnailUrl}
                            alt={channel.channelTitle}
                            className="w-12 h-12 rounded-xl object-cover border border-[#27272A] bg-[#F8F9FA] dark:bg-[#09090B] shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#27272A] flex items-center justify-center shrink-0">
                            <Youtube className="w-5 h-5 text-[#FFBF00]" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-white truncate">
                              {channel.channelTitle}
                            </h3>
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] text-[#6B7280] dark:text-[#A1A1AA]">
                              {podcastName}
                            </span>
                          </div>
                          <p className="text-xs text-[#71717A] mt-0.5">
                            {importedCount} vidéo(s) importée(s)
                            {draftCount > 0 ? (
                              <span className="text-[#FFBF00] font-semibold">
                                {" "}
                                • {draftCount} brouillon(s) en attente
                              </span>
                            ) : (
                              <span> • Aucun brouillon en attente</span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isPublishing || draftCount === 0}
                          onClick={() =>
                            setConfirmPublishChannel({
                              podcastId,
                              podcastName,
                              channelTitle: channel.channelTitle,
                              draftCount,
                            })
                          }
                          title={
                            draftCount === 0
                              ? "Aucun brouillon en attente"
                              : "Publier tous les brouillons de cette chaîne"
                          }
                          className="px-3.5 py-2 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] font-bold text-xs inline-flex items-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          {isPublishing ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Send className="w-3.5 h-3.5" />
                          )}
                          <span>
                            Publier les brouillons
                            {draftCount > 0 ? ` (${draftCount})` : ""}
                          </span>
                        </button>

                        <Link
                          href="/studio/episodes"
                          className="px-3.5 py-2 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#222227] border border-[#27272A] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                        >
                          <ListVideo className="w-3.5 h-3.5 text-[#FFBF00]" />
                          <span>Voir les épisodes</span>
                        </Link>

                        <Link
                          href={`/studio/podcasts/${podcastId}/youtube`}
                          className="px-3 py-2 rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] hover:bg-[#18181B] border border-[#27272A] text-[#6B7280] dark:text-[#A1A1AA] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                        >
                          <span>Gérer</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>

                    {/* Carte Mode publication interactive */}
                    <div className="rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#222227] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
                            Mode publication
                          </span>
                          {isToggling && (
                            <Loader2 className="w-3 h-3 text-[#FFBF00] animate-spin" />
                          )}
                        </div>
                        <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] mt-0.5">
                          {isAutoPublish
                            ? "Les prochains imports YouTube seront publiés automatiquement."
                            : "Les prochains imports YouTube arriveront en brouillons."}
                        </p>
                      </div>

                      <div
                        role="group"
                        aria-label={`Mode publication pour ${channel.channelTitle}`}
                        className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-white dark:bg-[#111113] border border-[#27272A] shrink-0"
                      >
                        <button
                          type="button"
                          disabled={isToggling}
                          onClick={() =>
                            void handleToggleConnectedAutoPublish(podcastId, false)
                          }
                          aria-pressed={!isAutoPublish}
                          className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors disabled:opacity-60 ${
                            !isAutoPublish
                              ? "bg-[#27272A] text-white"
                              : "text-[#71717A] hover:text-[#D4D4D8]"
                          }`}
                        >
                          Brouillons
                        </button>
                        <button
                          type="button"
                          disabled={isToggling}
                          onClick={() =>
                            void handleToggleConnectedAutoPublish(podcastId, true)
                          }
                          aria-pressed={isAutoPublish}
                          className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors disabled:opacity-60 ${
                            isAutoPublish
                              ? "bg-[#FFBF00] text-[#09090B]"
                              : "text-[#71717A] hover:text-[#D4D4D8]"
                          }`}
                        >
                          Automatique
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }
            )}
          </div>
        </div>
      )}

      {/* Étape 1 : Saisie de l'URL et analyse */}
      {step === 1 && (
        <div className="bg-white dark:bg-[#111111] border border-[#E5E7EB] dark:border-[#222222] rounded-2xl p-6 space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-[#AAAAAA]">
              Adresse ou identifiant de la chaîne YouTube
            </label>
            <div className="flex gap-3">
              <input
                type="text"
                placeholder="https://www.youtube.com/@MaChaine ou identifiant UC..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAnalyze()}
                className="flex-1 bg-[#F3F4F6] dark:bg-[#181818] border border-[#E5E7EB] dark:border-[#333333] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#FFBF00] transition-colors"
              />
              <Button
                onClick={() => handleAnalyze()}
                disabled={isAnalyzing || !url.trim()}
                className="bg-[#FFBF00] hover:bg-[#E5A800] text-[#0B0B0B] font-bold px-6 shrink-0"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Analyse…
                  </>
                ) : (
                  <>
                    Analyser la source
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
            </div>
            <p className="text-xs text-[#777777]">
              L'analyse s'effectue directement sur YouTube sans modifier votre catalogue ni créer d'émission prématurément.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#F3F4F6] dark:bg-[#181818] border border-[#E5E7EB] dark:border-[#262626] text-xs text-[#AAAAAA] space-y-2">
            <div className="flex items-center gap-2 text-white font-bold">
              <Info className="w-4 h-4 text-[#FFBF00]" />
              Règle de respect des droits et format
            </div>
            <p>
              La synchronisation YouTube conserve la lecture vidéo native via le lecteur YouTube officiel, sans conversion MP3 non autorisée. Vous pourrez affiner les filtres de mots-clés et exclure les Shorts.
            </p>
          </div>
        </div>
      )}

      {/* Étape 2 : Prévisualisation des contenus et choix de destination */}
      {step >= 2 && previewData && (
        <div className="space-y-6">
          {/* Carte Résumé de la chaîne détectée */}
          <div className="bg-white dark:bg-[#111111] border border-[#E5E7EB] dark:border-[#222222] rounded-2xl p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#222222] pb-5">
              <div className="flex items-center gap-4">
                {cover || previewData.channel?.thumbnailUrl ? (
                  <img
                    src={cover || previewData.channel.thumbnailUrl}
                    alt={name || previewData.channel?.title}
                    className="w-16 h-16 rounded-full object-cover border border-[#333]"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-[#222] flex items-center justify-center">
                    <Youtube className="w-8 h-8 text-red-500" />
                  </div>
                )}
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    {previewData.channel?.title || previewData.channel?.channelTitle}
                    <span className="text-[10px] bg-red-500/20 text-red-400 px-2 py-0.5 rounded font-black">
                      YOUTUBE
                    </span>
                  </h2>
                  <p className="text-xs text-[#888] line-clamp-1 max-w-xl">
                    {previewData.channel?.description || previewData.channel?.channelDescription || "Aucune description fournie"}
                  </p>
                  <p className="text-xs text-[#FFBF00] font-semibold mt-1">
                    {videos.length} vidéos détectées prêtes à l'analyse
                  </p>
                </div>
              </div>
              {step === 2 && (
                <Button
                  variant="outline"
                  onClick={() => setStep(1)}
                  className="bg-[#F3F4F6] dark:bg-[#181818] border-[#333] text-white hover:bg-[#222] text-xs"
                >
                  Modifier le lien
                </Button>
              )}
            </div>

            {/* Choix de la destination */}
            {step === 2 && (
              <div className="mt-6 space-y-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Comment souhaitez-vous intégrer cette source ?
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Option 1 : Créer une nouvelle émission */}
                  <div
                    onClick={() => setTargetMode("new")}
                    className={`p-5 rounded-xl border cursor-pointer transition-all ${
                      targetMode === "new"
                        ? "bg-[#181818] border-[#FFBF00] shadow-md"
                        : "bg-[#141414] border-[#262626] hover:border-[#444]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                          targetMode === "new" ? "border-[#FFBF00]" : "border-[#555]"
                        }`}
                      >
                        {targetMode === "new" && <div className="w-2.5 h-2.5 bg-[#FFBF00] rounded-full" />}
                      </div>
                      <span className="text-sm font-bold text-white">Créer une nouvelle émission</span>
                    </div>
                    <p className="text-xs text-[#888] mt-2 pl-8">
                      Préremplit le titre, la description et la couverture à partir de la chaîne YouTube.
                    </p>
                  </div>

                  {/* Option 2 : Associer à une émission existante */}
                  <div
                    onClick={() => {
                      if (existingPodcasts.length > 0) setTargetMode("existing");
                    }}
                    className={`p-5 rounded-xl border transition-all ${
                      existingPodcasts.length === 0
                        ? "opacity-50 cursor-not-allowed bg-[#141414] border-[#222]"
                        : targetMode === "existing"
                        ? "bg-[#181818] border-[#FFBF00] shadow-md cursor-pointer"
                        : "bg-[#141414] border-[#262626] hover:border-[#444] cursor-pointer"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                          targetMode === "existing" ? "border-[#FFBF00]" : "border-[#555]"
                        }`}
                      >
                        {targetMode === "existing" && <div className="w-2.5 h-2.5 bg-[#FFBF00] rounded-full" />}
                      </div>
                      <span className="text-sm font-bold text-white">Associer à une émission existante</span>
                    </div>
                    <p className="text-xs text-[#888] mt-2 pl-8">
                      {existingPodcasts.length > 0
                        ? "Ajoute les vidéos YouTube aux épisodes d'une émission de votre Studio."
                        : "Aucune émission existante dans votre Studio. Choisissez la création d'émission."}
                    </p>
                  </div>
                </div>

                {/* Formulaire selon l'option choisie */}
                {targetMode === "new" ? (
                  <div className="mt-4 p-5 rounded-xl bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#222222] space-y-4">
                    <h4 className="text-xs font-bold text-[#AAAAAA] uppercase tracking-wider">
                      Métadonnées de l'émission à créer
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs text-[#888] block mb-1">Nom de l'émission</label>
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full bg-[#F3F4F6] dark:bg-[#181818] border border-[#333] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#FFBF00]"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-[#888] block mb-1">Pays de rattachement</label>
                        <select
                          value={countryId}
                          onChange={(e) => setCountryId(e.target.value)}
                          className="w-full bg-[#F3F4F6] dark:bg-[#181818] border border-[#333] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#FFBF00]"
                        >
                          <option value="">Choisir un pays…</option>
                          {countries.map((c: any) => (
                            <option key={c.id || c.code} value={c.id || c.code}>
                              {countryOptionLabel(c)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-[#888] block mb-2">Langues de l&apos;émission</label>
                      <LanguageMultiSelect
                        compact
                        value={selectedLanguages}
                        onChange={setSelectedLanguages}
                      />
                    </div>
                    <div>
                      <label className="text-xs text-[#888] block mb-1">Description</label>
                      <textarea
                        rows={2}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full bg-[#F3F4F6] dark:bg-[#181818] border border-[#333] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#FFBF00]"
                      />
                    </div>
                    <CoverImageUploader
                      label="Logo / Image de couverture"
                      value={cover}
                      onChange={setCover}
                      folder="covers"
                      compact
                    />
                  </div>
                ) : (
                  <div className="mt-4 p-5 rounded-xl bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#222222] space-y-3">
                    <h4 className="text-xs font-bold text-[#AAAAAA] uppercase tracking-wider">
                      Sélectionnez l'émission de destination
                    </h4>
                    <select
                      value={existingPodcastId}
                      onChange={(e) => setExistingPodcastId(e.target.value)}
                      className="w-full bg-[#F3F4F6] dark:bg-[#181818] border border-[#333] rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#FFBF00]"
                    >
                      {existingPodcasts.map((p: any) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex justify-end pt-4">
                  <Button
                    onClick={() => setStep(3)}
                    disabled={targetMode === "new" ? !name.trim() : !existingPodcastId}
                    className="bg-[#FFBF00] hover:bg-[#E5A800] text-[#0B0B0B] font-bold px-6"
                  >
                    Configurer les contenus & réglages
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Étape 3 : Réglages détaillés et sélection des vidéos */}
          {step === 3 && (
            <div className="bg-white dark:bg-[#111111] border border-[#E5E7EB] dark:border-[#222222] rounded-2xl p-6 space-y-6">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] dark:border-[#222222] pb-4">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-[#FFBF00]" />
                    Réglages de synchronisation
                  </h3>
                  <p className="text-xs text-[#888]">
                    Définissez la manière dont les épisodes seront synchronisés avec YouTube.
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => setStep(2)}
                  className="bg-[#F3F4F6] dark:bg-[#181818] border-[#333] text-white hover:bg-[#222] text-xs"
                >
                  <ChevronLeft className="w-3.5 h-3.5 mr-1" />
                  Retour
                </Button>
              </div>

              {/* Toggles de réglages */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex items-start gap-3 p-4 rounded-xl bg-white dark:bg-[#161616] border border-[#E5E7EB] dark:border-[#262626] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoSync}
                    onChange={(e) => setAutoSync(e.target.checked)}
                    className="mt-1 rounded accent-[#FFBF00]"
                  />
                  <div>
                    <span className="text-sm font-bold text-white block">Synchronisation continue</span>
                    <span className="text-xs text-[#888]">
                      Reçoit automatiquement les nouvelles vidéos publiées sur la chaîne YouTube.
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-4 rounded-xl bg-white dark:bg-[#161616] border border-[#E5E7EB] dark:border-[#262626] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={excludeShorts}
                    onChange={(e) => {
                      setExcludeShorts(e.target.checked);
                      if (e.target.checked) {
                        const filtered = new Set<string>();
                        videos.forEach((v: any) => {
                          const id = v.youtubeVideoId || v.videoId;
                          if (id && !v.isLikelyShort && selectedVideoIds.has(id)) {
                            filtered.add(id);
                          }
                        });
                        setSelectedVideoIds(filtered);
                      }
                    }}
                    className="mt-1 rounded accent-[#FFBF00]"
                  />
                  <div>
                    <span className="text-sm font-bold text-white block">Exclure les Shorts</span>
                    <span className="text-xs text-[#888]">
                      Ignore les formats courts YouTube pour privilégier les épisodes au format long.
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-4 rounded-xl bg-white dark:bg-[#161616] border border-[#E5E7EB] dark:border-[#262626] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoPublish}
                    onChange={(e) => setAutoPublish(e.target.checked)}
                    className="mt-1 rounded accent-[#FFBF00]"
                  />
                  <div>
                    <span className="text-sm font-bold text-white block">Publication automatique</span>
                    <span className="text-xs text-[#888]">
                      Met immédiatement en ligne les épisodes synchronisés sans passer par l'état brouillon.
                    </span>
                  </div>
                </label>
              </div>

              {/* Sélection des vidéos initiales */}
              <div className="space-y-3 pt-4 border-t border-[#E5E7EB] dark:border-[#222222]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">Vidéos à importer</span>
                    <span className="text-xs bg-[#222] text-[#AAA] px-2 py-0.5 rounded font-bold">
                      {selectedVideoIds.size} / {videos.length} sélectionnée(s)
                    </span>
                  </div>
                  <button
                    onClick={toggleSelectAll}
                    className="text-xs font-bold text-[#FFBF00] hover:underline"
                  >
                    {selectedVideoIds.size === videos.length ? "Tout désélectionner" : "Tout sélectionner"}
                  </button>
                </div>

                <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
                  {videos.length === 0 ? (
                    <p className="text-xs text-[#888] py-4 text-center">Aucune vidéo récente détectée.</p>
                  ) : (
                    videos.map((v: any) => {
                      const id = v.youtubeVideoId || v.videoId;
                      const isSelected = selectedVideoIds.has(id);

                      return (
                        <div
                          key={id}
                          onClick={() => toggleVideo(id)}
                          className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                            isSelected
                              ? "bg-[#181818] border-[#FFBF00]/60"
                              : "bg-[#131313] border-[#222] opacity-75 hover:opacity-100"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}}
                            className="rounded accent-[#FFBF00]"
                          />
                          {v.thumbnailUrl ? (
                            <img
                              src={v.thumbnailUrl}
                              alt={v.title}
                              className="w-16 h-10 object-cover rounded bg-[#222] shrink-0"
                            />
                          ) : (
                            <div className="w-16 h-10 bg-[#222] rounded flex items-center justify-center shrink-0">
                              <ImageIcon className="w-4 h-4 text-[#555]" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-white truncate">{v.title}</p>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#888] mt-0.5">
                              {v.durationLabel && <span>{v.durationLabel}</span>}
                              {v.willMergeWithAudio && (
                                <span
                                  title={
                                    v.matchedEpisodeTitle
                                      ? `Fusion avec l'épisode audio : ${v.matchedEpisodeTitle}`
                                      : "Sera fusionnée avec un épisode audio existant"
                                  }
                                  className="inline-flex items-center gap-1 bg-sky-500/15 text-sky-300 border border-sky-500/30 px-1.5 py-0.5 rounded font-semibold text-[10px] max-w-xs truncate"
                                >
                                  <GitMerge className="w-3 h-3 shrink-0" />
                                  <span className="truncate">
                                    Fusion audio{v.matchedEpisodeTitle ? ` : ${v.matchedEpisodeTitle}` : ""}
                                  </span>
                                </span>
                              )}
                              {v.isLikelyShort && (
                                <span className="bg-red-500/20 text-red-400 px-1.5 py-0.2 rounded font-black text-[9px]">
                                  SHORT
                                </span>
                              )}
                              {v.isAlreadyImported && (
                                <span className="text-green-500 font-bold text-[10px]">Déjà importée</span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Bouton de confirmation final */}
              <div className="pt-4 border-t border-[#E5E7EB] dark:border-[#222222] flex items-center justify-between">
                <span className="text-xs text-[#888]">
                  Destination :{" "}
                  <strong className="text-white">
                    {targetMode === "new" ? name : existingPodcasts.find((p: any) => p.id === existingPodcastId)?.name}
                  </strong>
                </span>
                <Button
                  onClick={handleConfirm}
                  disabled={isSubmitting}
                  className="bg-[#FFBF00] hover:bg-[#E5A800] text-[#0B0B0B] font-bold px-8"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Connexion en cours…
                    </>
                  ) : (
                    "Confirmer et démarrer l'import"
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
      {/* Modal de confirmation de publication des brouillons */}
      {confirmPublishChannel && (
        <div
          onPointerDown={(e) => {
            if (e.target === e.currentTarget && !publishingPodcastId) {
              setConfirmPublishChannel(null);
            }
          }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#111113] border border-[#27272A] rounded-2xl w-full max-w-md overflow-hidden">
            <div className="p-5 border-b border-[#E5E7EB] dark:border-[#1C1C20] flex items-center justify-between">
              <div className="flex items-center gap-2 text-white font-bold text-sm">
                <Send className="w-4 h-4 text-[#FFBF00]" />
                <span>Publier les brouillons YouTube</span>
              </div>
              <button
                type="button"
                disabled={Boolean(publishingPodcastId)}
                onClick={() => setConfirmPublishChannel(null)}
                className="p-1.5 rounded-lg text-[#6B7280] dark:text-[#A1A1AA] hover:text-white hover:bg-[#18181B] disabled:opacity-50"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs text-[#6B7280] dark:text-[#A1A1AA] leading-relaxed">
              <p>
                Vous êtes sur le point de publier{" "}
                <strong className="text-white">
                  {confirmPublishChannel.draftCount} épisode(s)
                </strong>{" "}
                en brouillon issus de{" "}
                <strong className="text-white">
                  {confirmPublishChannel.channelTitle}
                </strong>{" "}
                ({confirmPublishChannel.podcastName}).
              </p>
              <p className="text-[#71717A]">
                Pour éditer ou publier au cas par cas, utilisez « Voir les épisodes ».
              </p>
            </div>

            <div className="p-4 border-t border-[#E5E7EB] dark:border-[#1C1C20] flex items-center justify-end gap-2 text-xs">
              <button
                type="button"
                disabled={Boolean(publishingPodcastId)}
                onClick={() => setConfirmPublishChannel(null)}
                className="px-3.5 py-2 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#222227] border border-[#27272A] text-white font-semibold disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={Boolean(publishingPodcastId)}
                onClick={() => void handlePublishConnectedDrafts()}
                className="px-4 py-2 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                {publishingPodcastId && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                <span>
                  {publishingPodcastId
                    ? "Publication…"
                    : "Confirmer la publication"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
