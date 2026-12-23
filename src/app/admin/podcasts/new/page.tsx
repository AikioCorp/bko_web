"use client";
import { AdminPageAccess } from "@/components/admin/AdminAccess";
import { AdminAction } from "@/components/admin/AdminAccess";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import useSWR from "swr";
import { adminApi } from "@/lib/api";
import {
  ChevronLeft,
  ChevronRight,
  Save,
  CheckCircle,
  AlertCircle,
  UploadCloud,
  Image as ImageIcon,
  Loader2,
  Headphones,
  Video,
  Radio,
  Rss,
  Building2,
  UserCheck,
  Globe,
  Sparkles,
  ArrowRight,
  Eye,
  Info
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LanguageMultiSelect } from "@/components/ui/LanguageMultiSelect";
import { buildLanguagePayload, extractLanguageCodes } from "@/lib/languages";
import { countryDisplayName, countryOptionLabel } from "@/lib/countries";
import { CoverImageUploader } from "@/components/media/CoverImageUploader";
import { CategoryIcon } from "@/components/ui/CategoryIcon";

type FormatChoice = "AUDIO" | "VIDEO" | "HYBRID";

export default function NewPodcastWizard() {
  const router = useRouter();

  // Screen 2 (Choice) vs Screen 3 (Form)
  const [currentScreen, setCurrentScreen] = useState<"CHOICE" | "FORM">("CHOICE");
  const [selectedFormat, setSelectedFormat] = useState<FormatChoice>("AUDIO");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [formData, setFormData] = useState({
    name: "",
    descriptionShort: "",
    description: "",
    cover: "",
    banner: "",
    primaryLanguageCode: "fr",
    secondaryLanguageCodes: [] as string[],
    languages: ["fr"] as string[],
    categoryIds: [] as string[],
    countryId: "",
    city: "",
    organizationId: "",
    ownershipStatus: "UNCLAIMED",
    website: "",
  });

  // Load draft from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("bko_podcast_new_draft");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.formData) {
          const clean = { ...parsed.formData };
          if (clean.cover?.startsWith("data:")) clean.cover = "";
          if (clean.banner?.startsWith("data:")) clean.banner = "";
          if (!Array.isArray(clean.languages) || clean.languages.length === 0) {
            clean.languages = extractLanguageCodes(clean, "fr");
          }
          setFormData(clean);
        }
        if (parsed.selectedFormat) setSelectedFormat(parsed.selectedFormat);
        if (parsed.currentScreen) setCurrentScreen(parsed.currentScreen);
      }
    } catch {}
  }, []);

  // Save draft
  useEffect(() => {
    try {
      const clean = {
        ...formData,
        cover: formData.cover.startsWith("data:") ? "" : formData.cover,
        banner: formData.banner.startsWith("data:") ? "" : formData.banner,
      };
      localStorage.setItem("bko_podcast_new_draft", JSON.stringify({
        currentScreen,
        selectedFormat,
        formData: clean,
      }));
    } catch {}
  }, [currentScreen, selectedFormat, formData]);

  // Referential data
  const { data: catData } = useSWR("/admin/categories", (url) => adminApi(url).then(res => res.data));
  const { data: langData } = useSWR("/admin/languages", (url) => adminApi(url).then(res => res.data));
  const { data: countryData } = useSWR("/countries", (url) => adminApi(url).then(res => res.data));
  const { data: orgsData } = useSWR("/admin/organizations", (url) => adminApi(url).then(res => res.data));

  const categories = (catData || []).filter((c: any) => c.isActive);
  const languages = (langData || []).filter((l: any) => l.isActive);
  const countries = Array.isArray(countryData) ? countryData : [];
  const organizations = Array.isArray(orgsData) ? orgsData : (orgsData?.items || []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleCategoryToggle = (id: string) => {
    setFormData(prev => ({
      ...prev,
      categoryIds: prev.categoryIds.includes(id)
        ? prev.categoryIds.filter(c => c !== id)
        : [...prev.categoryIds, id]
    }));
  };

  const handleLanguagesChange = (next: string[]) => {
    setFormData(prev => ({
      ...prev,
      languages: next,
      primaryLanguageCode: next[0] || "fr",
      secondaryLanguageCodes: next.slice(1),
    }));
  };

  // Enregistrement (Brouillon ou avec redirection)
  const handleSave = async (redirectTarget: "DETAILS" | "NEW_EPISODE" | "STAY") => {
    if (!formData.name.trim()) {
      setError("Le nom de l'émission est obligatoire.");
      return;
    }
    if (!formData.description.trim()) {
      setError("La description complète est obligatoire.");
      return;
    }
    if (!formData.cover) {
      setError("La pochette de l'émission est obligatoire.");
      return;
    }
    if (!formData.countryId) {
      setError("Choisissez le pays d'origine de l'émission.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        shortDescription: formData.descriptionShort.trim() || undefined,
        cover: formData.cover.trim(),
        banner: formData.banner.trim() || undefined,
        ...buildLanguagePayload(formData.languages, "fr"),
        categoryIds: formData.categoryIds,
        countryId: formData.countryId,
        city: formData.city.trim() || undefined,
        organizationId: formData.organizationId || undefined,
        ownershipStatus: formData.ownershipStatus,
        website: formData.website.trim() || undefined,
        format: selectedFormat,
        status: "DRAFT",
      };

      const res = await adminApi("/admin/podcasts", {
        method: "POST",
        body: JSON.stringify(payload)
      });

      if (!res.success) throw new Error(res.message || "Erreur de création de l'émission");

      localStorage.removeItem("bko_podcast_new_draft");
      const createdId = res.data.id || res.data.slug;

      if (redirectTarget === "NEW_EPISODE") {
        router.push(`/admin/podcasts/${createdId}/episodes/new`);
      } else {
        router.push(`/admin/podcasts/${createdId}`);
      }
    } catch (e: any) {
      setError(e.message || "Une erreur est survenue lors de l'enregistrement.");
      setIsSubmitting(false);
    }
  };

  // ==========================================
  // ÉCRAN 2 — CHOIX DU PARCOURS DE CRÉATION
  // ==========================================
  if (currentScreen === "CHOICE") {
    return (
      <div className="w-full py-4 pb-28 text-[#0B0B0B] dark:text-white space-y-8 animate-in fade-in">

        {/* Navigation & Header */}
        <div className="space-y-3">
          <AdminPageAccess href="/admin/podcasts"><Link
            href="/admin/podcasts"
            className="inline-flex items-center text-xs font-semibold text-[#6B7280] dark:text-[#888888] hover:text-[#E5A800] dark:hover:text-[#FFBF00] transition-colors"
          >
            <ChevronLeft className="w-4 h-4 mr-1" /> Retour aux émissions
          </Link></AdminPageAccess>
          <div className="flex items-center gap-2 text-xs font-bold text-[#E5A800] dark:text-[#FFBF00] uppercase tracking-wider">
            <span>Étape 1 sur 2</span>
            <span>•</span>
            <span>Type d'émission</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#0B0B0B] dark:text-white">
            Choisir le format de votre émission
          </h1>
          <p className="text-sm text-[#6B7280] dark:text-[#888888] max-w-2xl">
            Sélectionnez la structure principale de votre nouvelle émission. Le format choisi configure l'expérience par défaut de vos auditeurs et prépare la création de votre premier épisode.
          </p>
        </div>

        {/* Note pédagogique */}
        <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-4 flex items-start gap-3.5">
          <Info className="w-5 h-5 text-[#E5A800] dark:text-[#FFBF00] shrink-0 mt-0.5" />
          <div className="text-xs text-[#4B5563] dark:text-[#B8B8B8] leading-relaxed">
            <span className="font-bold text-[#0B0B0B] dark:text-white">Évolution flexible : </span>
            Le format choisi décrit l'émission et prépare le parcours du premier épisode. Il reste possible d'ajouter d'autres formats plus tard (par exemple ajouter une vidéo filmée à un épisode d'une émission initialement audio).
          </div>
        </div>

        {/* Les 3 Grandes Cartes de Format */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

          {/* Carte 1 : Émission audio */}
          <div
            onClick={() => { setSelectedFormat("AUDIO"); setCurrentScreen("FORM"); }}
            className={`cursor-pointer rounded-2xl p-6 border transition-all flex flex-col justify-between group ${
              selectedFormat === "AUDIO"
                ? "bg-white dark:bg-[#171717] border-[#FFBF00] ring-1 ring-[#FFBF00]"
                : "bg-white dark:bg-[#171717] border-[#E5E7EB] dark:border-[#2A2A2A] hover:border-[#D1D5DB] dark:hover:border-[#444444] hover:bg-[#F8F9FA] dark:hover:bg-[#1C1C1C]"
            }`}
          >
            <div className="space-y-4">
              <div className="w-14 h-14 rounded-xl bg-sky-50 dark:bg-[#15232D] text-sky-700 dark:text-[#7DD3FC] border border-sky-200 dark:border-[#1E3A4C] flex items-center justify-center group-hover:scale-105 transition-transform">
                <Headphones className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#0B0B0B] dark:text-white group-hover:text-[#E5A800] dark:group-hover:text-[#FFBF00] transition-colors">
                  Émission audio
                </h3>
                <span className="inline-block mt-1 text-[11px] font-semibold text-sky-700 dark:text-[#7DD3FC] bg-sky-50 dark:bg-[#15232D] px-2 py-0.5 rounded border border-sky-200 dark:border-[#1E3A4C]">
                  Podcast vocal classique
                </span>
              </div>
              <p className="text-xs text-[#6B7280] dark:text-[#888888] leading-relaxed">
                Idéal pour les chroniques parlées, interviews en studio, débats, documentaires sonores et récits. Conçu pour une écoute nomade fluide.
              </p>
            </div>

            <div className="pt-6 mt-6 border-t border-[#E5E7EB] dark:border-[#2A2A2A] flex items-center justify-between text-xs font-bold text-[#0B0B0B] dark:text-white group-hover:text-[#E5A800] dark:group-hover:text-[#FFBF00]">
              <span>Configurer ce format</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Carte 2 : Émission vidéo */}
          <div
            onClick={() => { setSelectedFormat("VIDEO"); setCurrentScreen("FORM"); }}
            className={`cursor-pointer rounded-2xl p-6 border transition-all flex flex-col justify-between group ${
              selectedFormat === "VIDEO"
                ? "bg-white dark:bg-[#171717] border-[#FFBF00] ring-1 ring-[#FFBF00]"
                : "bg-white dark:bg-[#171717] border-[#E5E7EB] dark:border-[#2A2A2A] hover:border-[#D1D5DB] dark:hover:border-[#444444] hover:bg-[#F8F9FA] dark:hover:bg-[#1C1C1C]"
            }`}
          >
            <div className="space-y-4">
              <div className="w-14 h-14 rounded-xl bg-purple-50 dark:bg-[#1F172E] text-purple-700 dark:text-[#D8B4FE] border border-purple-200 dark:border-[#3B2D54] flex items-center justify-center group-hover:scale-105 transition-transform">
                <Video className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#0B0B0B] dark:text-white group-hover:text-[#E5A800] dark:group-hover:text-[#FFBF00] transition-colors">
                  Émission vidéo
                </h3>
                <span className="inline-block mt-1 text-[11px] font-semibold text-purple-700 dark:text-[#D8B4FE] bg-purple-50 dark:bg-[#1F172E] px-2 py-0.5 rounded border border-purple-200 dark:border-[#3B2D54]">
                  Format visuel & talk-show
                </span>
              </div>
              <p className="text-xs text-[#6B7280] dark:text-[#888888] leading-relaxed">
                Pour les talk-shows filmés, émissions plateau, reportages vidéo et vlogs culturels. Compatible avec les fichiers vidéo directs et les liens YouTube.
              </p>
            </div>

            <div className="pt-6 mt-6 border-t border-[#E5E7EB] dark:border-[#2A2A2A] flex items-center justify-between text-xs font-bold text-[#0B0B0B] dark:text-white group-hover:text-[#E5A800] dark:group-hover:text-[#FFBF00]">
              <span>Configurer ce format</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Carte 3 : Émission audio et vidéo */}
          <div
            onClick={() => { setSelectedFormat("HYBRID"); setCurrentScreen("FORM"); }}
            className={`cursor-pointer rounded-2xl p-6 border transition-all flex flex-col justify-between group ${
              selectedFormat === "HYBRID"
                ? "bg-white dark:bg-[#171717] border-[#FFBF00] ring-1 ring-[#FFBF00]"
                : "bg-white dark:bg-[#171717] border-[#E5E7EB] dark:border-[#2A2A2A] hover:border-[#D1D5DB] dark:hover:border-[#444444] hover:bg-[#F8F9FA] dark:hover:bg-[#1C1C1C]"
            }`}
          >
            <div className="space-y-4">
              <div className="w-14 h-14 rounded-xl bg-amber-50 dark:bg-[#262012] text-[#E5A800] dark:text-[#FFBF00] border border-amber-200 dark:border-[#524115] flex items-center justify-center group-hover:scale-105 transition-transform">
                <Sparkles className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#0B0B0B] dark:text-white group-hover:text-[#E5A800] dark:group-hover:text-[#FFBF00] transition-colors">
                  Émission audio & vidéo
                </h3>
                <span className="inline-block mt-1 text-[11px] font-semibold text-[#E5A800] dark:text-[#FFBF00] bg-amber-50 dark:bg-[#262012] px-2 py-0.5 rounded border border-amber-200 dark:border-[#524115]">
                  Double diffusion intégrée
                </span>
              </div>
              <p className="text-xs text-[#6B7280] dark:text-[#888888] leading-relaxed">
                Le meilleur des deux mondes : chaque épisode peut offrir une version audio pour l'écoute nomade et une version vidéo filmée pour le salon et mobile.
              </p>
            </div>

            <div className="pt-6 mt-6 border-t border-[#E5E7EB] dark:border-[#2A2A2A] flex items-center justify-between text-xs font-bold text-[#0B0B0B] dark:text-white group-hover:text-[#E5A800] dark:group-hover:text-[#FFBF00]">
              <span>Configurer ce format</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

        </div>

        {/* Entrée distincte : Flux RSS */}
        <div className="bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#F8F9FA] dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] flex items-center justify-center text-[#E5A800] dark:text-[#FFBF00] shrink-0">
              <Rss className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-base font-bold text-[#0B0B0B] dark:text-white">J'ai déjà un flux RSS</h4>
              <p className="text-xs text-[#6B7280] dark:text-[#888888] mt-0.5">
                Vous hébergez déjà votre émission sur Acast, Anchor/Spotify for Podcasters ou un serveur dédié ? Importez-la en 4 étapes.
              </p>
            </div>
          </div>

          <AdminAction permission="catalog.create"><Button
            onClick={() => router.push("/admin/podcasts/import-rss")}
            variant="outline"
            className="bg-[#F8F9FA] hover:bg-[#F3F4F6] dark:bg-[#1F1F1F] dark:hover:bg-[#2A2A2A] border-[#E5E7EB] dark:border-[#333333] text-[#0B0B0B] dark:text-white shrink-0 text-xs font-semibold h-10 px-5"
          >
            Importer via RSS
          </Button></AdminAction>
        </div>

      </div>
    );
  }

  // ==========================================
  // ÉCRAN 3 — INFORMATIONS DE L’ÉMISSION
  // ==========================================
  const formatLabels = {
    AUDIO: "Émission audio",
    VIDEO: "Émission vidéo",
    HYBRID: "Émission audio & vidéo",
  };

  return (
    <div className="w-full flex flex-col pb-32 text-[#0B0B0B] dark:text-white">

      {/* Fil d'Ariane & Titre */}
      <div className="space-y-4 mb-8">
        <button
          onClick={() => setCurrentScreen("CHOICE")}
          className="inline-flex items-center text-xs font-semibold text-[#6B7280] dark:text-[#888888] hover:text-[#E5A800] dark:hover:text-[#FFBF00] transition-colors"
        >
          <ChevronLeft className="w-4 h-4 mr-1" /> Modifier le format ({formatLabels[selectedFormat]})
        </button>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-[#E5A800] dark:text-[#FFBF00] uppercase tracking-wider mb-1">
              <span>Étape 2 sur 2</span>
              <span>•</span>
              <span>Informations générales</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-[#0B0B0B] dark:text-white">
              Créer une nouvelle émission
            </h1>
            <p className="text-sm text-[#6B7280] dark:text-[#888888] mt-1">
              Renseignez l'identité, les visuels, la classification et le responsable de l'émission.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] text-xs font-semibold text-[#0B0B0B] dark:text-white">
            <span className="text-[#6B7280] dark:text-[#888888]">Format :</span>
            <span className="text-[#E5A800] dark:text-[#FFBF00]">{formatLabels[selectedFormat]}</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-6 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-700 dark:text-red-400 p-4 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      {/* Disposition principale : Formulaire (gauche) + Aperçu en direct (droite) */}
      <div className="flex flex-col lg:flex-row gap-8 items-start">

        {/* Colonne Formulaire (2/3 sur desktop) */}
        <div className="w-full lg:flex-1 space-y-8">

          {/* BLOC 1 : IDENTITÉ */}
          <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl p-6 md:p-8 space-y-6">
            <div className="border-b border-[#E5E7EB] dark:border-[#2A2A2A] pb-4">
              <h2 className="text-base font-bold text-[#0B0B0B] dark:text-white">1. Identité de l'émission</h2>
              <p className="text-xs text-[#6B7280] dark:text-[#888888] mt-0.5">Le nom et la description permettront aux auditeurs de découvrir votre série.</p>
            </div>

            <div className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888888] uppercase mb-2">
                  Nom de l'émission <span className="text-[#E5A800] dark:text-[#FFBF00]">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Ex: Les Voix du Mandé, Économie Bamako..."
                  className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-3.5 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white placeholder-[#9CA3AF] dark:placeholder-[#555555]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888888] uppercase mb-2">
                  Résumé court (Slogan / Accroche)
                </label>
                <input
                  type="text"
                  name="descriptionShort"
                  value={formData.descriptionShort}
                  onChange={handleChange}
                  placeholder="Ex: Le rendez-vous hebdomadaire des récits et traditions orales."
                  className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-3.5 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white placeholder-[#9CA3AF] dark:placeholder-[#555555]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888888] uppercase mb-2">
                  Description complète <span className="text-[#E5A800] dark:text-[#FFBF00]">*</span>
                </label>
                <textarea
                  name="description"
                  rows={5}
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Présentez le concept de l'émission, les thèmes abordés, le ton et la fréquence de diffusion..."
                  className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-3.5 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white placeholder-[#9CA3AF] dark:placeholder-[#555555] resize-none"
                />
              </div>
            </div>
          </div>

          {/* BLOC 2 : VISUELS */}
          <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl p-6 md:p-8 space-y-6">
            <div className="border-b border-[#E5E7EB] dark:border-[#2A2A2A] pb-4">
              <h2 className="text-base font-bold text-[#0B0B0B] dark:text-white">2. Identité visuelle</h2>
              <p className="text-xs text-[#6B7280] dark:text-[#888888] mt-0.5">Pochette carrée obligatoire et bannière d'en-tête facultative.</p>
            </div>

            <div className="space-y-6">
              {/* Pochette */}
              <CoverImageUploader
                label="Pochette carrée (1:1, min 1400×1400 px)"
                value={formData.cover}
                onChange={(url) => setFormData((prev) => ({ ...prev, cover: url }))}
                folder="covers"
                required
                onUploadingChange={setUploadingCover}
              />

              {/* Bannière */}
              <div className="pt-4 border-t border-[#E5E7EB] dark:border-[#2A2A2A]">
                <CoverImageUploader
                  label="Bannière de couverture (Optionnel, format paysage 16:9)"
                  value={formData.banner}
                  onChange={(url) => setFormData((prev) => ({ ...prev, banner: url }))}
                  folder="banners"
                  aspect="banner"
                  onUploadingChange={setUploadingBanner}
                />
              </div>
            </div>
          </div>

          {/* BLOC 3 : CLASSIFICATION & LOCALISATION */}
          <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl p-6 md:p-8 space-y-6">
            <div className="border-b border-[#E5E7EB] dark:border-[#2A2A2A] pb-4">
              <h2 className="text-base font-bold text-[#0B0B0B] dark:text-white">3. Classification & Langues</h2>
              <p className="text-xs text-[#6B7280] dark:text-[#888888] mt-0.5">Catégorisez l'émission pour faciliter sa recommandation.</p>
            </div>

            <div className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888888] uppercase mb-2">
                  Langues de l&apos;émission <span className="text-[#E5A800] dark:text-[#FFBF00]">*</span>
                </label>
                <LanguageMultiSelect
                  value={formData.languages}
                  options={languages}
                  onChange={handleLanguagesChange}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888888] uppercase mb-2">
                  Pays d&apos;origine
                </label>
                <select
                  name="countryId"
                  value={formData.countryId}
                  onChange={handleChange}
                  className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white appearance-none"
                >
                  <option value="">Choisir un pays…</option>
                  {countries.map((c: any) => (
                    <option key={c.id} value={c.id}>{countryOptionLabel(c)}</option>
                  ))}
                </select>
              </div>

              {/* Catégories */}
              <div>
                <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888888] uppercase mb-3">
                  Catégories (Sélectionnez au moins une catégorie)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {categories.map((c: any) => {
                    const isSelected = formData.categoryIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleCategoryToggle(c.id)}
                        className={`flex items-center gap-2 p-3 rounded-xl border text-xs font-semibold transition-colors text-left ${
                          isSelected
                            ? "bg-[#FFBF00]/15 border-[#FFBF00] text-[#E5A800] dark:text-[#FFBF00]"
                            : "bg-[#F8F9FA] dark:bg-[#0B0B0B] border-[#E5E7EB] dark:border-[#2A2A2A] text-[#0B0B0B] dark:text-white hover:border-[#D1D5DB] dark:hover:border-[#555555]"
                        }`}
                      >
                        <CategoryIcon icon={c.icon} name={c.name} />
                        <span className="truncate">{c.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ville */}
              <div>
                <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888888] uppercase mb-2">
                  Ville d'enregistrement (Optionnel)
                </label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  placeholder="Ex: Bamako, Ségou, Sikasso..."
                  className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white placeholder-[#9CA3AF] dark:placeholder-[#555555]"
                />
              </div>
            </div>
          </div>

          {/* BLOC 4 : GESTION & RESPONSABLE */}
          <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl p-6 md:p-8 space-y-6">
            <div className="border-b border-[#E5E7EB] dark:border-[#2A2A2A] pb-4">
              <h2 className="text-base font-bold text-[#0B0B0B] dark:text-white">4. Responsable & Propriété</h2>
              <p className="text-xs text-[#6B7280] dark:text-[#888888] mt-0.5">Attribution éditoriale et gestion des droits de l'émission.</p>
            </div>

            <div className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888888] uppercase mb-2">
                  Organisation ou Créateur responsable
                </label>
                <select
                  name="organizationId"
                  value={formData.organizationId}
                  onChange={handleChange}
                  className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white appearance-none"
                >
                  <option value="">Aucune organisation (Créateur indépendant / Plateforme)</option>
                  {organizations.map((org: any) => (
                    <option key={org.id} value={org.id}>{org.name}</option>
                  ))}
                </select>
                <p className="text-xs text-[#6B7280] dark:text-[#757575] mt-1.5">
                  Permet de regrouper les émissions par maison de production ou radio partenaire.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888888] uppercase mb-2">
                    Statut de propriété
                  </label>
                  <select
                    name="ownershipStatus"
                    value={formData.ownershipStatus}
                    onChange={handleChange}
                    className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white appearance-none"
                  >
                    <option value="UNCLAIMED">Propriétaire non revendiqué (Géré par la plateforme)</option>
                    <option value="CLAIMED">Revendiqué (Propriétaire officiel authentifié)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888888] uppercase mb-2">
                    Site web officiel (Optionnel)
                  </label>
                  <input
                    type="url"
                    name="website"
                    value={formData.website}
                    onChange={handleChange}
                    placeholder="https://..."
                    className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white placeholder-[#9CA3AF] dark:placeholder-[#555555]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* BARRE D'ACTIONS DU FORMULAIRE */}
          <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <AdminAction permission="catalog.create"><Button
              type="button"
              variant="ghost"
              disabled={isSubmitting}
              onClick={() => handleSave("STAY")}
              className="text-[#6B7280] dark:text-[#888888] hover:text-[#0B0B0B] dark:hover:text-white text-xs w-full sm:w-auto"
            >
              <Save className="w-4 h-4 mr-2" /> Enregistrer le brouillon
            </Button></AdminAction>

            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
              <AdminAction permission="catalog.create"><Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => handleSave("DETAILS")}
                className="bg-[#F8F9FA] dark:bg-[#1C1C1C] border-[#E5E7EB] dark:border-[#2A2A2A] text-[#0B0B0B] dark:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#262626] text-xs font-semibold h-11 w-full sm:w-auto px-5"
              >
                Terminer sans épisode
              </Button></AdminAction>

              <AdminAction permission="catalog.create"><Button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleSave("NEW_EPISODE")}
                className="bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-bold text-xs h-11 w-full sm:w-auto px-6"
              >
                {isSubmitting ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Création en cours...</>
                ) : (
                  <>Continuer vers le premier épisode <ArrowRight className="w-4 h-4 ml-2" /></>
                )}
              </Button></AdminAction>
            </div>
          </div>

        </div>

        {/* Colonne Aperçu en Direct (1/3 sur desktop, sous le formulaire sur mobile) */}
        <div className="w-full lg:w-80 shrink-0 sticky top-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#6B7280] dark:text-[#888888] uppercase tracking-wider flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-[#E5A800] dark:text-[#FFBF00]" /> Aperçu de l'émission
            </h3>
            <span className="text-[10px] text-[#E5A800] dark:text-[#FFBF00] bg-[#FFBF00]/15 dark:bg-[#FFBF00]/10 px-2 py-0.5 rounded font-bold">
              En direct
            </span>
          </div>

          <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl overflow-hidden shadow-xl">
            {/* Bannière ou placeholder */}
            <div className="w-full h-24 bg-[#F3F4F6] dark:bg-[#0B0B0B] relative overflow-hidden">
              {formData.banner ? (
                <img src={formData.banner} alt="Bannière" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-[#F3F4F6] dark:bg-[#121212] flex items-center justify-center">
                  <span className="text-[10px] text-[#9CA3AF] dark:text-[#444444]">Bannière d'en-tête (Optionnelle)</span>
                </div>
              )}
            </div>

            <div className="p-5 space-y-4 -mt-10 relative">
              {/* Pochette avec ombre */}
              <div className="w-20 h-20 rounded-xl bg-[#F8F9FA] dark:bg-[#0B0B0B] border-2 border-white dark:border-[#171717] overflow-hidden shadow-2xl relative">
                {formData.cover ? (
                  <img src={formData.cover} alt="Pochette" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[#E5E7EB] dark:bg-[#222222]">
                    <Radio className="w-6 h-6 text-[#9CA3AF] dark:text-[#555555]" />
                  </div>
                )}
              </div>

              {/* Titre & Slogan */}
              <div>
                <span className="inline-block text-[10px] font-bold text-[#E5A800] dark:text-[#FFBF00] uppercase mb-1">
                  {formatLabels[selectedFormat]}
                </span>
                <h4 className="text-base font-extrabold text-[#0B0B0B] dark:text-white leading-tight">
                  {formData.name || "Titre de l'émission"}
                </h4>
                <p className="text-xs text-[#6B7280] dark:text-[#888888] mt-1 line-clamp-2">
                  {formData.descriptionShort || formData.description || "Description de l'émission qui s'affichera sur Bamako Podcast..."}
                </p>
              </div>

              {/* Badges d'information */}
              <div className="pt-3 border-t border-[#E5E7EB] dark:border-[#2A2A2A] space-y-2 text-xs">
                <div className="flex items-center justify-between text-[#6B7280] dark:text-[#888888]">
                  <span>Langues</span>
                  <span className="text-[#0B0B0B] dark:text-white font-semibold">
                    {formData.languages.map((c) => c.toUpperCase()).join(" · ")}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#6B7280] dark:text-[#888888]">
                  <span>Pays / Ville</span>
                  <span className="text-[#0B0B0B] dark:text-white font-semibold">{countryDisplayName(countries.find((c: any) => c.id === formData.countryId), formData.countryId)} {formData.city ? `(${formData.city})` : ""}</span>
                </div>
                <div className="flex items-center justify-between text-[#6B7280] dark:text-[#888888]">
                  <span>Responsable</span>
                  <span className="text-[#0B0B0B] dark:text-white font-semibold truncate max-w-[120px]">
                    {formData.ownershipStatus === "UNCLAIMED" ? "Non revendiqué" : "Revendiqué"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#6B7280] dark:text-[#888888]">
                  <span>Statut initial</span>
                  <span className="text-[#E5A800] dark:text-[#FFBF00] font-semibold">Brouillon</span>
                </div>
              </div>
            </div>
          </div>

          <div className="text-[11px] text-[#6B7280] dark:text-[#757575] text-center px-2">
            La création d'une émission ne publie aucun contenu tant qu'aucun épisode n'est validé et publié.
          </div>
        </div>

      </div>
    </div>
  );
}
