"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import useSWR from "swr";
import { fetchApi } from "@/lib/api";
import {
  Check,
  Mic,
  Video,
  Edit3,
  Headphones,
  Sparkles,
  Phone,
  Clock,
  ChevronDown,
  ArrowRight,
  Radio,
  Building2,
  Users2,
  Crown,
  Trees,
  Compass,
  Calendar,
  Rocket,
  Briefcase,
  SlidersHorizontal,
  ShieldCheck,
  CalendarClock,
  CreditCard,
  AlertTriangle,
  Layers,
} from "lucide-react";
import { StudioBookingModal, StudioNeedType } from "@/components/modals/StudioBookingModal";
import { MyStudioBookingsPanel } from "@/components/studio/MyStudioBookingsPanel";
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

// Données de secours fiables si l'API est en cours de chargement ou hors ligne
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

// Helper pour associer une icône aux espaces
function getSpaceIcon(spaceName: string) {
  const lower = spaceName.toLowerCase();
  if (lower.includes("vip")) return <Crown className="w-4 h-4 text-[#FFBF00]" />;
  if (lower.includes("conférence") || lower.includes("conference")) return <Users2 className="w-4 h-4 text-[#FFBF00]" />;
  if (lower.includes("extérieur") || lower.includes("exterieur")) return <Trees className="w-4 h-4 text-[#FFBF00]" />;
  return <Building2 className="w-4 h-4 text-[#FFBF00]" />;
}

// Helper pour associer une icône aux services
function getServiceIcon(iconName?: string) {
  switch (iconName) {
    case "edit":
      return <Edit3 className="w-5 h-5 text-[#FFBF00]" />;
    case "video":
      return <Video className="w-5 h-5 text-[#FFBF00]" />;
    case "coach":
      return <Headphones className="w-5 h-5 text-[#FFBF00]" />;
    default:
      return <Sparkles className="w-5 h-5 text-[#FFBF00]" />;
  }
}

// Helper pour associer une icône aux packs podcast
function getPackIcon(iconName?: string | null, name?: string) {
  const key = (iconName || "").toLowerCase();
  const n = (name || "").toLowerCase();
  if (key === "rocket" || n.includes("lancement")) {
    return <Rocket className="w-5 h-5 text-[#FFBF00]" />;
  }
  if (key === "crown" || n.includes("créateur") || n.includes("createur")) {
    return <Crown className="w-5 h-5 text-[#FFBF00]" />;
  }
  if (key === "briefcase" || n.includes("business") || n.includes("marque")) {
    return <Briefcase className="w-5 h-5 text-[#FFBF00]" />;
  }
  return <SlidersHorizontal className="w-5 h-5 text-[#FFBF00]" />;
}

