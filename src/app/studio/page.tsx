"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import useSWR from "swr";
import { gsap } from "gsap";
import {
  Play,
  Plus,
  Headphones,
  Users,
  Radio,
  AlertCircle,
  Mic,
  Loader2,
  AlertTriangle,
  ChevronRight,
  TrendingUp,
  FileEdit,
  Rss,
  Video,
  ShieldCheck,
  Calendar,
  ArrowUpRight,
} from "lucide-react";

import { fetchApi } from "@/lib/api";

type CreatorDashboardData = {
  podcastsCount: number;
  episodesCount: number;
  totalFollowers: number;
  draftEpisodes: number;
  scheduledEpisodes: number;
  pendingReview: number;
  rejected: {
    id: string;
    title: string;
    reviewNote: string | null;
    reviewedAt: string;
    podcast: { id: string; name: string };
  }[];
  failedMedia: number;
  plays30d: number;
  recentEpisodes: {
    id: string;
    title: string;
    status: string;
    createdAt: string;
    updatedAt: string;
    durationSeconds: number;
    podcast: { id: string; name: string; cover: string | null };
    mediaSources: any[];
    _count?: { plays: number };
  }[];
};

const fetcher = (url: string) => fetchApi(url).then((res) => res.data);

function Sparkline({
  data,
  color = "#FFBF00",
}: {
  data: number[];
  color?: string;
}) {
  if (!data || data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const width = 80;
  const height = 24;

  const points = data
    .map((val, idx) => {
      const x = (idx / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      width={width}
      height={height}
      className="overflow-visible shrink-0"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

export default function StudioDashboardPage() {
  const pageRef = useRef<HTMLDivElement>(null);

  const { data, error, isLoading, mutate } = useSWR<CreatorDashboardData>(
    "/creator/dashboard",
    fetcher,
    { revalidateOnFocus: true }
  );

  const { data: podcastsData } = useSWR("/creator/podcasts", fetcher);
  const podcasts = Array.isArray(podcastsData)
    ? podcastsData
    : podcastsData?.items || [];

  const hasAnyPodcast = (data?.podcastsCount ?? 0) > 0 || podcasts.length > 0;

  useEffect(() => {
    if (pageRef.current && !isLoading) {
      gsap.fromTo(
        pageRef.current.children,
        { y: 10, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.35, stagger: 0.04, ease: "power2.out" }
      );
    }
  }, [isLoading, hasAnyPodcast]);

  if (isLoading) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-3 text-xs text-[#6B7280] dark:text-[#A1A1AA]">
        <Loader2 className="w-7 h-7 text-[#FFBF00] animate-spin" />
        <span>Chargement de votre Studio…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-2xl bg-white dark:bg-[#111113] border border-[#27272A] p-8 text-center space-y-3"
      >
        <p className="text-sm font-semibold text-white">
          Impossible de charger votre Studio.
        </p>
        <button
          type="button"
          className="px-4 py-2 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] text-xs font-bold transition-colors"
          onClick={() => mutate()}
        >
          Réessayer
        </button>
      </div>
    );
  }

  if (!hasAnyPodcast) {
    return (
      <div ref={pageRef} className="space-y-8 py-6">
        <div className="rounded-3xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] p-8 sm:p-10 text-center space-y-5">
          <div className="w-16 h-16 bg-[#F3F4F6] dark:bg-[#18181B] border border-[#FFBF00]/30 rounded-2xl flex items-center justify-center mx-auto">
            <Mic className="w-8 h-8 text-[#FFBF00]" />
          </div>
          <div className="space-y-2 max-w-lg mx-auto">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FFBF00]">
              Espace Créateur Bamako Podcast
            </span>
            <h1 className="text-2xl sm:text-3xl font-headline font-bold text-white tracking-tight">
              Bienvenue dans votre Studio
            </h1>
            <p className="text-[#6B7280] dark:text-[#A1A1AA] text-sm leading-relaxed">
              Lancez votre première émission, importez votre flux RSS existant ou connectez votre chaîne YouTube en quelques minutes.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href="/studio/podcasts/new"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] font-bold text-xs sm:text-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Créer une émission</span>
            </Link>
            <Link
              href="/studio/import-rss"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#222227] border border-[#27272A] text-white font-semibold text-xs sm:text-sm transition-colors"
            >
              <Rss className="w-4 h-4 text-[#FFBF00]" />
              <span>Importer via RSS</span>
            </Link>
            <Link
              href="/studio/import-youtube"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#222227] border border-[#27272A] text-white font-semibold text-xs sm:text-sm transition-colors"
            >
              <Video className="w-4 h-4 text-red-400" />
              <span>Connecter YouTube</span>
            </Link>
          </div>
          <div className="pt-2">
            <Link
              href="/studio/claims"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#FFBF00] transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Votre émission existe déjà ? Revendiquer l&apos;accès</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const playsTrend = [
    Math.round((data?.plays30d || 0) * 0.6),
    Math.round((data?.plays30d || 0) * 0.72),
    Math.round((data?.plays30d || 0) * 0.85),
    Math.round((data?.plays30d || 0) * 0.9),
    data?.plays30d || 0,
  ];

  return (
    <div ref={pageRef} className="space-y-6 pb-16 w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#1F1F23] pb-5">
        <div className="space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FFBF00]">
            Tableau de bord
          </span>
          <h1 className="text-2xl sm:text-3xl font-headline font-bold tracking-tight text-white">
            Vue d&apos;ensemble Studio
          </h1>
          <p className="text-[#6B7280] dark:text-[#A1A1AA] text-xs sm:text-sm">
            Suivi des écoutes, gestion de vos émissions et état de vos publications.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/studio/podcasts/new"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-[#141417] hover:bg-[#18181B] border border-[#27272A] text-white text-xs font-semibold transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-[#FFBF00]" />
            <span>Nouvelle émission</span>
          </Link>
          <Link
            href="/studio/episodes/new"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] font-bold text-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nouvel épisode</span>
          </Link>
        </div>
      </div>

      {/* Moderation Alert */}
      {data?.rejected && data.rejected.length > 0 && (
        <div className="rounded-2xl bg-amber-500/[0.06] border border-amber-500/25 p-5 flex items-start gap-3.5">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="flex-1 min-w-0 space-y-2.5">
            <div>
              <h2 className="text-sm font-bold text-white">
                {data.rejected.length} épisode(s) nécessitent des ajustements
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] mt-0.5">
                Des remarques de modération ont été ajoutées. Corrigez les points signalés pour republier.
              </p>
            </div>
            <div className="space-y-1.5">
              {data.rejected.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs bg-white dark:bg-[#111113] px-3.5 py-2 rounded-xl border border-amber-500/20"
                >
                  <span className="font-semibold text-amber-200 truncate">
                    {item.title}
                  </span>
                  <Link
                    href={`/studio/episodes/${item.id}/edit`}
                    className="text-[#FFBF00] hover:underline text-[11px] font-semibold shrink-0"
                  >
                    Voir les remarques →
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Plays */}
        <Link
          href="/studio/analytics"
          className="group rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] hover:border-[#2E2E35] p-5 flex flex-col justify-between transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBF00]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#6B7280] dark:text-[#A1A1AA] uppercase tracking-wider">
              Écoutes (30 jours)
            </span>
            <span className="w-8 h-8 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] flex items-center justify-center text-[#FFBF00]">
              <Headphones className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-end justify-between gap-2 mt-4">
            <span className="text-3xl font-bold text-white tracking-tight tabular-nums">
              {(data?.plays30d || 0).toLocaleString("fr-FR")}
            </span>
            <Sparkline data={playsTrend} color="#FFBF00" />
          </div>
          <div className="flex items-center gap-1 mt-4 text-xs text-emerald-400 font-medium">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Voir les statistiques</span>
            <ArrowUpRight className="w-3 h-3 opacity-60 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </div>
        </Link>

        {/* KPI 2: Followers */}
        <div className="rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#6B7280] dark:text-[#A1A1AA] uppercase tracking-wider">
              Abonnés cumulés
            </span>
            <span className="w-8 h-8 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] flex items-center justify-center text-sky-400">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="text-3xl font-bold text-white tracking-tight tabular-nums mt-4">
            {(data?.totalFollowers || 0).toLocaleString("fr-FR")}
          </div>
          <p className="text-xs text-[#71717A] mt-4">
            Sur l&apos;ensemble de vos émissions actives
          </p>
        </div>

        {/* KPI 3: Published Episodes */}
        <Link
          href="/studio/episodes"
          className="group rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] hover:border-[#2E2E35] p-5 flex flex-col justify-between transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBF00]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#6B7280] dark:text-[#A1A1AA] uppercase tracking-wider">
              Épisodes en ligne
            </span>
            <span className="w-8 h-8 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] flex items-center justify-center text-emerald-400">
              <Play className="w-4 h-4" />
            </span>
          </div>
          <div className="text-3xl font-bold text-white tracking-tight tabular-nums mt-4">
            {data?.episodesCount || 0}
          </div>
          <p className="text-xs text-[#71717A] mt-4">
            {data?.draftEpisodes || 0} brouillon(s) •{" "}
            {data?.scheduledEpisodes || 0} programmé(s)
          </p>
        </Link>

        {/* KPI 4: Active Shows */}
        <Link
          href="/studio/podcasts"
          className="group rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] hover:border-[#2E2E35] p-5 flex flex-col justify-between transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBF00]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#6B7280] dark:text-[#A1A1AA] uppercase tracking-wider">
              Émissions actives
            </span>
            <span className="w-8 h-8 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] flex items-center justify-center text-[#FFBF00]">
              <Radio className="w-4 h-4" />
            </span>
          </div>
          <div className="text-3xl font-bold text-white tracking-tight tabular-nums mt-4">
            {data?.podcastsCount || podcasts.length}
          </div>
          <p className="text-xs text-[#71717A] mt-4">
            {data?.pendingReview
              ? `${data.pendingReview} en attente de validation`
              : "Catalogue prêt à la diffusion"}
          </p>
        </Link>
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent Episodes */}
        <section className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB] dark:border-[#1C1C20]">
            <div>
              <h2 className="text-base font-bold text-white">
                Épisodes récents
              </h2>
              <p className="text-xs text-[#71717A] mt-0.5">
                Dernières publications et brouillons en cours d&apos;édition.
              </p>
            </div>
            <Link
              href="/studio/episodes"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#FFBF00] transition-colors shrink-0"
            >
              <span>Tout voir</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-[#1C1C20] mt-1">
            {!data?.recentEpisodes || data.recentEpisodes.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <p className="text-xs text-[#71717A]">
                  Aucun épisode créé pour l&apos;instant. Commencez par publier un premier média.
                </p>
                <Link
                  href="/studio/episodes/new"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] text-xs font-bold transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Ajouter un épisode</span>
                </Link>
              </div>
            ) : (
              data.recentEpisodes.map((ep) => (
                <div
                  key={ep.id}
                  className="py-3.5 flex items-center justify-between gap-4 hover:bg-[#141417] -mx-2 px-2 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] overflow-hidden flex items-center justify-center shrink-0">
                      {ep.podcast?.cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={ep.podcast.cover}
                          alt={ep.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Play className="w-4 h-4 text-[#71717A]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-white truncate">
                        {ep.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                            ep.status === "PUBLISHED"
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/25"
                              : ep.status === "DRAFT"
                              ? "bg-[#18181B] text-[#A1A1AA] border-[#27272A]"
                              : ep.status === "SCHEDULED"
                              ? "bg-sky-500/10 text-sky-400 border-sky-500/25"
                              : "bg-amber-500/10 text-amber-400 border-amber-500/25"
                          }`}
                        >
                          {ep.status === "PUBLISHED"
                            ? "Publié"
                            : ep.status === "DRAFT"
                            ? "Brouillon"
                            : ep.status === "SCHEDULED"
                            ? "Programmé"
                            : "En revue"}
                        </span>
                        <span className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA] truncate">
                          {ep.podcast?.name}
                        </span>
                        <span className="text-[11px] text-[#52525B]">
                          •{" "}
                          {new Date(ep.createdAt).toLocaleDateString("fr-FR")}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Link
                    href={`/studio/episodes/${ep.id}/edit`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#222227] border border-[#27272A] text-xs font-semibold text-[#374151] dark:text-[#D4D4D8] hover:text-white transition-colors shrink-0"
                  >
                    <FileEdit className="w-3.5 h-3.5" />
                    <span>Éditer</span>
                  </Link>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Quick Actions & Tips */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] p-5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-white">Actions rapides</h2>
              <p className="text-xs text-[#71717A] mt-0.5">
                Créez, importez ou réservez en un clic.
              </p>
            </div>

            <div className="space-y-2">
              <Link
                href="/studio/episodes/new"
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#222227] border border-[#27272A] text-xs font-semibold text-white transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Play className="w-4 h-4 text-emerald-400" />
                  Publier un nouvel épisode
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-[#71717A]" />
              </Link>

              <Link
                href="/studio/podcasts/new"
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#222227] border border-[#27272A] text-xs font-semibold text-white transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Radio className="w-4 h-4 text-[#FFBF00]" />
                  Créer une nouvelle émission
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-[#71717A]" />
              </Link>

              <Link
                href="/studio/import-rss"
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#222227] border border-[#27272A] text-xs font-semibold text-white transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Rss className="w-4 h-4 text-amber-400" />
                  Connecter un flux RSS
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-[#71717A]" />
              </Link>

              <Link
                href="/studio/import-youtube"
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#222227] border border-[#27272A] text-xs font-semibold text-white transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Video className="w-4 h-4 text-red-400" />
                  Synchroniser YouTube
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-[#71717A]" />
              </Link>

              <Link
                href="/tarifs"
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#FFBF00]/10 hover:bg-[#FFBF00]/15 border border-[#FFBF00]/25 text-xs font-semibold text-[#FFBF00] transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Calendar className="w-4 h-4" />
                  Réserver une session au studio
                </span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] p-5 text-xs space-y-3">
            <div className="flex items-center gap-2 text-white font-semibold">
              <AlertCircle className="w-4 h-4 text-[#FFBF00]" />
              <span>Qualité audio recommandée</span>
            </div>
            <p className="text-[#6B7280] dark:text-[#A1A1AA] leading-relaxed">
              Privilégiez des fichiers MP3 ou AAC en 128 à 192 kbps pour allier clarté vocale et lecture fluide sur mobile.
            </p>
            <div className="border-t border-[#E5E7EB] dark:border-[#1C1C20] pt-3 flex items-center justify-between text-[#71717A]">
              <span>Format conseillé</span>
              <span className="font-mono text-[#E4E4E7]">44.1 kHz · 128 kbps</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
