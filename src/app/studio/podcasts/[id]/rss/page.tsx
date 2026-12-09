"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Rss,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Link as LinkIcon,
  Trash2,
  ArrowRight,
  ChevronLeft,
} from "lucide-react";
import { getAccessToken } from "@/lib/token";
import { API_BASE_URL } from "@/lib/api";
import { inputCls } from "@/components/studio/bits";

export default function PodcastRssPage() {
  const params = useParams();
  const podcastId = params.id as string;

  const [feedUrl, setFeedUrl] = useState("");
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewData, setPreviewData] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState("");

  const [rssStatus, setRssStatus] = useState<any>(null);
  const [syncing, setSyncing] = useState(false);

  const fetchStatus = () => {
    const token = getAccessToken();
    if (!token) return;

    fetch(`${API_BASE_URL}/creator/podcasts/${podcastId}/rss`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setRssStatus(json.data);
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchStatus();
  }, [podcastId]);

  const handlePreview = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setPreviewData(null);
    setLoadingPreview(true);

    const token = getAccessToken();
    if (!token) {
      setErrorMessage("Veuillez vous connecter");
      setLoadingPreview(false);
      return;
    }

    try {
      const res = await fetch(
        `${API_BASE_URL}/creator/podcasts/${podcastId}/rss/preview`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ feedUrl }),
        }
      );

      const json = await res.json();
      if (!json.success) {
        setErrorMessage(
          json.error?.message ||
            json.message ||
            "Erreur d'analyse du flux RSS"
        );
      } else {
        setPreviewData(json.data);
      }
    } catch {
      setErrorMessage("Erreur de connexion au serveur");
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleConnect = async () => {
    const token = getAccessToken();
    if (!token || !feedUrl) return;
    setErrorMessage("");

    try {
      const res = await fetch(
        `${API_BASE_URL}/creator/podcasts/${podcastId}/rss/connect`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ feedUrl }),
        }
      );

      const json = await res.json();
      if (json.success) {
        setPreviewData(null);
        setFeedUrl("");
        fetchStatus();
      } else {
        setErrorMessage(
          json.error?.message ||
            json.message ||
            "Erreur lors de la connexion du flux RSS"
        );
      }
    } catch {
      setErrorMessage("Erreur de connexion");
    }
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    setErrorMessage("");
    const token = getAccessToken();
    if (!token) return;

    try {
      const res = await fetch(
        `${API_BASE_URL}/creator/podcasts/${podcastId}/rss/sync`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const json = await res.json();
      if (!json.success) {
        setErrorMessage(
          json.error?.message ||
            json.message ||
            "Erreur lors de la synchronisation"
        );
      }
      setTimeout(() => {
        fetchStatus();
        setSyncing(false);
      }, 2000);
    } catch {
      setErrorMessage("Erreur lors de la synchronisation");
      setSyncing(false);
    }
  };

  const handleDisconnect = async () => {
    if (
      !confirm(
        "Voulez-vous vraiment déconnecter le flux RSS ? Les épisodes déjà importés resteront sur Bamako Podcast."
      )
    )
      return;

    const token = getAccessToken();
    if (!token) return;

    try {
      const res = await fetch(
        `${API_BASE_URL}/creator/podcasts/${podcastId}/rss`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const json = await res.json();
      if (json.success) {
        setRssStatus(null);
      } else {
        setErrorMessage(
          json.error?.message ||
            json.message ||
            "Erreur lors de la déconnexion"
        );
      }
    } catch {
      setErrorMessage("Erreur lors de la déconnexion");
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
        <div className="flex items-center gap-2 text-[#FFBF00]">
          <Rss className="w-4 h-4" />
          <span className="text-[11px] font-semibold uppercase tracking-wider">
            Synchronisation & Distribution RSS
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-headline font-bold tracking-tight text-white">
          Flux RSS & importation automatique
        </h1>
        <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#A1A1AA] max-w-2xl">
          Connectez un flux RSS existant (Spotify for Podcasters, Acast, Buzzsprout…) pour synchroniser vos épisodes sans doublon.
        </p>
      </div>

      {/* Connected State */}
      {rssStatus ? (
        <div className="rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] p-5 sm:p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#1C1C20] pb-5">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <h2 className="font-bold text-white text-base">
                  Flux RSS connecté
                </h2>
              </div>
              <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] font-mono break-all">
                {rssStatus.url}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleSyncNow}
                disabled={syncing}
                className="px-4 py-2.5 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] text-xs font-bold flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`}
                />
                <span>
                  {syncing ? "Synchronisation…" : "Synchroniser maintenant"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleDisconnect}
                className="px-3.5 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/15 border border-red-500/25 text-red-400 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Déconnecter</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#222227] p-4 space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
                Épisodes importés
              </span>
              <p className="text-2xl font-bold text-white tabular-nums">
                {rssStatus._count?.importedEpisodes || 0}
              </p>
            </div>

            <div className="rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#222227] p-4 space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
                Dernière synchronisation
              </span>
              <p className="text-sm font-semibold text-[#E4E4E7] pt-1">
                {rssStatus.lastSyncAt
                  ? new Date(rssStatus.lastSyncAt).toLocaleString("fr-FR")
                  : "Aucune"}
              </p>
            </div>

            <div className="rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#222227] p-4 space-y-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A] block">
                Statut de synchro
              </span>
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                {rssStatus.syncStatus || "IDLE"}
              </span>
            </div>
          </div>

          {rssStatus.syncRuns && rssStatus.syncRuns.length > 0 && (
            <div className="space-y-3 pt-4 border-t border-[#E5E7EB] dark:border-[#1C1C20]">
              <h3 className="text-xs font-semibold text-[#6B7280] dark:text-[#A1A1AA] uppercase tracking-wider">
                Historique de synchronisation
              </h3>
              <div className="space-y-2">
                {rssStatus.syncRuns.map((run: any) => (
                  <div
                    key={run.id}
                    className="rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#222227] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="text-[#E4E4E7]">
                        {new Date(run.startedAt).toLocaleString("fr-FR")}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[#6B7280] dark:text-[#A1A1AA]">
                      <span>
                        Nouveaux :{" "}
                        <strong className="text-white">
                          {run.episodesImported}
                        </strong>
                      </span>
                      <span>
                        Mis à jour :{" "}
                        <strong className="text-white">
                          {run.episodesUpdated}
                        </strong>
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-bold">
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
        /* Initial Connection Form */
        <div className="rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] p-5 sm:p-6 space-y-6">
          <form onSubmit={handlePreview} className="space-y-3">
            <label className="block text-xs font-semibold text-[#374151] dark:text-[#D4D4D8]">
              URL du flux RSS du podcast
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <LinkIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#71717A]" />
                <input
                  type="url"
                  placeholder="https://anchor.fm/s/12345/podcast/rss"
                  value={feedUrl}
                  onChange={(e) => setFeedUrl(e.target.value)}
                  required
                  className={`${inputCls} pl-10`}
                />
              </div>

              <button
                type="submit"
                disabled={loadingPreview}
                className="px-5 py-2.5 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] text-xs font-bold transition-colors disabled:opacity-50 flex items-center justify-center gap-2 shrink-0"
              >
                {loadingPreview ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Analyse…</span>
                  </>
                ) : (
                  <>
                    <span>Analyser</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          {errorMessage && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-red-500/10 border border-red-500/25 text-red-300 text-xs flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {previewData && (
            <div className="rounded-2xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#222227] p-5 space-y-5">
              <div className="flex items-start gap-4">
                {previewData.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewData.image}
                    alt={previewData.title}
                    className="w-20 h-20 rounded-xl object-cover border border-[#27272A] shrink-0"
                  />
                )}
                <div className="space-y-1 flex-1 min-w-0">
                  <h3 className="font-bold text-white text-base">
                    {previewData.title}
                  </h3>
                  <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] line-clamp-2">
                    {previewData.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#71717A] pt-1">
                    <span>Auteur : {previewData.author || "Inconnu"}</span>
                    <span>•</span>
                    <span>Langue : {previewData.language}</span>
                    <span>•</span>
                    <span className="text-[#FFBF00] font-semibold">
                      {previewData.episodeCount} épisodes détectés
                    </span>
                  </div>
                </div>
              </div>

              <div className="border-t border-[#E5E7EB] dark:border-[#1C1C20] pt-4 space-y-2.5">
                <h4 className="text-[11px] font-semibold text-[#6B7280] dark:text-[#A1A1AA] uppercase tracking-wider">
                  Échantillon des premiers épisodes
                </h4>
                <div className="space-y-1.5">
                  {previewData.sampleEpisodes?.map((ep: any, idx: number) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] px-3.5 py-2.5 flex items-center justify-between text-xs gap-3"
                    >
                      <span className="text-[#E4E4E7] font-medium truncate">
                        {ep.title}
                      </span>
                      <span className="text-[#71717A] text-[11px] font-mono shrink-0">
                        {ep.durationSeconds}s
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#E5E7EB] dark:border-[#1C1C20] pt-4 flex justify-end">
                <button
                  type="button"
                  onClick={handleConnect}
                  className="px-5 py-2.5 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] text-xs font-bold transition-colors flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    Confirmer & importer {previewData.episodeCount} épisodes
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
