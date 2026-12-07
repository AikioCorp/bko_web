"use client";

import { useState } from "react";
import useSWR from "swr";
import { BarChart3, ExternalLink, RefreshCw } from "lucide-react";
import { adminApi } from "@/lib/adminApi";
import { useAuthStore } from "@/store/authStore";

type Analytics = {
  configured: boolean;
  source: "posthog" | "database";
  periodDays: number;
  overview: { activeUsers: number; totalPlays: number; webEvents: number; mobileEvents: number };
  topEpisodes: { episodeId: string; title: string; plays: number }[];
  topTopics: { topic: string; count: number }[];
  funnel: { tarifsViews: number; premiumViews: number; becomeCreatorViews: number; studioBookings: number };
  replayUrl: string;
};
const number = (value: number) => new Intl.NumberFormat("fr-FR").format(value);
const panel = "rounded-xl border border-bamako-border bg-surface p-5";
const action = "min-h-10 rounded-lg border border-bamako-border-light px-3 text-sm text-white hover:bg-bamako-card focus-visible:outline focus-visible:outline-2 focus-visible:outline-bamako-gold";

function Ranking({ title, rows, empty }: { title: string; rows: { id: string; label: string; count: number }[]; empty: string }) {
  const max = Math.max(1, ...rows.map((row) => row.count));
  return <section className={panel}>
    <h2 className="text-lg font-semibold text-white">{title}</h2>
    {rows.length ? <ol className="mt-5 space-y-4">{rows.map((row) => <li key={row.id}>
      <div className="mb-2 flex items-start justify-between gap-4 text-sm"><span className="min-w-0 break-words text-bamako-gray">{row.label}</span><span className="shrink-0 tabular-nums text-white">{number(row.count)}</span></div>
      <div className="h-1.5 rounded-full bg-bamako-card" aria-hidden="true"><div className="h-full rounded-full bg-bamako-gold" style={{ width: `${row.count / max * 100}%` }} /></div>
    </li>)}</ol> : <p className="mt-5 text-sm text-bamako-gray">{empty}</p>}
  </section>;
}

export default function AdminAnalyticsPage() {
  const [days, setDays] = useState<7 | 30>(7);
  const userId = useAuthStore((state) => state.user?.id);
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    [`/admin/analytics/posthog?days=${days}`, userId || "anon"], ([path]: [string, string]) => adminApi<Analytics>(path),
    { refreshInterval: 600000 },
  );
  const fallback = data?.configured === false || data?.source === "database";
  const totalEvents = data ? data.overview.webEvents + data.overview.mobileEvents : 0;
  const funnel = data ? [
    { label: "Vues de /tarifs", value: data.funnel.tarifsViews, unavailable: fallback },
    { label: "Vues de /premium", value: data.funnel.premiumViews, unavailable: fallback },
    { label: "Vues de /become-creator", value: data.funnel.becomeCreatorViews, unavailable: fallback },
    { label: "Réservations studio", value: data.funnel.studioBookings, unavailable: false },
  ] : [];
  const replayUrl = data?.replayUrl && /^https:\/\/(?:[a-z0-9-]+\.)*posthog\.com\//i.test(data.replayUrl) ? data.replayUrl : null;

  return <div className="w-full space-y-6 pb-12">
    <header className="flex flex-col justify-between gap-4 border-b border-bamako-border pb-5 xl:flex-row xl:items-center">
      <div><h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-white"><BarChart3 className="shrink-0 text-bamako-gold" />Statistiques PostHog</h1><p className="mt-2 text-sm text-bamako-gray">Écoutes, thèmes et activité de Bamako Podcast.</p></div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="analytics-period">Période des statistiques</label>
        <select id="analytics-period" value={days} onChange={(event) => setDays(Number(event.target.value) as 7 | 30)} className={`${action} bg-surface`}><option value={7}>7 jours</option><option value={30}>30 jours</option></select>
        <button type="button" className={action} onClick={() => void mutate()} disabled={isValidating} aria-label="Actualiser les statistiques"><RefreshCw size={16} className={isValidating ? "animate-spin" : ""} /></button>
        {replayUrl && <a href={replayUrl} target="_blank" rel="noopener noreferrer" className={`${action} inline-flex items-center gap-2`}>Voir les replays<ExternalLink size={14} /></a>}
      </div>
    </header>
    {error && <div role="alert" className={panel}><p>Impossible de charger les statistiques.</p><button type="button" onClick={() => void mutate()} className={`${action} mt-3`}>Réessayer</button></div>}
    {isLoading && <div role="status" className={`${panel} animate-pulse text-bamako-gray`}>Chargement des statistiques…</div>}
    {data && <div className="space-y-6" aria-busy={isValidating}>
      <div role="status" className={`${panel} text-sm text-bamako-gray`}>
        <span className="font-semibold text-bamako-gold">{fallback ? "Données de la base" : "Données PostHog"}</span>
        <p className="mt-1">{fallback ? "La lecture PostHog est indisponible ou non configurée. Les écoutes et réservations viennent de la base. Les utilisateurs anonymes, vues de pages, thèmes et plateformes ne sont pas mesurés dans ce mode." : `Activité sur les ${data.periodDays} derniers jours. Les données peuvent être mises en cache pendant 10 minutes.`}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Utilisateurs actifs", value: number(data.overview.activeUsers), note: fallback ? "Comptes connectés uniquement" : "Identifiants distincts" },
          { label: "Écoutes totales", value: number(data.overview.totalPlays), note: `Sur ${data.periodDays} jours` },
          { label: "Événements Web", value: fallback ? "Indisponible" : number(data.overview.webEvents), note: !fallback && totalEvents ? `${Math.round(data.overview.webEvents / totalEvents * 100)} % des événements classés` : "Répartition par plateforme" },
          { label: "Événements Mobile", value: fallback ? "Indisponible" : number(data.overview.mobileEvents), note: !fallback && totalEvents ? `${Math.round(data.overview.mobileEvents / totalEvents * 100)} % des événements classés` : "Répartition par plateforme" },
        ].map((metric) => <section key={metric.label} className={panel}><h2 className="text-sm text-bamako-gray">{metric.label}</h2><p className="mt-3 break-words text-2xl font-semibold text-white">{metric.value}</p><p className="mt-2 text-xs text-bamako-gray">{metric.note}</p></section>)}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Ranking title="Top épisodes écoutés" rows={data.topEpisodes.map((episode) => ({ id: episode.episodeId, label: episode.title, count: episode.plays }))} empty="Aucune écoute sur cette période." />
        <Ranking title="Top thèmes choisis" rows={data.topTopics.map((topic) => ({ id: topic.topic, label: topic.topic, count: topic.count }))} empty={fallback ? "Les thèmes choisis seront disponibles lorsque PostHog pourra être lu." : "Aucun thème choisi sur cette période."} />
      </div>
      <section className={panel}><h2 className="text-lg font-semibold text-white">Entonnoir de conversion</h2><p className="mt-2 text-sm text-bamako-gray">Volumes indépendants : ces actions ne décrivent pas un parcours suivi dans l’ordre.</p>
        <dl className="mt-5 divide-y divide-bamako-border">{funnel.map((item) => <div key={item.label} className="flex flex-wrap justify-between gap-3 py-3 text-sm"><dt className="text-bamako-gray">{item.label}</dt><dd className="tabular-nums text-white">{item.unavailable ? "Indisponible" : number(item.value)}</dd></div>)}</dl>
      </section>
    </div>}
  </div>;
}
