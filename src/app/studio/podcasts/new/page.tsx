"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Image as ImageIcon,
  UploadCloud,
  Mic2,
  Video,
  Radio,
  Globe,
  CheckCircle2,
  ChevronLeft,
  Sparkles,
  Loader2,
  AlertCircle,
  X,
} from "lucide-react";
import { getAccessToken } from "@/lib/token";
import { API_BASE_URL, fetchApi } from "@/lib/api";
import { Field, inputCls, uploadImage } from "@/components/studio/bits";

const FORMAT_OPTIONS = [
  {
    value: "AUDIO_AND_VIDEO" as const,
    label: "Audio & Vidéo",
    hint: "Idéal pour un podcast filmé et écoutable partout",
    icon: Radio,
  },
  {
    value: "AUDIO" as const,
    label: "Audio uniquement",
    hint: "Format classique léger et rapide à diffuser",
    icon: Mic2,
  },
  {
    value: "VIDEO" as const,
    label: "Vidéo uniquement",
    hint: "Émissions visuelles, interviews et replays",
    icon: Video,
  },
];

const LANGUAGE_LABELS: Record<string, string> = {
  fr: "Français",
  bm: "Bamanankan",
  ff: "Fulfulde (Peul)",
  en: "English",
};

export default function NewPodcastPage() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [cover, setCover] = useState("");
  const [format, setFormat] = useState<"AUDIO" | "VIDEO" | "AUDIO_AND_VIDEO">(
    "AUDIO_AND_VIDEO"
  );
  const [countryId, setCountryId] = useState("");
  const [countries, setCountries] = useState<Array<{ id: string; name: string }>>([]);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [primaryLanguageCode, setPrimaryLanguageCode] = useState("fr");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  useEffect(() => {
    fetchApi("/countries")
      .then((res) => setCountries(res.data || []))
      .catch(() =>
        setError("Impossible de charger les pays. Rechargez la page.")
      );
  }, []);

  const handleCoverFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploadingCover(true);
    try {
      const publicUrl = await uploadImage(file, "covers");
      setCover(publicUrl);
    } catch (err: any) {
      setError(
        err.message || "Impossible de téléverser l'image de couverture."
      );
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || uploadingCover) return;
    if (!countryId) {
      setError("Choisissez le pays de votre émission.");
      return;
    }
    setError("");
    setLoading(true);

    const token = getAccessToken();
    if (!token) {
      router.push("/login");
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/creator/podcasts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          cover: cover.trim(),
          format,
          status: "DRAFT",
          countryId,
          primaryLanguageCode,
        }),
      });
      const json = await res.json();

      if (json.success) {
        router.push(`/studio/podcasts/${json.data.id}`);
      } else {
        setError(json.error?.message || "Erreur lors de la création");
      }
    } catch {
      setError("Erreur de communication avec le serveur.");
    } finally {
      setLoading(false);
    }
  };

  const selectedCountry = countries.find((c) => c.id === countryId);
  const selectedFormatMeta = FORMAT_OPTIONS.find((f) => f.value === format);
  const completionChecks = [
    { label: "Titre de l'émission", done: name.trim().length >= 2 },
    { label: "Description claire", done: description.trim().length >= 20 },
    { label: "Pays sélectionné", done: Boolean(countryId) },
    { label: "Pochette carrée", done: Boolean(cover.trim()) },
  ];

  return (
    <div className="w-full space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#1F1F23] pb-5">
        <div className="space-y-1.5">
          <Link
            href="/studio/podcasts"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA] hover:text-white transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Retour à mes émissions</span>
          </Link>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-headline font-bold tracking-tight text-white">
              Nouvelle émission
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-[#18181B] border border-[#27272A] text-[10px] font-semibold text-[#FFBF00] uppercase tracking-wider">
              Brouillon
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#A1A1AA] max-w-2xl">
            Configurez l&apos;identité de votre émission. Vous pourrez ajouter vos épisodes et la publier dès qu&apos;elle sera prête.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl bg-red-500/10 border border-red-500/25 px-4 py-3 text-xs font-medium text-red-300"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError("")}
            className="text-red-400 hover:text-red-200 p-1"
            aria-label="Fermer l'alerte"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 2-Column Guided Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Column */}
        <form onSubmit={handleSubmit} className="lg:col-span-8 space-y-5">
          {/* Card 1: Identité */}
          <section className="rounded-2xl bg-[#111113] border border-[#1F1F23] p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5 border-b border-[#1C1C20] pb-4">
              <div className="w-8 h-8 rounded-xl bg-[#18181B] border border-[#27272A] flex items-center justify-center text-[#FFBF00]">
                <Mic2 className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">
                  Identité de l&apos;émission
                </h2>
                <p className="text-[11px] text-[#71717A]">
                  Le nom et le résumé qui donnent envie d&apos;écouter.
                </p>
              </div>
            </div>

            <Field
              label="Nom du podcast"
              required
              htmlFor="podcast-name"
              hint={`${name.length}/120 caractères — Court, mémorable et facile à rechercher.`}
            >
              <input
                id="podcast-name"
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex : Voix de Bamako, Paroles d'Entrepreneurs..."
                className={inputCls}
              />
            </Field>

            <Field
              label="Description"
              required
              htmlFor="podcast-description"
              hint={`${description.length} caractères — Expliquez les sujets, le ton et la fréquence des épisodes.`}
            >
              <textarea
                id="podcast-description"
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Présentez les thèmes abordés, vos invités et ce que vos auditeurs découvriront à chaque épisode..."
                className={`${inputCls} resize-y min-h-[110px]`}
              />
            </Field>
          </section>

          {/* Card 2: Format & Diffusion */}
          <section className="rounded-2xl bg-[#111113] border border-[#1F1F23] p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5 border-b border-[#1C1C20] pb-4">
              <div className="w-8 h-8 rounded-xl bg-[#18181B] border border-[#27272A] flex items-center justify-center text-[#FFBF00]">
                <Globe className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">
                  Format & langue de diffusion
                </h2>
                <p className="text-[11px] text-[#71717A]">
                  Aide la plateforme à recommander votre émission au bon public.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#D4D4D8]">
                Format de l&apos;émission
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {FORMAT_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = format === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setFormat(opt.value)}
                      className={`text-left p-3.5 rounded-xl border transition-all ${
                        active
                          ? "bg-[#18181B] border-[#FFBF00]/50 ring-1 ring-inset ring-[#FFBF00]/20"
                          : "bg-[#09090B] border-[#27272A] hover:border-[#3F3F46]"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <Icon
                          className={`w-4 h-4 ${
                            active ? "text-[#FFBF00]" : "text-[#71717A]"
                          }`}
                        />
                        {active && (
                          <span className="w-2 h-2 rounded-full bg-[#FFBF00]" />
                        )}
                      </div>
                      <p className="text-xs font-bold text-white">{opt.label}</p>
                      <p className="text-[11px] text-[#71717A] mt-0.5 leading-snug">
                        {opt.hint}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Pays de l'émission" required htmlFor="podcast-country">
                <select
                  id="podcast-country"
                  value={countryId}
                  required
                  onChange={(e) => setCountryId(e.target.value)}
                  className={inputCls}
                >
                  <option value="">Choisir un pays</option>
                  {countries.map((country) => (
                    <option key={country.id} value={country.id}>
                      {country.name}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Langue principale" htmlFor="podcast-lang">
                <select
                  id="podcast-lang"
                  value={primaryLanguageCode}
                  onChange={(e) => setPrimaryLanguageCode(e.target.value)}
                  className={inputCls}
                >
                  <option value="fr">Français</option>
                  <option value="bm">Bamanankan (Bambara)</option>
                  <option value="ff">Fulfulde (Peul)</option>
                  <option value="en">English</option>
                </select>
              </Field>
            </div>
          </section>

          {/* Card 3: Pochette */}
          <section className="rounded-2xl bg-[#111113] border border-[#1F1F23] p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-[#1C1C20] pb-4">
              <div className="w-8 h-8 rounded-xl bg-[#18181B] border border-[#27272A] flex items-center justify-center text-[#FFBF00]">
                <ImageIcon className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">
                  Pochette de l&apos;émission
                </h2>
                <p className="text-[11px] text-[#71717A]">
                  Format carré conseillé (1400 × 1400 px, JPG ou PNG, 10 Mo max).
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={cover}
                  onChange={(e) => setCover(e.target.value)}
                  placeholder="Coller un lien d'image https://..."
                  className={`${inputCls} pl-10`}
                />
                <ImageIcon className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2" />
              </div>
              <label className="px-4 py-2.5 rounded-xl bg-[#18181B] hover:bg-[#222227] border border-[#27272A] hover:border-[#FFBF00]/40 text-white text-xs font-semibold cursor-pointer flex items-center justify-center gap-2 shrink-0 transition-colors">
                {uploadingCover ? (
                  <Loader2 className="w-4 h-4 text-[#FFBF00] animate-spin" />
                ) : (
                  <UploadCloud className="w-4 h-4 text-[#FFBF00]" />
                )}
                <span>
                  {uploadingCover ? "Téléversement…" : "Importer une image"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleCoverFile}
                  disabled={uploadingCover}
                  className="hidden"
                />
              </label>
            </div>
          </section>

          {/* Submit Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
            <Link
              href="/studio/podcasts"
              className="px-4 py-2.5 rounded-xl border border-[#27272A] bg-[#141417] hover:bg-[#18181B] text-[#A1A1AA] hover:text-white text-xs font-semibold text-center transition-colors"
            >
              Annuler
            </Link>
            <button
              type="submit"
              disabled={loading || uploadingCover}
              className="px-6 py-3 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Création en cours…</span>
                </>
              ) : (
                <>
                  <span>Enregistrer le podcast</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>

        {/* Sticky Live Preview Column */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
          <div className="rounded-2xl bg-[#111113] border border-[#1F1F23] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#A1A1AA] uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FFBF00]" />
                Aperçu catalogue
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#18181B] text-[#A1A1AA] border border-[#27272A]">
                En direct
              </span>
            </div>

            {/* Podcast Preview Card */}
            <div className="rounded-2xl bg-[#09090B] border border-[#222227] p-4 space-y-3.5">
              <div className="aspect-square w-full rounded-xl bg-[#18181B] border border-[#27272A] overflow-hidden flex items-center justify-center relative">
                {cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={cover}
                    alt={name || "Aperçu pochette"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-center p-4">
                    <div className="w-12 h-12 rounded-2xl bg-[#FFBF00]/10 border border-[#FFBF00]/25 flex items-center justify-center">
                      <Mic2 className="w-6 h-6 text-[#FFBF00]" />
                    </div>
                    <span className="text-[11px] text-[#71717A]">
                      Votre pochette apparaîtra ici
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-md bg-[#FFBF00]/10 border border-[#FFBF00]/25 text-[10px] font-semibold text-[#FFBF00]">
                    {selectedFormatMeta?.label || "Audio & Vidéo"}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#18181B] border border-[#27272A] text-[10px] font-medium text-[#A1A1AA]">
                    {LANGUAGE_LABELS[primaryLanguageCode] || primaryLanguageCode}
                  </span>
                  {selectedCountry && (
                    <span className="px-2 py-0.5 rounded-md bg-[#18181B] border border-[#27272A] text-[10px] font-medium text-[#A1A1AA]">
                      {selectedCountry.name}
                    </span>
                  )}
                </div>
                <h3 className="text-base font-bold text-white leading-snug line-clamp-2">
                  {name.trim() || "Nom de votre émission"}
                </h3>
                <p className="text-xs text-[#71717A] leading-relaxed line-clamp-3">
                  {description.trim() ||
                    "Votre résumé apparaîtra ici pour présenter l'univers de votre podcast aux auditeurs."}
                </p>
              </div>
            </div>

            {/* Readiness Checklist */}
            <div className="pt-2 border-t border-[#1C1C20] space-y-2">
              <p className="text-[11px] font-semibold text-[#A1A1AA]">
                Progression de la fiche
              </p>
              <ul className="space-y-1.5">
                {completionChecks.map((item) => (
                  <li
                    key={item.label}
                    className="flex items-center gap-2 text-xs"
                  >
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        item.done ? "text-[#FFBF00]" : "text-[#3F3F46]"
                      }`}
                    />
                    <span
                      className={
                        item.done ? "text-[#E4E4E7]" : "text-[#71717A]"
                      }
                    >
                      {item.label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
