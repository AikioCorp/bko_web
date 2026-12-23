"use client";
import { AdminPageAccess } from "@/components/admin/AdminAccess";
import { AdminAction } from "@/components/admin/AdminAccess";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { adminApi } from "@/lib/api";
import { countryOptionLabel } from "@/lib/countries";
import {
  ChevronLeft,
  ChevronRight,
  Rss,
  CheckCircle,
  AlertCircle,
  Loader2,
  Image as ImageIcon,
  Headphones,
  Video,
  Info,
  Calendar,
  Building2,
  RefreshCw,
  ArrowRight,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  RotateCcw
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LanguageMultiSelect } from "@/components/ui/LanguageMultiSelect";
import { buildLanguagePayload, extractLanguageCodes } from "@/lib/languages";
import { CoverImageUploader } from "@/components/media/CoverImageUploader";

export default function RssImportPage() {
  const router = useRouter();

  // 4 Steps strictly following specifications:
  // 1: Adresse du flux
  // 2: Prévisualisation
  // 3: Vérification et réglages
  // 4: Import et confirmation
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: URL & Analysis
  const [url, setUrl] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<any>(null);

  // Step 3: Settings & Mapping
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    cover: "",
    languageCode: "fr",
    languages: ["fr"] as string[],
    categoryIds: [] as string[],
    countryId: "",
    organizationId: "",
    ownershipStatus: "UNCLAIMED",
    // Import scope
    importScope: "ALL" as "ALL" | "LAST_10" | "SELECT",
    syncEnabled: true,
    newEpisodesTreatment: "DRAFT" as "DRAFT" | "REVIEW" | "PUBLISHED",
    keepManualEdits: true,
    flagRemovedEpisodes: true,
  });

  // Step 4: Import Progress & Status
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importStage, setImportStage] = useState<string>("Prêt pour le démarrage");
  const [importResult, setImportResult] = useState<{
    successCount: number;
    errorCount: number;
    errors: string[];
    createdPodcastId?: string;
  } | null>(null);

  const { data: catData } = useSWR("/admin/categories", (u) => adminApi(u).then(res => res.data));
  const { data: langData } = useSWR("/admin/languages", (u) => adminApi(u).then(res => res.data));
  const { data: countryData } = useSWR("/countries", (u) => adminApi(u).then(res => res.data));
  const { data: orgsData } = useSWR("/admin/organizations", (u) => adminApi(u).then(res => res.data));

  const categories = (catData || []).filter((c: any) => c.isActive);
  const languages = (langData || []).filter((l: any) => l.isActive);
  const countries = Array.isArray(countryData) ? countryData : [];
  const organizations = Array.isArray(orgsData) ? orgsData : (orgsData?.items || []);

  // Étape 1 : Analyser le flux RSS
  const handleAnalyze = async () => {
    if (!url.trim()) {
      setError("Veuillez saisir l'adresse URL du flux RSS.");
      return;
    }
    setIsAnalyzing(true);
    setError(null);
    setPreviewData(null);

    try {
      const res = await adminApi("/admin/rss/preview", {
        method: "POST",
        body: JSON.stringify({ url: url.trim() })
      });
      if (!res.success) throw new Error(res.message || "Impossible d'analyser ce flux RSS.");

      setPreviewData(res.data);

      // Préremplissage des réglages pour l'étape 3
      if (!res.data.existingPodcast) {
        const detectedLangs = extractLanguageCodes(
          { language: res.data.preview?.language },
          "fr"
        );
        setFormData(prev => ({
          ...prev,
          name: res.data.preview?.title || "",
          description: res.data.preview?.description || "",
          cover: res.data.preview?.image || "",
          languageCode: detectedLangs[0] || "fr",
          languages: detectedLangs,
        }));
      }

      setCurrentStep(2);
    } catch (e: any) {
      setError(e.message || "Erreur lors de l'analyse du flux RSS.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Étape 4 : Lancer l'import réel
  const [operationId, setOperationId] = useState<string | null>(null);
  const [createdPodcastId, setCreatedPodcastId] = useState<string | null>(null);

  const handleStartImport = async () => {
    setIsImporting(true);
    setError(null);
    setImportProgress(10);
    setImportStage("1/4 — Initialisation de l'import...");

    try {
      const res = await adminApi("/admin/rss/imports", {
        method: "POST",
        body: JSON.stringify({
          ...formData, // This should contain name, description, cover, etc.
          ...buildLanguagePayload(formData.languages, "fr"),
          url: url.trim(),
          importSettings: { importAsDraft: true }
        }),
      });

      if (!res.success) throw new Error(res.message || "Échec de l'initialisation.");

      setOperationId(res.data.id);
      setCreatedPodcastId(res.data.podcastId);

    } catch (err: any) {
      setIsImporting(false);
      setImportResult({
        successCount: 0,
        errorCount: 1,
        errors: [err.message || "Erreur réseau."],
        createdPodcastId: "imported"
      });
    }
  };

  useEffect(() => {
    let interval: any;
    if (isImporting && operationId && !importResult) {
      interval = setInterval(async () => {
        try {
          const res = await adminApi(`/admin/rss/imports/${operationId}/status`);
          if (res.success && res.data) {
            const { status, errorMessage, metrics } = res.data;
            if (status === "SYNCING") {
               setImportStage(`3/4 — Importation en cours... (Découverts : ${metrics?.episodesDiscovered || 0}, Importés : ${metrics?.episodesImported || 0})`);
               const total = previewData?.preview?.episodesCount || metrics?.episodesDiscovered || 1;
               const current = (metrics?.episodesImported || 0) + (metrics?.episodesFailed || 0);
               const percentage = Math.min(99, Math.floor((current / total) * 100));
               setImportProgress(percentage);
            } else if (status === "SUCCESS" || status === "IDLE") {
               setImportStage(metrics?.episodesFailed > 0 ? "4/4 — Import terminé avec des erreurs" : "4/4 — Import terminé avec succès !");
               setImportProgress(100);
               setIsImporting(false);
               setImportResult({
                 successCount: metrics?.episodesImported || 0,
                 errorCount: metrics?.episodesFailed || 0,
                 errors: errorMessage ? [errorMessage] : [],
                 createdPodcastId: createdPodcastId || "imported"
               });
               clearInterval(interval);
            } else if (status === "ERROR") {
               setIsImporting(false);
               setImportResult({
                 successCount: metrics?.episodesImported || 0,
                 errorCount: (metrics?.episodesFailed || 0) + 1,
                 errors: [errorMessage || "Erreur lors de l'import."],
                 createdPodcastId: createdPodcastId || "imported"
               });
               clearInterval(interval);
            }
          }
        } catch (e) {}
      }, 2000);
    }
    return () => clearInterval(interval);
  }, [isImporting, operationId, importResult, createdPodcastId]);


  const handleCategoryToggle = (id: string) => {
    setFormData(prev => ({
      ...prev,
      categoryIds: prev.categoryIds.includes(id)
        ? prev.categoryIds.filter(c => c !== id)
        : [...prev.categoryIds, id]
    }));
  };

  return (
    <div className="w-full py-4 pb-32 text-[#0B0B0B] dark:text-white space-y-8 animate-in fade-in">

      {/* En-tête & Fil d'Ariane */}
      <div className="space-y-3">
        <AdminPageAccess href="/admin/podcasts"><Link
          href="/admin/podcasts"
          className="inline-flex items-center text-xs font-semibold text-[#6B7280] dark:text-[#888888] hover:text-[#E5A800] dark:hover:text-[#FFBF00] transition-colors"
        >
          <ChevronLeft className="w-4 h-4 mr-1" /> Retour aux émissions
        </Link></AdminPageAccess>
        <div className="flex items-center gap-2 text-xs font-bold text-[#E5A800] dark:text-[#FFBF00] uppercase tracking-wider">
          <span>Assistant d'importation RSS</span>
          <span>•</span>
          <span>Étape {currentStep} sur 4</span>
        </div>
        <h1 className="text-2xl md:text-3xl font-extrabold text-[#0B0B0B] dark:text-white flex items-center gap-3">
          <Rss className="w-7 h-7 text-[#E5A800] dark:text-[#FFBF00]" /> Importer une émission via RSS
        </h1>
        <p className="text-sm text-[#6B7280] dark:text-[#888888]">
          Connectez un flux RSS externe pour créer l'émission et importer ses épisodes en continu.
        </p>
      </div>

      {/* Barre de progression des 4 étapes */}
      <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl p-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { id: 1, title: "1. Adresse", desc: "URL du flux" },
            { id: 2, title: "2. Prévisualisation", desc: "Inspection des métadonnées" },
            { id: 3, title: "3. Réglages", desc: "Classification & droits" },
            { id: 4, title: "4. Import", desc: "Traitement des épisodes" },
          ].map(s => {
            const isActive = currentStep === s.id;
            const isDone = currentStep > s.id;
            return (
              <div
                key={s.id}
                className={`p-3 rounded-xl border text-left transition-all ${
                  isActive
                    ? "bg-[#FFFBEB] dark:bg-[#222222] border-[#FFBF00] text-[#0B0B0B] dark:text-white"
                    : isDone
                    ? "bg-[#F8F9FA] dark:bg-[#141414] border-[#E5E7EB] dark:border-[#2A2A2A] text-[#4B5563] dark:text-[#B8B8B8]"
                    : "bg-[#F3F4F6] dark:bg-[#0E0E0E] border-[#E5E7EB] dark:border-[#222222] text-[#9CA3AF] dark:text-[#555555] opacity-60"
                }`}
              >
                <div className="flex items-center justify-between mb-0.5">
                  <span className={`text-xs font-bold ${isActive ? "text-[#E5A800] dark:text-[#FFBF00]" : isDone ? "text-[#0B0B0B] dark:text-white" : ""}`}>
                    {s.title}
                  </span>
                  {isDone && <CheckCircle className="w-3.5 h-3.5 text-green-600 dark:text-green-400" />}
                </div>
                <p className="text-[11px] text-[#6B7280] dark:text-[#757575] truncate">{s.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-700 dark:text-red-400 p-4 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      {/* ========================================================= */}
      {/* ÉCRAN 8 — ÉTAPE 1 : ADRESSE DU FLUX                        */}
      {/* ========================================================= */}
      {currentStep === 1 && (
        <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl p-6 md:p-8 space-y-6 animate-in fade-in">
          <div>
            <h2 className="text-base font-bold text-[#0B0B0B] dark:text-white mb-1">Indiquez l'adresse URL du flux RSS</h2>
            <p className="text-xs text-[#6B7280] dark:text-[#888888]">
              Le lien doit être une adresse de flux XML/RSS valide fournie par votre hébergeur (Acast, Anchor, Libsyn, Buzzsprout, etc.).
            </p>
          </div>

          <div className="space-y-3">
            <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888888] uppercase">
              URL du flux RSS <span className="text-[#E5A800] dark:text-[#FFBF00]">*</span>
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://anchor.fm/s/123456/podcast/rss"
              className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-3.5 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white placeholder-[#9CA3AF] dark:placeholder-[#555555]"
            />
          </div>

          <div className="p-4 bg-[#F8F9FA] dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl flex items-start gap-3 text-xs text-[#4B5563] dark:text-[#888888]">
            <Info className="w-4 h-4 text-[#E5A800] dark:text-[#FFBF00] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#0B0B0B] dark:text-white mb-0.5">Format d'adresse attendu :</p>
              <p>Vous devez fournir l'adresse brute du flux RSS (ex: https://feed.podbean.com/mon-podcast/feed.xml), et non l'adresse d'une page publique Spotify ou Apple Podcasts.</p>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E5E7EB] dark:border-[#2A2A2A] flex justify-end">
            <AdminAction permission="catalog.create"><Button
              onClick={handleAnalyze}
              disabled={!url.trim() || isAnalyzing}
              className="bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-bold text-xs h-11 px-6 disabled:opacity-40"
            >
              {isAnalyzing ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Analyse du flux en cours...</>
              ) : (
                <>Analyser le flux <ArrowRight className="w-4 h-4 ml-2" /></>
              )}
            </Button></AdminAction>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* ÉCRAN 9 — ÉTAPE 2 : PRÉVISUALISATION                       */}
      {/* ========================================================= */}
      {currentStep === 2 && previewData && (
        <div className="space-y-6 animate-in fade-in">

          {/* Cas particulier : Flux déjà connecté en base */}
          {previewData.existingPodcast ? (
            <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl p-8 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20 flex items-center justify-center mx-auto">
                <AlertCircle className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#0B0B0B] dark:text-white">Ce flux RSS est déjà connecté</h3>
                <p className="text-xs text-[#6B7280] dark:text-[#888888] mt-1 max-w-md mx-auto">
                  L'émission « <strong>{previewData.existingPodcast.name}</strong> » utilise déjà cette adresse RSS. Vous pouvez ouvrir sa fiche pour gérer sa synchronisation.
                </p>
              </div>
              <div className="pt-2">
                <AdminPageAccess href={`/admin/podcasts/${previewData.existingPodcast.id}`}><Link href={`/admin/podcasts/${previewData.existingPodcast.id}`}>
                  <Button className="bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-bold text-xs h-10 px-6">
                    Ouvrir l'émission existante
                  </Button>
                </Link></AdminPageAccess>
              </div>
            </div>
          ) : (
            <>
              {/* Carte des métadonnées détectées */}
              <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl p-6 md:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row gap-5 items-start">
                  <div className="w-28 h-28 rounded-xl bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] overflow-hidden shrink-0">
                    {formData.cover || previewData.preview?.image ? (
                      <img src={formData.cover || previewData.preview.image} alt="Pochette détectée" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-[#F3F4F6] dark:bg-[#222222]">
                        <ImageIcon className="w-8 h-8 text-[#9CA3AF] dark:text-[#555555]" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <span className="text-[10px] font-bold text-[#E5A800] dark:text-[#FFBF00] uppercase tracking-wider bg-[#FFBF00]/15 dark:bg-[#FFBF00]/10 px-2 py-0.5 rounded">
                      Flux RSS Valide
                    </span>
                    <h3 className="text-xl font-bold text-[#0B0B0B] dark:text-white leading-tight">
                      {previewData.preview?.title || "Émission sans titre"}
                    </h3>
                    <p className="text-xs text-[#6B7280] dark:text-[#888888] line-clamp-2">
                      {previewData.preview?.description || "Aucune description fournie dans le flux."}
                    </p>
                    <div className="flex items-center gap-3 text-xs text-[#6B7280] dark:text-[#757575] pt-1">
                      <span>Auteur : <strong className="text-[#0B0B0B] dark:text-white">{previewData.preview?.author || "Non spécifié"}</strong></span>
                      <span>•</span>
                      <span>Langue : <strong className="text-[#0B0B0B] dark:text-white uppercase">{previewData.preview?.language || "FR"}</strong></span>
                      <span>•</span>
                      <span>Épisodes : <strong className="text-[#E5A800] dark:text-[#FFBF00]">{previewData.preview?.episodesCount || 0}</strong></span>
                    </div>
                  </div>
                </div>

                {/* Liste d'exemples d'épisodes détectés */}
                <div className="space-y-3 pt-4 border-t border-[#E5E7EB] dark:border-[#2A2A2A]">
                  <h4 className="text-xs font-bold text-[#4B5563] dark:text-[#888888] uppercase tracking-wider flex items-center justify-between">
                    <span>Exemples d'épisodes détectés ({previewData.preview?.episodes?.length || 0})</span>
                    <span className="text-[11px] text-[#6B7280] dark:text-[#757575] font-normal">Aperçu sans création</span>
                  </h4>

                  <div className="border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl overflow-hidden divide-y divide-[#E5E7EB] dark:divide-[#2A2A2A] bg-[#F8F9FA] dark:bg-[#0B0B0B]">
                    {(previewData.preview?.episodes || []).slice(0, 5).map((ep: any, idx: number) => {
                      const hasMedia = ep.audioUrl || ep.videoUrl || ep.enclosureUrl;
                      return (
                        <div key={idx} className="p-3.5 flex items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-6 h-6 rounded-md bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-transparent text-[#6B7280] dark:text-[#757575] flex items-center justify-center text-[10px] font-bold shrink-0">
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="font-semibold text-[#0B0B0B] dark:text-white truncate">{ep.title}</p>
                              <p className="text-[11px] text-[#6B7280] dark:text-[#757575]">{ep.publishedAt ? new Date(ep.publishedAt).toLocaleDateString('fr-FR') : "Date inconnue"}</p>
                            </div>
                          </div>

                          <div className="shrink-0 flex items-center gap-2">
                            {hasMedia ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 dark:text-[#7DD3FC] bg-sky-50 dark:bg-[#15232D] px-2 py-0.5 rounded border border-sky-200 dark:border-[#1E3A4C]">
                                <Headphones className="w-3 h-3" /> Média prêt
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-500/20">
                                <AlertCircle className="w-3 h-3" /> Sans média direct
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-[11px] text-[#6B7280] dark:text-[#757575] italic">
                    Note : L'analyse seule ne crée ni ne publie aucun contenu sur Bamako Podcast.
                  </p>
                </div>
              </div>

              {/* Navigation étape 2 ➔ 3 */}
              <div className="flex items-center justify-between pt-2">
                <Button
                  variant="outline"
                  onClick={() => setCurrentStep(1)}
                  className="bg-white dark:bg-[#171717] border-[#E5E7EB] dark:border-[#2A2A2A] text-[#0B0B0B] dark:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#222222] text-xs h-11 px-5"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" /> Modifier l'URL
                </Button>
                <Button
                  onClick={() => setCurrentStep(3)}
                  className="bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-bold text-xs h-11 px-6"
                >
                  Vérifier et régler l'import <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </>
          )}

        </div>
      )}

      {/* ========================================================= */}
      {/* ÉCRAN 10 — ÉTAPE 3 : VÉRIFICATION ET RÉGLAGES              */}
      {/* ========================================================= */}
      {currentStep === 3 && (
        <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl p-6 md:p-8 space-y-8 animate-in fade-in">
          <div className="border-b border-[#E5E7EB] dark:border-[#2A2A2A] pb-4">
            <h2 className="text-base font-bold text-[#0B0B0B] dark:text-white">Vérification des informations et réglages de synchronisation</h2>
            <p className="text-xs text-[#6B7280] dark:text-[#888888] mt-0.5">
              Ajustez les métadonnées et configurez le comportement lors des prochaines synchronisations.
            </p>
          </div>

          <div className="space-y-6">
            {/* Nom et Description */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888888] uppercase mb-1.5">
                  Nom de l'émission dans Bamako Podcast <span className="text-[#E5A800] dark:text-[#FFBF00]">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-3 text-sm text-[#0B0B0B] dark:text-white focus:border-[#FFBF00] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888888] uppercase mb-1.5">
                  Description modifiée
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-3 text-sm text-[#0B0B0B] dark:text-white focus:border-[#FFBF00] outline-none resize-none"
                />
              </div>

              <CoverImageUploader
                label="Logo / Image de couverture"
                value={formData.cover}
                onChange={(url) => setFormData((prev) => ({ ...prev, cover: url }))}
                folder="covers"
                compact
              />
            </div>

            {/* Classification & Responsable */}
            <div className="space-y-5 pt-4 border-t border-[#E5E7EB] dark:border-[#2A2A2A]">
              <div>
                <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888888] uppercase mb-2">
                  Langues de l&apos;émission
                </label>
                <LanguageMultiSelect
                  value={formData.languages}
                  options={languages}
                  onChange={(next) =>
                    setFormData((prev) => ({
                      ...prev,
                      languages: next,
                      languageCode: next[0] || "fr",
                    }))
                  }
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888888] uppercase mb-1.5">
                  Pays d&apos;origine
                </label>
                <select
                  value={formData.countryId}
                  onChange={(e) => setFormData({...formData, countryId: e.target.value})}
                  className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-3 text-sm text-[#0B0B0B] dark:text-white outline-none"
                >
                  <option value="">Choisir un pays…</option>
                  {countries.map((c: any) => (
                    <option key={c.id} value={c.id}>{countryOptionLabel(c)}</option>
                  ))}
                </select>
                {!formData.countryId && (
                  <p className="mt-1.5 text-[11px] text-[#B45309]">Choisissez le pays de l&apos;émission pour continuer.</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888888] uppercase mb-1.5">
                  Organisation ou Créateur responsable
                </label>
                <select
                  value={formData.organizationId}
                  onChange={(e) => setFormData({...formData, organizationId: e.target.value})}
                  className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-3 text-sm text-[#0B0B0B] dark:text-white outline-none"
                >
                  <option value="">Aucune (Propriétaire non revendiqué)</option>
                  {organizations.map((o: any) => (
                    <option key={o.id} value={o.id}>{o.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Périmètre d'import */}
            <div className="space-y-3 pt-4 border-t border-[#E5E7EB] dark:border-[#2A2A2A]">
              <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888888] uppercase">
                Périmètre des épisodes à importer
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: "ALL", label: "Tous les épisodes", desc: "Importe l'intégralité du catalogue" },
                  { id: "LAST_10", label: "Les 10 derniers", desc: "Pour les émissions très volumineuses" },
                  { id: "SELECT", label: "Sélection manuelle", desc: "Choisir un par un après import" },
                ].map(opt => (
                  <label
                    key={opt.id}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-colors ${
                      formData.importScope === opt.id
                        ? "bg-[#FFFBEB] dark:bg-[#222222] border-[#FFBF00]"
                        : "bg-[#F8F9FA] dark:bg-[#0B0B0B] border-[#E5E7EB] dark:border-[#2A2A2A] hover:border-[#D1D5DB] dark:hover:border-[#444444]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="importScope"
                      checked={formData.importScope === opt.id}
                      onChange={() => setFormData({...formData, importScope: opt.id as any})}
                      className="hidden"
                    />
                    <p className="text-xs font-bold text-[#0B0B0B] dark:text-white">{opt.label}</p>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#757575] mt-0.5">{opt.desc}</p>
                  </label>
                ))}
              </div>
            </div>

            {/* Règles de synchronisation future */}
            <div className="space-y-3 pt-4 border-t border-[#E5E7EB] dark:border-[#2A2A2A]">
              <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888888] uppercase mb-1">
                Comportement lors des prochaines synchronisations
              </label>

              <div className="space-y-2.5">
                <label className="flex items-center gap-3 p-3 bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.syncEnabled}
                    onChange={(e) => setFormData({...formData, syncEnabled: e.target.checked})}
                    className="w-4 h-4 rounded accent-[#FFBF00]"
                  />
                  <div>
                    <p className="text-xs font-semibold text-[#0B0B0B] dark:text-white">Activer la scrutation automatique du flux RSS</p>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#757575]">Récupère automatiquement les nouveaux épisodes publiés.</p>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.keepManualEdits}
                    onChange={(e) => setFormData({...formData, keepManualEdits: e.target.checked})}
                    className="w-4 h-4 rounded accent-[#FFBF00]"
                  />
                  <div>
                    <p className="text-xs font-semibold text-[#0B0B0B] dark:text-white">Conserver les modifications manuelles sur Bamako Podcast</p>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#757575]">Les titres, résumés ou pochettes retouchés ne seront pas écrasés.</p>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.flagRemovedEpisodes}
                    onChange={(e) => setFormData({...formData, flagRemovedEpisodes: e.target.checked})}
                    className="w-4 h-4 rounded accent-[#FFBF00]"
                  />
                  <div>
                    <p className="text-xs font-semibold text-[#0B0B0B] dark:text-white">Signaler un épisode retiré du flux d'origine sans le supprimer</p>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#757575]">Évite les pertes accidentelles d'historique et de commentaires.</p>
                  </div>
                </label>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[#E5E7EB] dark:border-[#2A2A2A]">
            <Button
              variant="outline"
              onClick={() => setCurrentStep(2)}
              className="bg-white dark:bg-[#171717] border-[#E5E7EB] dark:border-[#2A2A2A] text-[#0B0B0B] dark:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#222222] text-xs h-11 px-5"
            >
              <ChevronLeft className="w-4 h-4 mr-1" /> Retour à la prévisualisation
            </Button>
            <Button
              onClick={() => {
                if (!formData.countryId) {
                  setError("Choisissez le pays de l'émission.");
                  return;
                }
                setError(null);
                setCurrentStep(4);
              }}
              className="bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-bold text-xs h-11 px-6"
            >
              Confirmer et passer à l'import <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* ÉCRAN 11 — ÉTAPE 4 : IMPORT & PROGRESSION                  */}
      {/* ========================================================= */}
      {currentStep === 4 && (
        <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl p-6 md:p-8 space-y-6 animate-in fade-in">

          {!importResult && !isImporting && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-bold text-[#0B0B0B] dark:text-white">Récapitulatif avant import</h2>
                <p className="text-xs text-[#6B7280] dark:text-[#888888] mt-0.5">
                  Vérifiez les paramètres d'importation. Les épisodes seront créés en mode <strong>brouillon</strong> par sécurité.
                </p>
              </div>

              <div className="bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-5 space-y-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#6B7280] dark:text-[#757575]">Émission</span>
                  <span className="font-bold text-[#0B0B0B] dark:text-white">{formData.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280] dark:text-[#757575]">Flux RSS</span>
                  <span className="font-mono text-[#0B0B0B] dark:text-white truncate max-w-xs">{url}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280] dark:text-[#757575]">Nombre d'épisodes détectés</span>
                  <span className="font-bold text-[#E5A800] dark:text-[#FFBF00]">{previewData?.preview?.episodesCount || 0} épisodes</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280] dark:text-[#757575]">Statut initial</span>
                  <span className="font-bold text-[#0B0B0B] dark:text-white">Brouillon (DRAFT)</span>
                </div>
              </div>

              <div className="p-4 bg-[#F8F9FA] dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl text-xs text-[#4B5563] dark:text-[#888888] flex items-start gap-2.5">
                <Info className="w-4 h-4 text-[#E5A800] dark:text-[#FFBF00] shrink-0 mt-0.5" />
                <span>
                  <strong>Streaming direct :</strong> Les épisodes importés utilisent initialement les adresses distantes fournies par le flux RSS. Les fichiers ne sont pas copiés sur le serveur de stockage Cloudflare R2 de Bamako Podcast à ce stade.
                </span>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[#E5E7EB] dark:border-[#2A2A2A]">
                <Button
                  variant="outline"
                  onClick={() => setCurrentStep(3)}
                  className="bg-white dark:bg-[#171717] border-[#E5E7EB] dark:border-[#2A2A2A] text-[#0B0B0B] dark:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#222222] text-xs h-11 px-5"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" /> Modifier les réglages
                </Button>
                <AdminAction permission="catalog.create"><Button
                  onClick={handleStartImport}
                  className="bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-bold text-xs h-11 px-8"
                >
                  Importer en brouillon
                </Button></AdminAction>
              </div>
            </div>
          )}

          {/* En cours d'import avec progression réelle */}
          {isImporting && (
            <div className="py-12 flex flex-col items-center justify-center space-y-5 text-center">
              <Loader2 className="w-10 h-10 animate-spin text-[#E5A800] dark:text-[#FFBF00]" />
              <div>
                <h3 className="text-base font-bold text-[#0B0B0B] dark:text-white">Importation en cours...</h3>
                <p className="text-xs text-[#6B7280] dark:text-[#888888] mt-1">{importStage}</p>
              </div>

              <div className="w-full max-w-md bg-[#F3F4F6] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-full h-3 overflow-hidden">
                <div
                  className="bg-[#FFBF00] h-full transition-all duration-300 rounded-full"
                  style={{ width: `${importProgress}%` }}
                />
              </div>

              <span className="text-xs font-mono text-[#6B7280] dark:text-[#757575]">{importProgress}% complété</span>
            </div>
          )}

          {/* Résultat d'importation terminé */}
          {importResult && (
            <div className="space-y-6">
              <div className="p-6 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20 rounded-2xl flex items-start gap-4">
                <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400 shrink-0 mt-1" />
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-[#0B0B0B] dark:text-white">Importation terminée avec succès !</h3>
                  <p className="text-xs text-[#374151] dark:text-[#CCCCCC]">
                    {importResult.successCount} épisode(s) ont été importés et rattachés à votre nouvelle émission.
                  </p>
                </div>
              </div>

              {importResult.errorCount > 0 && (
                <div className="p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-xl space-y-2">
                  <p className="text-xs font-bold text-red-700 dark:text-red-400">Erreurs rencontrées :</p>
                  <ul className="text-xs text-red-600 dark:text-red-300 list-disc pl-4 space-y-1">
                    {importResult.errors.map((err, i) => <li key={i}>{err}</li>)}
                  </ul>
                  <AdminAction permission="catalog.create"><Button
                    size="sm"
                    variant="outline"
                    onClick={handleStartImport}
                    className="text-xs bg-white dark:bg-[#171717] border-red-300 dark:border-red-500/30 text-[#0B0B0B] dark:text-white mt-2"
                  >
                    <RotateCcw className="w-3.5 h-3.5 mr-1" /> Réessayer les éléments en erreur
                  </Button></AdminAction>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E5E7EB] dark:border-[#2A2A2A]">
                <AdminPageAccess href="/admin/podcasts"><Link href="/admin/podcasts">
                  <Button variant="ghost" className="text-xs text-[#6B7280] dark:text-[#888888] hover:text-[#0B0B0B] dark:hover:text-white">
                    Retour à la liste des émissions
                  </Button>
                </Link></AdminPageAccess>
                <Button
                  onClick={() => router.push(`/admin/podcasts/${importResult.createdPodcastId || "imported"}`)}
                  className="bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-bold text-xs h-11 px-6"
                >
                  Ouvrir l'émission <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </div>
          )}

        </div>
      )}

    </div>
  );
}
