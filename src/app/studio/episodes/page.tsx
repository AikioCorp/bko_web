"use client";

import React, { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import {
  Plus,
  Radio,
  Search,
  Clock,
  Calendar,
  CheckCircle2,
  Loader2,
  FileEdit,
  ExternalLink,
} from "lucide-react";
import { fetchApi } from "@/lib/api";

const fetcher = (url: string) =>
  fetchApi(url).then((res) => {
    if (!res.success) throw new Error(res.message);
    return res.data;
  });

export default function StudioEpisodesPage() {
  const [selectedPodcastId, setSelectedPodcastId] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const queryParams = new URLSearchParams();
  if (selectedPodcastId !== "ALL")
    queryParams.append("podcastId", selectedPodcastId);
  if (selectedStatus !== "ALL") queryParams.append("status", selectedStatus);
  if (searchQuery.trim()) queryParams.append("search", searchQuery.trim());

  const episodesUrl = `/creator/episodes${
    queryParams.toString() ? `?${queryParams.toString()}` : ""
  }`;
  const { data: episodesData, isLoading: isLoadingEpisodes } = useSWR(
    episodesUrl,
    fetcher
  );
  const { data: podcastsData } = useSWR("/creator/podcasts", fetcher);

  const episodes = Array.isArray(episodesData) ? episodesData : [];
  const podcasts = Array.isArray(podcastsData)
    ? podcastsData
    : podcastsData?.items || [];

  const statusLabels: Record<string, { label: string; badgeCls: string }> = {
    PUBLISHED: {
      label: "Publié",
      badgeCls: "bg-emerald-500/10 text-emerald-400 border-emerald-500/25",
    },
    SCHEDULED: {
      label: "Programmé",
      badgeCls: "bg-sky-500/10 text-sky-400 border-sky-500/25",
    },
    DRAFT: {
      label: "Brouillon",
      badgeCls: "bg-[#18181B] text-[#A1A1AA] border-[#27272A]",
    },
    PENDING_REVIEW: {
      label: "En validation",
      badgeCls: "bg-amber-500/10 text-amber-400 border-amber-500/25",
    },
    ARCHIVED: {
      label: "Archivé",
      badgeCls: "bg-red-500/10 text-red-400 border-red-500/25",
    },
  };

  return (
    <div className="space-y-6 w-full pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#1F1F23] pb-5">
        <div className="space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FFBF00]">
            Publications
          </span>
          <h1 className="text-2xl sm:text-3xl font-headline font-bold tracking-tight text-white flex items-center gap-2.5">
            <span>Mes Épisodes</span>
            {episodes.length > 0 && (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] text-[#6B7280] dark:text-[#A1A1AA]">
                {episodes.length}
              </span>
            )}
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#A1A1AA]">
            Pilotez vos épisodes publiés, vos brouillons en cours et vos programmations.
          </p>
        </div>

        <Link
          href="/studio/episodes/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] text-xs font-bold transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Nouvel épisode</span>
        </Link>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="flex flex-1 flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Rechercher par titre ou mot-clé…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#F8F9FA] dark:bg-[#09090B] border border-[#27272A] rounded-xl pl-10 pr-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-[#52525B] focus:border-[#FFBF00] outline-none transition-colors"
            />
          </div>

          <div className="sm:w-56">
            <select
              value={selectedPodcastId}
              onChange={(e) => setSelectedPodcastId(e.target.value)}
              className="w-full bg-[#F8F9FA] dark:bg-[#09090B] border border-[#27272A] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white focus:border-[#FFBF00] outline-none transition-colors"
            >
              <option value="ALL">Toutes les émissions</option>
              {podcasts.map((p: any) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Status Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { id: "ALL", label: "Tous" },
            { id: "PUBLISHED", label: "Publiés" },
            { id: "SCHEDULED", label: "Programmés" },
            { id: "DRAFT", label: "Brouillons" },
            { id: "PENDING_REVIEW", label: "En revue" },
          ].map((tab) => {
            const active = selectedStatus === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedStatus(tab.id)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? "bg-[#18181B] text-[#FFBF00] ring-1 ring-inset ring-[#FFBF00]/30"
                    : "bg-transparent text-[#A1A1AA] hover:text-white hover:bg-[#18181B]/70"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Episodes List */}
      {isLoadingEpisodes ? (
        <div className="p-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-7 h-7 text-[#FFBF00] animate-spin" />
          <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">
            Chargement de vos épisodes…
          </p>
        </div>
      ) : episodes.length === 0 ? (
        <div className="border border-dashed border-[#27272A] rounded-2xl p-12 text-center flex flex-col items-center bg-white dark:bg-[#111113]">
          <div className="w-14 h-14 bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] rounded-2xl flex items-center justify-center mb-4">
            <Radio className="w-7 h-7 text-[#71717A]" />
          </div>
          <h2 className="text-lg font-bold text-white mb-1.5">
            {searchQuery ||
            selectedStatus !== "ALL" ||
            selectedPodcastId !== "ALL"
              ? "Aucun épisode ne correspond à vos filtres"
              : "Aucun épisode pour le moment"}
          </h2>
          <p className="text-[#6B7280] dark:text-[#A1A1AA] max-w-md mb-6 text-xs sm:text-sm">
            {searchQuery ||
            selectedStatus !== "ALL" ||
            selectedPodcastId !== "ALL"
              ? "Essayez d'élargir votre recherche ou réinitialisez vos filtres."
              : "Ajoutez votre premier épisode audio ou vidéo directement depuis le Studio."}
          </p>
          <Link
            href="/studio/episodes/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] text-xs font-bold transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Créer un épisode</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {episodes.map((ep: any) => {
            const statusConfig = statusLabels[ep.status] || {
              label: ep.status,
              badgeCls: "bg-[#18181B] text-white border-[#27272A]",
            };
            const audioSource = ep.mediaSources?.find(
              (m: any) => m.type === "AUDIO"
            );
            const isProcessing =
              audioSource?.mediaAsset?.status === "PROCESSING" ||
              audioSource?.mediaAsset?.status === "UPLOADING";
            const durationMin = ep.durationSeconds
              ? Math.round(ep.durationSeconds / 60)
              : null;
            const coverImage =
              ep.cover ||
              ep.podcast?.cover ||
              "https://placehold.co/200x200/18181B/52525B?text=BKO";

            return (
              <div
                key={ep.id}
                className="rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] hover:border-[#2E2E35] transition-colors p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-16 h-16 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] overflow-hidden shrink-0 relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={coverImage}
                      alt={ep.title}
                      className="w-full h-full object-cover"
                    />
                    {isProcessing && (
                      <div className="absolute inset-0 bg-black/65 flex items-center justify-center">
                        <Loader2 className="w-5 h-5 text-[#FFBF00] animate-spin" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-[11px] font-semibold text-[#FFBF00] uppercase tracking-wide">
                        {ep.podcast?.name || "Podcast"}
                      </span>
                      {ep.season && (
                        <span className="text-[11px] text-[#71717A] font-mono">
                          • S{ep.season.number}
                          {ep.episodeNumber ? `E${ep.episodeNumber}` : ""}
                        </span>
                      )}
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${statusConfig.badgeCls}`}
                      >
                        {statusConfig.label}
                      </span>
                      {isProcessing && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full border bg-sky-500/10 text-sky-400 border-sky-500/25 inline-flex items-center gap-1">
                          <Loader2 className="w-3 h-3 animate-spin" /> Traitement
                        </span>
                      )}
                    </div>

                    <h2 className="text-sm sm:text-base font-bold text-white truncate max-w-xl">
                      {ep.title}
                    </h2>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#71717A] mt-1">
                      {durationMin ? (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" /> {durationMin} min
                        </span>
                      ) : null}
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(
                          ep.publishedAt || ep.createdAt
                        ).toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                      {ep.mediaSources?.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Média prêt
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  <Link
                    href={`/studio/episodes/${ep.id}/edit`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#222227] border border-[#27272A] text-xs font-semibold text-white transition-colors"
                  >
                    <FileEdit className="w-3.5 h-3.5 text-[#FFBF00]" />
                    <span>
                      {ep.status === "DRAFT" ? "Reprendre" : "Modifier"}
                    </span>
                  </Link>

                  {ep.status === "PUBLISHED" && ep.podcast?.slug && (
                    <Link
                      href={`/podcasts/${ep.podcast.slug}/episodes/${ep.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Voir la page publique"
                      className="p-2 rounded-xl bg-white dark:bg-[#141417] hover:bg-[#18181B] border border-[#27272A] text-[#6B7280] dark:text-[#A1A1AA] hover:text-white transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