export default function TarifsPage() {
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

  const [selectedService, setSelectedService] = useState<string>("Enregistrement Brut - Studio Principal (20 000 FCFA / h)");
  const [selectedPack, setSelectedPack] = useState<StudioOfferItem | null>(null);
  const [selectedNeedType, setSelectedNeedType] = useState<StudioNeedType | undefined>(undefined);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  const openBooking = (serviceName: string, needType?: StudioNeedType) => {
    setSelectedPack(null);
    setSelectedService(serviceName);
    setSelectedNeedType(needType);
    setIsModalOpen(true);
  };

  const openPackBooking = (pack: StudioOfferItem) => {
    setSelectedPack(pack);
    setSelectedService(pack.name);
    setSelectedNeedType(undefined);
    setIsModalOpen(true);
  };

  const openStudioVisit = () => {
    setSelectedPack(null);
    setSelectedService("Visite du studio (Gratuit)");
    setSelectedNeedType("STUDIO_VISIT");
    setIsModalOpen(true);
  };

  const faqs = [
    {
      q: "Où se situe exactement le studio à Bamako ?",
      a: "Notre studio principal est situé au cœur de Bamako dans un quartier calme et facilement accessible, avec parking surveillé. L'adresse exacte et l'itinéraire géolocalisé vous sont transmis immédiatement dès la validation de votre réservation.",
    },
    {
      q: "Quelle est la différence entre l'Enregistrement Brut et la Formule Express ?",
      a: "L'Enregistrement Brut est conçu pour les créateurs qui souhaitent monter eux-mêmes leur émission : nous vous remettons immédiatement les fichiers audio WAV et vidéo MP4 avec un ingénieur du son dédié. La Formule Express — Prêt à diffuser comprend quant à elle une réalisation multi-caméras en direct, un habillage standard et un mixage temps réel (avec option teaser à +10 000 FCFA / h) : vous repartez avec votre épisode prêt à être publié dès la fin de la session.",
    },
    {
      q: "Comment fonctionne la facturation horaire en cas de dépassement ?",
      a: "La facturation est stricte par heure. Tout dépassement supérieur à 15 minutes au-delà du créneau réservé entraîne la facturation d'une heure supplémentaire.",
    },
    {
      q: "Quel matériel est mis à disposition lors des sessions ?",
      a: "Nous disposons exclusivement d'équipements de référence broadcast : micros dynamiques Shure SM7B, consoles Rodecaster Pro II, micros cravates HF pour les déplacements, caméras 4K Sony à optiques cinéma et éclairages LED doux en cabine insonorisée.",
    },
    {
      q: "Quels sont les modes de paiement acceptés ?",
      a: "Nous acceptons les paiements via Orange Money, Moov Money, Wave, virement bancaire et espèces sur place lors de votre session.",
    },
    {
      q: "Puis-je venir avec des invités sans expérience de micro ?",
      a: "Oui, tout à fait ! Un ingénieur du son de notre équipe est systématiquement présent lors de chaque session pour vous accueillir, équiper vos invités, calibrer la voix de chacun et assurer une ambiance sereine et détendue avant d'enregistrer.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white selection:bg-[#FFBF00] selection:text-[#0B0B0B] pb-32">
      {/* 1. HERO SECTION */}
      <section className="px-6 pt-16 pb-16 text-center max-w-4xl mx-auto space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#141414] border border-[#262626] text-xs font-semibold text-[#FFBF00]">
          <Mic className="w-3.5 h-3.5" />
          <span>Studio Professionnel Bamako Podcast</span>
        </div>

        <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-headline font-black tracking-tight leading-tight">
          Tarifs & Espaces de notre <span className="text-[#FFBF00]">Studio d'Enregistrement</span>
        </h1>

        <p className="text-sm sm:text-base text-[#A0A0A0] leading-relaxed max-w-2xl mx-auto">
          Enregistrez vos podcasts, interviews et prises de parole dans des conditions acoustiques optimales au cœur de Bamako. Choisissez la formule adaptée à votre rythme de publication.
        </p>

        {/* Reassurance Chips */}
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-[#8E8E8E] font-medium pt-2">
          <span className="flex items-center gap-1.5">
            <Check className="w-4 h-4 text-[#FFBF00]" />
            Micros Shure SM7B & Caméras 4K
          </span>
          <span className="flex items-center gap-1.5">
            <Check className="w-4 h-4 text-[#FFBF00]" />
            Cabine acoustique insonorisée
          </span>
          <span className="flex items-center gap-1.5">
            <Check className="w-4 h-4 text-[#FFBF00]" />
            Ingénieur du son dédié sur place
          </span>
          <span className="flex items-center gap-1.5">
            <Check className="w-4 h-4 text-[#FFBF00]" />
            Remise immédiate de vos fichiers
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
          <button
            type="button"
            onClick={() => openBooking("Formule Express — Prêt à diffuser - Studio Principal (35 000 FCFA / h)")}
            className="px-7 py-3.5 rounded-full bg-[#FFBF00] hover:bg-[#e6ac00] text-[#0B0B0B] font-black text-xs sm:text-sm transition-all shadow-md active:scale-95 cursor-pointer flex items-center gap-2"
          >
            <Calendar className="w-4 h-4" />
            <span>Réserver un créneau studio</span>
          </button>
          <button
            type="button"
            onClick={openStudioVisit}
            className="px-6 py-3.5 rounded-full bg-[#19160E] hover:bg-[#241E12] border border-[#FFBF00]/50 hover:border-[#FFBF00] text-[#FFBF00] font-black text-xs sm:text-sm transition-all active:scale-95 cursor-pointer flex items-center gap-2"
          >
            <Compass className="w-4 h-4" />
            <span>Réserver une visite du studio (gratuit)</span>
          </button>
          <a
            href="https://wa.me/22390759090?text=Bonjour%20Bamako%20Podcast,%20je%20souhaite%20r%C3%A9server%20un%20cr%C3%A9neau%20au%20studio"
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-3.5 rounded-full bg-[#141414] hover:bg-[#1E1E1E] border border-[#262626] text-white font-bold text-xs sm:text-sm transition-colors flex items-center gap-2"
          >
            <Phone className="w-4 h-4 text-[#25D366]" />
            <span>Discuter sur WhatsApp</span>
          </a>
        </div>
      </section>

      {/* 2. FORMULES PRINCIPALES (ENREGISTREMENT BRUT & FORMULE EXPRESS) */}
      <section className="px-4 sm:px-6 md:px-10 py-16 bg-[#111111] border-y border-[#222222]">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1A1A1A] border border-[#2B2B2B] text-[11px] font-bold text-[#D0D0D0]">
              <Radio className="w-3.5 h-3.5 text-[#FFBF00]" />
              <span>Nos 2 Formules d'Enregistrement</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-headline font-black text-white tracking-tight">
              Choisissez votre formule de captation
            </h2>
            <p className="text-xs sm:text-sm text-[#888888] max-w-xl mx-auto">
              Que vous souhaitiez réaliser votre propre montage ou repartir avec un épisode finalisé en direct, nos espaces s'adaptent à vos besoins.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
            {packages.map((pkg: any) => {
              // Extraction des tarifs spécifiques par salle et des avantages génériques
              const spaceRates: Array<{ label: string; price: string }> = [];
              const inclusions: string[] = [];

              if (Array.isArray(pkg.features)) {
                pkg.features.forEach((feat: string) => {
                  if (feat.includes(" : ")) {
                    const [label, price] = feat.split(" : ");
                    spaceRates.push({ label: label.trim(), price: price.trim() });
                  } else {
                    inclusions.push(feat);
                  }
                });
              }

              return (
                <div
                  key={pkg.id}
                  className={`relative rounded-3xl p-6 sm:p-8 flex flex-col justify-between transition-all ${
                    pkg.isPopular
                      ? "bg-[#141414] border-2 border-[#FFBF00] shadow-2xl"
                      : "bg-[#141414] border border-[#262626] hover:border-[#383838]"
                  }`}
                >
                  {pkg.isPopular && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#FFBF00] text-[#0B0B0B] px-4 py-1 rounded-full text-[11px] font-black uppercase tracking-wider shadow">
                      Recommandé • Prêt à diffuser
                    </div>
                  )}

                  <div className="space-y-6">
                    {/* Header de la formule */}
                    <div className="border-b border-[#242424] pb-5">
                      <div className="flex flex-wrap items-start justify-between gap-3 mb-2">
                        <h3 className="text-xl sm:text-2xl font-headline font-black text-white leading-snug">
                          {pkg.name}
                        </h3>
                        <span className="px-2.5 py-1 rounded-lg bg-[#1F1F1F] border border-[#2B2B2B] text-[11px] font-bold text-[#FFBF00] shrink-0 whitespace-nowrap">
                          Dès {pkg.price} {pkg.unit}
                        </span>
                      </div>
                      <p className="text-xs text-[#A0A0A0] leading-relaxed">
                        {pkg.description}
                      </p>
                    </div>

                    {/* Grille des tarifs par espace/salle */}
                    <div className="space-y-2.5">
                      <h4 className="text-[11px] font-bold text-[#777777] uppercase tracking-wider">
                        Tarifs par salle & espace de tournage
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                          const isComingSoon =
                            spaceInfo ? !spaceInfo.bookable || spaceInfo.status === "COMING_SOON" : space.label.toLowerCase().includes("vip");

                          if (isComingSoon) {
                            return (
                              <div
                                key={sIdx}
                                aria-disabled="true"
                                title={spaceInfo?.unavailableReason || "En cours d'aménagement — non réservable"}
                                className="w-full p-3.5 rounded-2xl bg-[#151515] border border-[#242424] opacity-60 cursor-not-allowed select-none flex flex-col justify-between gap-2.5 text-left overflow-hidden"
                              >
                                <div className="flex items-start justify-between gap-2 w-full">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="p-1.5 rounded-lg bg-[#1F1F1F] shrink-0 grayscale opacity-70">
                                      {getSpaceIcon(space.label)}
                                    </span>
                                    <span className="text-xs font-bold text-[#9A9A9A] leading-snug break-words">
                                      {space.label}
                                    </span>
                                  </div>
                                  <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[10px] font-black uppercase tracking-wide shrink-0 whitespace-nowrap">
                                    En cours
                                  </span>
                                </div>

                                <div className="space-y-1.5 w-full pt-1 border-t border-[#202020]">
                                  <span className="text-sm font-black text-[#777777] font-mono block leading-tight line-through">
                                    {basePrice}
                                  </span>
                                  <span className="text-[10px] text-[#8E8E8E] block">
                                    {spaceInfo?.statusLabel || "En cours d'aménagement"} • Non réservable
                                  </span>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <button
                              key={sIdx}
                              type="button"
                              onClick={() => openBooking(`${pkg.name} - ${space.label} (${basePrice})`)}
                              className="w-full p-3.5 rounded-2xl bg-[#1A1A1A] hover:bg-[#222222] border border-[#262626] hover:border-[#FFBF00]/60 transition-all cursor-pointer group flex flex-col justify-between gap-2.5 text-left overflow-hidden"
                            >
                              <div className="flex items-start justify-between gap-2 w-full">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="p-1.5 rounded-lg bg-[#222222] group-hover:bg-[#FFBF00]/20 transition-colors shrink-0">
                                    {getSpaceIcon(space.label)}
                                  </span>
                                  <span className="text-xs font-bold text-white group-hover:text-[#FFBF00] transition-colors leading-snug break-words">
                                    {space.label}
                                  </span>
                                </div>
                                <ArrowRight className="w-3.5 h-3.5 text-[#666666] group-hover:text-[#FFBF00] group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                              </div>

                              <div className="space-y-1.5 w-full pt-1 border-t border-[#242424]">
                                <span className="text-sm font-black text-[#FFBF00] font-mono block leading-tight">
                                  {basePrice}
                                </span>
                                {formattedTeaser ? (
                                  <span className="inline-flex items-center rounded-lg bg-[#121212] border border-[#2B2B2B] px-2 py-1 text-[11px] font-medium text-[#CFCFCF] leading-snug max-w-full break-words">
                                    {formattedTeaser}
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-[#7A7A7A] block">
                                    Cliquer pour réserver
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Points clés et inclusions */}
                    <div className="space-y-2.5 pt-2">
                      <h4 className="text-[11px] font-bold text-[#777777] uppercase tracking-wider">
                        Inclus dans cette formule
                      </h4>
                      <ul className="space-y-2 text-xs">
                        {inclusions.map((inc, iIdx) => (
                          <li key={iIdx} className="flex items-start gap-2.5 leading-relaxed text-[#D0D0D0]">
                            <Check className="w-4 h-4 text-[#FFBF00] shrink-0 mt-0.5" />
                            <span>{inc}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Actions de réservation */}
                  <div className="pt-6 mt-6 border-t border-[#222222] space-y-2.5">
                    <button
                      onClick={() => openBooking(`Formule ${pkg.name} (${pkg.price} ${pkg.unit})`)}
                      className={`w-full py-3.5 rounded-xl font-black text-xs transition-all cursor-pointer flex items-center justify-center gap-2 ${
                        pkg.isPopular
                          ? "bg-[#FFBF00] hover:bg-[#e6ac00] text-[#0B0B0B] shadow-md active:scale-95"
                          : "bg-[#222222] hover:bg-[#2A2A2A] text-white hover:text-[#FFBF00]"
                      }`}
                    >
                      <span>Réserver avec {pkg.name}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <p className="text-[10px] text-center text-[#757575] font-medium">
                      Accompagnement technique sur place • Confirmation rapide
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
          {/* Règle de facturation horaire */}
          <div className="flex items-center justify-center gap-2 text-xs text-[#A0A0A0] bg-[#141414] border border-[#242424] rounded-2xl px-4 py-3 max-w-2xl mx-auto text-center">
            <Clock className="w-4 h-4 text-[#FFBF00] shrink-0" />
            <span>
              <strong className="text-white">Règle de facturation :</strong> facturation stricte par heure (tout dépassement &gt; 15 min = +1h).
            </span>
          </div>
        </div>
      </section>

      {/* 2.5 NOS PACKS PODCAST (FORFAITS & ABONNEMENTS STUDIO) */}
      <section id="packs" className="px-4 sm:px-6 md:px-10 py-20 max-w-6xl mx-auto space-y-12">
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#19160E] border border-[#FFBF00]/40 text-[11px] font-bold text-[#FFBF00]">
            <Layers className="w-3.5 h-3.5" />
            <span>Forfaits Clé en Main & Mensuels</span>
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-headline font-black text-white tracking-tight">
            Nos <span className="text-[#FFBF00]">Packs Podcast</span>
          </h2>
          <p className="text-xs sm:text-sm text-[#8E8E8E] max-w-2xl mx-auto leading-relaxed">
            Économisez sur vos productions régulières et réservez directement vos jours de tournage au Studio Principal. Vos créneaux restent modifiables gratuitement jusqu&apos;à 24h avant chaque séance.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch">
          {packs.map((pack) => {
            const meta = getPackMetadata(pack);
            const isPopular = Boolean(pack.isPopular);
            const isStudioOnly = meta.studioOnly;
            const badgeText =
              pack.badge ||
              (meta.isQuote
                ? "Hors studio & Événements"
                : `Validité ${meta.validityLabel}`);

            return (
              <div
                key={pack.id}
                className={`relative rounded-3xl p-5 sm:p-6 flex flex-col justify-between transition-all min-w-0 ${
                  isPopular
                    ? "bg-[#17140D] border-2 border-[#FFBF00] shadow-2xl shadow-[#FFBF00]/10"
                    : "bg-[#141414] border border-[#262626] hover:border-[#3A3A3A]"
                }`}
              >
                {isPopular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#FFBF00] text-[#0B0B0B] px-3.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow whitespace-nowrap">
                    Populaire
                  </div>
                )}

                <div className="space-y-4">
                  {/* En-tête & icône */}
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                        isPopular
                          ? "bg-[#FFBF00]/15 border-[#FFBF00]/40"
                          : "bg-[#1C1C1C] border-[#2A2A2A]"
                      }`}
                    >
                      {getPackIcon(pack.iconName, pack.name)}
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold border text-right leading-tight ${
                        isPopular
                          ? "bg-[#FFBF00]/15 border-[#FFBF00]/40 text-[#FFBF00]"
                          : "bg-[#1B1B1B] border-[#2C2C2C] text-[#C4C4C4]"
                      }`}
                    >
                      {badgeText}
                    </span>
                  </div>

                  {/* Nom & prix */}
                  <div className="space-y-2 border-b border-[#222222] pb-4">
                    <h3 className="text-lg font-headline font-black text-white leading-snug break-words">
                      {pack.name}
                    </h3>

                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      {pack.originalPrice && (
                        <span className="text-xs font-mono text-[#777777] line-through">
                          {pack.originalPrice} FCFA
                        </span>
                      )}
                      <span className="text-2xl font-headline font-black text-[#FFBF00] font-mono leading-tight">
                        {pack.price}
                      </span>
                      {pack.unit && (
                        <span className="text-xs font-bold text-[#CFCFCF]">
                          {pack.unit}
                        </span>
                      )}
                    </div>

                    {/* Pilules validité & espace */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                          isStudioOnly
                            ? "bg-[#1C1810] border-[#FFBF00]/30 text-[#E8C96D]"
                            : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                        }`}
                      >
                        {isStudioOnly ? (
                          <Building2 className="w-3 h-3 shrink-0" />
                        ) : (
                          <Trees className="w-3 h-3 shrink-0" />
                        )}
                        <span>
                          {isStudioOnly ? "Studio Principal" : "Studio & Extérieur"}
                        </span>
                      </span>
                      {!meta.isQuote && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#1B1B1B] border border-[#2B2B2B] text-[#B8B8B8]">
                          <Clock className="w-3 h-3 text-[#FFBF00] shrink-0" />
                          <span>Validité {meta.validityLabel}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-xs text-[#9E9E9E] leading-relaxed">
                    {pack.description}
                  </p>

                  {/* Inclusions */}
                  {Array.isArray(pack.features) && pack.features.length > 0 && (
                    <ul className="space-y-2 pt-1">
                      {pack.features.map((feat, fIdx) => (
                        <li
                          key={fIdx}
                          className="flex items-start gap-2 text-[11px] text-[#D4D4D4] leading-snug"
                        >
                          <Check className="w-3.5 h-3.5 text-[#FFBF00] shrink-0 mt-0.5" />
                          <span className="break-words">{feat}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Bouton CTA */}
                <div className="pt-5 mt-5 border-t border-[#222222] space-y-2">
                  <button
                    type="button"
                    onClick={() => openPackBooking(pack)}
                    className={`w-full py-3 rounded-xl font-black text-xs transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      isPopular
                        ? "bg-[#FFBF00] hover:bg-[#E6AC00] text-[#0B0B0B] shadow-md active:scale-95"
                        : "bg-[#222222] hover:bg-[#FFBF00] text-white hover:text-[#0B0B0B]"
                    }`}
                  >
                    <span>
                      {meta.isQuote
                        ? "Demander un devis"
                        : `Choisir ${pack.name}`}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <p className="text-[10px] text-center text-[#7E7E7E]">
                    {meta.isQuote
                      ? "Tournages hors studio & saisons sur mesure"
                      : meta.maxSessions > 1
                      ? `Planifiez jusqu'à ${meta.maxSessions} séances dès la commande`
                      : "Choisissez votre créneau dès la commande"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Encart clair sur les conditions des packs */}
        <div className="rounded-3xl bg-[#141414] border border-[#FFBF00]/30 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#242424] pb-3">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-[#1F1A0F] border border-[#FFBF00]/35 text-[#FFBF00]">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-white">
                  Conditions des Packs Podcast
                </h3>
                <p className="text-[11px] text-[#9A9A9A]">
                  Valable en Studio Principal uniquement (hors extérieur) · Modification gratuite jusqu&apos;à 24h avant la séance · Toute séance annulée à moins de 24h est décomptée · Paiement d&apos;avance.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-[#191919] border border-[#262626] flex items-start gap-2.5">
              <Building2 className="w-4 h-4 text-[#FFBF00] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-white text-[12px]">Studio Principal uniquement</p>
                <p className="text-[11px] text-[#9A9A9A] mt-0.5 leading-snug">
                  Packs Lancement, Créateur &amp; Business valables en Studio Principal (hors extérieur).
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#191919] border border-[#262626] flex items-start gap-2.5">
              <CalendarClock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-white text-[12px]">Modifiable jusqu&apos;à 24h avant</p>
                <p className="text-[11px] text-[#9A9A9A] mt-0.5 leading-snug">
                  Changez vos créneaux gratuitement jusqu&apos;à 24h avant. Chaque modification est confirmée par email à toutes les parties.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#191919] border border-[#262626] flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-white text-[12px]">Annulation &lt; 24h décomptée</p>
                <p className="text-[11px] text-[#9A9A9A] mt-0.5 leading-snug">
                  Passé le délai de 24h avant la séance, le créneau est verrouillé et toute séance annulée est décomptée.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#191919] border border-[#262626] flex items-start gap-2.5">
              <CreditCard className="w-4 h-4 text-[#FFBF00] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-white text-[12px]">Paiement d&apos;avance</p>
                <p className="text-[11px] text-[#9A9A9A] mt-0.5 leading-snug">
                  Règlement à la validation du pack (validité 30 jours pour Lancement, 45 jours pour Créateur &amp; Business).
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. OPTIONS PODCAST & PRESTATIONS À LA CARTE */}
      <section className="px-4 sm:px-6 md:px-10 py-16 bg-[#111111] border-t border-[#222222]">
        <div className="max-w-6xl mx-auto space-y-12">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#141414] border border-[#242424] text-[11px] font-bold text-[#A0A0A0]">
            <Sparkles className="w-3.5 h-3.5 text-[#FFBF00]" />
            <span>Options Podcast</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-headline font-black text-white tracking-tight">
            Options Podcast & Habillage Sur Mesure
          </h2>
          <p className="text-xs sm:text-sm text-[#888888] max-w-lg mx-auto">
            Complétez votre session d'enregistrement avec un habillage animé personnalisé ou des extraits verticaux prêts à publier.
          </p>
        </div>

        <div
          className={
            services.length === 2
              ? "grid grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto gap-6"
              : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          }
        >
          {services.map((service: any) => (
            <div
              key={service.id}
              className="bg-[#141414] border border-[#242424] hover:border-[#383838] p-6 rounded-2xl transition-all flex flex-col justify-between group"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="w-10 h-10 rounded-xl bg-[#1C1C1C] border border-[#2A2A2A] flex items-center justify-center shrink-0">
                    {getServiceIcon(service.iconName)}
                  </div>
                  <div className="text-right">
                    <span className="font-headline font-black text-base text-[#FFBF00]">
                      {service.price}
                    </span>
                    {service.unit && (
                      <span className="text-[11px] text-[#808080] block font-medium">
                        {service.unit}
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-base font-bold text-white group-hover:text-[#FFBF00] transition-colors mb-1.5">
                    {service.name}
                  </h3>
                  <p className="text-xs text-[#8E8E8E] leading-relaxed">
                    {service.description}
                  </p>
                </div>

                {Array.isArray(service.features) && service.features.length > 0 && (
                  <ul className="space-y-2 pt-2 border-t border-[#1F1F1F]">
                    {service.features.map((feat: string, idx: number) => (
                      <li key={idx} className="flex items-start gap-2 text-[11px] text-[#BFBFBF]">
                        <Check className="w-3.5 h-3.5 text-[#FFBF00] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="pt-5 mt-4 border-t border-[#1F1F1F]">
                <button
                  onClick={() => openBooking(`${service.name} (${service.price} ${service.unit || ""})`)}
                  className="w-full py-2.5 rounded-lg bg-[#1C1C1C] hover:bg-[#FFBF00] text-[#B8B8B8] hover:text-[#0B0B0B] text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Réserver ce service</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
        </div>
      </section>

      {/* 3.5 MES RÉSERVATIONS STUDIO (SI CONNECTÉ & EXISTANTES) */}
      {isAuthenticated && Array.isArray(myBookings) && myBookings.length > 0 && (
        <section className="px-4 sm:px-6 md:px-10 py-16 max-w-6xl mx-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-headline font-black text-white tracking-tight">
                Mes réservations studio
              </h2>
              <p className="text-xs text-[#888888]">
                Suivez en direct le statut de vos demandes, votre interlocuteur et les réponses de notre équipe.
              </p>
            </div>
            <Link
              href="/profile?tab=bookings"
              className="text-xs font-bold text-[#FFBF00] hover:underline inline-flex items-center gap-1"
            >
              <span>Voir tout dans mon profil</span>
              <ArrowRight className="w-3.5 h-3.5" />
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

      {/* 4. FOIRE AUX QUESTIONS (FAQ) */}
      <section className="px-4 sm:px-6 md:px-10 py-16 bg-[#111111] border-t border-[#222222]">
        <div className="max-w-3xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-headline font-black text-white tracking-tight">
              Questions Fréquentes
            </h2>
            <p className="text-xs text-[#888888]">
              Tout ce que vous devez savoir avant votre session dans nos studios à Bamako.
            </p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div
                  key={index}
                  className="rounded-2xl bg-[#141414] border border-[#242424] overflow-hidden transition-colors"
                >
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                    className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <span className="text-xs sm:text-sm font-bold text-white">
                      {faq.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#FFBF00] shrink-0 transition-transform duration-300 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 sm:px-5 pb-5 text-xs text-[#A0A0A0] leading-relaxed border-t border-[#1C1C1C] pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* MODAL DE RÉSERVATION */}
      <StudioBookingModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedNeedType(undefined);
          setSelectedPack(null);
          if (isAuthenticated) mutateMyBookings();
        }}
        preselectedService={selectedService}
        preselectedPack={selectedPack}
        initialNeedType={selectedNeedType}
      />
    </div>
  );
}
