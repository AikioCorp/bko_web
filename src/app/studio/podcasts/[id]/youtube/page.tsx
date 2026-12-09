"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { getAccessToken } from "@/lib/token";
import { API_BASE_URL } from "@/lib/api";
import { inputCls } from "@/components/studio/bits";
import {
  Youtube,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Play,
  Calendar,
  Clock,
  Pause,
  Sliders,
  History,
  ExternalLink,
  ChevronLeft,
  X,
  Send,
  ListVideo,
  Loader2,
  GitMerge,
} from "lucide-react";

export default function PodcastYoutubePage() {
  const params = useParams();
  const podcastId = params.id as string;

  const [channelInput, setChannelInput] = useState("");
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewData, setPreviewData] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [autoPublish, setAutoPublish] = useState(false);
  const [initialImportMode, setInitialImportMode] = useState<
    "SELECT" | "FUTURE_ONLY"
  >("SELECT");
  const [loadingMore, setLoadingMore] = useState(false);
  const [historicalSelected, setHistoricalSelected] = useState<Set<string>>(
    new Set()
  );
  const [importingHistorical, setImportingHistorical] = useState(false);
  const [autoSync, setAutoSync] = useState(true);
  const [keepManualEdits, setKeepManualEdits] = useState(true);
  const [excludeShorts, setExcludeShorts] = useState(true);
  const [discoveryMode, setDiscoveryMode] = useState("STANDARD");
  const [includeKeywords, setIncludeKeywords] = useState("");
  const [excludeKeywords, setExcludeKeywords] = useState("");

  const [channelStatus, setChannelStatus] = useState<any>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [updatingSettings, setUpdatingSettings] = useState(false);
  const [updatingAutoPublish, setUpdatingAutoPublish] = useState(false);
  const [publishingDrafts, setPublishingDrafts] = useState(false);
  const [showPublishConfirm, setShowPublishConfirm] = useState(false);

  const [showHistoricalModal, setShowHistoricalModal] = useState(false);
  const [historicalNextPageToken, setHistoricalNextPageToken] = useState<
    string | null
  >(null);
  const [historicalVideos, setHistoricalVideos] = useState<any[]>([]);
  const [loadingHistorical, setLoadingHistorical] = useState(false);
  const [historicalError, setHistoricalError] = useState("");

  const fetchStatus = () => {
    const token = getAccessToken();
    if (!token) {
      setLoadingStatus(false);
      return;
    }

    fetch(`${API_BASE_URL}/creator/podcasts/${podcastId}/youtube`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) {
          const status = json.data.channel || json.data;
          const draftCount =
            json.data.draftCount ??
            json.data.counts?.draftCount ??
            status.draftCount ??
            0;
          setChannelStatus({
            ...status,
            draftCount,
            counts: {
              ...(json.data.counts || {}),
              draftCount,
            },
          });
          setAutoSync(status.syncEnabled === true);
          json.data = status;
          if (json.data.importSettings) {
            setAutoPublish(!!json.data.importSettings.autoPublish);
            setKeepManualEdits(
              json.data.importSettings.keepManualEdits !== false
            );
            if (json.data.importSettings.excludeShorts !== undefined) {
              setExcludeShorts(json.data.importSettings.excludeShorts);
            }
            setIncludeKeywords(
              (
                json.data.importSettings.filterKeywords ||
                json.data.importSettings.includeKeywords
              )?.join(", ") || ""
            );
            setExcludeKeywords(
              json.data.importSettings.excludeKeywords?.join(", ") || ""
            );
          }
        } else {
          setChannelStatus(null);
        }
      })
      .catch(() =>
        setErrorMessage(
          "Impossible de charger le statut de la chaîne. Réessayez avant de la reconnecter."
        )
      )
      .finally(() => setLoadingStatus(false));
  };

  useEffect(() => {
    fetchStatus();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") fetchStatus();
    }, 10000);
    return () => clearInterval(timer);
  }, [podcastId]);

  const handlePreview = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setInfoMessage("");
    setPreviewData(null);
    setLoadingPreview(true);

    const token = getAccessToken();
    if (!token) {
      setErrorMessage("Veuillez vous connecter pour continuer.");
      setLoadingPreview(false);
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/creator/youtube/preview`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          url: channelInput,
          podcastId,
          mode: discoveryMode,
        }),
      });

      const json = await res.json();
      if (!json.success) {
        setErrorMessage(
          json.error?.message ||
            json.message ||
            "Impossible d'analyser cette chaîne YouTube."
        );
      } else {
        setPreviewData(json.data);
        const unimported = new Set<string>();
        const list = json.data.items || json.data.videos || [];
        list.forEach((item: any) => {
          const vid = item.youtubeVideoId || item.videoId;
          const isAlready =
            item.isAlreadyImported ?? item.alreadyImported ?? false;
          const isShort = item.isLikelyShort === true;
          if (
            !isAlready &&
            item.embeddable !== false &&
            vid &&
            (!excludeShorts || !isShort)
          ) {
            unimported.add(vid);
          }
        });
        setSelectedIds(unimported);
      }
    } catch {
      setErrorMessage(
        "Erreur réseau lors de la communication avec le serveur."
      );
    } finally {
      setLoadingPreview(false);
    }
  };

  const loadMoreVideos = async () => {
    if (!previewData?.nextPageToken || loadingMore) return;
    setLoadingMore(true);
    setErrorMessage("");
    try {
      const res = await fetch(API_BASE_URL + "/creator/youtube/preview", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + getAccessToken(),
        },
        body: JSON.stringify({
          url: previewData.channel.channelId,
          podcastId,
          pageToken: previewData.nextPageToken,
          mode: discoveryMode,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Chargement impossible");
      }
      setPreviewData((prev: any) => {
        const merged = [
          ...(prev.items || prev.videos || []),
          ...(json.data.items || json.data.videos || []),
        ];
        const items = Array.from(
          new Map(
            merged.map((i: any) => [i.youtubeVideoId || i.videoId, i])
          ).values()
        );
        return { ...json.data, items, videos: items };
      });
    } catch (e: any) {
      setErrorMessage(e.message);
    } finally {
      setLoadingMore(false);
    }
  };

  const importHistorical = async () => {
    if (!historicalSelected.size) return;
    setImportingHistorical(true);
    setHistoricalError("");
    try {
      const res = await fetch(
        API_BASE_URL +
          "/creator/podcasts/" +
          podcastId +
          "/youtube/historical-import",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + getAccessToken(),
          },
          body: JSON.stringify({
            selectedVideoIds: Array.from(historicalSelected),
          }),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Import impossible");
      }
      setHistoricalSelected(new Set());
      setShowHistoricalModal(false);
      setInfoMessage("Importation des archives placée en file d'attente.");
      fetchStatus();
    } catch (e: any) {
      setHistoricalError(e.message);
    } finally {
      setImportingHistorical(false);
    }
  };

  const filteredPreviewItems = useMemo(() => {
    const rawList = previewData?.items || previewData?.videos;
    if (!rawList) return [];
    return rawList.filter((item: any) => {
      if (excludeShorts && item.isLikelyShort) return false;
      if (discoveryMode === "SHORTS" && !item.isLikelyShort) return false;
      const titleLower = (item.title || "").toLowerCase();
      if (includeKeywords) {
        const inc = includeKeywords
          .split(",")
          .map((k) => k.trim().toLowerCase())
          .filter(Boolean);
        if (inc.length > 0 && !inc.some((k: string) => titleLower.includes(k)))
          return false;
      }
      if (excludeKeywords) {
        const exc = excludeKeywords
          .split(",")
          .map((k) => k.trim().toLowerCase())
          .filter(Boolean);
        if (exc.length > 0 && exc.some((k: string) => titleLower.includes(k)))
          return false;
      }
      return true;
    });
  }, [
    previewData,
    includeKeywords,
    excludeKeywords,
    excludeShorts,
    discoveryMode,
  ]);

  useEffect(() => {
    const allowed = new Set(
      filteredPreviewItems
        .filter(
          (i: any) =>
            !i.isAlreadyImported &&
            !i.alreadyImported &&
            i.embeddable !== false
        )
        .map((i: any) => i.youtubeVideoId || i.videoId)
    );
    setSelectedIds((previous) => {
      const next = new Set(
        Array.from(previous).filter((id) => allowed.has(id))
      );
      return next.size === previous.size ? previous : next;
    });
  }, [filteredPreviewItems]);

  const toggleSelect = (videoId: string, disabled?: boolean) => {
    if (!videoId || disabled) return;
    const next = new Set(selectedIds);
    if (next.has(videoId)) next.delete(videoId);
    else next.add(videoId);
    setSelectedIds(next);
  };

  const selectAll = () => {
    const all = new Set<string>();
    filteredPreviewItems.forEach((i: any) => {
      const vid = i.youtubeVideoId || i.videoId;
      if (
        vid &&
        !i.isAlreadyImported &&
        !i.alreadyImported &&
        i.embeddable !== false
      ) {
        all.add(vid);
      }
    });
    setSelectedIds(all);
  };

  const deselectAll = () => {
    setSelectedIds(new Set());
  };

  const handleConnect = async () => {
    if (!previewData) return;
    if (selectedIds.size > 500) {
      setErrorMessage("Sélectionnez au maximum 500 vidéos par import.");
      return;
    }
    setConnecting(true);
    setErrorMessage("");

    const token = getAccessToken();
    if (!token) return;

    try {
      const res = await fetch(
        `${API_BASE_URL}/creator/podcasts/${podcastId}/youtube/connect`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            channelId: previewData.channel.channelId,
            channelTitle: previewData.channel.title,
            channelDescription: previewData.channel.description,
            thumbnailUrl: previewData.channel.thumbnailUrl,
            customUrl: previewData.channel.customUrl,
            uploadsPlaylistId: previewData.channel.uploadsPlaylistId,
            feedUrl: previewData.channel.feedUrl,
            selectedVideoIds: Array.from(selectedIds),
            settings: {
              autoPublish,
              initialImportMode,
              keepManualEdits,
              autoSyncFuture: autoSync,
              excludeShorts,
              filterKeywords: includeKeywords
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
              excludeKeywords: excludeKeywords
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
              importScope: selectedIds.size > 0 ? "SELECT" : "ALL",
            },
          }),
        }
      );

      const json = await res.json();
      if (json.success) {
        setPreviewData(null);
        setChannelInput("");
        setInfoMessage(
          "Chaîne connectée ! L'importation s'exécute en tâche de fond."
        );
        fetchStatus();
      } else {
        setErrorMessage(
          json.error?.message || json.message || "Erreur de connexion"
        );
      }
    } catch {
      setErrorMessage("Erreur réseau");
    } finally {
      setConnecting(false);
    }
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    setErrorMessage("");
    const token = getAccessToken();
    if (!token) return;

    try {
      const res = await fetch(
        `${API_BASE_URL}/creator/podcasts/${podcastId}/youtube/sync`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const json = await res.json();
      if (!json.success) {
        setErrorMessage(json.error?.message || json.message);
      } else {
        setInfoMessage("Synchronisation démarrée en tâche de fond.");
        setTimeout(fetchStatus, 2500);
      }
    } catch {
      setErrorMessage("Erreur lors de la synchronisation.");
    } finally {
      setSyncing(false);
    }
  };

  const handleToggleSync = async () => {
    if (!channelStatus) return;
    setUpdatingSettings(true);
    const token = getAccessToken();
    if (!token) return;

    try {
      const nextSync = !channelStatus.syncEnabled;
      const res = await fetch(
        `${API_BASE_URL}/creator/podcasts/${podcastId}/youtube/settings`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ syncEnabled: nextSync }),
        }
      );
      const json = await res.json();
      if (json.success) fetchStatus();
    } catch {
      setErrorMessage("Erreur de mise à jour des paramètres");
    } finally {
      setUpdatingSettings(false);
    }
  };

  const handleToggleAutoPublish = async (nextAutoPublish: boolean) => {
    if (!channelStatus || updatingAutoPublish) return;
    const current = Boolean(channelStatus.importSettings?.autoPublish);
    if (current === nextAutoPublish) return;

    const token = getAccessToken();
    if (!token) {
      setErrorMessage("Veuillez vous connecter pour continuer.");
      return;
    }

    setUpdatingAutoPublish(true);
    setErrorMessage("");
    setInfoMessage("");

    try {
      const res = await fetch(
        `${API_BASE_URL}/creator/podcasts/${podcastId}/youtube/settings`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ settings: { autoPublish: nextAutoPublish } }),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMessage(
          json.error?.message ||
            json.message ||
            "Impossible de modifier le mode de publication."
        );
        return;
      }

      setAutoPublish(nextAutoPublish);
      setChannelStatus((prev: any) =>
        prev
          ? {
              ...prev,
              draftCount: json.data?.draftCount ?? prev.draftCount,
              importSettings: {
                ...(prev.importSettings || {}),
                autoPublish: nextAutoPublish,
              },
            }
          : prev
      );
      setInfoMessage(
        nextAutoPublish
          ? "Mode publication passé en « Publication automatique » pour les prochains imports."
          : "Mode publication passé en « Brouillons » pour les prochains imports."
      );
      fetchStatus();
    } catch {
      setErrorMessage(
        "Erreur réseau lors de la mise à jour du mode de publication."
      );
    } finally {
      setUpdatingAutoPublish(false);
    }
  };

  const handlePublishDrafts = async () => {
    if (publishingDrafts) return;
    const token = getAccessToken();
    if (!token) {
      setErrorMessage("Veuillez vous connecter pour continuer.");
      setShowPublishConfirm(false);
      return;
    }

    setPublishingDrafts(true);
    setErrorMessage("");
    setInfoMessage("");

    try {
      const res = await fetch(
        `${API_BASE_URL}/creator/podcasts/${podcastId}/youtube/publish-drafts`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({}),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMessage(
          json.error?.message ||
            json.message ||
            "Impossible de publier les brouillons."
        );
        return;
      }

      const publishedCount = json.data?.publishedCount ?? 0;
      const remainingDrafts = json.data?.draftCount ?? 0;
      setChannelStatus((prev: any) =>
        prev
          ? {
              ...prev,
              draftCount: remainingDrafts,
              counts: {
                ...(prev.counts || {}),
                draftCount: remainingDrafts,
              },
            }
          : prev
      );
      setInfoMessage(
        json.data?.message ||
          (typeof json.meta === "string" ? json.meta : "") ||
          `${publishedCount} épisode(s) publié(s) avec succès.`
      );
      setShowPublishConfirm(false);
      fetchStatus();
    } catch {
      setErrorMessage("Erreur réseau lors de la publication des brouillons.");
    } finally {
      setPublishingDrafts(false);
    }
  };

  const handleDisconnect = async () => {
    const confirmMsg =
      "Souhaitez-vous déconnecter cette chaîne YouTube ?\n\nPar défaut, vos épisodes déjà importés seront conservés dans votre émission.";
    if (!window.confirm(confirmMsg)) return;

    const token = getAccessToken();
    if (!token) return;

    try {
      const res = await fetch(
        `${API_BASE_URL}/creator/podcasts/${podcastId}/youtube`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const json = await res.json();
      if (json.success) {
        setChannelStatus(null);
        setInfoMessage("Chaîne YouTube déconnectée avec succès.");
      }
    } catch {
      setErrorMessage("Erreur lors de la déconnexion");
    }
  };

  const handleFetchHistorical = async (pageToken?: string) => {
    setLoadingHistorical(true);
    setHistoricalError("");
    const token = getAccessToken();
    if (!token) return;

    try {
      const res = await fetch(
        `${API_BASE_URL}/creator/podcasts/${podcastId}/youtube/historical-import`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ pageToken, maxResults: 25 }),
        }
      );

      const json = await res.json();
      if (json.success) {
        setHistoricalVideos((prev) =>
          pageToken ? [...prev, ...json.data.videos] : json.data.videos
        );
        setHistoricalNextPageToken(json.data.nextPageToken || null);
      } else {
        setHistoricalError(
          json.error?.message ||
            json.message ||
            "Erreur de récupération des archives."
        );
      }
    } catch {
      setHistoricalError("Impossible de joindre le serveur.");
    } finally {
      setLoadingHistorical(false);
    }
  };

  return (
    <div className="w-full space-y-6 pb-16">
      {/* Header */}
      <div className="space-y-1.5 border-b border-[#E5E7EB] dark:border-[#1F1F23] pb-5">
        <Link
          href={`/studio/podcasts/${podcastId}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] dark:text-[#A1A1AA] hover:text-white transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Retour à l&apos;émission</span>
        </Link>
        <div className="flex items-center gap-2 text-red-400">
          <Youtube className="w-4 h-4" />
          <span className="text-[11px] font-semibold uppercase tracking-wider">
            Passerelle officielle YouTube
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-headline font-bold tracking-tight text-white">
          Importation & synchronisation YouTube
        </h1>
        <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#A1A1AA] max-w-3xl leading-relaxed">
          Associez une chaîne YouTube à votre émission. Les épisodes utilisent le lecteur officiel YouTube et vos modifications éditoriales locales restent protégées.
        </p>
      </div>

      {infoMessage && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-300 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{infoMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setInfoMessage("")}
            className="font-semibold text-emerald-400 hover:underline"
          >
            Fermer
          </button>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-red-500/10 border border-red-500/25 text-xs text-red-300 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage("")}
            className="font-semibold text-red-400 hover:underline"
          >
            Fermer
          </button>
        </div>
      )}

      {loadingStatus ? (
        <div className="py-16 text-center text-xs text-[#71717A]">
          Chargement du statut de la chaîne…
        </div>
      ) : channelStatus ? (
        /* Connected Channel */
        <div className="rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] p-5 sm:p-6 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#1C1C20] pb-5">
            <div className="flex items-start gap-4">
              {channelStatus.thumbnailUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={channelStatus.thumbnailUrl}
                  alt={channelStatus.channelTitle}
                  className="w-14 h-14 rounded-2xl border border-[#27272A] object-cover bg-[#F8F9FA] dark:bg-[#09090B] shrink-0"
                />
              )}
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-bold text-white text-base">
                    {channelStatus.channelTitle}
                  </h2>
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                      channelStatus.syncStatus === "SYNCING"
                        ? "bg-amber-500/10 text-amber-400 border-amber-500/25 animate-pulse"
                        : channelStatus.syncEnabled
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/25"
                        : "bg-[#18181B] text-[#A1A1AA] border-[#27272A]"
                    }`}
                  >
                    {channelStatus.syncStatus}
                  </span>
                </div>
                <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] font-mono break-all">
                  ID : {channelStatus.channelId}{" "}
                  {channelStatus.customUrl && `• ${channelStatus.customUrl}`}
                </p>
                <p className="text-[11px] text-[#71717A]">
                  Abonnement WebSub :{" "}
                  {channelStatus.webSubStatus === "ACTIVE"
                    ? "Actif (Push)"
                    : "Passif (Polling 6h)"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPublishConfirm(true)}
                disabled={
                  publishingDrafts ||
                  (channelStatus.draftCount ??
                    channelStatus.counts?.draftCount ??
                    0) === 0
                }
                title={
                  (channelStatus.draftCount ??
                    channelStatus.counts?.draftCount ??
                    0) === 0
                    ? "Aucun brouillon en attente"
                    : "Publier tous les brouillons importés de cette chaîne"
                }
                className="px-4 py-2 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] font-bold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {publishingDrafts ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>
                  Publier les brouillons
                  {(channelStatus.draftCount ??
                    channelStatus.counts?.draftCount ??
                    0) > 0
                    ? ` (${
                        channelStatus.draftCount ??
                        channelStatus.counts?.draftCount ??
                        0
                      })`
                    : ""}
                </span>
              </button>

              <Link
                href="/studio/episodes"
                className="px-3.5 py-2 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#222227] border border-[#27272A] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <ListVideo className="w-3.5 h-3.5 text-[#FFBF00]" />
                <span>Voir les épisodes</span>
              </Link>

              <button
                type="button"
                onClick={handleSyncNow}
                disabled={syncing}
                className="px-3.5 py-2 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#222227] border border-[#27272A] text-white font-semibold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-[#FFBF00] ${
                    syncing ? "animate-spin" : ""
                  }`}
                />
                <span>
                  {syncing ? "Synchronisation…" : "Synchroniser maintenant"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleToggleSync}
                disabled={updatingSettings}
                className="px-3.5 py-2 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#222227] border border-[#27272A] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                {channelStatus.syncEnabled ? (
                  <Pause className="w-3.5 h-3.5 text-amber-400" />
                ) : (
                  <Play className="w-3.5 h-3.5 text-emerald-400" />
                )}
                <span>
                  {channelStatus.syncEnabled ? "Suspendre" : "Reprendre"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowHistoricalModal(true);
                  if (historicalVideos.length === 0) handleFetchHistorical();
                }}
                className="px-3.5 py-2 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#222227] border border-[#27272A] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <History className="w-3.5 h-3.5 text-[#FFBF00]" />
                <span>Archives</span>
              </button>

              <button
                type="button"
                onClick={handleDisconnect}
                className="px-3 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/15 border border-red-500/25 text-red-400 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Déconnecter</span>
              </button>
            </div>
          </div>

          {/* Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#222227] p-4 space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
                Vidéos importées
              </span>
              <p className="text-2xl font-bold text-white tabular-nums">
                {channelStatus.counts?.importedVideos ??
                  channelStatus.counts?.imported ??
                  channelStatus._count?.importedVideos ??
                  0}
              </p>
              {(channelStatus.draftCount ??
                channelStatus.counts?.draftCount ??
                0) > 0 && (
                <p className="text-[11px] font-semibold text-[#FFBF00]">
                  {channelStatus.draftCount ??
                    channelStatus.counts?.draftCount ??
                    0}{" "}
                  en brouillon
                </p>
              )}
            </div>

            <div className="rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#222227] p-4 space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
                Dernière vérification
              </span>
              <p className="text-xs font-semibold text-[#E4E4E7] pt-1">
                {channelStatus.lastSyncAt
                  ? new Date(channelStatus.lastSyncAt).toLocaleString("fr-FR")
                  : "Jamais"}
              </p>
            </div>

            <div className="rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#222227] p-4 space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
                Prochaine vérification
              </span>
              <p className="text-xs font-semibold text-[#E4E4E7] pt-1">
                {channelStatus.nextSyncAt
                  ? new Date(channelStatus.nextSyncAt).toLocaleString("fr-FR")
                  : channelStatus.syncEnabled
                  ? "En attente"
                  : "Désactivée"}
              </p>
            </div>

            <div className="rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#222227] p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
                  Mode publication
                </span>
                {updatingAutoPublish && (
                  <Loader2 className="w-3 h-3 text-[#FFBF00] animate-spin" />
                )}
              </div>
              <div
                role="group"
                aria-label="Mode publication des prochains imports"
                className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-white dark:bg-[#111113] border border-[#27272A]"
              >
                <button
                  type="button"
                  disabled={updatingAutoPublish}
                  onClick={() => void handleToggleAutoPublish(false)}
                  aria-pressed={!channelStatus.importSettings?.autoPublish}
                  className={`px-2 py-1.5 rounded-md text-[11px] font-semibold transition-colors disabled:opacity-60 ${
                    !channelStatus.importSettings?.autoPublish
                      ? "bg-[#27272A] text-white"
                      : "text-[#71717A] hover:text-[#D4D4D8]"
                  }`}
                >
                  Brouillons
                </button>
                <button
                  type="button"
                  disabled={updatingAutoPublish}
                  onClick={() => void handleToggleAutoPublish(true)}
                  aria-pressed={Boolean(channelStatus.importSettings?.autoPublish)}
                  className={`px-2 py-1.5 rounded-md text-[11px] font-bold transition-colors disabled:opacity-60 ${
                    channelStatus.importSettings?.autoPublish
                      ? "bg-[#FFBF00] text-[#09090B]"
                      : "text-[#71717A] hover:text-[#D4D4D8]"
                  }`}
                >
                  Automatique
                </button>
              </div>
              <p className="text-[11px] text-[#71717A] leading-snug">
                {channelStatus.importSettings?.autoPublish
                  ? "Les prochains imports seront publiés directement."
                  : "Les prochains imports arriveront en brouillons."}
              </p>
            </div>
          </div>

          {channelStatus.syncRuns && channelStatus.syncRuns.length > 0 && (
            <div className="space-y-3 pt-4 border-t border-[#E5E7EB] dark:border-[#1C1C20]">
              <h3 className="text-xs font-semibold text-[#6B7280] dark:text-[#A1A1AA] uppercase tracking-wider">
                Dernières synchronisations
              </h3>
              <div className="space-y-2">
                {channelStatus.syncRuns.map((run: any) => (
                  <div
                    key={run.id}
                    className="rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#222227] p-3.5 flex flex-wrap items-center justify-between text-xs gap-2"
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="text-[#E4E4E7]">
                        {new Date(run.startedAt).toLocaleString("fr-FR")}
                      </span>
                      {run.trigger && (
                        <span className="text-[10px] text-[#6B7280] dark:text-[#A1A1AA] uppercase px-2 py-0.5 rounded-md bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A]">
                          {run.trigger}
                        </span>
                      )}
                    </div>
                    <div className="text-[#6B7280] dark:text-[#A1A1AA] flex flex-wrap items-center gap-3">
                      {run.errorMessage && (
                        <p className="w-full whitespace-pre-wrap text-red-400">
                          {run.errorMessage}
                        </p>
                      )}
                      <span>Erreurs : {run.videosFailed || 0}</span>
                      <span>
                        Nouveaux :{" "}
                        <strong className="text-white">
                          {run.videosImported}
                        </strong>
                      </span>
                      <span>
                        Mis à jour :{" "}
                        <strong className="text-white">
                          {run.videosUpdated}
                        </strong>
                      </span>
                      <span>
                        Ignorés :{" "}
                        <strong className="text-[#6B7280] dark:text-[#A1A1AA]">
                          {run.videosSkipped}
                        </strong>
                      </span>
                      <span className="bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full text-[10px] font-bold">
                        {run.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Connect Channel Form */
        <div className="space-y-6">
          <form
            onSubmit={handlePreview}
            className="rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] p-5 sm:p-6 space-y-4"
          >
            <div className="space-y-1">
              <label
                htmlFor="channel-url"
                className="text-xs font-semibold text-white uppercase tracking-wider"
              >
                URL ou identifiant de la chaîne YouTube
              </label>
              <p className="text-xs text-[#71717A]">
                Exemples :{" "}
                <code className="text-[#FFBF00]">
                  https://youtube.com/@MaChaine
                </code>
                , <code className="text-[#FFBF00]">@MaChaine</code> ou{" "}
                <code className="text-[#FFBF00]">UC...</code>
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                id="channel-url"
                type="text"
                placeholder="Ex : https://www.youtube.com/@MaChaine"
                value={channelInput}
                onChange={(e) => {
                  setChannelInput(e.target.value);
                  setPreviewData(null);
                  setSelectedIds(new Set());
                }}
                className={`${inputCls} flex-1`}
              />
              <button
                type="submit"
                disabled={loadingPreview || !channelInput.trim()}
                className="px-5 py-2.5 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 shrink-0"
              >
                <RefreshCw
                  className={`w-4 h-4 ${loadingPreview ? "animate-spin" : ""}`}
                />
                <span>
                  {loadingPreview ? "Analyse en cours…" : "Analyser la chaîne"}
                </span>
              </button>
            </div>
          </form>

          {previewData?.note && (
            <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">{previewData.note}</p>
          )}

          {previewData && (
            <div className="rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] p-5 sm:p-6 space-y-6">
              {/* Channel Summary */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#1C1C20] pb-5">
                <div className="flex items-center gap-4">
                  {previewData.channel.thumbnailUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={previewData.channel.thumbnailUrl}
                      alt={previewData.channel.title}
                      className="w-14 h-14 rounded-2xl border border-[#27272A] object-cover bg-[#F8F9FA] dark:bg-[#09090B] shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold text-white">
                      {previewData.channel.title}
                    </h2>
                    <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] font-mono">
                      ID : {previewData.channel.channelId}{" "}
                      {previewData.channel.customUrl &&
                        `• ${previewData.channel.customUrl}`}
                    </p>
                    <p className="text-xs text-[#71717A] line-clamp-1 mt-0.5">
                      {previewData.channel.description}
                    </p>
                  </div>
                </div>

                <div className="text-xs sm:text-right text-[#6B7280] dark:text-[#A1A1AA] shrink-0 space-y-0.5">
                  <p>
                    Parcourues :{" "}
                    <strong className="text-white">
                      {(previewData.items || previewData.videos || []).length}
                    </strong>{" "}
                    · {filteredPreviewItems.length} correspondantes
                    {filteredPreviewItems.some((v: any) => v.willMergeWithAudio) && (
                      <>
                        {" · "}
                        <strong className="text-sky-300">
                          {filteredPreviewItems.filter((v: any) => v.willMergeWithAudio).length} fusion(s) audio
                        </strong>
                      </>
                    )}
                  </p>
                  <p>
                    Sélectionnées :{" "}
                    <strong className="text-[#FFBF00]">
                      {selectedIds.size}
                    </strong>
                  </p>
                </div>
              </div>

              {/* Controls & Filters */}
              <div className="rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#222227] p-4 space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-white font-semibold">
                    <Sliders className="w-4 h-4 text-[#FFBF00]" />
                    <span>Paramètres & filtres d&apos;importation</span>
                  </div>
                  {previewData.nextPageToken && (
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={() => void loadMoreVideos()}
                      className="text-xs font-semibold text-[#FFBF00] hover:underline disabled:opacity-50"
                    >
                      {loadingMore
                        ? "Chargement…"
                        : "Charger les vidéos suivantes / anciennes"}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[#6B7280] dark:text-[#A1A1AA] font-medium block">
                      Mode d&apos;import initial
                    </label>
                    <select
                      value={initialImportMode}
                      onChange={(e) =>
                        setInitialImportMode(e.target.value as any)
                      }
                      className={inputCls}
                    >
                      <option value="SELECT">
                        Importer les vidéos sélectionnées
                      </option>
                      <option value="FUTURE_ONLY">
                        Ne suivre que les prochaines publications
                      </option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[#6B7280] dark:text-[#A1A1AA] font-medium block">
                      Publications recherchées
                    </label>
                    <select
                      value={discoveryMode}
                      onChange={(e) => {
                        setDiscoveryMode(e.target.value);
                        setExcludeShorts(e.target.value === "STANDARD");
                      }}
                      className={inputCls}
                    >
                      <option value="STANDARD">
                        Vidéos hors Shorts présumés
                      </option>
                      <option value="SHORTS">Shorts présumés</option>
                      <option value="ALL">Toutes les publications</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[#6B7280] dark:text-[#A1A1AA] font-medium block">
                      Mots-clés requis (séparés par des virgules)
                    </label>
                    <input
                      type="text"
                      placeholder="Ex : podcast, interview, épisode"
                      value={includeKeywords}
                      onChange={(e) => setIncludeKeywords(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[#6B7280] dark:text-[#A1A1AA] font-medium block">
                      Mots-clés exclus (séparés par des virgules)
                    </label>
                    <input
                      type="text"
                      placeholder="Ex : teaser, short, extrait"
                      value={excludeKeywords}
                      onChange={(e) => setExcludeKeywords(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer text-[#374151] dark:text-[#D4D4D8]">
                    <input
                      type="checkbox"
                      checked={autoSync}
                      onChange={(e) => setAutoSync(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#FFBF00]"
                    />
                    <span>Synchroniser les futures vidéos</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-[#374151] dark:text-[#D4D4D8]">
                    <input
                      type="checkbox"
                      checked={autoPublish}
                      onChange={(e) => setAutoPublish(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#FFBF00]"
                    />
                    <span>Publier directement</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-[#374151] dark:text-[#D4D4D8]">
                    <input
                      type="checkbox"
                      checked={keepManualEdits}
                      onChange={(e) => setKeepManualEdits(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#FFBF00]"
                    />
                    <span>Protéger mes éditions</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-[#FFBF00] font-semibold">
                    <input
                      type="checkbox"
                      checked={excludeShorts}
                      onChange={(e) => {
                        setExcludeShorts(e.target.checked);
                        setDiscoveryMode(e.target.checked ? "STANDARD" : "ALL");
                      }}
                      className="w-4 h-4 rounded accent-[#FFBF00]"
                    />
                    <span>Exclure les Shorts</span>
                  </label>
                </div>
              </div>

              {/* Selection Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs border-b border-[#E5E7EB] dark:border-[#1C1C20] pb-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={selectAll}
                    className="text-[#FFBF00] font-semibold hover:underline"
                  >
                    Tout sélectionner
                  </button>
                  <span className="text-[#3F3F46]">•</span>
                  <button
                    type="button"
                    onClick={deselectAll}
                    className="text-[#6B7280] dark:text-[#A1A1AA] font-semibold hover:text-white"
                  >
                    Tout désélectionner
                  </button>
                </div>
                <span className="text-[#71717A]">
                  {filteredPreviewItems.length} vidéo(s) éligible(s)
                </span>
              </div>

              {/* Videos List */}
              <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
                {filteredPreviewItems.map((video: any) => {
                  const vid = video.youtubeVideoId || video.videoId;
                  const isChecked = selectedIds.has(vid);
                  const isAlready =
                    video.isAlreadyImported ?? video.alreadyImported ?? false;
                  const isNonEmbeddable = video.embeddable === false;
                  return (
                    <div
                      key={vid}
                      onClick={() =>
                        toggleSelect(vid, isAlready || isNonEmbeddable)
                      }
                      className={`p-3.5 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 cursor-pointer transition-colors ${
                        isChecked
                          ? "bg-[#18181B] border-[#FFBF00]/40"
                          : "bg-[#09090B] border-[#222227] opacity-80 hover:opacity-100"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={isAlready || isNonEmbeddable}
                          onChange={() => {}}
                          className="w-4 h-4 rounded accent-[#FFBF00] shrink-0"
                        />
                        {video.thumbnailUrl && (
                          <div className="relative w-20 h-12 bg-[#F8F9FA] dark:bg-[#09090B] rounded-lg overflow-hidden shrink-0 border border-[#27272A]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={video.thumbnailUrl}
                              alt={video.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h4 className="text-xs font-semibold text-white truncate max-w-xl">
                            {video.title}
                          </h4>
                          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#71717A] mt-0.5">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {video.publishedAt
                                ? new Date(
                                    video.publishedAt
                                  ).toLocaleDateString("fr-FR")
                                : "Date inconnue"}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {video.durationSeconds || video.duration
                                ? `${Math.floor(
                                    (video.durationSeconds || video.duration) /
                                      60
                                  )} min`
                                : video.durationLabel || "Durée inconnue"}
                            </span>
                            {video.isLikelyShort && (
                              <span className="text-[10px] bg-red-500/10 text-red-400 border border-red-500/25 px-1.5 py-0.5 rounded font-semibold">
                                Short présumé
                              </span>
                            )}
                            {video.willMergeWithAudio && (
                              <span
                                title={
                                  video.matchedEpisodeTitle
                                    ? `Fusion avec l'épisode audio : ${video.matchedEpisodeTitle}`
                                    : "Sera fusionnée avec un épisode audio existant"
                                }
                                className="inline-flex items-center gap-1 text-[10px] bg-sky-500/15 text-sky-300 border border-sky-500/30 px-2 py-0.5 rounded font-semibold max-w-xs truncate"
                              >
                                <GitMerge className="w-3 h-3 shrink-0" />
                                <span className="truncate">
                                  Fusion audio{video.matchedEpisodeTitle ? ` : ${video.matchedEpisodeTitle}` : ""}
                                </span>
                              </span>
                            )}
                            <a
                              href={video.canonicalUrl}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="text-[#6B7280] dark:text-[#A1A1AA] hover:text-white inline-flex items-center gap-0.5"
                            >
                              <span>Voir</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {isAlready ? (
                          <span className="text-[10px] uppercase font-bold text-[#6B7280] dark:text-[#A1A1AA] bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] px-2 py-0.5 rounded-full">
                            Déjà importé
                          </span>
                        ) : isNonEmbeddable ? (
                          <span className="text-[10px] uppercase font-bold text-amber-400 bg-amber-500/10 border border-amber-500/25 px-2 py-0.5 rounded-full">
                            Intégration désactivée
                          </span>
                        ) : isChecked ? (
                          <span className="text-[10px] uppercase font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/25">
                            Sélectionné
                          </span>
                        ) : (
                          <span className="text-[10px] uppercase font-bold text-[#71717A] bg-[#F3F4F6] dark:bg-[#18181B] px-2 py-0.5 rounded-full">
                            Exclu
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Footer Confirm */}
              <div className="pt-4 border-t border-[#E5E7EB] dark:border-[#1C1C20] flex flex-col sm:flex-row items-center justify-between gap-4">
                <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">
                  <strong className="text-white">
                    {selectedIds.size} vidéo(s)
                  </strong>{" "}
                  seront importées dans cette émission.
                </p>

                <button
                  type="button"
                  onClick={handleConnect}
                  disabled={
                    connecting ||
                    (initialImportMode === "SELECT" && !selectedIds.size)
                  }
                  className="px-6 py-2.5 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] font-bold text-xs flex items-center gap-2 transition-colors disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {connecting
                      ? "Connexion en cours…"
                      : "Confirmer et lancer l'importation"}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Publish Drafts Confirmation Modal */}
      {showPublishConfirm && (
        <div
          onPointerDown={(e) => {
            if (e.target === e.currentTarget && !publishingDrafts) {
              setShowPublishConfirm(false);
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
                disabled={publishingDrafts}
                onClick={() => setShowPublishConfirm(false)}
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
                  {channelStatus?.draftCount ??
                    channelStatus?.counts?.draftCount ??
                    0}{" "}
                  épisode(s)
                </strong>{" "}
                actuellement en brouillon issus de cette chaîne YouTube.
              </p>
              <p className="text-[#71717A]">
                Si vous préférez trier ou modifier certains épisodes avant mise
                en ligne, passez par « Voir les épisodes ».
              </p>
            </div>

            <div className="p-4 border-t border-[#E5E7EB] dark:border-[#1C1C20] flex items-center justify-end gap-2 text-xs">
              <button
                type="button"
                disabled={publishingDrafts}
                onClick={() => setShowPublishConfirm(false)}
                className="px-3.5 py-2 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#222227] border border-[#27272A] text-white font-semibold disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={publishingDrafts}
                onClick={() => void handlePublishDrafts()}
                className="px-4 py-2 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] font-bold flex items-center gap-1.5 disabled:opacity-50"
              >
                {publishingDrafts && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                <span>
                  {publishingDrafts
                    ? "Publication…"
                    : "Confirmer la publication"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Historical Modal */}
      {showHistoricalModal && (
        <div
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) setShowHistoricalModal(false);
          }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#111113] border border-[#27272A] rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="p-5 border-b border-[#E5E7EB] dark:border-[#1C1C20] flex items-center justify-between">
              <div className="flex items-center gap-2 text-white font-bold text-sm">
                <History className="w-4 h-4 text-[#FFBF00]" />
                <span>Archives anciennes</span>
              </div>
              <button
                type="button"
                onClick={() => setShowHistoricalModal(false)}
                className="p-1.5 rounded-lg text-[#6B7280] dark:text-[#A1A1AA] hover:text-white hover:bg-[#18181B]"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              {historicalError && (
                <div className="p-3 bg-red-500/10 border border-red-500/25 text-xs text-red-300 rounded-xl">
                  {historicalError}
                </div>
              )}

              {historicalVideos.length === 0 && !loadingHistorical && (
                <div className="p-8 text-center text-xs text-[#71717A]">
                  Aucune ancienne vidéo supplémentaire chargée.
                </div>
              )}

              <div className="space-y-2">
                {historicalVideos.map((item: any) => {
                  const vid = item.youtubeVideoId || item.videoId;
                  const isAlready =
                    item.isAlreadyImported ?? item.alreadyImported ?? false;
                  const isDisabled =
                    isAlready || item.embeddable === false || !vid;
                  return (
                    <div
                      key={vid}
                      className="bg-[#F8F9FA] dark:bg-[#09090B] p-3 rounded-xl border border-[#E5E7EB] dark:border-[#222227] flex items-center gap-3 text-xs"
                    >
                      <input
                        type="checkbox"
                        aria-label={"Importer " + item.title}
                        disabled={isDisabled}
                        checked={vid ? historicalSelected.has(vid) : false}
                        className="accent-[#FFBF00]"
                        onChange={() =>
                          setHistoricalSelected((prev) => {
                            const next = new Set(prev);
                            if (next.has(vid)) next.delete(vid);
                            else next.add(vid);
                            return next;
                          })
                        }
                      />
                      {item.thumbnailUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.thumbnailUrl}
                          alt={item.title}
                          className="w-16 h-10 object-cover rounded-lg bg-[#F3F4F6] dark:bg-[#18181B]"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <h5 className="font-semibold text-white truncate">
                          {item.title}
                        </h5>
                        <div className="flex flex-wrap items-center gap-2 mt-0.5">
                          <span className="text-[11px] text-[#71717A]">
                            {item.publishedAt
                              ? new Date(item.publishedAt).toLocaleDateString(
                                  "fr-FR"
                                )
                              : ""}
                            {isAlready
                              ? " • Déjà importé"
                              : item.embeddable === false
                              ? " • Intégration désactivée"
                              : ""}
                          </span>
                          {item.willMergeWithAudio && (
                            <span
                              title={
                                item.matchedEpisodeTitle
                                  ? `Fusion avec l'épisode audio : ${item.matchedEpisodeTitle}`
                                  : "Sera fusionnée avec un épisode audio existant"
                              }
                              className="inline-flex items-center gap-1 text-[10px] bg-sky-500/15 text-sky-300 border border-sky-500/30 px-2 py-0.5 rounded font-semibold max-w-xs truncate"
                            >
                              <GitMerge className="w-3 h-3 shrink-0" />
                              <span className="truncate">
                                Fusion audio{item.matchedEpisodeTitle ? ` : ${item.matchedEpisodeTitle}` : ""}
                              </span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {loadingHistorical && (
                <div className="text-center py-4 text-xs text-[#FFBF00] font-semibold">
                  Chargement des archives…
                </div>
              )}
            </div>

            <div className="p-4 border-t border-[#E5E7EB] dark:border-[#1C1C20] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#6B7280] dark:text-[#A1A1AA]">
                {historicalVideos.length} vidéo(s) chargée(s)
              </span>
              <div className="flex items-center gap-2">
                {historicalNextPageToken && (
                  <button
                    type="button"
                    onClick={() =>
                      handleFetchHistorical(historicalNextPageToken)
                    }
                    disabled={loadingHistorical}
                    className="px-3.5 py-2 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#222227] border border-[#27272A] text-white font-semibold disabled:opacity-50"
                  >
                    Page suivante
                  </button>
                )}
                <button
                  type="button"
                  disabled={importingHistorical || !historicalSelected.size}
                  onClick={() => void importHistorical()}
                  className="rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] px-4 py-2 text-[#09090B] font-bold disabled:opacity-50"
                >
                  Importer {historicalSelected.size} sélectionnée(s)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
