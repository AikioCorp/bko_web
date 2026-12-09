"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import useSWR from "swr";
import { fetchApi } from "@/lib/api";
import {
  Check,
  Video,
  Edit3,
  Headphones,
  Sparkles,
  Phone,
  Clock,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Users2,
  Crown,
  Trees,
  Compass,
  Calendar,
  Rocket,
  Briefcase,
  SlidersHorizontal,
  CalendarClock,
  CreditCard,
  AlertTriangle,
  ShoppingBag,
  Trash2,
  MapPin,
  ChevronDown,
} from "lucide-react";
import { StudioBookingModal, StudioNeedType } from "@/components/modals/StudioBookingModal";
import { MyStudioBookingsPanel } from "@/components/studio/MyStudioBookingsPanel";
import { StudioBookingFaq } from "@/components/studio/StudioBookingFaq";
import { useAuthStore } from "@/store/authStore";
import {
  FALLBACK_PACK_OFFERS,
  FALLBACK_STUDIO_SPACES,
  StudioBookingItem,
  StudioOfferItem,
  StudioSpaceInfo,
  findStudioSpace,
  getPackMetadata,
} from "@/lib/studioBooking";
import {
  STUDIO_DRAFT_UPDATED_EVENT,
  StudioBookingDraft,
  clearAllStudioDraft,
  loadMergedStudioDraft,
} from "@/lib/studioDraft";

const FALLBACK_OFFERS = [
  {
    id: "fallback-brut",
    type: "PACKAGE",
    name: "Enregistrement Brut",
    price: "20 000",
    unit: "FCFA / h",
    description:
      "Captation haute fidélité avec ingénieur du son dédié. Récupérez vos fichiers audio WAV et vidéo MP4 bruts pour réaliser votre propre montage.",
    features: [
      "Studio Principal : 20 000 FCFA / h",
      "Salle de Conférence : 25 000 FCFA / h",
      "Salle VIP : 25 000 FCFA / h",
      "Extérieur (Hors studio) : 60 000 FCFA / h",
      "Fichiers audio WAV & vidéo MP4 remis immédiatement après la session",
      "Ingénieur du son dédié pour la prise de voix et le monitoring",
      "Micros Shure SM7B broadcast & cabine traitée acoustiquement",
      "Facturation stricte par heure (dépassement > 15 min = +1h)",
    ],
    isPopular: false,
    iconName: "raw",
    isActive: true,
    order: 1,
  },
  {
    id: "fallback-express",
    type: "PACKAGE",
    name: "Formule Express — Prêt à diffuser",
    price: "35 000",
    unit: "FCFA / h",
    description:
      "Réalisation multi-caméras live, habillage standard et mixage temps réel. Repartez avec une vidéo prête à diffuser dès la fin de votre session (option teaser +10 000 FCFA / h).",
    features: [
      "Studio Principal : 35 000 FCFA / h | Avec teaser 45 000 FCFA / h",
      "Salle de Conférence : 40 000 FCFA / h | Avec teaser 50 000 FCFA / h",
      "Salle VIP : 50 000 FCFA / h | Avec teaser 60 000 FCFA / h",
      "Extérieur (Hors studio) : 75 000 FCFA / h | Avec teaser 85 000 FCFA / h",
      "Réalisation multi-caméras en direct (commutation live des plans)",
      "Habillage standard inclus et mixage audio en temps réel",
      "Vidéo finalisée prête à diffuser dès la fin de votre session",
      "Option Teaser (+10 000 FCFA / h) disponible sur tous les espaces",
      "Facturation stricte par heure (dépassement > 15 min = +1h)",
    ],
    isPopular: true,
    iconName: "express",
    isActive: true,
    order: 2,
  },
  {
    id: "fallback-option-branding",
    type: "SERVICE",
    name: "Générique & Habillage animé personnalisé",
    price: "35 000",
    unit: "FCFA (forfait unique)",
    description:
      "Création sur mesure de votre identité visuelle et sonore : générique animé et habillage graphique personnalisé pour votre émission.",
    features: [
      "Générique d'introduction et de conclusion animé sur mesure",
      "Habillage personnalisé (logos, synthés, titres et transitions)",
      "Forfait unique réutilisable sur tous vos épisodes",
    ],
    isPopular: false,
    iconName: "sparkles",
    isActive: true,
    order: 3,
  },
  {
    id: "fallback-option-reel",
    type: "SERVICE",
    name: "Extrait / Reel supplémentaire",
    price: "5 000",
    unit: "FCFA / unité",
    description:
      "Extrait vertical percutant avec sous-titres dynamiques, prêt à être publié sur TikTok, Instagram Reels et YouTube Shorts.",
    features: [
      "Format vertical 9:16 (Reels, TikTok, Shorts)",
      "Sous-titres dynamiques synchronisés",
      "Tarif à l'unité sans minimum de commande",
    ],
    isPopular: false,
    iconName: "video",
    isActive: true,
    order: 4,
  },
];

