"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Smartphone, Wifi, Trash2, Sparkles, Check, AlertCircle, Loader2 } from "lucide-react";
import { fetchApi } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";

export interface SmartDownloadSettings {
  enabled: boolean;
  wifiOnly: boolean;
  autoDeletePlayed: boolean;
  maxEpisodesPerShow: number;
}

const DEFAULT_SETTINGS: SmartDownloadSettings = {
  enabled: false,
  wifiOnly: true,
  autoDeletePlayed: true,
  maxEpisodesPerShow: 3,
};

const MAX_EPISODE_OPTIONS = [1, 2, 3, 5, 10];

function ToggleSwitch({
  checked,
  disabled,
  onChange,
  label,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00] disabled:cursor-not-allowed disabled:opacity-50 ${
        checked
          ? "border-[#FFBF00] bg-[#FFBF00]"
          : "border-[#333333] bg-[#222222]"
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-4 w-4 rounded-full transition-transform ${
          checked
            ? "translate-x-5 bg-[#0B0B0B]"
            : "translate-x-1 bg-[#888888]"
        }`}
      />
    </button>
  );
}

export function SmartDownloadCard() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [settings, setSettings] = useState<SmartDownloadSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    fetchApi<Partial<SmartDownloadSettings>>("/me/smart-downloads")
      .then((res) => {
        if (cancelled) return;
        const data = res?.data;
        if (data && typeof data === "object") {
          setSettings({
            enabled: Boolean(data.enabled ?? DEFAULT_SETTINGS.enabled),
            wifiOnly: Boolean(data.wifiOnly ?? DEFAULT_SETTINGS.wifiOnly),
            autoDeletePlayed: Boolean(data.autoDeletePlayed ?? DEFAULT_SETTINGS.autoDeletePlayed),
            maxEpisodesPerShow:
              typeof data.maxEpisodesPerShow === "number" && data.maxEpisodesPerShow > 0
                ? data.maxEpisodesPerShow
                : DEFAULT_SETTINGS.maxEpisodesPerShow,
          });
        }
      })
      .catch(() => {
        // Fallback discret aux valeurs par défaut si le réglage n'est pas encore initialisé
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const updateSetting = async (patch: Partial<SmartDownloadSettings>) => {
    const previous = settings;
    const next: SmartDownloadSettings = { ...settings, ...patch };
    setSettings(next);
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetchApi<Partial<SmartDownloadSettings>>("/me/smart-downloads", {
        method: "PATCH",
        body: JSON.stringify(next),
      });
      if (res?.data && typeof res.data === "object") {
        setSettings({
          enabled: Boolean(res.data.enabled ?? next.enabled),
          wifiOnly: Boolean(res.data.wifiOnly ?? next.wifiOnly),
          autoDeletePlayed: Boolean(res.data.autoDeletePlayed ?? next.autoDeletePlayed),
          maxEpisodesPerShow:
            typeof res.data.maxEpisodesPerShow === "number" && res.data.maxEpisodesPerShow > 0
              ? res.data.maxEpisodesPerShow
              : next.maxEpisodesPerShow,
        });
      }
      setFeedback({ type: "success", text: "Réglages synchronisés avec ton téléphone." });
      setTimeout(() => setFeedback(null), 3000);
    } catch (err: any) {
      setSettings(previous);
      setFeedback({
        type: "error",
        text: err?.message || "Impossible d'enregistrer le Smart Téléchargement.",
      });
    } finally {
      setSaving(false);
    }
  };

  if (!isAuthenticated) return null;

  return (
    <section
      aria-label="Téléchargement intelligent"
      className="bg-white dark:bg-[#121212] border border-[#E5E7EB] dark:border-[#262626] rounded-2xl p-6 space-y-5"
    >
      <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#222222] pb-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Sparkles className="w-4 h-4 text-[#FFBF00] shrink-0" />
            <h3 className="text-sm sm:text-base font-black text-white">
              Téléchargement intelligent (Smart Download)
            </h3>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#1B170A] border border-[#FFBF00]/35 px-2 py-0.5 text-[10px] font-bold text-[#FFBF00]">
              <Smartphone className="w-3 h-3" />
              Synchro mobile
            </span>
          </div>
          <p className="text-xs text-[#888888] leading-relaxed">
            Télécharge automatiquement les nouveaux épisodes de tes émissions suivies sur ton téléphone pour les écouter hors-ligne.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 pt-0.5">
          {saving && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FFBF00]" />}
          <ToggleSwitch
            checked={settings.enabled}
            disabled={loading || saving}
            onChange={(enabled) => void updateSetting({ enabled })}
            label="Activer le téléchargement intelligent"
          />
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
            feedback.type === "success"
              ? "border-[#FFBF00]/35 bg-[#1B170A] text-[#FFBF00]"
              : "border-red-500/30 bg-red-950/30 text-red-300"
          }`}
        >
          {feedback.type === "success" ? (
            <Check className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-3 animate-pulse">
          <div className="h-12 rounded-xl bg-[#F3F4F6] dark:bg-[#1A1A1A]" />
          <div className="h-12 rounded-xl bg-[#F3F4F6] dark:bg-[#1A1A1A]" />
          <div className="h-12 rounded-xl bg-[#F3F4F6] dark:bg-[#1A1A1A]" />
        </div>
      ) : (
        <div className={`space-y-4 transition-opacity ${settings.enabled ? "opacity-100" : "opacity-55"}`}>
          {/* Wi-Fi uniquement */}
          <div className="flex items-center justify-between gap-4 rounded-xl bg-white dark:bg-[#161616] border border-[#E5E7EB] dark:border-[#222222] px-4 py-3">
            <div className="flex items-start gap-3 min-w-0">
              <Wifi className="w-4 h-4 text-[#FFBF00] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-white">Wi-Fi uniquement</p>
                <p className="text-[11px] text-[#888888] mt-0.5">
                  Économise tes données mobiles en téléchargeant uniquement en Wi-Fi.
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={settings.wifiOnly}
              disabled={!settings.enabled || saving}
              onChange={(wifiOnly) => void updateSetting({ wifiOnly })}
              label="Wi-Fi uniquement"
            />
          </div>

          {/* Suppression automatique après écoute */}
          <div className="flex items-center justify-between gap-4 rounded-xl bg-white dark:bg-[#161616] border border-[#E5E7EB] dark:border-[#222222] px-4 py-3">
            <div className="flex items-start gap-3 min-w-0">
              <Trash2 className="w-4 h-4 text-[#FFBF00] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-white">Supprimer après écoute</p>
                <p className="text-[11px] text-[#888888] mt-0.5">
                  Libère automatiquement le stockage de ton téléphone une fois l&apos;épisode terminé.
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={settings.autoDeletePlayed}
              disabled={!settings.enabled || saving}
              onChange={(autoDeletePlayed) => void updateSetting({ autoDeletePlayed })}
              label="Supprimer automatiquement après écoute"
            />
          </div>

          {/* Nombre max d'épisodes par émission */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-white dark:bg-[#161616] border border-[#E5E7EB] dark:border-[#222222] px-4 py-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-white">Épisodes max par émission</p>
              <p className="text-[11px] text-[#888888] mt-0.5">
                Nombre d&apos;épisodes récents conservés hors-ligne pour chaque podcast suivi.
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
              {MAX_EPISODE_OPTIONS.map((count) => {
                const selected = settings.maxEpisodesPerShow === count;
                return (
                  <button
                    key={count}
                    type="button"
                    disabled={!settings.enabled || saving}
                    aria-pressed={selected}
                    onClick={() => void updateSetting({ maxEpisodesPerShow: count })}
                    className={`min-w-[36px] h-8 px-2.5 rounded-lg text-xs font-bold transition-colors disabled:cursor-not-allowed ${
                      selected
                        ? "bg-[#FFBF00] text-[#0B0B0B]"
                        : "bg-[#222222] text-[#B8B8B8] hover:text-white hover:bg-[#2A2A2A]"
                    }`}
                  >
                    {count}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-[11px] text-[#777777] flex items-center justify-between gap-2 flex-wrap pt-1">
            <span>Ces réglages s&apos;appliquent automatiquement dès que tu ouvres l&apos;application mobile.</span>
            <Link href="/app" className="text-[#FFBF00] font-semibold hover:underline shrink-0">
              Installer l&apos;app mobile →
            </Link>
          </p>
        </div>
      )}
    </section>
  );
}
