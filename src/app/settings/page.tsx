"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import { fetchApi } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { Sliders, RotateCcw, ShieldCheck, Check, Palette } from "lucide-react";
import { SmartDownloadCard } from "@/components/profile/SmartDownloadCard";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";

export default function SettingsPersonalizationPage() {
  const { user } = useAuthStore();
  const [isResetting, setIsResetting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const { data: profileData, mutate } = useSWR("/me", (url) =>
    fetchApi(url).then((res) => res.data)
  );
  const [personalizationActive, setPersonalizationActive] = useState<boolean>(true);

  useEffect(() => {
    if (profileData?.recommendationProfile?.personalizationActive !== undefined) {
      setPersonalizationActive(Boolean(profileData.recommendationProfile.personalizationActive));
    }
  }, [profileData?.recommendationProfile?.personalizationActive]);

  const handleResetProfile = async () => {
    if (!confirm("Voulez-vous réinitialiser vos recommandations et effacer l'historique d'affinité ?")) {
      return;
    }
    try {
      setIsResetting(true);
      await fetchApi("/recommendations/reset-profile", { method: "POST" });
      setMessage("Votre profil de recommandations a été réinitialisé.");
      await mutate();
    } catch (err: any) {
      setMessage("Erreur lors de la réinitialisation: " + err.message);
    } finally {
      setIsResetting(false);
    }
  };

  const handleTogglePersonalization = async (active: boolean) => {
    const prev = personalizationActive;
    setPersonalizationActive(active);
    try {
      await fetchApi("/recommendations/settings", {
        method: "PATCH",
        body: JSON.stringify({ personalizationActive: active }),
      });
      setMessage(active ? "Recommandations personnalisées activées." : "Recommandations personnalisées désactivées.");
      await mutate();
    } catch (err: any) {
      setPersonalizationActive(prev);
      setMessage("Erreur: " + err.message);
    }
  };

  return (
    <div className="w-full py-6 px-4 sm:px-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[#0B0B0B] dark:text-white mb-2 flex items-center gap-2">
          <span className="w-8 h-8 rounded-xl bg-[#FFBF00] text-[#0B0B0B] flex items-center justify-center shrink-0">
            <Sliders className="w-4 h-4" />
          </span>
          Personnalisation &amp; Confidentialité
        </h1>
        <p className="text-[#4B5563] dark:text-[#888888] text-sm">
          Contrôlez l&apos;apparence, vos recommandations et la façon dont votre profil s&apos;adapte à vos goûts.
        </p>
      </div>

      {message && (
        <div className="mb-6 p-4 rounded-xl bg-white dark:bg-[#141414] border border-[#FFBF00] dark:border-[#2A2A2A] text-[#0B0B0B] dark:text-[#FFBF00] text-sm font-medium flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0 text-[#0B0B0B] dark:text-[#FFBF00]" />
          {message}
        </div>
      )}

      <div className="space-y-6">
        {/* Apparence & Thème (Auto / Clair / Sombre) */}
        <div className="bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#262626] rounded-2xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#FFBF00] text-[#0B0B0B] flex items-center justify-center shrink-0">
              <Palette className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-semibold text-[#0B0B0B] dark:text-white text-base">
                Apparence &amp; Thème
              </h3>
              <p className="text-xs text-[#4B5563] dark:text-[#888888] mt-1 max-w-lg">
                Choisissez le mode clair, le mode sombre ou laissez Bamako Podcast s&apos;adapter automatiquement à votre navigateur.
              </p>
            </div>
          </div>
          <ThemeSwitcher variant="cards" />
        </div>

        {/* Toggle Personalization */}
        <div className="bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#262626] rounded-2xl p-6 flex items-center justify-between gap-4">
          <div>
            <h3 className="font-semibold text-[#0B0B0B] dark:text-white text-base">Recommandations personnalisées</h3>
            <p className="text-xs text-[#4B5563] dark:text-[#888888] mt-1 max-w-lg">
              Lorsque cette option est activée, vos écoutes, abonnements et thèmes favoris adaptent l&apos;accueil et la découverte.
            </p>
          </div>
          <button
            onClick={() => handleTogglePersonalization(!personalizationActive)}
            aria-pressed={personalizationActive}
            className={`px-4 py-2 font-bold text-xs rounded-xl transition-colors shrink-0 ${
              personalizationActive
                ? "bg-[#FFBF00] text-[#0B0B0B] hover:bg-[#E5AB00]"
                : "bg-[#F3F4F6] dark:bg-[#262626] text-[#4B5563] dark:text-[#B8B8B8] border border-[#E5E7EB] dark:border-[#333333] hover:text-[#0B0B0B] dark:hover:text-white"
            }`}
          >
            {personalizationActive ? "Activé" : "Désactivé"}
          </button>
        </div>

        {/* Reset Profile */}
        <div className="bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#262626] rounded-2xl p-6 flex items-center justify-between gap-4">
          <div>
            <h3 className="font-semibold text-[#0B0B0B] dark:text-white text-base flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-red-500 dark:text-red-400" />
              Réinitialiser mon profil de goûts
            </h3>
            <p className="text-xs text-[#4B5563] dark:text-[#888888] mt-1 max-w-lg">
              Efface les scores d&apos;affinité calculés et les exclusions pour repartir sur une page d&apos;accueil fraîche.
            </p>
          </div>
          <button
            onClick={handleResetProfile}
            disabled={isResetting}
            className="px-4 py-2 bg-red-50 dark:bg-[#1F1F1F] text-red-600 dark:text-red-300 border border-red-200 dark:border-red-500/20 font-semibold text-xs rounded-xl hover:bg-red-100 dark:hover:bg-red-500/10 transition-colors disabled:opacity-50 shrink-0"
          >
            {isResetting ? "Réinitialisation..." : "Réinitialiser"}
          </button>
        </div>

        {/* Smart Téléchargement synchronisé avec le téléphone */}
        <SmartDownloadCard />

        {/* Onboarding Thématique */}
        <div className="bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#262626] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-semibold text-[#0B0B0B] dark:text-white text-base">Thèmes &amp; Langues préférés</h3>
              <p className="text-xs text-[#4B5563] dark:text-[#888888] mt-1 max-w-lg">
                Vos choix d&apos;onboarding enregistrés pour personnaliser vos recommandations.
              </p>
            </div>
            <a
              href="/onboarding?redirect=/settings"
              className="px-4 py-2 bg-[#FFBF00] text-[#0B0B0B] hover:bg-[#E5AB00] dark:bg-[#202020] dark:text-white font-bold dark:font-semibold text-xs rounded-xl dark:hover:bg-[#2A2A2A] transition-colors shrink-0"
            >
              Modifier
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E5E7EB] dark:border-[#222222]">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#777] mb-2">Langues d&apos;écoute</p>
              <div className="flex flex-wrap gap-1.5">
                {Array.isArray(profileData?.languagePreferences) && profileData.languagePreferences.length > 0 ? (
                  profileData.languagePreferences.map((lp: any) => (
                    <span
                      key={lp.languageCode}
                      className="px-2.5 py-1 rounded-lg bg-[#FFBF00] text-[#0B0B0B] dark:bg-[#1C1810] border border-[#E5AB00] dark:border-[#FFBF00]/30 dark:text-[#FFBF00] text-xs font-bold dark:font-semibold"
                    >
                      {lp.language?.name || lp.languageCode}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#6B7280] dark:text-[#666]">Aucune langue sélectionnée</span>
                )}
              </div>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#777] mb-2">Centres d&apos;intérêt</p>
              <div className="flex flex-wrap gap-1.5">
                {Array.isArray(profileData?.topicPreferences) && profileData.topicPreferences.length > 0 ? (
                  profileData.topicPreferences.map((tp: any) => (
                    <span
                      key={tp.topicId}
                      className="px-2.5 py-1 rounded-lg bg-[#F3F4F6] dark:bg-[#1C1C1C] border border-[#E5E7EB] dark:border-[#2E2E2E] text-[#0B0B0B] dark:text-white text-xs font-medium"
                    >
                      {tp.topic?.name || tp.topicId}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#6B7280] dark:text-[#666]">Aucun thème sélectionné</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