function getSpaceIcon(spaceName: string) {
  const lower = spaceName.toLowerCase();
  if (lower.includes("vip")) return <Crown className="w-4 h-4 text-[#FFBF00]" />;
  if (lower.includes("conférence") || lower.includes("conference")) {
    return <Users2 className="w-4 h-4 text-[#FFBF00]" />;
  }
  if (lower.includes("extérieur") || lower.includes("exterieur")) {
    return <Trees className="w-4 h-4 text-[#FFBF00]" />;
  }
  return <Building2 className="w-4 h-4 text-[#FFBF00]" />;
}

function getServiceIcon(iconName?: string) {
  switch (iconName) {
    case "edit":
      return <Edit3 className="w-4 h-4 text-[#FFBF00]" />;
    case "video":
      return <Video className="w-4 h-4 text-[#FFBF00]" />;
    case "coach":
      return <Headphones className="w-4 h-4 text-[#FFBF00]" />;
    default:
      return <Sparkles className="w-4 h-4 text-[#FFBF00]" />;
  }
}

function getPackIcon(iconName?: string | null, name?: string) {
  const key = (iconName || "").toLowerCase();
  const n = (name || "").toLowerCase();
  if (key === "rocket" || n.includes("lancement")) {
    return <Rocket className="w-4 h-4 text-[#FFBF00]" />;
  }
  if (key === "crown" || n.includes("créateur") || n.includes("createur")) {
    return <Crown className="w-4 h-4 text-[#FFBF00]" />;
  }
  if (key === "briefcase" || n.includes("business") || n.includes("marque")) {
    return <Briefcase className="w-4 h-4 text-[#FFBF00]" />;
  }
  return <SlidersHorizontal className="w-4 h-4 text-[#FFBF00]" />;
}

interface OfferDetailsAccordionProps {
  id: string;
  isOpen: boolean;
  onToggle: () => void;
  closedLabel?: string;
  openLabel?: string;
  children: React.ReactNode;
}

