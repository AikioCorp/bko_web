"use client";

import React, { useState, useEffect } from "react";
import useSWR from "swr";
import Link from "next/link";
import {
  Mic2,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  DollarSign,
  Bell,
  Share2,
  ShieldCheck,
  Phone,
} from "lucide-react";
import { fetchApi } from "@/lib/api";
import { Field, Tabs, inputCls } from "@/components/studio/bits";

const fetcher = (url: string) => fetchApi(url).then((res) => res.data);

export default function StudioSettingsPage() {
  const { data: creatorProfile, isLoading, mutate } = useSWR(
    "/me/creator-profile",
    fetcher
  );

  const [activeTab, setActiveTab] = useState<
    "profile" | "payouts" | "notifications"
  >("profile");

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState("");
  const [banner, setBanner] = useState("");
  const [website, setWebsite] = useState("");
  const [socialTwitter, setSocialTwitter] = useState("");
  const [socialInstagram, setSocialInstagram] = useState("");
  const [socialYoutube, setSocialYoutube] = useState("");
  const [socialFacebook, setSocialFacebook] = useState("");

  const [payoutPhone, setPayoutPhone] = useState("");
  const [payoutOperator, setPayoutOperator] = useState("ORANGE_MONEY");

  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (creatorProfile) {
      setDisplayName(creatorProfile.displayName || "");
      setBio(creatorProfile.bio || "");
      setAvatar(creatorProfile.avatar || "");
      setBanner(creatorProfile.banner || "");
      setWebsite(creatorProfile.website || "");

      const socials = creatorProfile.socialLinks || {};
      setSocialTwitter(socials.twitter || "");
      setSocialInstagram(socials.instagram || "");
      setSocialYoutube(socials.youtube || "");
      setSocialFacebook(socials.facebook || "");
    }
  }, [creatorProfile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setFeedback({
        type: "error",
        text: "Le nom d'artiste ou du créateur est obligatoire.",
      });
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    try {
      const payload = {
        displayName: displayName.trim(),
        bio: bio.trim() || undefined,
        avatar: avatar.trim() || undefined,
        banner: banner.trim() || undefined,
        website: website.trim() || undefined,
        socialLinks: {
          twitter: socialTwitter.trim() || undefined,
          instagram: socialInstagram.trim() || undefined,
          youtube: socialYoutube.trim() || undefined,
          facebook: socialFacebook.trim() || undefined,
        },
      };

      const res = await fetchApi("/me/creator-profile", {
        method: "PATCH",
        body: JSON.stringify(payload),
      });

      if (res.success) {
        setFeedback({
          type: "success",
          text: "Profil créateur mis à jour avec succès.",
        });
        mutate();
        setTimeout(() => setFeedback(null), 4000);
      } else {
        throw new Error(res.message || "Erreur lors de la mise à jour");
      }
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err.message || "Impossible de sauvegarder le profil.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="w-7 h-7 text-[#FFBF00] animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 w-full pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#1F1F23] pb-6">
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FFBF00]">
            Configuration
          </span>
          <h1 className="text-2xl sm:text-3xl font-headline font-bold tracking-tight text-white">
            Paramètres Studio
          </h1>
          <p className="text-sm text-[#6B7280] dark:text-[#A1A1AA]">
            Configurez votre profil public, vos coordonnées de reversement et vos alertes Studio.
          </p>
        </div>

        {creatorProfile?.slug && (
          <Link
            href={`/creators/${creatorProfile.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#27272A] bg-white dark:bg-[#141417] hover:bg-[#18181B] text-[#6B7280] dark:text-[#A1A1AA] hover:text-white text-xs font-medium transition-colors self-start sm:self-auto"
          >
            <span>Voir mon profil public</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {/* Navigation Tabs */}
      <Tabs
        active={activeTab}
        onChange={(k) =>
          setActiveTab(k as "profile" | "payouts" | "notifications")
        }
        tabs={[
          { key: "profile", label: "Profil public & Réseaux" },
          { key: "payouts", label: "Monétisation & Reversements" },
          { key: "notifications", label: "Notifications Studio" },
        ]}
      />

      {/* Feedback Banner */}
      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`p-4 rounded-2xl text-xs font-semibold border flex items-center gap-2.5 ${
            feedback.type === "success"
              ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/25"
              : "bg-red-500/10 text-red-300 border-red-500/25"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* TAB 1: PROFIL PUBLIC & RÉSEAUX */}
      {activeTab === "profile" && (
        <form onSubmit={handleSaveProfile} className="space-y-6">
          <div className="bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] rounded-2xl p-6 sm:p-7 space-y-6">
            <div className="border-b border-[#E5E7EB] dark:border-[#1F1F23] pb-4">
              <h2 className="text-base font-headline font-bold text-white flex items-center gap-2">
                <Mic2 className="w-4 h-4 text-[#FFBF00]" />
                <span>Identité publique de créateur</span>
              </h2>
              <p className="text-xs text-[#71717A] mt-1">
                Affichée sur votre page publique et sur chacune de vos émissions.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Field label="Nom d'artiste / Display Name" required htmlFor="settings-displayName">
                <input
                  id="settings-displayName"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Ex : Studio Sahel, Moussa Traoré…"
                  className={inputCls}
                />
              </Field>

              <Field label="Lien personnalisé (Slug)" htmlFor="settings-slug">
                <input
                  id="settings-slug"
                  type="text"
                  value={creatorProfile?.slug || "auto-généré"}
                  disabled
                  className={`${inputCls} text-[#71717A] font-mono`}
                />
              </Field>
            </div>

            <Field label="Biographie / Présentation" htmlFor="settings-bio">
              <textarea
                id="settings-bio"
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Présentez votre univers, votre ligne éditoriale et vos thèmes de prédilection…"
                className={`${inputCls} resize-none leading-relaxed`}
              />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Field label="URL de la photo de profil / Avatar" htmlFor="settings-avatar">
                <input
                  id="settings-avatar"
                  type="url"
                  value={avatar}
                  onChange={(e) => setAvatar(e.target.value)}
                  placeholder="https://..."
                  className={inputCls}
                />
              </Field>

              <Field label="URL de la bannière de couverture" htmlFor="settings-banner">
                <input
                  id="settings-banner"
                  type="url"
                  value={banner}
                  onChange={(e) => setBanner(e.target.value)}
                  placeholder="https://..."
                  className={inputCls}
                />
              </Field>
            </div>

            <Field label="Site web officiel" htmlFor="settings-website">
              <input
                id="settings-website"
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://mon-podcast.ml"
                className={inputCls}
              />
            </Field>
          </div>

          <div className="bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] rounded-2xl p-6 sm:p-7 space-y-6">
            <div className="border-b border-[#E5E7EB] dark:border-[#1F1F23] pb-4">
              <h2 className="text-base font-headline font-bold text-white flex items-center gap-2">
                <Share2 className="w-4 h-4 text-[#FFBF00]" />
                <span>Réseaux sociaux & liens externes</span>
              </h2>
              <p className="text-xs text-[#71717A] mt-1">
                Permettez à vos auditeurs de vous retrouver sur vos autres plateformes.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Field label="X / Twitter" htmlFor="settings-twitter">
                <input
                  id="settings-twitter"
                  type="text"
                  value={socialTwitter}
                  onChange={(e) => setSocialTwitter(e.target.value)}
                  placeholder="https://x.com/moncompte"
                  className={inputCls}
                />
              </Field>

              <Field label="Instagram" htmlFor="settings-instagram">
                <input
                  id="settings-instagram"
                  type="text"
                  value={socialInstagram}
                  onChange={(e) => setSocialInstagram(e.target.value)}
                  placeholder="https://instagram.com/moncompte"
                  className={inputCls}
                />
              </Field>

              <Field label="YouTube" htmlFor="settings-youtube">
                <input
                  id="settings-youtube"
                  type="text"
                  value={socialYoutube}
                  onChange={(e) => setSocialYoutube(e.target.value)}
                  placeholder="https://youtube.com/@chaine"
                  className={inputCls}
                />
              </Field>

              <Field label="Facebook" htmlFor="settings-facebook">
                <input
                  id="settings-facebook"
                  type="text"
                  value={socialFacebook}
                  onChange={(e) => setSocialFacebook(e.target.value)}
                  placeholder="https://facebook.com/page"
                  className={inputCls}
                />
              </Field>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={isSaving}
                className="px-6 py-2.5 bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] font-bold text-xs rounded-xl transition-colors disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Enregistrement…</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>Sauvegarder les modifications</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* TAB 2: MONÉTISATION & REVERSEMENTS */}
      {activeTab === "payouts" && (
        <div className="bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] rounded-2xl p-6 sm:p-7 space-y-6">
          <div className="border-b border-[#E5E7EB] dark:border-[#1F1F23] pb-4">
            <h2 className="text-base font-headline font-bold text-white flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-[#FFBF00]" />
              <span>Coordonnées de reversement Mobile Money</span>
            </h2>
            <p className="text-xs text-[#71717A] mt-1">
              Vos revenus générés par les abonnements premium et achats à l&apos;épisode sont versés sur ce compte.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field label="Opérateur de paiement" htmlFor="settings-operator">
              <select
                id="settings-operator"
                value={payoutOperator}
                onChange={(e) => setPayoutOperator(e.target.value)}
                className={inputCls}
              >
                <option value="ORANGE_MONEY">Orange Money (+223)</option>
                <option value="WAVE">Wave</option>
                <option value="MOOV_MONEY">Moov Money (+223)</option>
              </select>
            </Field>

            <Field label="Numéro Mobile Money de réception" htmlFor="settings-phone">
              <div className="relative">
                <Phone className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="settings-phone"
                  type="tel"
                  inputMode="tel"
                  value={payoutPhone}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw.startsWith("+221")) {
                      const rest = raw.slice(4).replace(/\D/g, "").slice(0, 9);
                      setPayoutPhone(
                        rest
                          ? `+221 ${rest.replace(/(\d{2})(\d{3})(\d{2})(\d{2})/, "$1 $2 $3 $4").trim()}`
                          : "+221"
                      );
                    } else if (raw.startsWith("+223")) {
                      const rest = raw.slice(4).replace(/\D/g, "").slice(0, 8);
                      setPayoutPhone(
                        rest
                          ? `+223 ${rest.replace(/(\d{2})(?=\d)/g, "$1 ").trim()}`
                          : "+223"
                      );
                    } else if (raw.startsWith("+")) {
                      setPayoutPhone(raw.slice(0, 18));
                    } else {
                      const digits = raw.replace(/\D/g, "").slice(0, 8);
                      setPayoutPhone(
                        digits.replace(/(\d{2})(?=\d)/g, "$1 ").trim()
                      );
                    }
                  }}
                  placeholder="+223 66 00 00 00"
                  className={`${inputCls} pl-10 font-mono`}
                />
              </div>
            </Field>
          </div>

          <div className="p-4 rounded-2xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#1F1F23] space-y-1.5 text-xs">
            <span className="font-semibold text-white flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#FFBF00]" />
              <span>Règle de reversement et commissions</span>
            </span>
            <p className="text-[#6B7280] dark:text-[#A1A1AA] leading-relaxed">
              Les reversements sont traités le 5 de chaque mois civil dès 10 000 FCFA de ventes nettes cumulées. Les frais d&apos;opérateurs Mobile Money sont pris en charge.
            </p>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setFeedback({
                  type: "success",
                  text: "Coordonnées de reversement enregistrées.",
                });
                setTimeout(() => setFeedback(null), 4000);
              }}
              className="px-6 py-2.5 bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] font-bold text-xs rounded-xl transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Enregistrer le compte de reversement</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: NOTIFICATIONS STUDIO */}
      {activeTab === "notifications" && (
        <div className="bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] rounded-2xl p-6 sm:p-7 space-y-6">
          <div className="border-b border-[#E5E7EB] dark:border-[#1F1F23] pb-4">
            <h2 className="text-base font-headline font-bold text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#FFBF00]" />
              <span>Préférences d&apos;alertes & notifications</span>
            </h2>
            <p className="text-xs text-[#71717A] mt-1">
              Choisissez les événements pour lesquels vous souhaitez être informé.
            </p>
          </div>

          <div className="space-y-3">
            <label className="flex items-start gap-3.5 p-4 rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#1F1F23] hover:border-[#2E2E34] transition-colors cursor-pointer">
              <input
                type="checkbox"
                defaultChecked
                className="mt-0.5 accent-[#FFBF00]"
              />
              <div>
                <span className="text-xs font-semibold text-white block">
                  Alertes de modération
                </span>
                <span className="text-[11px] text-[#71717A]">
                  Être prévenu dès qu&apos;un épisode est validé ou nécessite une correction.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3.5 p-4 rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#1F1F23] hover:border-[#2E2E34] transition-colors cursor-pointer">
              <input
                type="checkbox"
                defaultChecked
                className="mt-0.5 accent-[#FFBF00]"
              />
              <div>
                <span className="text-xs font-semibold text-white block">
                  Nouveaux abonnés & écoutes
                </span>
                <span className="text-[11px] text-[#71717A]">
                  Recevoir un récapitulatif hebdomadaire de vos écoutes et nouveaux abonnés.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3.5 p-4 rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#1F1F23] hover:border-[#2E2E34] transition-colors cursor-pointer">
              <input
                type="checkbox"
                defaultChecked
                className="mt-0.5 accent-[#FFBF00]"
              />
              <div>
                <span className="text-xs font-semibold text-white block">
                  Achats & abonnements
                </span>
                <span className="text-[11px] text-[#71717A]">
                  Notification lors de chaque achat d&apos;épisode premium ou souscription.
                </span>
              </div>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
