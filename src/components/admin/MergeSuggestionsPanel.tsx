"use client";

import React, { useState } from "react";
import useSWR from "swr";
import { GitMerge, X, Loader2, ChevronDown } from "lucide-react";
import { adminApi } from "@/lib/api";
import { SOURCE_LABELS, resolveSource } from "@/lib/catalog-sources";

type Side = { id: string; name: string; cover?: string | null; episodesCount?: number; source?: string };
type Suggestion = { id: string; score?: number; reason?: string; primary: Side; duplicate: Side };

function SideCard({ s, label }: { s: Side; label: string }) {
  const src = resolveSource({ source: s.source });
  return (
    <div className="flex items-center gap-2.5 min-w-0 flex-1">
      <img
        src={s.cover || "/images/default-cover.jpg"}
        alt=""
        className="w-10 h-10 rounded-lg object-cover bg-[#0B0B0B] border border-[#2A2A2A] shrink-0"
      />
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-wider text-[#757575] font-semibold">{label}</p>
        <p className="text-xs font-bold text-white truncate">{s.name}</p>
        <p className="text-[11px] text-[#888888]">
          {SOURCE_LABELS[src.source]} · {s.episodesCount ?? 0} épisode(s)
        </p>
      </div>
    </div>
  );
}

export function MergeSuggestionsPanel({ onMerged }: { onMerged?: () => void }) {
  const [open, setOpen] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const { data, mutate, isLoading } = useSWR<Suggestion[]>(
    "/admin/podcasts/merge-suggestions",
    (url: string) =>
      adminApi(url)
        .then((r: any) => {
          const d = r.data;
          return (Array.isArray(d) ? d : d?.items) || [];
        })
        .catch(() => []),
    { revalidateOnFocus: false }
  );

  const items = data || [];
  if (isLoading || items.length === 0) return null;

  const act = async (s: Suggestion, action: "accept" | "dismiss") => {
    if (action === "accept" && !window.confirm(`Fusionner « ${s.duplicate.name} » dans « ${s.primary.name} » ?`)) return;
    setBusyId(s.id);
    setError("");
    try {
      await adminApi(`/admin/podcasts/merge-suggestions/${s.id}/${action}`, { method: "POST" });
      await mutate();
      if (action === "accept") onMerged?.();
    } catch (e: any) {
      setError(e.message || "Action impossible.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="rounded-xl border border-[#FFBF00]/40 bg-[#FFF7DC] dark:bg-[#1A1608] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left"
      >
        <span className="flex items-center gap-2 text-sm font-bold text-[#0B0B0B] dark:text-white">
          <GitMerge className="w-4 h-4 text-[#E5A800] dark:text-[#FFBF00]" />
          Fusions suggérées
          <span className="px-2 py-0.5 rounded-full bg-[#FFBF00] text-[#0B0B0B] text-[11px] font-black">{items.length}</span>
        </span>
        <ChevronDown className={`w-4 h-4 text-[#6B7280] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="px-4 pb-4 space-y-2">
          <p className="text-xs text-[#6B7280] dark:text-[#B8B8B8]">
            Même émission détectée en RSS et en YouTube : fusionnez-les pour garder un seul catalogue avec audio + vidéo.
          </p>
          {error && <p className="text-xs text-red-500">{error}</p>}
          {items.map((s) => (
            <div
              key={s.id}
              className="flex flex-col md:flex-row md:items-center gap-3 rounded-lg bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] p-3"
            >
              <SideCard s={s.primary} label="Conserver" />
              <GitMerge className="hidden md:block w-4 h-4 text-[#FFBF00] shrink-0" />
              <SideCard s={s.duplicate} label="Fusionner dedans" />
              <div className="flex items-center gap-2 md:ml-auto shrink-0">
                {typeof s.score === "number" && (
                  <span className="text-[11px] text-[#6B7280] dark:text-[#888888]" title={s.reason || ""}>
                    {Math.round(s.score <= 1 ? s.score * 100 : s.score)} % similaire
                  </span>
                )}
                <button
                  type="button"
                  disabled={busyId === s.id}
                  onClick={() => act(s, "accept")}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] text-xs font-bold disabled:opacity-50"
                >
                  {busyId === s.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <GitMerge className="w-3.5 h-3.5" />}
                  Fusionner
                </button>
                <button
                  type="button"
                  disabled={busyId === s.id}
                  onClick={() => act(s, "dismiss")}
                  aria-label="Ignorer la suggestion"
                  title="Ignorer"
                  className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#E5E7EB] dark:border-[#2A2A2A] text-[#6B7280] hover:text-white hover:bg-[#262626]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
