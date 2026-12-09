"use client";

import React, { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import {
  BarChart3,
  Headphones,
  Users,
  Clock,
  CheckCircle2,
  Loader2,
  Plus,
  RefreshCw,
} from "lucide-react";
import { fetchApi } from "@/lib/api";

type AnalyticsData = {
  days: number;
  totals: {
    plays: number;
    qualifiedPlays: number;
    completedPlays: number;
    listeningMinutes: number;
    followers: number;
    newFollowers: number;
  };
  series: {
    date: string;
    plays: number;
    qualifiedPlays: number;
    completedPlays: number;
    listeningMinutes: number;
    uniqueListeners: number;
  }[];
  topEpisodes: {
    episodeId: string;
    title: string;
    plays: number;
    completedPlays: number;
  }[];
  episodesByStatus: {
    status: string;
    count: number;
  }[];
};

const fetcher = (url: string) => fetchApi(url).then((res) => res.data);

export default function StudioAnalyticsPage() {
  const [selectedPodcastId, setSelectedPodcastId] = useState<string | null>(null);
  const [days, setDays] = useState<number>(30);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const { data: podcastsData, isLoading: isLoadingPodcasts } = useSWR(
    "/creator/podcasts",
    fetcher
  );
  const podcasts = Array.isArray(podcastsData)
    ? podcastsData
    : podcastsData?.items || [];

  const activePodcastId =
    selectedPodcastId || (podcasts.length > 0 ? podcasts[0].id : null);
  const activePodcast = podcasts.find((p: any) => p.id === activePodcastId);

  const {
    data: analytics,
    isLoading: isLoadingAnalytics,
    mutate,
    isValidating,
  } = useSWR<AnalyticsData>(
    activePodcastId
      ? `/creator/podcasts/${activePodcastId}/analytics?days=${days}`
      : null,
    fetcher,
    { revalidateOnFocus: true }
  );

  const chartWidth = 720;
  const chartHeight = 220;
  const paddingX = 44;
  const paddingY = 28;

  const series = analytics?.series || [];
  const maxVal = Math.max(...series.map((s) => s.plays), 10);
  const minVal = 0;

  const points = series.map((s, idx) => {
    const x =
      paddingX +
      (idx / Math.max(series.length - 1, 1)) * (chartWidth - paddingX * 2);
    const y =
      chartHeight -
      paddingY -
      ((s.plays - minVal) / (maxVal - minVal)) * (chartHeight - paddingY * 2);
    return { ...s, x, y };
  });

  const polylinePoints = points
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ");

  if (isLoadingPodcasts) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="w-7 h-7 text-[#FFBF00] animate-spin" />
      </div>
    );
  }

  if (podcasts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[58vh] text-center space-y-4 px-4">
        <div className="w-14 h-14 bg-white dark:bg-[#111113] rounded-2xl flex items-center justify-center border border-[#E5E7EB] dark:border-[#1F1F23]">
          <BarChart3 className="w-6 h-6 text-[#FFBF00]" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-xl font-headline font-bold text-white">
            Aucune émission à analyser
          </h2>
          <p className="text-[#6B7280] dark:text-[#A1A1AA] text-sm max-w-sm">
            Créez votre première émission pour commencer à générer des écoutes et suivre vos statistiques.
          </p>
        </div>
        <Link
          href="/studio/podcasts/new"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] font-bold text-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Créer une émission</span>
        </Link>
      </div>
    );
  }

  const totals = analytics?.totals;

  return (
    <div className="space-y-8 pb-14 w-full">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#1F1F23] pb-6">
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FFBF00]">
            Audiences & Rétention
          </span>
          <h1 className="text-2xl sm:text-3xl font-headline font-bold tracking-tight text-white">
            Statistiques
          </h1>
          <p className="text-sm text-[#6B7280] dark:text-[#A1A1AA]">
            Performances détaillées et évolution quotidienne pour{" "}
            <span className="text-white font-medium">
              {activePodcast?.name || "votre émission"}
            </span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {podcasts.length > 1 && (
            <select
              value={activePodcastId || ""}
              onChange={(e) => setSelectedPodcastId(e.target.value)}
              aria-label="Choisir une émission"
              className="bg-white dark:bg-[#111113] border border-[#27272A] rounded-xl px-3.5 py-2 text-xs font-medium text-white focus:outline-none focus:border-[#FFBF00] transition-colors"
            >
              {podcasts.map((p: any) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}

          <div className="inline-flex bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] rounded-xl p-1 text-xs">
            {[7, 30, 90].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`px-3 py-1.5 font-semibold rounded-lg transition-colors cursor-pointer ${
                  days === d
                    ? "bg-[#18181B] text-[#FFBF00] ring-1 ring-inset ring-[#FFBF00]/25"
                    : "text-[#A1A1AA] hover:text-white"
                }`}
              >
                {d} j
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => mutate()}
            disabled={isValidating}
            aria-label="Actualiser les statistiques"
            className="h-9 px-3 rounded-xl bg-white dark:bg-[#111113] border border-[#27272A] text-[#6B7280] dark:text-[#A1A1AA] hover:text-white hover:bg-[#18181B] transition-colors inline-flex items-center justify-center cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isValidating ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </div>

      {isLoadingAnalytics && !analytics ? (
        <div className="flex h-[40vh] items-center justify-center">
          <Loader2 className="w-7 h-7 text-[#FFBF00] animate-spin" />
        </div>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] rounded-2xl p-5">
              <div className="flex items-center justify-between text-[11px] text-[#71717A] uppercase tracking-[0.12em] font-semibold">
                <span>Écoutes totales</span>
                <Headphones className="w-4 h-4 text-[#FFBF00]" />
              </div>
              <div className="text-2xl font-headline font-bold text-white tracking-tight mt-2.5 tabular-nums">
                {(totals?.plays || 0).toLocaleString("fr-FR")}
              </div>
              <div className="text-xs text-[#71717A] mt-2">
                Sur les {days} derniers jours
              </div>
            </div>

            <div className="bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] rounded-2xl p-5">
              <div className="flex items-center justify-between text-[11px] text-[#71717A] uppercase tracking-[0.12em] font-semibold">
                <span>Écoutes qualifiées</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-headline font-bold text-white tracking-tight mt-2.5 tabular-nums">
                {(totals?.qualifiedPlays || 0).toLocaleString("fr-FR")}
              </div>
              <div className="text-xs text-[#71717A] mt-2">
                {totals?.plays
                  ? `${Math.round(((totals.qualifiedPlays || 0) / totals.plays) * 100)} % d'écoutes engagées`
                  : "En attente de lectures"}
              </div>
            </div>

            <div className="bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] rounded-2xl p-5">
              <div className="flex items-center justify-between text-[11px] text-[#71717A] uppercase tracking-[0.12em] font-semibold">
                <span>Temps d&apos;écoute</span>
                <Clock className="w-4 h-4 text-sky-400" />
              </div>
              <div className="text-2xl font-headline font-bold text-white tracking-tight mt-2.5 tabular-nums">
                {totals?.listeningMinutes && totals.listeningMinutes >= 60
                  ? `${Math.floor(totals.listeningMinutes / 60)}h ${totals.listeningMinutes % 60}m`
                  : `${totals?.listeningMinutes || 0} min`}
              </div>
              <div className="text-xs text-[#71717A] mt-2">
                Cumul sur la période
              </div>
            </div>

            <div className="bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] rounded-2xl p-5">
              <div className="flex items-center justify-between text-[11px] text-[#71717A] uppercase tracking-[0.12em] font-semibold">
                <span>Abonnés</span>
                <Users className="w-4 h-4 text-[#FFBF00]" />
              </div>
              <div className="text-2xl font-headline font-bold text-white tracking-tight mt-2.5 tabular-nums">
                {(totals?.followers || 0).toLocaleString("fr-FR")}
              </div>
              <div className="text-xs text-emerald-400 font-medium mt-2 tabular-nums">
                +{totals?.newFollowers || 0} nouveaux sur {days} jours
              </div>
            </div>
          </div>

          {/* Courbe quotidienne */}
          <div className="bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB] dark:border-[#1F1F23]">
              <div>
                <h2 className="text-base font-headline font-bold text-white">
                  Évolution quotidienne des lectures
                </h2>
                <p className="text-xs text-[#71717A] mt-0.5">
                  Suivi jour par jour pour « {activePodcast?.name || "Votre émission"} »
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#6B7280] dark:text-[#A1A1AA]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FFBF00]" />
                <span>Démarrages de lecture</span>
              </div>
            </div>

            <div className="mt-5 relative overflow-x-auto">
              <div className="min-w-[600px] h-[240px] relative">
                {series.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-[#71717A]">
                    Aucune donnée d&apos;écoute enregistrée sur cette période.
                  </div>
                ) : (
                  <>
                    <svg
                      viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                      className="w-full h-full"
                    >
                      {[0, 0.25, 0.5, 0.75, 1].map((pct) => {
                        const y = paddingY + pct * (chartHeight - paddingY * 2);
                        const val = Math.round(maxVal * (1 - pct));
                        return (
                          <g key={pct}>
                            <line
                              x1={paddingX}
                              y1={y}
                              x2={chartWidth - paddingX}
                              y2={y}
                              stroke="#1F1F23"
                              strokeDasharray="4 4"
                              strokeWidth="1"
                            />
                            <text
                              x={paddingX - 10}
                              y={y + 4}
                              fill="#71717A"
                              fontSize="10"
                              textAnchor="end"
                              fontFamily="monospace"
                            >
                              {val}
                            </text>
                          </g>
                        );
                      })}

                      <polyline
                        fill="none"
                        stroke="#FFBF00"
                        strokeWidth="2.25"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={polylinePoints}
                      />

                      {points.map((p, idx) => {
                        const isHovered = hoveredIndex === idx;
                        return (
                          <g key={idx}>
                            <circle
                              cx={p.x}
                              cy={p.y}
                              r={isHovered ? "5.5" : "3.25"}
                              fill="#FFBF00"
                              stroke="#111113"
                              strokeWidth="2"
                              className="cursor-pointer transition-all duration-150"
                              onMouseEnter={() => setHoveredIndex(idx)}
                              onMouseLeave={() => setHoveredIndex(null)}
                            />
                            {idx % Math.max(1, Math.ceil(series.length / 7)) === 0 && (
                              <text
                                x={p.x}
                                y={chartHeight - 6}
                                fill="#71717A"
                                fontSize="10"
                                textAnchor="middle"
                              >
                                {new Date(p.date).toLocaleDateString("fr-FR", {
                                  day: "numeric",
                                  month: "short",
                                })}
                              </text>
                            )}
                          </g>
                        );
                      })}
                    </svg>

                    {hoveredIndex !== null && points[hoveredIndex] && (
                      <div
                        className="absolute pointer-events-none bg-[#F3F4F6] dark:bg-[#18181B] border border-[#2E2E34] px-3 py-2 rounded-xl text-xs transform -translate-x-1/2 -translate-y-full"
                        style={{
                          left: `${(points[hoveredIndex].x / chartWidth) * 100}%`,
                          top: `${(points[hoveredIndex].y / chartHeight) * 100}%`,
                          marginTop: "-10px",
                        }}
                      >
                        <div className="font-semibold text-white tabular-nums">
                          {points[hoveredIndex].plays} écoutes
                        </div>
                        <div className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA] tabular-nums">
                          {points[hoveredIndex].uniqueListeners} auditeurs uniques ·{" "}
                          {points[hoveredIndex].date}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Top Épisodes */}
          <div className="bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] rounded-2xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#E5E7EB] dark:border-[#1F1F23]">
              <div>
                <h3 className="text-base font-headline font-bold text-white">
                  Épisodes les plus écoutés
                </h3>
                <p className="text-xs text-[#71717A] mt-0.5">
                  Classement par volume de lectures sur la période.
                </p>
              </div>
              <span className="text-xs text-[#71717A] font-mono tabular-nums">
                {analytics?.topEpisodes?.length || 0} épisodes
              </span>
            </div>

            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E7EB] dark:border-[#1F1F23] text-[#71717A]">
                    <th className="py-3 px-3 font-semibold w-12">#</th>
                    <th className="py-3 px-3 font-semibold">Titre de l&apos;épisode</th>
                    <th className="py-3 px-3 font-semibold text-right">Lectures</th>
                    <th className="py-3 px-3 font-semibold text-right">Complétés</th>
                    <th className="py-3 px-3 font-semibold text-right">Taux</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#18181B]">
                  {!analytics?.topEpisodes || analytics.topEpisodes.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-[#71717A]">
                        Aucun épisode n&apos;a encore enregistré d&apos;écoutes sur cette période.
                      </td>
                    </tr>
                  ) : (
                    analytics.topEpisodes.map((ep, idx) => {
                      const rate =
                        ep.plays > 0
                          ? Math.round((ep.completedPlays / ep.plays) * 100)
                          : 0;
                      return (
                        <tr
                          key={ep.episodeId}
                          className="hover:bg-[#141417] transition-colors"
                        >
                          <td className="py-3.5 px-3 font-mono text-[#71717A] tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-3.5 px-3 font-medium text-white max-w-xs truncate">
                            <Link
                              href={`/studio/episodes/${ep.episodeId}/edit`}
                              className="hover:text-[#FFBF00] transition-colors"
                            >
                              {ep.title}
                            </Link>
                          </td>
                          <td className="py-3.5 px-3 text-right font-mono text-white font-semibold tabular-nums">
                            {ep.plays.toLocaleString("fr-FR")}
                          </td>
                          <td className="py-3.5 px-3 text-right font-mono text-[#6B7280] dark:text-[#A1A1AA] tabular-nums">
                            {ep.completedPlays.toLocaleString("fr-FR")}
                          </td>
                          <td className="py-3.5 px-3 text-right font-mono tabular-nums">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                                rate >= 50
                                  ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                                  : "bg-[#18181B] text-[#A1A1AA] border border-[#27272A]"
                              }`}
                            >
                              {rate}%
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