function OfferDetailsAccordion({
  id,
  isOpen,
  onToggle,
  closedLabel = "Voir les détails",
  openLabel = "Masquer les détails",
  children,
}: OfferDetailsAccordionProps) {
  const panelId = `accordion-panel-${id}`;
  return (
    <div className="border-t border-[#E5E7EB] dark:border-[#1F1F23] pt-3">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={panelId}
        className="w-full flex items-center justify-between gap-2 py-1.5 text-xs font-medium text-[#6B7280] dark:text-[#A1A1AA] hover:text-white transition-colors cursor-pointer group"
      >
        <span>{isOpen ? openLabel : closedLabel}</span>
        <ChevronDown
          className={`w-4 h-4 text-[#71717A] group-hover:text-[#FFBF00] transition-transform duration-200 ${
            isOpen ? "rotate-180 text-[#FFBF00]" : ""
          }`}
        />
      </button>

      <div
        id={panelId}
        role="region"
        aria-hidden={!isOpen}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
          isOpen
            ? "grid-rows-[1fr] opacity-100 visible"
            : "grid-rows-[0fr] opacity-0 invisible"
        }`}
      >
        <div className="overflow-hidden">
          <div className="pt-4 space-y-4">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function StudioBookingPageView() {
  const { isAuthenticated } = useAuthStore();
  const fetcher = (url: string) => fetchApi(url).then((res) => res.data);
  const { data: apiOffers } = useSWR("/studio-offers", fetcher);
  const { data: apiSpaces } = useSWR<StudioSpaceInfo[]>("/studio/spaces", fetcher);
  const { data: myBookings, mutate: mutateMyBookings } = useSWR<StudioBookingItem[]>(
    isAuthenticated ? "/studio/bookings/me" : null,
    fetcher
  );

  const studioSpaces = useMemo<StudioSpaceInfo[]>(() => {
    if (Array.isArray(apiSpaces) && apiSpaces.length > 0) {
      return apiSpaces;
    }
    return FALLBACK_STUDIO_SPACES;
  }, [apiSpaces]);

  const offers = useMemo(() => {
    if (apiOffers && Array.isArray(apiOffers) && apiOffers.length > 0) {
      return apiOffers;
    }
    return FALLBACK_OFFERS;
  }, [apiOffers]);

  const packages = useMemo(() => {
    const apiPackages = offers.filter((o: any) => o.type === "PACKAGE");
    return apiPackages.length > 0
      ? apiPackages
      : FALLBACK_OFFERS.filter((o) => o.type === "PACKAGE");
  }, [offers]);

  const packs = useMemo<StudioOfferItem[]>(() => {
    const apiPacks = offers
      .filter((o: any) => o.type === "PACK")
      .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));
    return apiPacks.length > 0 ? apiPacks : FALLBACK_PACK_OFFERS;
  }, [offers]);

  const services = useMemo(() => {
    const apiServices = offers.filter((o: any) => o.type === "SERVICE");
    return apiServices.length > 0
      ? apiServices
      : FALLBACK_OFFERS.filter((o) => o.type === "SERVICE");
  }, [offers]);

  const [selectedService, setSelectedService] = useState<string>(
    "Enregistrement Brut - Studio Principal (20 000 FCFA / h)"
  );
  const [selectedPack, setSelectedPack] = useState<StudioOfferItem | null>(null);
  const [selectedNeedType, setSelectedNeedType] = useState<StudioNeedType | undefined>(
    undefined
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [resumeDraftMode, setResumeDraftMode] = useState(false);
  const [savedDraft, setSavedDraft] = useState<StudioBookingDraft | null>(null);
  const [expandedDetails, setExpandedDetails] = useState<Record<string, boolean>>({});
  const [showPackConditions, setShowPackConditions] = useState(false);

  const toggleDetails = (key: string) => {
    setExpandedDetails((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    let active = true;
    loadMergedStudioDraft(isAuthenticated).then((draft) => {
      if (active) setSavedDraft(draft);
    });

    const onDraftUpdated = (e: Event) => {
      const custom = e as CustomEvent<StudioBookingDraft | null>;
      setSavedDraft(custom.detail ?? null);
    };
    window.addEventListener(STUDIO_DRAFT_UPDATED_EVENT, onDraftUpdated);
    return () => {
      active = false;
      window.removeEventListener(STUDIO_DRAFT_UPDATED_EVENT, onDraftUpdated);
    };
  }, [isAuthenticated]);

  const openBooking = (serviceName: string, needType?: StudioNeedType) => {
    setResumeDraftMode(false);
    setSelectedPack(null);
    setSelectedService(serviceName);
    setSelectedNeedType(needType);
    setIsModalOpen(true);
  };

  const openPackBooking = (pack: StudioOfferItem) => {
    setResumeDraftMode(false);
    setSelectedPack(pack);
    setSelectedService(pack.name);
    setSelectedNeedType(undefined);
    setIsModalOpen(true);
  };

  const openStudioVisit = () => {
    setResumeDraftMode(false);
    setSelectedPack(null);
    setSelectedService("Visite du studio (Gratuit)");
    setSelectedNeedType("STUDIO_VISIT");
    setIsModalOpen(true);
  };

  const openSavedDraft = () => {
    setResumeDraftMode(true);
    setSelectedPack(null);
    setSelectedNeedType(undefined);
    setIsModalOpen(true);
  };

  const handleClearSavedDraft = async () => {
    await clearAllStudioDraft(isAuthenticated);
    setSavedDraft(null);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#09090B] text-[#F4F4F5] selection:bg-[#FFBF00] selection:text-[#09090B]">
      {/* BANDEAU PANIER / BROUILLON SAUVEGARDÉ */}
      {savedDraft && !isModalOpen && (
        <div className="sticky top-[57px] z-30 border-b border-[#FFBF00]/30 bg-[#111113]/95 backdrop-blur-md">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-10 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <span className="w-8 h-8 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] border border-[#FFBF00]/35 text-[#FFBF00] flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs sm:text-sm font-semibold text-white leading-tight">
                    Réservation en cours sauvegardée
                  </p>
                  <span className="px-2 py-0.5 rounded-md bg-[#F3F4F6] dark:bg-[#18181B] border border-[#FFBF00]/30 text-[#FFBF00] text-[11px] font-mono font-semibold tabular-nums">
                    {savedDraft.formattedTotal}
                  </span>
                </div>
                <p className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA] truncate mt-0.5">
                  {savedDraft.summaryTitle}
                  {savedDraft.summaryItems.length > 1
                    ? ` · ${savedDraft.summaryItems.length} éléments`
                    : ""}
                  {` · Étape ${savedDraft.currentStep}/3`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={openSavedDraft}
                className="px-4 py-2 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] text-xs font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>Reprendre</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleClearSavedDraft}
                className="px-3 py-2 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-red-950/40 border border-[#27272A] hover:border-red-500/40 text-[#6B7280] dark:text-[#A1A1AA] hover:text-red-300 text-xs font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                title="Vider le panier en cours"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Vider</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HERO ÉDITORIAL ASYMÉTRIQUE (STYLE STUDIO PRO / CAL.COM) */}
      <section className="border-b border-[#E5E7EB] dark:border-[#1F1F23] px-4 sm:px-6 md:px-10 pt-14 pb-16 sm:pt-20 sm:pb-20">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-end">
          {/* Colonne principale */}
          <div className="lg:col-span-7 space-y-7">
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6B7280] dark:text-[#A1A1AA]">
              <span className="inline-flex items-center gap-2 text-[#FFBF00]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FFBF00]" />
                Réservation Studio
              </span>
              <span className="text-[#3F3F46]">/</span>
              <span>Faladié Sema · Bamako</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-headline font-bold tracking-tight text-white leading-[1.06]">
              Réservez votre plateau.
              <br />
              <span className="text-[#FFBF00]">Enregistrez sans friction.</span>
            </h1>

            <p className="text-sm sm:text-base text-[#6B7280] dark:text-[#A1A1AA] leading-relaxed max-w-xl">
              Cabine acoustique, micros broadcast Shure SM7B, caméras 4K et ingénieur du son dédié. Choisissez votre formule à l&apos;heure, un pack mensuel ou une visite gratuite du studio.
            </p>

            {/* Actions primaires & secondaires */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() =>
                  openBooking(
                    "Formule Express — Prêt à diffuser - Studio Principal (35 000 FCFA / h)"
                  )
                }
                className="px-6 py-3.5 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] font-bold text-xs sm:text-sm transition-colors cursor-pointer inline-flex items-center gap-2"
              >
                <Calendar className="w-4 h-4" />
                <span>Réserver un créneau</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={openStudioVisit}
                className="px-5 py-3.5 rounded-xl bg-white dark:bg-[#111113] hover:bg-[#18181B] border border-[#27272A] hover:border-[#FFBF00]/45 text-white font-semibold text-xs sm:text-sm transition-colors cursor-pointer inline-flex items-center gap-2"
              >
                <Compass className="w-4 h-4 text-[#FFBF00]" />
                <span>Visite gratuite (15–30 min)</span>
              </button>

              <a
                href="https://wa.me/22390759090?text=Bonjour%20Bamako%20Podcast,%20je%20souhaite%20r%C3%A9server%20un%20cr%C3%A9neau%20au%20studio"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-3.5 rounded-xl text-[#6B7280] dark:text-[#A1A1AA] hover:text-white font-medium text-xs sm:text-sm transition-colors inline-flex items-center gap-1.5"
              >
                <Phone className="w-4 h-4 text-[#FFBF00]" />
                <span>+223 90 75 90 90</span>
              </a>
            </div>
          </div>

          {/* Colonne droite : Fiche de régie tactile */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] divide-y divide-[#1F1F23] overflow-hidden">
              <div className="px-5 py-3.5 flex items-center justify-between bg-white dark:bg-[#141417]">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6B7280] dark:text-[#A1A1AA]">
                  Fiche studio en direct
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Lun–Ven · 09h–18h
                </span>
              </div>

              <div className="p-5 grid grid-cols-2 gap-4 text-xs">
                <div className="space-y-1">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#71717A] block">
                    À partir de
                  </span>
                  <span className="text-lg font-headline font-bold text-white font-mono tabular-nums">
                    20 000 <span className="text-xs font-normal text-[#6B7280] dark:text-[#A1A1AA]">FCFA/h</span>
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#71717A] block">
                    Délai minimum
                  </span>
                  <span className="text-sm font-semibold text-white block">
                    7h d&apos;avance
                  </span>
                  <span className="text-[11px] text-[#71717A] block">
                    Pas de résa le jour même
                  </span>
                </div>
              </div>

              <div className="px-5 py-4 space-y-2.5 text-xs text-[#374151] dark:text-[#D4D4D8]">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-3.5 h-3.5 text-[#FFBF00] shrink-0 mt-0.5" />
                  <span>Faladié Sema, Rue 826, Porte 272, Bamako, Mali</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Check className="w-3.5 h-3.5 text-[#FFBF00] shrink-0 mt-0.5" />
                  <span>Shure SM7B, caméras 4K Sony &amp; ingénieur du son inclus</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CalendarClock className="w-3.5 h-3.5 text-[#FFBF00] shrink-0 mt-0.5" />
                  <span>Modif gratuite 72h ouvrées · Fin des sessions max 18h</span>
                </div>
              </div>

              <div className="px-5 py-3 bg-[#0E0E11] flex items-center justify-between text-[11px] text-[#71717A]">
                <span>Navigation rapide</span>
                <div className="flex items-center gap-3 font-medium">
                  <a href="#formules" className="hover:text-white transition-colors">
                    Formules
                  </a>
                  <a href="#packs" className="hover:text-white transition-colors">
                    Packs
                  </a>
                  <a href="#options" className="hover:text-white transition-colors">
                    Options
                  </a>
                  <a href="#faq" className="hover:text-white transition-colors">
                    FAQ
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 01 : FORMULES À L'HEURE & ESPACES */}
      <section
        id="formules"
        className="px-4 sm:px-6 md:px-10 py-16 sm:py-20 border-b border-[#E5E7EB] dark:border-[#1F1F23] bg-[#0C0C0E]"
      >
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-[#FFBF00]">
                01 / Sessions à l&apos;heure
              </span>
              <h2 className="text-2xl sm:text-3xl font-headline font-bold text-white tracking-tight">
                Choisissez votre formule
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#A1A1AA] max-w-md">
              Réservez directement ou dépliez une formule pour consulter les tarifs par salle et le matériel inclus.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
            {packages.map((pkg: any) => {
              const spaceRates: Array<{ label: string; price: string }> = [];
              const inclusions: string[] = [];

              if (Array.isArray(pkg.features)) {
                pkg.features.forEach((feat: string) => {
                  if (feat.includes(" : ") && /^(Studio|Salle|Ext[ée]rieur)/i.test(feat.trim())) {
                    const [label, ...rest] = feat.split(" : ");
                    spaceRates.push({ label: label.trim(), price: rest.join(" : ").trim() });
                  } else {
                    inclusions.push(feat);
                  }
                });
              }

              const detailKey = `pkg-${pkg.id}`;
              const isOpen = Boolean(expandedDetails[detailKey]);

              return (
                <div
                  key={pkg.id}
                  className={`rounded-2xl p-6 flex flex-col gap-5 transition-colors ${
                    pkg.isPopular
                      ? "bg-[#111113] border border-[#FFBF00]/45"
                      : "bg-[#111113] border border-[#1F1F23] hover:border-[#2E2E34]"
                  }`}
                >
                  {/* Résumé compact : badge, nom, prix bien visible, accroche 1 ligne */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-semibold uppercase tracking-[0.14em] px-2.5 py-1 rounded-md border ${
                          pkg.isPopular
                            ? "bg-[#FFBF00]/10 border-[#FFBF00]/30 text-[#FFBF00]"
                            : "bg-[#18181B] border-[#27272A] text-[#A1A1AA]"
                        }`}
                      >
                        {pkg.isPopular ? "Recommandé" : "Fichiers bruts"}
                      </span>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-[11px] text-[#71717A]">Dès</span>
                        <span className="text-xl sm:text-2xl font-headline font-bold text-[#FFBF00] font-mono tabular-nums">
                          {pkg.price}
                        </span>
                        <span className="text-xs font-medium text-[#6B7280] dark:text-[#A1A1AA]">
                          {pkg.unit}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-lg sm:text-xl font-headline font-bold text-white leading-snug">
                        {pkg.name}
                      </h3>
                      <p className="text-xs sm:text-[13px] text-[#6B7280] dark:text-[#A1A1AA] truncate">
                        {pkg.description}
                      </p>
                    </div>
                  </div>

                  {/* Bouton Réserver */}
                  <button
                    type="button"
                    onClick={() =>
                      openBooking(`Formule ${pkg.name} (${pkg.price} ${pkg.unit})`)
                    }
                    className={`w-full py-3 rounded-xl font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-2 ${
                      pkg.isPopular
                        ? "bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B]"
                        : "bg-[#18181B] hover:bg-[#222227] border border-[#27272A] text-white"
                    }`}
                  >
                    <span>Réserver</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  {/* Accordéon détails (fermé par défaut) */}
                  <OfferDetailsAccordion
                    id={detailKey}
                    isOpen={isOpen}
                    onToggle={() => toggleDetails(detailKey)}
                  >
                    <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] leading-relaxed">
                      {pkg.description}
                    </p>

                    {spaceRates.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#71717A] block">
                          Tarifs par espace
                        </span>
                        <div className="divide-y divide-[#1F1F23] rounded-xl border border-[#E5E7EB] dark:border-[#1F1F23] bg-[#F8F9FA] dark:bg-[#09090B] overflow-hidden">
                          {spaceRates.map((space, sIdx) => {
                            const [basePrice, rawTeaserPrice] = space.price
                              .split(/\s*\|\s*/)
                              .map((part) => part.trim());
                            const formattedTeaser = rawTeaserPrice
                              ? rawTeaserPrice.includes(":")
                                ? rawTeaserPrice
                                : rawTeaserPrice.replace(/^Avec teaser\s+/i, "Avec teaser : ")
                              : "";
                            const spaceInfo = findStudioSpace(studioSpaces, space.label);
                            const isComingSoon = spaceInfo
                              ? !spaceInfo.bookable || spaceInfo.status === "COMING_SOON"
                              : space.label.toLowerCase().includes("vip");

                            if (isComingSoon) {
                              return (
                                <div
                                  key={sIdx}
                                  aria-disabled="true"
                                  title={
                                    spaceInfo?.unavailableReason ||
                                    "En cours d'aménagement — non réservable"
                                  }
                                  className="px-4 py-3 flex items-center justify-between gap-3 opacity-50 cursor-not-allowed select-none"
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    <span className="w-8 h-8 rounded-lg bg-white dark:bg-[#141417] border border-[#E5E7EB] dark:border-[#1F1F23] flex items-center justify-center shrink-0 grayscale">
                                      {getSpaceIcon(space.label)}
                                    </span>
                                    <div className="min-w-0">
                                      <p className="text-xs font-semibold text-[#6B7280] dark:text-[#A1A1AA] truncate">
                                        {space.label}
                                      </p>
                                      <p className="text-[11px] text-[#71717A]">
                                        {spaceInfo?.statusLabel || "En cours d'aménagement"}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="text-right shrink-0">
                                    <span className="text-xs font-mono text-[#71717A] line-through block tabular-nums">
                                      {basePrice}
                                    </span>
                                    <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-400">
                                      Bientôt
                                    </span>
                                  </div>
                                </div>
                              );
                            }

                            return (
                              <button
                                key={sIdx}
                                type="button"
                                onClick={() =>
                                  openBooking(`${pkg.name} - ${space.label} (${basePrice})`)
                                }
                                className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#141417] transition-colors text-left cursor-pointer group"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <span className="w-8 h-8 rounded-lg bg-white dark:bg-[#141417] group-hover:bg-[#FFBF00]/15 border border-[#E5E7EB] dark:border-[#1F1F23] group-hover:border-[#FFBF00]/30 flex items-center justify-center shrink-0 transition-colors">
                                    {getSpaceIcon(space.label)}
                                  </span>
                                  <div className="min-w-0">
                                    <p className="text-xs font-semibold text-white group-hover:text-[#FFBF00] transition-colors truncate">
                                      {space.label}
                                    </p>
                                    {formattedTeaser ? (
                                      <p className="text-[11px] text-[#71717A] truncate">
                                        {formattedTeaser}
                                      </p>
                                    ) : (
                                      <p className="text-[11px] text-[#71717A]">
                                        Disponible sur créneau
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="text-xs sm:text-sm font-mono font-bold text-white group-hover:text-[#FFBF00] transition-colors tabular-nums">
                                    {basePrice}
                                  </span>
                                  <ArrowRight className="w-3.5 h-3.5 text-[#52525B] group-hover:text-[#FFBF00] group-hover:translate-x-0.5 transition-all" />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {inclusions.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#71717A] block">
                          Inclus dans la session
                        </span>
                        <ul className="space-y-2 text-xs text-[#374151] dark:text-[#D4D4D8]">
                          {inclusions.map((inc, iIdx) => (
                            <li key={iIdx} className="flex items-start gap-2.5 leading-relaxed">
                              <Check className="w-3.5 h-3.5 text-[#FFBF00] shrink-0 mt-0.5" />
                              <span>{inc}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </OfferDetailsAccordion>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] px-4 py-3 text-xs text-[#6B7280] dark:text-[#A1A1AA]">
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-[#FFBF00] shrink-0" />
              <span>
                <strong className="text-white font-semibold">Facturation horaire stricte :</strong>{" "}
                tolérance 15 min, tout dépassement supérieur à 15 min entraîne +1h.
              </span>
            </div>
            <span className="text-[11px] font-mono text-[#71717A]">
              Sessions terminées au plus tard à 18h00
            </span>
          </div>
        </div>
      </section>

      {/* SECTION 02 : PACKS PODCAST (STUDIO PRINCIPAL) */}
      <section id="packs" className="px-4 sm:px-6 md:px-10 py-16 sm:py-20 border-b border-[#E5E7EB] dark:border-[#1F1F23]">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-[#FFBF00]">
                02 / Packs Podcast
              </span>
              <h2 className="text-2xl sm:text-3xl font-headline font-bold text-white tracking-tight">
                Forfaits récurrents au Studio Principal
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#A1A1AA] max-w-md leading-relaxed">
              Planifiez plusieurs séances dès la commande. Modifiables gratuitement jusqu&apos;à 72h ouvrées avant chaque tournage.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-start">
            {packs.map((pack) => {
              const meta = getPackMetadata(pack);
              const isPopular = Boolean(pack.isPopular);
              const isStudioOnly = meta.studioOnly;
              const badgeText =
                pack.badge ||
                (meta.isQuote
                  ? "Sur mesure"
                  : `Validité ${meta.validityLabel}`);
              const detailKey = `pack-${pack.id}`;
              const isOpen = Boolean(expandedDetails[detailKey]);

              return (
                <div
                  key={pack.id}
                  className={`rounded-2xl p-5 flex flex-col gap-4 transition-colors min-w-0 ${
                    isPopular
                      ? "bg-[#141417] border border-[#FFBF00]/45"
                      : "bg-[#111113] border border-[#1F1F23] hover:border-[#2E2E34]"
                  }`}
                >
                  {/* Résumé compact */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-9 h-9 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] flex items-center justify-center shrink-0">
                        {getPackIcon(pack.iconName, pack.name)}
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-md text-[10px] font-semibold border ${
                          isPopular
                            ? "bg-[#FFBF00]/10 border-[#FFBF00]/30 text-[#FFBF00]"
                            : "bg-[#09090B] border-[#1F1F23] text-[#A1A1AA]"
                        }`}
                      >
                        {isPopular ? "Populaire" : badgeText}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="text-base font-headline font-bold text-white leading-snug">
                        {pack.name}
                      </h3>

                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        {pack.originalPrice && (
                          <span className="text-xs font-mono text-[#71717A] line-through tabular-nums">
                            {pack.originalPrice} FCFA
                          </span>
                        )}
                        <span className="text-xl font-headline font-bold text-[#FFBF00] font-mono tabular-nums">
                          {pack.price}
                        </span>
                        {pack.unit && (
                          <span className="text-[11px] font-medium text-[#6B7280] dark:text-[#A1A1AA]">
                            {pack.unit}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] truncate">
                        {pack.description}
                      </p>
                    </div>
                  </div>

                  {/* Bouton Réserver */}
                  <button
                    type="button"
                    onClick={() => openPackBooking(pack)}
                    className={`w-full py-2.5 rounded-xl font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                      isPopular
                        ? "bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B]"
                        : "bg-[#18181B] hover:bg-[#FFBF00] text-white hover:text-[#09090B] border border-[#27272A] hover:border-[#FFBF00]"
                    }`}
                  >
                    <span>{meta.isQuote ? "Demander un devis" : "Réserver"}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  {/* Accordéon détails (fermé par défaut) */}
                  <OfferDetailsAccordion
                    id={detailKey}
                    isOpen={isOpen}
                    onToggle={() => toggleDetails(detailKey)}
                  >
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-medium text-[#6B7280] dark:text-[#A1A1AA]">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#1F1F23]">
                        {isStudioOnly ? (
                          <Building2 className="w-3 h-3 text-[#FFBF00]" />
                        ) : (
                          <Trees className="w-3 h-3 text-emerald-400" />
                        )}
                        <span>
                          {isStudioOnly ? "Studio Principal" : "Studio & Extérieur"}
                        </span>
                      </span>
                      {!meta.isQuote && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#1F1F23]">
                          <Clock className="w-3 h-3 text-[#71717A]" />
                          <span>{meta.validityLabel}</span>
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] leading-relaxed">
                      {pack.description}
                    </p>

                    {Array.isArray(pack.features) && pack.features.length > 0 && (
                      <ul className="space-y-2">
                        {pack.features.map((feat, fIdx) => (
                          <li
                            key={fIdx}
                            className="flex items-start gap-2 text-[11px] text-[#374151] dark:text-[#D4D4D8] leading-snug"
                          >
                            <Check className="w-3.5 h-3.5 text-[#FFBF00] shrink-0 mt-0.5" />
                            <span className="break-words">{feat}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <p className="text-[11px] text-[#71717A]">
                      {meta.isQuote
                        ? "Tournages hors studio & saisons sur mesure"
                        : meta.maxSessions > 1
                        ? `Planifiez jusqu'à ${meta.maxSessions} séances`
                        : "Choisissez votre créneau dès la commande"}
                    </p>
                  </OfferDetailsAccordion>
                </div>
              );
            })}
          </div>

          {/* Conditions des packs — accordéon discret fermé par défaut */}
          <div className="rounded-xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] px-4 py-3">
            <button
              type="button"
              onClick={() => setShowPackConditions((prev) => !prev)}
              aria-expanded={showPackConditions}
              aria-controls="accordion-panel-pack-conditions"
              className="w-full flex items-center justify-between gap-2 text-xs font-semibold text-[#374151] dark:text-[#D4D4D8] hover:text-white transition-colors cursor-pointer group"
            >
              <span>
                {showPackConditions
                  ? "Masquer les conditions des packs"
                  : "Voir les conditions des packs"}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[#71717A] group-hover:text-[#FFBF00] transition-transform duration-200 ${
                  showPackConditions ? "rotate-180 text-[#FFBF00]" : ""
                }`}
              />
            </button>

            <div
              id="accordion-panel-pack-conditions"
              role="region"
              aria-hidden={!showPackConditions}
              className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                showPackConditions
                  ? "grid-rows-[1fr] opacity-100 visible"
                  : "grid-rows-[0fr] opacity-0 invisible"
              }`}
            >
              <div className="overflow-hidden">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4">
                  <div className="rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#1F1F23] p-4 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-white">
                      <Building2 className="w-3.5 h-3.5 text-[#FFBF00]" />
                      <span>Studio Principal uniquement</span>
                    </div>
                    <p className="text-[11px] text-[#71717A] leading-relaxed">
                      Packs Lancement, Créateur &amp; Business valables en Studio Principal (hors extérieur).
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#1F1F23] p-4 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-white">
                      <CalendarClock className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Modif gratuite 72h ouvrées</span>
                    </div>
                    <p className="text-[11px] text-[#71717A] leading-relaxed">
                      Report libre jusqu&apos;à 72h ouvrées avant la séance (samedi &amp; dimanche non comptés).
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#1F1F23] p-4 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-white">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                      <span>Annulation &lt; 48h ouvrées</span>
                    </div>
                    <p className="text-[11px] text-[#71717A] leading-relaxed">
                      Toute annulation à moins de 48h ouvrées avant la séance (sam./dim. exclus) est décomptée.
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#1F1F23] p-4 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-white">
                      <CreditCard className="w-3.5 h-3.5 text-[#FFBF00]" />
                      <span>Paiement d&apos;avance</span>
                    </div>
                    <p className="text-[11px] text-[#71717A] leading-relaxed">
                      Règlement à la validation. Validité 30 jours (Lancement) ou 45 jours (Créateur &amp; Business).
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 03 : OPTIONS À LA CARTE */}
      <section
        id="options"
        className="px-4 sm:px-6 md:px-10 py-16 sm:py-20 bg-[#0C0C0E] border-b border-[#E5E7EB] dark:border-[#1F1F23]"
      >
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-[#FFBF00]">
                03 / À la carte
              </span>
              <h2 className="text-2xl sm:text-3xl font-headline font-bold text-white tracking-tight">
                Habillage &amp; extraits verticaux
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#A1A1AA] max-w-md">
              Ajoutez un générique animé sur mesure ou des extraits 9:16 sous-titrés pour prolonger la portée de chaque épisode.
            </p>
          </div>

          <div
            className={
              services.length === 2
                ? "grid grid-cols-1 md:grid-cols-2 gap-5 items-start"
                : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-start"
            }
          >
            {services.map((service: any) => {
              const detailKey = `service-${service.id}`;
              const isOpen = Boolean(expandedDetails[detailKey]);

              return (
                <div
                  key={service.id}
                  className="rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] hover:border-[#2E2E34] p-6 transition-colors flex flex-col gap-4"
                >
                  {/* Résumé compact */}
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] flex items-center justify-center shrink-0">
                        {getServiceIcon(service.iconName)}
                      </div>
                      <div className="text-right">
                        <span className="font-headline font-bold text-lg text-[#FFBF00] font-mono tabular-nums">
                          {service.price}
                        </span>
                        {service.unit && (
                          <span className="text-[11px] text-[#71717A] block">
                            {service.unit}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-base font-headline font-bold text-white">
                        {service.name}
                      </h3>
                      <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] truncate">
                        {service.description}
                      </p>
                    </div>
                  </div>

                  {/* Bouton Réserver */}
                  <button
                    type="button"
                    onClick={() =>
                      openBooking(`${service.name} (${service.price} ${service.unit || ""})`)
                    }
                    className="w-full py-2.5 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#FFBF00] border border-[#27272A] hover:border-[#FFBF00] text-white hover:text-[#09090B] text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>Réserver</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  {/* Accordéon détails (fermé par défaut) */}
                  <OfferDetailsAccordion
                    id={detailKey}
                    isOpen={isOpen}
                    onToggle={() => toggleDetails(detailKey)}
                  >
                    <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] leading-relaxed">
                      {service.description}
                    </p>
                    {Array.isArray(service.features) && service.features.length > 0 && (
                      <ul className="space-y-2">
                        {service.features.map((feat: string, idx: number) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-xs text-[#374151] dark:text-[#D4D4D8]"
                          >
                            <Check className="w-3.5 h-3.5 text-[#FFBF00] shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </OfferDetailsAccordion>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 04 : MES RÉSERVATIONS STUDIO (SI CONNECTÉ) */}
      {isAuthenticated && Array.isArray(myBookings) && myBookings.length > 0 && (
        <section className="px-4 sm:px-6 md:px-10 py-16 max-w-6xl mx-auto space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-[#FFBF00]">
                Votre suivi
              </span>
              <h2 className="text-xl sm:text-2xl font-headline font-bold text-white tracking-tight">
                Mes réservations studio
              </h2>
            </div>
            <Link
              href="/profile?tab=bookings"
              className="text-xs font-semibold text-[#FFBF00] hover:text-[#FFD24D] inline-flex items-center gap-1 transition-colors"
            >
              <span>Voir tout dans mon profil</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <MyStudioBookingsPanel
            compact
            maxItems={6}
            showHeader={false}
            bookingsOverride={myBookings}
            onMutateOverride={mutateMyBookings}
          />
        </section>
      )}

      {/* SECTION 05 : FAQ CRÉATIVE & À JOUR */}
      <StudioBookingFaq onOpenVisit={openStudioVisit} />

      {/* MODAL DE RÉSERVATION */}
      <StudioBookingModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setResumeDraftMode(false);
          setSelectedNeedType(undefined);
          setSelectedPack(null);
          if (isAuthenticated) mutateMyBookings();
        }}
        preselectedService={selectedService}
        preselectedPack={selectedPack}
        initialNeedType={selectedNeedType}
        resumeDraft={resumeDraftMode}
        onDraftChange={setSavedDraft}
      />
    </div>
  );
}
