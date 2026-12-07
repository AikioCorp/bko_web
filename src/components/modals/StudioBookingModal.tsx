"use client";
import { captureEvent } from "@/lib/posthog";

import React, { useState, useEffect, useMemo } from "react";
import {
  X,
  Mic,
  Video,
  Sparkles,
  Calendar,
  Clock,
  Users,
  Building2,
  Phone,
  Mail,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  ArrowLeft,
  Check,
  Plus,
  Minus,
  Crown,
  Users2,
  Trees,
  SlidersHorizontal,
  Compass,
  Loader2,
  Info,
} from "lucide-react";
import { fetchApi } from "@/lib/api";
import { ClientPortal } from "@/components/ui/ClientPortal";
import { useAuthStore } from "@/store/authStore";
import { backdropPointerDown, useEscapeDismiss } from "@/hooks/useModalDismiss";
import { StudioDatePicker, formatDateFr, isWeekendIsoDate } from "@/components/ui/StudioDatePicker";
import {
  PHONE_COUNTRIES,
  formatPhoneForCountry,
  getCountryRule,
  isPhoneValidForCountry,
  extractDigits,
} from "@/lib/phone";
import {
  FALLBACK_STUDIO_SPACES,
  StudioAvailabilityResponse,
  StudioAvailabilitySlot,
  StudioSpaceInfo,
  computeSlotEndTime,
  formatClockLabel,
  formatStudioDuration,
} from "@/lib/studioBooking";

const STUDIO_WHATSAPP_NUMBER = "22390759090";
const STUDIO_CONTACT_EMAIL = "studio@bamakopodcast.studio";

export type StudioNeedType =
  | "AUDIO_PODCAST"
  | "VIDEO_PODCAST"
  | "STUDIO_VISIT"
  | "EDITING"
  | "SNIPPETS"
  | "COACHING"
  | "CUSTOM";

export type BaseFormulaId = "BRUT" | "EXPRESS" | "STUDIO_VISIT" | "OPTIONS_ONLY";

const EXPRESS_TEASER_HOURLY_EXTRA = 10000;
const DEFAULT_BRANDING_PRICE = 35000;
const DEFAULT_REEL_UNIT_PRICE = 5000;

const DEFAULT_BRUT_RATES: Record<string, number> = {
  STUDIO_PRINCIPAL: 20000,
  SALLE_CONFERENCE: 25000,
  SALLE_VIP: 25000,
  EXTERIEUR: 60000,
};

const DEFAULT_EXPRESS_RATES: Record<string, number> = {
  STUDIO_PRINCIPAL: 35000,
  SALLE_CONFERENCE: 40000,
  SALLE_VIP: 50000,
  EXTERIEUR: 75000,
};

const BASE_FORMULAS: Array<{
  id: BaseFormulaId;
  title: string;
  shortTitle: string;
  tagline: string;
  startingLabel: string;
  badge?: string;
}> = [
  {
    id: "BRUT",
    title: "Enregistrement Brut",
    shortTitle: "Enregistrement Brut",
    tagline: "Captation audio WAV & vidéo MP4 brutes avec ingénieur du son dédié.",
    startingLabel: "Dès 20 000 FCFA / h",
  },
  {
    id: "EXPRESS",
    title: "Formule Express — Prêt à diffuser",
    shortTitle: "Formule Express",
    tagline: "Multi-caméras live, habillage standard et mixage temps réel. Option Teaser dispo.",
    startingLabel: "Dès 35 000 FCFA / h",
    badge: "Recommandé",
  },
  {
    id: "STUDIO_VISIT",
    title: "Visite du studio (Gratuite)",
    shortTitle: "Visite du studio",
    tagline: "Découvrez nos locaux, micros Shure SM7B et régie avec notre équipe avant de réserver.",
    startingLabel: "Gratuit • 30 min ou 1h",
    badge: "Gratuit",
  },
  {
    id: "OPTIONS_ONLY",
    title: "Option seule",
    shortTitle: "Option seule (sans session)",
    tagline: "Uniquement Générique & Habillage animé et/ou Extraits Reels supplémentaires.",
    startingLabel: "Dès 5 000 FCFA",
  },
];

const VISIT_DURATION_CHOICES = [
  { v: 0.5, l: "30 min (Reco)" },
  { v: 1, l: "1h" },
];

function getDefaultVisitIsoDate(): string {
  const now = new Date();
  // Si après 18h ou week-end, proposer le prochain jour ouvré
  const target = new Date(now);
  target.setHours(0, 0, 0, 0);
  if (now.getHours() >= 18 || target.getDay() === 0 || target.getDay() === 6) {
    do {
      target.setDate(target.getDate() + 1);
    } while (target.getDay() === 0 || target.getDay() === 6);
  }
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, "0");
  const d = String(target.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const STUDIO_LOCATIONS = [
  {
    id: "STUDIO_PRINCIPAL",
    title: "Studio Principal",
    subtitle: "1 à 4 micros, acoustique broadcast",
  },
  {
    id: "SALLE_CONFERENCE",
    title: "Salle de Conférence",
    subtitle: "Table ronde jusqu'à 8 intervenants",
  },
  {
    id: "SALLE_VIP",
    title: "Salle VIP",
    subtitle: "Ambiance feutrée, fauteuils club",
  },
  {
    id: "EXTERIEUR",
    title: "Extérieur (Hors studio)",
    subtitle: "Captation mobile sur votre lieu",
  },
];

const DURATION_CHOICES = [
  { v: 1, l: "1h" },
  { v: 2, l: "2h (Reco)" },
  { v: 3, l: "3h" },
  { v: 4, l: "4h" },
  { v: 6, l: "6h" },
  { v: 8, l: "8h" },
];

const TIME_SLOTS = [
  {
    id: "MATIN",
    label: "Matin (09h00 — 12h00)",
    short: "09h00 — 12h00",
    hours: ["09h00", "10h00", "11h00"],
  },
  {
    id: "MIDI",
    label: "Milieu de journée (12h00 — 15h00)",
    short: "12h00 — 15h00",
    hours: ["12h00", "13h00", "14h00"],
  },
  {
    id: "APRES_MIDI",
    label: "Après-midi (15h00 — 18h00)",
    short: "15h00 — 18h00",
    hours: ["15h00", "16h00", "17h00"],
  },
  {
    id: "JOURNEE",
    label: "Journée complète (09h00 — 18h00)",
    short: "09h00 — 18h00",
    hours: ["09h00"],
  },
  {
    id: "ACCORD_COMMUN",
    label: "Autre horaire / Soirée (sur accord commun)",
    short: "Sur accord commun",
    hours: ["Sur accord commun"],
  },
];

const STUDIO_START_HOURS = [
  "09h00",
  "10h00",
  "11h00",
  "12h00",
  "13h00",
  "14h00",
  "15h00",
  "16h00",
  "17h00",
];

function formatFcfa(amount: number): string {
  const formatted = Math.round(amount)
    .toLocaleString("fr-FR")
    .replace(/[\u202f\u00a0]/g, " ");
  return `${formatted} FCFA`;
}

function matchSpaceIdFromLabel(label: string): string {
  const lower = label.toLowerCase();
  if (lower.includes("vip")) return "SALLE_VIP";
  if (lower.includes("conférence") || lower.includes("conference")) return "SALLE_CONFERENCE";
  if (lower.includes("extérieur") || lower.includes("exterieur")) return "EXTERIEUR";
  return "STUDIO_PRINCIPAL";
}

function parseFcfaAmount(priceText?: string | null): number {
  if (!priceText) return 0;
  const match = priceText.replace(/\s/g, "").match(/\d+/);
  return match ? parseInt(match[0], 10) : 0;
}

function extractSpaceRatesFromOffer(
  offer: any,
  fallbackRates: Record<string, number>
): Record<string, number> {
  const rates: Record<string, number> = { ...fallbackRates };
  if (!offer || !Array.isArray(offer.features)) return rates;
  for (const feat of offer.features) {
    if (typeof feat === "string" && feat.includes(" : ")) {
      const [rawLabel, rawPrice] = feat.split(" : ");
      const [basePricePart] = rawPrice.split(/\s*\|\s*/);
      const spaceId = matchSpaceIdFromLabel(rawLabel);
      const hourly = parseFcfaAmount(basePricePart);
      if (hourly > 0) {
        rates[spaceId] = hourly;
      }
    }
  }
  return rates;
}

function slotIdForHour(hour: string): string {
  const num = parseInt(hour.slice(0, 2), 10);
  if (num < 12) return "MATIN";
  if (num < 15) return "MIDI";
  return "APRES_MIDI";
}

function getSpaceIcon(spaceId: string) {
  switch (spaceId) {
    case "SALLE_VIP":
      return <Crown className="w-4 h-4 text-[#FFBF00]" />;
    case "SALLE_CONFERENCE":
      return <Users2 className="w-4 h-4 text-[#FFBF00]" />;
    case "EXTERIEUR":
      return <Trees className="w-4 h-4 text-[#FFBF00]" />;
    default:
      return <Building2 className="w-4 h-4 text-[#FFBF00]" />;
  }
}

interface StudioBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedService?: string;
  initialNeedType?: StudioNeedType;
}

export function StudioBookingModal({
  isOpen,
  onClose,
  preselectedService,
  initialNeedType,
}: StudioBookingModalProps) {
  const { user, isAuthenticated } = useAuthStore();

  // Étape courante (1: Formule & Options, 2: Planning & Détails, 3: Récapitulatif & Coordonnées, 4: Confirmation)
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  // Offres & espaces dynamiques chargés depuis le backend
  const [serverOffers, setServerOffers] = useState<any[]>([]);
  const [studioSpaces, setStudioSpaces] = useState<StudioSpaceInfo[]>(FALLBACK_STUDIO_SPACES);

  // --- ÉTAPE 1 : Formule de base + Espace & Durée + Options complémentaires ---
  const [baseFormula, setBaseFormula] = useState<BaseFormulaId>("EXPRESS");
  const [studioLocation, setStudioLocation] = useState<string>("STUDIO_PRINCIPAL");
  const [durationHours, setDurationHours] = useState<number>(2);

  // Options complémentaires cumulables
  const [includeTeaser, setIncludeTeaser] = useState<boolean>(false);
  const [includeBranding, setIncludeBranding] = useState<boolean>(false);
  const [reelsCount, setReelsCount] = useState<number>(0);

  // --- ÉTAPE 2 : Planning & Détails ---
  const [preferredDate, setPreferredDate] = useState<string>("");
  const [selectedSlotStart, setSelectedSlotStart] = useState<string>("");
  const [timeSlot, setTimeSlot] = useState<string>("");
  const [participantsCount, setParticipantsCount] = useState<number>(2);
  const [aspectRatios, setAspectRatios] = useState<string[]>(["9:16"]);
  const [subtitlesNeeded, setSubtitlesNeeded] = useState<boolean>(true);
  const [mediaFilesUrl, setMediaFilesUrl] = useState<string>("");
  const [notes, setNotes] = useState<string>("");

  // --- ÉTAPE 3 : Coordonnées ---
  const [contactName, setContactName] = useState<string>("");
  const [podcastName, setPodcastName] = useState<string>("");
  const [company, setCompany] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [countryCode, setCountryCode] = useState<string>("+223");
  const [phone, setPhone] = useState<string>("");

  // Soumission & disponibilités Calendly
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [createdBooking, setCreatedBooking] = useState<any>(null);
  const [availability, setAvailability] = useState<StudioAvailabilityResponse | null>(null);
  const [availabilityError, setAvailabilityError] = useState<string>("");
  const [loadingAvailability, setLoadingAvailability] = useState(false);

  // Charger les offres actives et les espaces depuis le serveur
  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;

    fetchApi("/studio-offers")
      .then((res) => {
        if (isMounted && res.success && Array.isArray(res.data)) {
          setServerOffers(res.data);
        }
      })
      .catch((err) => {
        console.warn("Impossible de charger les offres studio dynamiques:", err);
      });

    fetchApi<StudioSpaceInfo[]>("/studio/spaces")
      .then((res) => {
        if (isMounted && res.success && Array.isArray(res.data) && res.data.length > 0) {
          setStudioSpaces(res.data);
        }
      })
      .catch((err) => {
        console.warn("Impossible de charger la liste des espaces studio:", err);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  const isSpaceBookable = (spaceId: string): boolean => {
    const found = studioSpaces.find((s) => s.key === spaceId);
    if (found) return found.bookable && found.status !== "COMING_SOON";
    return spaceId !== "SALLE_VIP";
  };

  // Sécurité : si l'espace sélectionné devient non réservable (ex: Salle VIP), revenir au Studio Principal
  useEffect(() => {
    if (!isSpaceBookable(studioLocation)) {
      const firstBookable = studioSpaces.find((s) => s.bookable && s.status !== "COMING_SOON");
      setStudioLocation(firstBookable?.key || "STUDIO_PRINCIPAL");
    }
  }, [studioSpaces, studioLocation]);

  // Pré-remplir les coordonnées utilisateur connecté
  useEffect(() => {
    if (!isOpen || !isAuthenticated || !user) return;
    if (!contactName) setContactName(user.fullName || "");
    if (!email) setEmail(user.email || "");
    if (!phone && user.phoneNumber) {
      const cleanPhone = user.phoneNumber.trim();
      if (cleanPhone.startsWith("+")) {
        const parts = cleanPhone.split(" ");
        if (parts.length > 1) {
          setCountryCode(parts[0]);
          setPhone(formatPhoneForCountry(parts.slice(1).join(""), parts[0]));
        } else {
          setPhone(formatPhoneForCountry(cleanPhone, "+223"));
        }
      } else {
        setPhone(formatPhoneForCountry(cleanPhone, "+223"));
      }
    }
  }, [isOpen, isAuthenticated, user]);

  // Initialiser la pré-sélection à l'ouverture depuis /tarifs
  useEffect(() => {
    if (!isOpen) return;
    setSubmitError("");
    setCreatedBooking(null);
    setSelectedSlotStart("");
    setTimeSlot("");

    const s = (preselectedService || "").toLowerCase();

    if (initialNeedType === "STUDIO_VISIT" || s.includes("visite")) {
      setBaseFormula("STUDIO_VISIT");
      setStudioLocation("STUDIO_PRINCIPAL");
      setDurationHours(0.5);
      setIncludeTeaser(false);
      setIncludeBranding(false);
      setReelsCount(0);
      setPreferredDate(getDefaultVisitIsoDate());
      setCurrentStep(2);
      return;
    }

    setCurrentStep(1);
    if (!preselectedService) return;

    if (s.includes("générique") || s.includes("generique") || s.includes("habillage")) {
      setBaseFormula("OPTIONS_ONLY");
      setIncludeTeaser(false);
      setIncludeBranding(true);
      setReelsCount(0);
    } else if (s.includes("reel") || s.includes("short") || s.includes("extrait")) {
      setBaseFormula("OPTIONS_ONLY");
      setIncludeTeaser(false);
      setIncludeBranding(false);
      setReelsCount(1);
    } else if (s.includes("express") || s.includes("prêt à diffuser") || s.includes("pret a diffuser")) {
      setBaseFormula("EXPRESS");
      setIncludeTeaser(s.includes("teaser"));
      setIncludeBranding(false);
      setReelsCount(0);
      setDurationHours((prev) => (prev < 1 ? 2 : prev));
    } else {
      setBaseFormula("BRUT");
      setIncludeTeaser(false);
      setIncludeBranding(false);
      setReelsCount(0);
      setDurationHours((prev) => (prev < 1 ? 2 : prev));
    }

    if (s.includes("conférence") || s.includes("conference")) {
      setStudioLocation("SALLE_CONFERENCE");
    } else if (s.includes("extérieur") || s.includes("exterieur")) {
      setStudioLocation("EXTERIEUR");
    } else {
      // Salle VIP est en cours d'aménagement → toujours repli sur Studio Principal
      setStudioLocation("STUDIO_PRINCIPAL");
    }
  }, [isOpen, preselectedService, initialNeedType]);

  const isStudioSession = baseFormula === "BRUT" || baseFormula === "EXPRESS";
  const isStudioVisit = baseFormula === "STUDIO_VISIT";
  const needsCalendarSlots = isStudioSession || isStudioVisit;
  const effectiveTeaser = baseFormula === "EXPRESS" && includeTeaser;

  // Vérifier les créneaux disponibles façon Calendly via GET /api/studio/availability
  useEffect(() => {
    if (!isOpen || !needsCalendarSlots || !preferredDate) {
      setAvailability(null);
      setAvailabilityError("");
      return;
    }
    let active = true;
    setLoadingAvailability(true);
    setAvailabilityError("");

    const params = new URLSearchParams({
      date: preferredDate,
      room: isStudioVisit ? "STUDIO_PRINCIPAL" : studioLocation,
      duration: String(durationHours),
    });
    if (isStudioVisit) {
      params.set("type", "STUDIO_VISIT");
    }

    fetchApi<StudioAvailabilityResponse>(`/studio/availability?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        const data = res?.data || null;
        setAvailability(data);

        if (data && Array.isArray(data.slots)) {
          if (selectedSlotStart && selectedSlotStart !== "ACCORD_COMMUN") {
            const matching = data.slots.find((sl) => sl.start === selectedSlotStart);
            if (!matching || !matching.available) {
              const firstAvail = data.slots.find((sl) => sl.available);
              if (firstAvail) {
                const endTime = computeSlotEndTime(firstAvail.start, durationHours);
                setSelectedSlotStart(firstAvail.start);
                setTimeSlot(endTime ? `${firstAvail.start}-${endTime}` : firstAvail.start);
              } else {
                setSelectedSlotStart("");
                setTimeSlot("");
              }
            } else {
              const endTime = computeSlotEndTime(matching.start, durationHours);
              setTimeSlot(endTime ? `${matching.start}-${endTime}` : matching.start);
            }
          } else if (!selectedSlotStart) {
            const firstAvail = data.slots.find((sl) => sl.available);
            if (firstAvail) {
              const endTime = computeSlotEndTime(firstAvail.start, durationHours);
              setSelectedSlotStart(firstAvail.start);
              setTimeSlot(endTime ? `${firstAvail.start}-${endTime}` : firstAvail.start);
            }
          }
        }
      })
      .catch((err) => {
        if (!active) return;
        setAvailability(null);
        setAvailabilityError(err?.message || "Impossible de vérifier les créneaux disponibles.");
      })
      .finally(() => {
        if (active) setLoadingAvailability(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, needsCalendarSlots, isStudioVisit, preferredDate, studioLocation, durationHours]);

  // Associer dynamiquement les offres serveur (sans jamais bloquer le calcul si absentes)
  const brutOffer = useMemo(
    () =>
      serverOffers.find(
        (o) => o.type === "PACKAGE" && o.name?.toLowerCase().includes("brut")
      ) || null,
    [serverOffers]
  );

  const expressOffer = useMemo(
    () =>
      serverOffers.find(
        (o) => o.type === "PACKAGE" && o.name?.toLowerCase().includes("express")
      ) || null,
    [serverOffers]
  );

  const brandingOffer = useMemo(
    () =>
      serverOffers.find(
        (o) =>
          o.type === "SERVICE" &&
          (o.name?.toLowerCase().includes("générique") ||
            o.name?.toLowerCase().includes("generique") ||
            o.name?.toLowerCase().includes("habillage"))
      ) || null,
    [serverOffers]
  );

  const reelOffer = useMemo(
    () =>
      serverOffers.find(
        (o) =>
          o.type === "SERVICE" &&
          (o.name?.toLowerCase().includes("reel") ||
            o.name?.toLowerCase().includes("extrait"))
      ) || null,
    [serverOffers]
  );

  const brutRates = useMemo(
    () => extractSpaceRatesFromOffer(brutOffer, DEFAULT_BRUT_RATES),
    [brutOffer]
  );

  const expressRates = useMemo(
    () => extractSpaceRatesFromOffer(expressOffer, DEFAULT_EXPRESS_RATES),
    [expressOffer]
  );

  const activeSpaceRates = baseFormula === "EXPRESS" ? expressRates : brutRates;
  const brandingPrice = useMemo(
    () => parseFcfaAmount(brandingOffer?.price) || DEFAULT_BRANDING_PRICE,
    [brandingOffer]
  );
  const reelUnitPrice = useMemo(
    () => parseFcfaAmount(reelOffer?.price) || DEFAULT_REEL_UNIT_PRICE,
    [reelOffer]
  );

  // Calcul tarifaire réel en direct (toujours chiffré, ligne par ligne)
  const pricing = useMemo(() => {
    const items: Array<{ id: string; label: string; detail: string; amount: number }> = [];

    const activeFormulaTitle =
      baseFormula === "EXPRESS"
        ? expressOffer?.name || "Formule Express — Prêt à diffuser"
        : baseFormula === "BRUT"
        ? brutOffer?.name || "Enregistrement Brut"
        : "Option seule (sans session studio)";

    const activeSpace =
      STUDIO_LOCATIONS.find((l) => l.id === studioLocation) || STUDIO_LOCATIONS[0];
    const hourlyRate = isStudioSession
      ? activeSpaceRates[studioLocation] ||
        (baseFormula === "EXPRESS" ? 35000 : 20000)
      : 0;

    if (isStudioSession) {
      const sessionAmount = hourlyRate * durationHours;
      items.push({
        id: "session",
        label: `${activeFormulaTitle} — ${activeSpace.title}`,
        detail: `${durationHours}h × ${formatFcfa(hourlyRate)}/h`,
        amount: sessionAmount,
      });
    }

    if (effectiveTeaser) {
      const teaserAmount = EXPRESS_TEASER_HOURLY_EXTRA * durationHours;
      items.push({
        id: "teaser",
        label: "Option Teaser",
        detail: `${durationHours}h × +${formatFcfa(EXPRESS_TEASER_HOURLY_EXTRA)}/h`,
        amount: teaserAmount,
      });
    }

    if (includeBranding) {
      items.push({
        id: "branding",
        label: "Générique & Habillage animé personnalisé",
        detail: "Forfait unique",
        amount: brandingPrice,
      });
    }

    if (reelsCount > 0) {
      const reelsAmount = reelUnitPrice * reelsCount;
      items.push({
        id: "reels",
        label: `Extraits / Reels supplémentaires (×${reelsCount})`,
        detail: `${reelsCount} × ${formatFcfa(reelUnitPrice)}`,
        amount: reelsAmount,
      });
    }

    const total = items.reduce((acc, item) => acc + item.amount, 0);

    return {
      items,
      total,
      hourlyRate,
      activeFormulaTitle,
      activeSpace,
      formattedTotal: formatFcfa(total),
    };
  }, [
    baseFormula,
    brutOffer,
    expressOffer,
    studioLocation,
    activeSpaceRates,
    isStudioSession,
    durationHours,
    effectiveTeaser,
    includeBranding,
    brandingPrice,
    reelsCount,
    reelUnitPrice,
  ]);

  // Offre serveur principale associée (pour le backend)
  const primaryServerOffer = useMemo(() => {
    if (baseFormula === "BRUT") return brutOffer;
    if (baseFormula === "EXPRESS") return expressOffer;
    if (includeBranding && reelsCount === 0) return brandingOffer;
    if (!includeBranding && reelsCount > 0) return reelOffer;
    return brandingOffer || reelOffer || null;
  }, [baseFormula, brutOffer, expressOffer, brandingOffer, reelOffer, includeBranding, reelsCount]);

  // Type de besoin backend compatible
  const derivedNeedType: StudioNeedType = useMemo(() => {
    if (baseFormula === "BRUT") return "AUDIO_PODCAST";
    if (baseFormula === "EXPRESS") return "VIDEO_PODCAST";
    if (reelsCount > 0 && !includeBranding) return "SNIPPETS";
    return "CUSTOM";
  }, [baseFormula, reelsCount, includeBranding]);

  useEscapeDismiss(isOpen, onClose, !isSubmitting);

  if (!isOpen) return null;

  // Validation par étape
  const canGoToStep2 = () => {
    if (isStudioSession) return durationHours > 0;
    return includeBranding || reelsCount > 0;
  };

  const canGoToStep3 = () => {
    if (isStudioSession && preferredDate) {
      return Boolean(timeSlot && !bookedSlots.includes(timeSlot));
    }
    return true;
  };

  const canSubmit = () => {
    return Boolean(
      contactName.trim() &&
        email.trim() &&
        isPhoneValidForCountry(phone, countryCode) &&
        pricing.total > 0
    );
  };

  const isCommonAgreement = Boolean(
    preferredDate &&
      (isWeekendIsoDate(preferredDate) ||
        (isStudioSession &&
          (timeSlot === "ACCORD_COMMUN" || preferredHour === "Sur accord commun")))
  );

  // Message WhatsApp & Email structuré, propre et adapté aux prestations choisies
  const buildExternalSummaryText = (reference?: string) => {
    const sections: string[] = [];

    sections.push(
      isStudioSession
        ? "Bonjour Bamako Podcast 👋\nJe souhaite réserver une session studio."
        : "Bonjour Bamako Podcast 👋\nJe souhaite commander une prestation studio."
    );

    if (reference) {
      sections.push(`*Référence :* ${reference}`);
    }

    // 1. Formule & Espace / Durée
    const prestationLines: string[] = ["*Prestation choisie*"];
    prestationLines.push(`• Formule : ${pricing.activeFormulaTitle}`);
    if (isStudioSession) {
      prestationLines.push(
        `• Espace : ${pricing.activeSpace.title} (${formatFcfa(pricing.hourlyRate)}/h)`
      );
      prestationLines.push(
        `• Durée : ${durationHours}h • ${participantsCount} participant${
          participantsCount > 1 ? "s" : ""
        }`
      );
      prestationLines.push(
        `• Sous-total session : ${formatFcfa(pricing.hourlyRate * durationHours)}`
      );
    }
    sections.push(prestationLines.join("\n"));

    // 2. Options cochées avec quantités
    const optionLines: string[] = [];
    const plusPrefix = isStudioSession ? "+" : "";

    if (effectiveTeaser) {
      const teaserTotal = EXPRESS_TEASER_HOURLY_EXTRA * durationHours;
      optionLines.push(
        `• Option Teaser : ${plusPrefix}${formatFcfa(teaserTotal)} (${durationHours}h × ${formatFcfa(
          EXPRESS_TEASER_HOURLY_EXTRA
        )}/h)`
      );
    }

    if (includeBranding) {
      optionLines.push(
        `• Générique & Habillage animé personnalisé : ${plusPrefix}${formatFcfa(
          brandingPrice
        )} (forfait unique)`
      );
    }

    if (reelsCount > 0) {
      const reelsTotal = reelUnitPrice * reelsCount;
      const ratioText = aspectRatios.join(", ");
      const subText = subtitlesNeeded ? "sous-titres inclus" : "sans sous-titres";
      optionLines.push(
        `• Extraits / Reels supplémentaires : ${reelsCount} unité${
          reelsCount > 1 ? "s" : ""
        } — ${plusPrefix}${formatFcfa(reelsTotal)} (${formatFcfa(
          reelUnitPrice
        )}/unité, format ${ratioText}, ${subText})`
      );
    }

    if (optionLines.length > 0) {
      const optionsTitle = isStudioSession
        ? "*Options complémentaires*"
        : "*Options sélectionnées*";
      sections.push([optionsTitle, ...optionLines].join("\n"));
    }

    // 3. Date souhaitée (uniquement si renseignée)
    if (preferredDate) {
      const dateLines: string[] = ["*Date souhaitée*"];
      const weekendNote = isWeekendIsoDate(preferredDate)
        ? " (Week-end — sur accord commun)"
        : "";
      dateLines.push(`• Date : ${formatDateFr(preferredDate)}${weekendNote}`);

      if (isStudioSession) {
        const slotLabel = TIME_SLOTS.find((s) => s.id === timeSlot)?.label || timeSlot;
        const agreementTag =
          timeSlot === "ACCORD_COMMUN" || preferredHour === "Sur accord commun"
            ? " (Sur accord commun)"
            : "";
        dateLines.push(
          preferredHour !== "Sur accord commun"
            ? `• Créneau : ${slotLabel} • Début : ${preferredHour}${agreementTag}`
            : `• Créneau : ${slotLabel}`
        );
      }
      sections.push(dateLines.join("\n"));
    }

    // 4. Total estimé réel
    sections.push(`*Total estimé : ${pricing.formattedTotal}*`);

    // 5. Coordonnées du client
    const contactLines: string[] = ["*Coordonnées du client*"];
    contactLines.push(`• Nom : ${contactName.trim()}`);
    if (podcastName.trim()) contactLines.push(`• Émission : ${podcastName.trim()}`);
    if (company.trim()) contactLines.push(`• Organisation : ${company.trim()}`);
    contactLines.push(`• Téléphone : ${countryCode} ${phone.trim()}`);
    contactLines.push(`• Email : ${email.trim()}`);
    sections.push(contactLines.join("\n"));

    // 6. Fichiers & Notes si renseignés
    const extraLines: string[] = [];
    if (mediaFilesUrl.trim()) {
      extraLines.push(`• Lien fichiers : ${mediaFilesUrl.trim()}`);
    }
    if (notes.trim()) {
      extraLines.push(`• Précisions : ${notes.trim()}`);
    }
    if (extraLines.length > 0) {
      sections.push(["*Informations complémentaires*", ...extraLines].join("\n"));
    }

    return sections.join("\n\n");
  };

  const submitBookingWithChannel = async (channel: "EMAIL" | "WHATSAPP") => {
    if (!canSubmit()) {
      const rule = getCountryRule(countryCode);
      setSubmitError(
        `Veuillez renseigner votre nom, un email valide et un numéro ${rule.name} valide (${rule.minDigits} chiffres, ex: ${rule.placeholder}).`
      );
      return;
    }

    setIsSubmitting(true);
    setSubmitError("");

    try {
      const optionTokens: string[] = [];
      if (baseFormula === "EXPRESS") optionTokens.push("MULTI_CAM");
      if (effectiveTeaser) optionTokens.push("TEASER");
      if (includeBranding) optionTokens.push("CUSTOM_BRANDING");
      if (reelsCount > 0) optionTokens.push(`REELS_x${reelsCount}`);

      const breakdownSummary = pricing.items
        .map((item) => `- ${item.label} (${item.detail}) : ${formatFcfa(item.amount)}`)
        .join("\n");

      const composedNotes = [
        `[Détail prestation]\n${breakdownSummary}\nTotal estimé : ${pricing.formattedTotal}`,
        isStudioSession && preferredDate
          ? `[Heure de début souhaitée : ${preferredHour}]`
          : null,
        isCommonAgreement
          ? "[Demande hors ouverture standard — à valider sur accord commun avec le studio]"
          : null,
        notes.trim() ? `[Notes client]\n${notes.trim()}` : null,
      ]
        .filter(Boolean)
        .join("\n\n");

      const payload = {
        needType: derivedNeedType,
        offerId: primaryServerOffer?.id || undefined,
        contactName: contactName.trim(),
        podcastName: podcastName.trim() || undefined,
        company: company.trim() || undefined,
        email: email.trim(),
        phone: extractDigits(phone),
        countryCode,
        preferredDate: preferredDate || undefined,
        timeSlot: isStudioSession && preferredDate ? timeSlot : undefined,
        durationHours: isStudioSession ? durationHours : undefined,
        participantsCount: isStudioSession ? participantsCount : undefined,
        studioLocation: isStudioSession ? studioLocation : undefined,
        shootingNeeds: optionTokens.length > 0 ? optionTokens.join(",") : undefined,
        mediaFilesUrl: mediaFilesUrl.trim() || undefined,
        snippetsCount: reelsCount > 0 ? reelsCount : undefined,
        aspectRatios: reelsCount > 0 ? aspectRatios : undefined,
        subtitlesNeeded: reelsCount > 0 ? subtitlesNeeded : undefined,
        notes: composedNotes || undefined,
        estimatedPrice: pricing.formattedTotal,
      };

      const res = await fetchApi("/studio/bookings", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (!res.success || !res.data) {
        throw new Error(
          res.error?.message ||
            res.message ||
            "Impossible d'enregistrer votre demande Studio."
        );
      }

      captureEvent("studio_booking_submitted");
      setCreatedBooking(res.data);
      setCurrentStep(4);

      if (channel === "WHATSAPP") {
        const msg = buildExternalSummaryText(res.data.reference);
        window.open(
          `https://wa.me/${STUDIO_WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`,
          "_blank",
          "noopener,noreferrer"
        );
      }
    } catch (err: any) {
      setSubmitError(
        err.message || "Une erreur est survenue lors de l'enregistrement de votre demande."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNext = () => {
    setSubmitError("");
    if (currentStep === 1 && canGoToStep2()) {
      setCurrentStep(2);
    } else if (currentStep === 2 && canGoToStep3()) {
      setCurrentStep(3);
    }
  };

  const handleBack = () => {
    setSubmitError("");
    if (currentStep === 3) setCurrentStep(2);
    else if (currentStep === 2) setCurrentStep(1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitBookingWithChannel("EMAIL");
  };

  const handleCloseAndReset = () => {
    setCurrentStep(1);
    setSubmitError("");
    setCreatedBooking(null);
    onClose();
  };

  const handleSelectBaseFormula = (formulaId: BaseFormulaId) => {
    setBaseFormula(formulaId);
    if (formulaId !== "EXPRESS") {
      setIncludeTeaser(false);
    }
    if (formulaId === "OPTIONS_ONLY" && !includeBranding && reelsCount === 0) {
      setIncludeBranding(true);
    }
  };

  const toggleReelsOption = () => {
    setReelsCount((prev) => (prev > 0 ? 0 : 1));
  };

  return (
    <ClientPortal>
      <div
        onPointerDown={backdropPointerDown(handleCloseAndReset, !isSubmitting)}
        className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm animate-fade-in select-none overflow-y-auto"
      >
        <div className="relative w-full max-w-2xl bg-[#121212] border border-[#262626] rounded-3xl p-5 sm:p-7 text-white shadow-2xl my-auto space-y-5">
          {/* Header & Fil d'ariane */}
          <div className="flex items-start justify-between border-b border-[#202020] pb-4 gap-3">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-[#1C1C1C] text-[#FFBF00] border border-[#2E2E2E] shrink-0">
                  <Mic className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-xl font-bold text-white leading-tight">
                    Réserver le Studio Bamako Podcast
                  </h2>
                  <p className="text-xs text-[#8E8E8E]">
                    Composez votre formule sur mesure avec estimation immédiate.
                  </p>
                </div>
              </div>

              {currentStep !== 4 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-2 text-[11px] sm:text-xs">
                  <span
                    className={`flex items-center gap-1.5 font-semibold px-2.5 py-1 rounded-lg ${
                      currentStep === 1
                        ? "bg-[#FFBF00] text-black font-bold"
                        : "bg-[#1E1E1E] text-[#8E8E8E]"
                    }`}
                  >
                    1. Formule & Options
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#555]" />
                  <span
                    className={`flex items-center gap-1.5 font-semibold px-2.5 py-1 rounded-lg ${
                      currentStep === 2
                        ? "bg-[#FFBF00] text-black font-bold"
                        : "bg-[#1E1E1E] text-[#8E8E8E]"
                    }`}
                  >
                    2. Planning & Détails
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#555]" />
                  <span
                    className={`flex items-center gap-1.5 font-semibold px-2.5 py-1 rounded-lg ${
                      currentStep === 3
                        ? "bg-[#FFBF00] text-black font-bold"
                        : "bg-[#1E1E1E] text-[#8E8E8E]"
                    }`}
                  >
                    3. Coordonnées
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleCloseAndReset}
              className="p-2 rounded-xl text-[#777] hover:text-white hover:bg-[#202020] transition-colors shrink-0 cursor-pointer"
              aria-label="Fermer la modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Message d'erreur global */}
          {submitError && (
            <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-800/60 text-red-200 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{submitError}</span>
            </div>
          )}

          {/* ========================================================================= */}
          {/* ÉTAPE 1 : FORMULE DE BASE + ESPACE & DURÉE + OPTIONS COMPLÉMENTAIRES     */}
          {/* ========================================================================= */}
          {currentStep === 1 && (
            <div className="space-y-5 animate-fade-in">
              {/* 1A. Formule de base */}
              <div className="space-y-2">
                <div>
                  <h3 className="text-sm font-bold text-white">1. Choisissez votre formule de base</h3>
                  <p className="text-xs text-[#8E8E8E]">
                    Sélectionnez une captation studio ou commandez uniquement des options à la carte.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {BASE_FORMULAS.map((formula) => {
                    const isSelected = baseFormula === formula.id;
                    const IconComp =
                      formula.id === "BRUT"
                        ? Mic
                        : formula.id === "EXPRESS"
                        ? Video
                        : Sparkles;
                    return (
                      <button
                        key={formula.id}
                        type="button"
                        onClick={() => handleSelectBaseFormula(formula.id)}
                        className={`relative p-3.5 rounded-2xl border text-left transition-all flex flex-col justify-between gap-2.5 cursor-pointer ${
                          isSelected
                            ? "bg-[#1C1810] border-[#FFBF00] ring-1 ring-[#FFBF00]/30 shadow-lg"
                            : "bg-[#161616] border-[#262626] hover:bg-[#1B1B1B] hover:border-[#3A3A3A]"
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`p-2 rounded-xl ${
                                isSelected
                                  ? "bg-[#FFBF00]/20 text-[#FFBF00]"
                                  : "bg-[#222222] text-[#AAA]"
                              }`}
                            >
                              <IconComp className="w-4 h-4" />
                            </span>
                            {formula.badge && (
                              <span className="px-2 py-0.5 rounded-full bg-[#FFBF00] text-[#0B0B0B] text-[10px] font-black uppercase tracking-wide">
                                {formula.badge}
                              </span>
                            )}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-white leading-snug">
                              {formula.shortTitle}
                            </p>
                            <p className="text-[11px] text-[#8A8A8A] mt-1 leading-snug">
                              {formula.tagline}
                            </p>
                          </div>
                        </div>

                        <span className="text-[11px] font-mono font-bold text-[#FFBF00] pt-1 border-t border-[#262626]">
                          {formula.startingLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 1B. Espace & Durée (uniquement pour Brut ou Express) */}
              {isStudioSession && (
                <div className="space-y-4 pt-1">
                  {/* Choix de l'espace */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-[#FFBF00]" />
                      <span>2. Espace de tournage</span>
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {STUDIO_LOCATIONS.map((loc) => {
                        const rate = activeSpaceRates[loc.id];
                        const isSelected = studioLocation === loc.id;
                        return (
                          <button
                            key={loc.id}
                            type="button"
                            onClick={() => setStudioLocation(loc.id)}
                            className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between gap-1.5 cursor-pointer ${
                              isSelected
                                ? "bg-[#1C1810] border-[#FFBF00] text-white"
                                : "bg-[#171717] border-[#2A2A2A] text-[#CCCCCC] hover:border-[#444444]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="flex items-center gap-2 min-w-0">
                                <span className="p-1 rounded-lg bg-[#222222] shrink-0">
                                  {getSpaceIcon(loc.id)}
                                </span>
                                <span className="text-xs font-bold text-white leading-snug">
                                  {loc.title}
                                </span>
                              </span>
                              <span className="text-xs font-mono font-black text-[#FFBF00] shrink-0 whitespace-nowrap">
                                {formatFcfa(rate)}/h
                              </span>
                            </div>
                            <p className="text-[10px] text-[#888888] leading-snug pl-7">
                              {loc.subtitle}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Choix de la durée */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#FFBF00]" />
                        <span>3. Durée de la session</span>
                      </label>
                      <span className="text-[11px] font-mono text-[#FFBF00] font-semibold">
                        {durationHours}h × {formatFcfa(pricing.hourlyRate)}/h ={" "}
                        {formatFcfa(pricing.hourlyRate * durationHours)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {DURATION_CHOICES.map((d) => (
                        <button
                          key={d.v}
                          type="button"
                          onClick={() => setDurationHours(d.v)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                            durationHours === d.v
                              ? "bg-[#FFBF00] text-black border-[#FFBF00]"
                              : "bg-[#181818] text-[#CCCCCC] border-[#2E2E2E] hover:border-[#4A4A4A]"
                          }`}
                        >
                          {d.l}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 1C. Options complémentaires (multi-sélection cohérente) */}
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-white flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#FFBF00]" />
                    <span>
                      {isStudioSession
                        ? "4. Options complémentaires (cumulables)"
                        : "2. Sélectionnez vos options (cumulables)"}
                    </span>
                  </label>
                  <span className="text-[10px] text-[#888888]">
                    {isStudioSession ? "Facultatif" : "Au moins 1 option requise"}
                  </span>
                </div>

                <div className="space-y-2">
                  {/* Option Teaser — uniquement si Formule Express */}
                  {baseFormula === "EXPRESS" && (
                    <button
                      type="button"
                      onClick={() => setIncludeTeaser((prev) => !prev)}
                      className={`w-full p-3.5 rounded-2xl border text-left transition-all flex items-start justify-between gap-3 cursor-pointer ${
                        includeTeaser
                          ? "bg-[#1C1810] border-[#FFBF00]"
                          : "bg-[#161616] border-[#282828] hover:border-[#3D3D3D]"
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                            includeTeaser
                              ? "bg-[#FFBF00] border-[#FFBF00] text-black"
                              : "bg-[#1F1F1F] border-[#3B3B3B] text-transparent"
                          }`}
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white">
                            Option Teaser (Formule Express)
                          </p>
                          <p className="text-[11px] text-[#8E8E8E] mt-0.5 leading-snug">
                            Teaser dynamique livré avec votre épisode prêt à diffuser.
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-xs font-mono font-bold text-[#FFBF00] block whitespace-nowrap">
                          +{formatFcfa(EXPRESS_TEASER_HOURLY_EXTRA)}/h
                        </span>
                        <span className="text-[10px] text-[#9A9A9A] block mt-0.5 whitespace-nowrap">
                          +{formatFcfa(EXPRESS_TEASER_HOURLY_EXTRA * durationHours)} ({durationHours}h)
                        </span>
                      </div>
                    </button>
                  )}

                  {/* Générique & Habillage animé personnalisé */}
                  <button
                    type="button"
                    onClick={() => setIncludeBranding((prev) => !prev)}
                    className={`w-full p-3.5 rounded-2xl border text-left transition-all flex items-start justify-between gap-3 cursor-pointer ${
                      includeBranding
                        ? "bg-[#1C1810] border-[#FFBF00]"
                        : "bg-[#161616] border-[#282828] hover:border-[#3D3D3D]"
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          includeBranding
                            ? "bg-[#FFBF00] border-[#FFBF00] text-black"
                            : "bg-[#1F1F1F] border-[#3B3B3B] text-transparent"
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white">
                          Générique & Habillage animé personnalisé
                        </p>
                        <p className="text-[11px] text-[#8E8E8E] mt-0.5 leading-snug">
                          Intro/outro animée, synthés et transitions réutilisables sur tous vos épisodes.
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs font-mono font-bold text-[#FFBF00] block whitespace-nowrap">
                        {isStudioSession ? "+" : ""}
                        {formatFcfa(brandingPrice)}
                      </span>
                      <span className="text-[10px] text-[#9A9A9A] block mt-0.5 whitespace-nowrap">
                        Forfait unique
                      </span>
                    </div>
                  </button>

                  {/* Extraits / Reels supplémentaires avec quantité */}
                  <div
                    className={`p-3.5 rounded-2xl border transition-all space-y-3 ${
                      reelsCount > 0
                        ? "bg-[#1C1810] border-[#FFBF00]"
                        : "bg-[#161616] border-[#282828] hover:border-[#3D3D3D]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={toggleReelsOption}
                        className="flex items-start gap-3 text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <span
                          className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                            reelsCount > 0
                              ? "bg-[#FFBF00] border-[#FFBF00] text-black"
                              : "bg-[#1F1F1F] border-[#3B3B3B] text-transparent"
                          }`}
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white">
                            Extraits / Reels supplémentaires
                          </p>
                          <p className="text-[11px] text-[#8E8E8E] mt-0.5 leading-snug">
                            Format vertical 9:16 avec sous-titres dynamiques (TikTok, Reels, Shorts).
                          </p>
                        </div>
                      </button>

                      <div className="text-right shrink-0">
                        <span className="text-xs font-mono font-bold text-[#FFBF00] block whitespace-nowrap">
                          {formatFcfa(reelUnitPrice)} / unité
                        </span>
                        {reelsCount > 0 && (
                          <span className="text-[10px] text-[#E6C766] font-semibold block mt-0.5 whitespace-nowrap">
                            {isStudioSession ? "+" : ""}
                            {formatFcfa(reelUnitPrice * reelsCount)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Contrôle quantité */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pl-8 pt-2 border-t border-[#262626]">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-[#AAAAAA] mr-1">Quantité :</span>
                        <button
                          type="button"
                          onClick={() => setReelsCount((c) => Math.max(0, c - 1))}
                          disabled={reelsCount === 0}
                          className="w-7 h-7 rounded-lg bg-[#222222] hover:bg-[#2F2F2F] disabled:opacity-40 text-white flex items-center justify-center transition-colors cursor-pointer"
                          aria-label="Diminuer le nombre d'extraits"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center font-mono text-xs font-black text-white">
                          {reelsCount}
                        </span>
                        <button
                          type="button"
                          onClick={() => setReelsCount((c) => Math.min(30, c + 1))}
                          className="w-7 h-7 rounded-lg bg-[#222222] hover:bg-[#2F2F2F] text-white flex items-center justify-center transition-colors cursor-pointer"
                          aria-label="Augmenter le nombre d'extraits"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {[1, 3, 5, 10].map((qty) => (
                          <button
                            key={qty}
                            type="button"
                            onClick={() => setReelsCount(qty)}
                            className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                              reelsCount === qty
                                ? "bg-[#FFBF00] text-black border-[#FFBF00]"
                                : "bg-[#1B1B1B] text-[#BBBBBB] border-[#2E2E2E] hover:border-[#4A4A4A]"
                            }`}
                          >
                            {qty}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bandeau Total estimé en direct */}
              <div className="p-4 rounded-2xl bg-[#161616] border border-[#2B2B2B] space-y-2.5">
                {pricing.items.length > 0 ? (
                  <>
                    <div className="space-y-1.5">
                      {pricing.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 text-[11px]"
                        >
                          <span className="text-[#BDBDBD] min-w-0 truncate">
                            {item.label}{" "}
                            <span className="text-[#7A7A7A]">({item.detail})</span>
                          </span>
                          <span className="font-mono font-semibold text-white shrink-0">
                            {formatFcfa(item.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="pt-2.5 border-t border-[#262626] flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#CCCCCC]">Total estimé en direct</span>
                      <span className="text-base sm:text-lg font-mono font-black text-[#FFBF00]">
                        {pricing.formattedTotal}
                      </span>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-amber-300 font-medium">
                    Sélectionnez au moins une option (Générique & Habillage ou Extraits/Reels) pour continuer.
                  </p>
                )}
              </div>

              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={!canGoToStep2()}
                  className="px-6 py-2.5 rounded-xl bg-[#FFBF00] hover:bg-[#E6AC00] disabled:opacity-40 text-black font-black text-xs transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <span>Étape suivante : Planning & Détails</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* ÉTAPE 2 : PLANNING & DÉTAILS PRATIQUES                                    */}
          {/* ========================================================================= */}
          {currentStep === 2 && (
            <div className="space-y-5 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white mb-0.5">
                    Planning & Détails pratiques
                  </h3>
                  <p className="text-xs text-[#8E8E8E]">
                    Indiquez une date si vous en avez une, sinon nous conviendrons ensemble du créneau.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold px-3 py-1 rounded-lg bg-[#1C1810] text-[#FFBF00] border border-[#FFBF00]/40">
                  Total : {pricing.formattedTotal}
                </span>
              </div>

              {/* Date souhaitée (optionnelle) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#CCC] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#FFBF00]" />
                    <span>
                      {isStudioSession
                        ? "Date de session souhaitée (optionnelle • Lun — Ven standard)"
                        : "Date / échéance souhaitée (optionnelle)"}
                    </span>
                  </label>
                  {preferredDate && (
                    <button
                      type="button"
                      onClick={() => setPreferredDate("")}
                      className="text-[11px] text-[#999] hover:text-white underline cursor-pointer"
                    >
                      Effacer la date
                    </button>
                  )}
                </div>
                <StudioDatePicker
                  value={preferredDate}
                  onChange={(iso) => setPreferredDate(iso)}
                />
                {!preferredDate && (
                  <p className="text-[11px] text-[#7E7E7E]">
                    Vous pouvez laisser la date vide : notre équipe vous proposera les prochains créneaux disponibles.
                  </p>
                )}
              </div>

              {/* Créneau horaire (uniquement si session studio + date choisie) */}
              {isStudioSession && preferredDate && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-[#CCC] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#FFBF00]" />
                      <span>Créneau horaire (09h00 — 18h00 en standard)</span>
                    </label>
                    {loadingAvailability && (
                      <span className="text-[10px] text-[#FFBF00]">
                        Vérification des disponibilités...
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {TIME_SLOTS.map((slot) => {
                      const isBooked = bookedSlots.includes(slot.id);
                      const isSelected = timeSlot === slot.id && !isBooked;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          disabled={isBooked}
                          onClick={() => {
                            setTimeSlot(slot.id);
                            if (!slot.hours.includes(preferredHour)) {
                              setPreferredHour(slot.hours[0]);
                            }
                          }}
                          className={`px-3 py-2.5 rounded-xl border text-left text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                            isBooked
                              ? "bg-[#141414] border-[#222222] text-[#555555] cursor-not-allowed line-through"
                              : isSelected
                              ? "bg-[#1C1810] border-[#FFBF00] text-white font-bold"
                              : "bg-[#181818] border-[#2E2E2E] text-[#CCCCCC] hover:border-[#444]"
                          }`}
                        >
                          <span className="truncate">{slot.label}</span>
                          {isBooked && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-950/60 text-red-400 border border-red-900/50 no-underline shrink-0">
                              Réservé
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-[#AAA]">
                        Heure de début souhaitée
                      </span>
                      <span className="text-[10px] text-[#777]">Standard : 09h00 — 18h00</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {STUDIO_START_HOURS.map((hour) => {
                        const mappedSlot = slotIdForHour(hour);
                        const isBooked =
                          bookedSlots.includes(mappedSlot) ||
                          bookedSlots.includes("JOURNEE");
                        const isSelected = preferredHour === hour && !isBooked;
                        return (
                          <button
                            key={hour}
                            type="button"
                            disabled={isBooked}
                            onClick={() => {
                              setPreferredHour(hour);
                              if (timeSlot !== "JOURNEE") {
                                setTimeSlot(mappedSlot);
                              }
                            }}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                              isBooked
                                ? "bg-[#141414] border-[#222222] text-[#4A4A4A] cursor-not-allowed line-through"
                                : isSelected
                                ? "bg-[#FFBF00] text-black border-[#FFBF00]"
                                : "bg-[#181818] text-[#CCCCCC] border-[#2E2E2E] hover:border-[#444]"
                            }`}
                          >
                            {hour}
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => {
                          setTimeSlot("ACCORD_COMMUN");
                          setPreferredHour("Sur accord commun");
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                          preferredHour === "Sur accord commun" || timeSlot === "ACCORD_COMMUN"
                            ? "bg-[#FFBF00] text-black border-[#FFBF00]"
                            : "bg-[#181818] text-amber-300 border-dashed border-amber-500/40 hover:border-amber-400"
                        }`}
                      >
                        Autre heure (accord commun)
                      </button>
                    </div>

                    {isCommonAgreement && (
                      <div className="p-2.5 rounded-xl bg-amber-950/30 border border-amber-500/30 text-[11px] text-amber-300">
                        Demande hors plage standard : ce jour ou cet horaire fera l&apos;objet d&apos;un accord commun avec notre régisseur.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Participants (si session studio) */}
              {isStudioSession && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#CCC] flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#FFBF00]" />
                    <span>Participants autour du micro</span>
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { v: 1, l: "1 (Solo)" },
                      { v: 2, l: "2" },
                      { v: 3, l: "3" },
                      { v: 4, l: "4" },
                      { v: 6, l: "5-6" },
                      { v: 8, l: "6+" },
                    ].map((p) => (
                      <button
                        key={p.v}
                        type="button"
                        onClick={() => setParticipantsCount(p.v)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          participantsCount === p.v
                            ? "bg-[#FFBF00] text-black border-[#FFBF00]"
                            : "bg-[#181818] text-[#CCC] border-[#2E2E2E] hover:border-[#444]"
                        }`}
                      >
                        {p.l}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Préférences Reels (si au moins 1 extrait sélectionné) */}
              {reelsCount > 0 && (
                <div className="p-3.5 rounded-2xl bg-[#161616] border border-[#262626] space-y-3">
                  <p className="text-xs font-bold text-white">
                    Préférences pour vos {reelsCount} extrait{reelsCount > 1 ? "s" : ""} / Reel
                    {reelsCount > 1 ? "s" : ""}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-[#CCC]">Format d&apos;export</label>
                      <div className="flex gap-1.5">
                        {["9:16", "1:1", "16:9"].map((ratio) => {
                          const active = aspectRatios.includes(ratio);
                          return (
                            <button
                              key={ratio}
                              type="button"
                              onClick={() => {
                                if (active) {
                                  if (aspectRatios.length > 1) {
                                    setAspectRatios(aspectRatios.filter((r) => r !== ratio));
                                  }
                                } else {
                                  setAspectRatios([...aspectRatios, ratio]);
                                }
                              }}
                              className={`flex-1 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                                active
                                  ? "bg-[#FFBF00] text-black border-[#FFBF00]"
                                  : "bg-[#181818] text-[#AAA] border-[#2E2E2E] hover:border-[#444]"
                              }`}
                            >
                              {ratio}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-[#CCC]">
                        Sous-titres dynamiques
                      </label>
                      <select
                        value={subtitlesNeeded ? "YES" : "NO"}
                        onChange={(e) => setSubtitlesNeeded(e.target.value === "YES")}
                        className="w-full bg-[#181818] border border-[#2E2E2E] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#FFBF00] transition-colors"
                      >
                        <option value="YES">Oui, sous-titres dynamiques inclus</option>
                        <option value="NO">Non, sans sous-titres</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Lien fichiers si Option seule ou Reels */}
              {(baseFormula === "OPTIONS_ONLY" || reelsCount > 0) && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#CCC]">
                    Lien vers vos fichiers / logo / épisode existant (Optionnel)
                  </label>
                  <input
                    type="url"
                    placeholder="https://drive.google.com/... ou lien YouTube / WeTransfer"
                    value={mediaFilesUrl}
                    onChange={(e) => setMediaFilesUrl(e.target.value)}
                    className="w-full bg-[#181818] border border-[#2E2E2E] rounded-xl px-3 py-2 text-xs text-white placeholder-[#606060] outline-none focus:border-[#FFBF00] transition-colors"
                  />
                </div>
              )}

              {/* Précisions libres */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#CCC]">
                  Précisions complémentaires (Optionnel)
                </label>
                <textarea
                  rows={2}
                  placeholder="Charte graphique, ambiance souhaitée, matériel spécifique ou horaire idéal..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-[#181818] border border-[#2E2E2E] rounded-xl px-3 py-2 text-xs text-white placeholder-[#606060] outline-none focus:border-[#FFBF00] transition-colors resize-none"
                />
              </div>

              {/* Navigation étape 2 */}
              <div className="pt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleBack}
                  className="px-4 py-2.5 rounded-xl bg-[#1E1E1E] hover:bg-[#282828] text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Retour</span>
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={!canGoToStep3()}
                  className="px-6 py-2.5 rounded-xl bg-[#FFBF00] hover:bg-[#E6AC00] text-black font-black text-xs transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <span>Étape suivante : Coordonnées</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* ÉTAPE 3 : RÉCAPITULATIF & COORDONNÉES DE CONTACT                          */}
          {/* ========================================================================= */}
          {currentStep === 3 && (
            <form onSubmit={handleSubmit} className="space-y-5 animate-fade-in">
              <div>
                <h3 className="text-sm font-bold text-white mb-0.5">
                  Récapitulatif & Coordonnées
                </h3>
                <p className="text-xs text-[#8E8E8E]">
                  Vérifiez votre estimation puis validez via WhatsApp ou Email.
                </p>
              </div>

              {/* Bloc récapitulatif détaillé */}
              <div className="p-4 rounded-2xl bg-[#161616] border border-[#262626] space-y-2.5 text-xs">
                <div className="space-y-1.5">
                  {pricing.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-3 text-[#D0D0D0]"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-white block">{item.label}</span>
                        <span className="text-[11px] text-[#8A8A8A]">{item.detail}</span>
                      </div>
                      <span className="font-mono font-bold text-white shrink-0">
                        {formatFcfa(item.amount)}
                      </span>
                    </div>
                  ))}
                </div>

                {preferredDate ? (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#222222] text-[#AAA]">
                    <span>Date souhaitée :</span>
                    <span className="text-white text-right">
                      <span className="capitalize">{formatDateFr(preferredDate)}</span>
                      {isStudioSession && (
                        <>
                          {" — "}
                          {TIME_SLOTS.find((s) => s.id === timeSlot)?.label.split("(")[0].trim()}
                          {preferredHour !== "Sur accord commun" ? ` • ${preferredHour}` : ""}
                        </>
                      )}
                      {isCommonAgreement && (
                        <span className="ml-1.5 text-amber-300 font-semibold">
                          (Sur accord commun)
                        </span>
                      )}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#222222] text-[#AAA]">
                    <span>Date souhaitée :</span>
                    <span className="text-[#CCCCCC]">À convenir avec l&apos;équipe</span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2.5 border-t border-[#282828]">
                  <span className="font-bold text-[#CCCCCC]">Total estimé :</span>
                  <strong className="text-base font-mono font-black text-[#FFBF00]">
                    {pricing.formattedTotal}
                  </strong>
                </div>
              </div>

              {isAuthenticated && user && (
                <div className="px-3 py-2 rounded-xl bg-[#1C1C1C] border border-[#2C2C2C] flex items-center justify-between text-xs text-[#8E8E8E]">
                  <span>Coordonnées préremplies depuis votre compte</span>
                  <span className="text-[#FFBF00] text-[11px] font-semibold">Connecté</span>
                </div>
              )}

              {/* Champs de contact */}
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#CCC]">
                      Nom et prénom du contact <span className="text-[#FFBF00]">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Cheick Diallo"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      className="w-full bg-[#181818] border border-[#2E2E2E] rounded-xl px-3 py-2 text-xs text-white placeholder-[#606060] outline-none focus:border-[#FFBF00] transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#CCC]">
                      Nom de l&apos;émission / podcast <span className="text-[#666]">(Optionnel)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Les Voix du Sahel"
                      value={podcastName}
                      onChange={(e) => setPodcastName(e.target.value)}
                      className="w-full bg-[#181818] border border-[#2E2E2E] rounded-xl px-3 py-2 text-xs text-white placeholder-[#606060] outline-none focus:border-[#FFBF00] transition-colors"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#CCC]">
                      Adresse Email <span className="text-[#FFBF00]">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="contact@exemple.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-[#181818] border border-[#2E2E2E] rounded-xl px-3 py-2 text-xs text-white placeholder-[#606060] outline-none focus:border-[#FFBF00] transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#CCC]">
                      Entreprise / Organisation <span className="text-[#666]">(Optionnel)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Studio Mali Media, Indépendant..."
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      className="w-full bg-[#181818] border border-[#2E2E2E] rounded-xl px-3 py-2 text-xs text-white placeholder-[#606060] outline-none focus:border-[#FFBF00] transition-colors"
                    />
                  </div>
                </div>

                {/* Téléphone */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-[#CCC]">
                      Numéro Téléphone / WhatsApp <span className="text-[#FFBF00]">*</span>
                    </label>
                    <span className="text-[10px] text-[#888]">
                      Format {getCountryRule(countryCode).name} :{" "}
                      {getCountryRule(countryCode).maxDigits} chiffres max
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={countryCode}
                      onChange={(e) => {
                        const nextDial = e.target.value;
                        setCountryCode(nextDial);
                        setPhone((prev) => formatPhoneForCountry(prev, nextDial));
                      }}
                      className="w-40 sm:w-44 bg-[#181818] border border-[#2E2E2E] rounded-xl px-2.5 py-2 text-xs text-white outline-none focus:border-[#FFBF00] transition-colors shrink-0"
                    >
                      {PHONE_COUNTRIES.map((c) => (
                        <option key={c.code} value={c.dial}>
                          {c.label}
                        </option>
                      ))}
                    </select>

                    <input
                      type="tel"
                      inputMode="numeric"
                      required
                      placeholder={getCountryRule(countryCode).placeholder}
                      value={phone}
                      onChange={(e) => setPhone(formatPhoneForCountry(e.target.value, countryCode))}
                      className="flex-1 bg-[#181818] border border-[#2E2E2E] rounded-xl px-3 py-2 text-xs text-white placeholder-[#606060] outline-none focus:border-[#FFBF00] transition-colors font-mono"
                    />
                  </div>
                  {phone && !isPhoneValidForCountry(phone, countryCode) && (
                    <p className="text-[11px] text-amber-400">
                      Veuillez saisir {getCountryRule(countryCode).minDigits} chiffres pour{" "}
                      {getCountryRule(countryCode).name} (ex:{" "}
                      {getCountryRule(countryCode).placeholder}).
                    </p>
                  )}
                </div>
              </div>

              <div className="p-3 bg-[#181818] border border-[#262626] rounded-xl text-[11px] text-[#888] leading-relaxed">
                ℹ️ <strong>Processus de validation :</strong> Aucun paiement immédiat. Notre équipe vérifie la disponibilité et vous confirme votre demande sous 24h par WhatsApp ou Email.
              </div>

              {/* Actions */}
              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleBack}
                  className="px-4 py-2.5 rounded-xl bg-[#1E1E1E] hover:bg-[#282828] text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Retour</span>
                </button>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <button
                    type="button"
                    disabled={!canSubmit() || isSubmitting}
                    onClick={() => submitBookingWithChannel("WHATSAPP")}
                    className="px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#20BD5A] text-black font-black text-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Réserver via WhatsApp</span>
                  </button>

                  <button
                    type="submit"
                    disabled={!canSubmit() || isSubmitting}
                    className="px-5 py-2.5 rounded-xl bg-[#FFBF00] hover:bg-[#E6AC00] text-black font-black text-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>{isSubmitting ? "Envoi..." : "Réserver par Email / Plateforme"}</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* ========================================================================= */}
          {/* ÉTAPE 4 : CONFIRMATION RÉELLE DU SERVEUR                                  */}
          {/* ========================================================================= */}
          {currentStep === 4 && createdBooking && (
            <div className="py-5 text-center space-y-4 animate-fade-in">
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 border-2 border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div className="space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Demande reçue — Dossier enregistré
                </span>
                <h3 className="text-xl font-bold text-white">Merci pour votre confiance !</h3>
                <p className="text-xs text-[#8E8E8E] max-w-md mx-auto leading-relaxed">
                  Votre demande pour{" "}
                  <strong className="text-white font-medium">{contactName}</strong> a été enregistrée. Notre équipe vous répondra très rapidement.
                </p>
              </div>

              <div className="bg-[#161616] border border-[#262626] rounded-2xl p-4 text-left text-xs space-y-2 max-w-md mx-auto">
                <div className="flex items-center justify-between text-[#8E8E8E]">
                  <span>Référence :</span>
                  <span className="font-mono text-[#FFBF00] font-bold">
                    {createdBooking.reference}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#8E8E8E]">
                  <span>Formule :</span>
                  <span className="text-white font-medium text-right">
                    {pricing.activeFormulaTitle}
                  </span>
                </div>
                {isStudioSession && (
                  <div className="flex items-center justify-between text-[#8E8E8E]">
                    <span>Espace & Durée :</span>
                    <span className="text-white font-medium text-right">
                      {pricing.activeSpace.title} • {durationHours}h
                    </span>
                  </div>
                )}
                {(effectiveTeaser || includeBranding || reelsCount > 0) && (
                  <div className="flex items-start justify-between gap-2 text-[#8E8E8E]">
                    <span className="shrink-0">Options :</span>
                    <span className="text-white font-medium text-right">
                      {[
                        effectiveTeaser ? "Teaser" : null,
                        includeBranding ? "Générique & Habillage" : null,
                        reelsCount > 0
                          ? `${reelsCount} Extrait${reelsCount > 1 ? "s" : ""}/Reel${
                              reelsCount > 1 ? "s" : ""
                            }`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" • ")}
                    </span>
                  </div>
                )}
                {preferredDate && (
                  <div className="flex items-center justify-between text-[#8E8E8E]">
                    <span>Date souhaitée :</span>
                    <span className="text-white font-medium capitalize">
                      {formatDateFr(preferredDate)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-[#242424] text-[#8E8E8E]">
                  <span>Total estimé :</span>
                  <span className="font-mono text-[#FFBF00] font-black">
                    {pricing.formattedTotal}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#8E8E8E]">
                  <span>Contact :</span>
                  <span className="text-white font-medium">
                    {createdBooking.countryCode}{" "}
                    {formatPhoneForCountry(
                      createdBooking.phone,
                      createdBooking.countryCode || "+223"
                    )}
                  </span>
                </div>
              </div>

              <div className="pt-3 flex flex-wrap justify-center gap-2.5">
                <a
                  href={`https://wa.me/${STUDIO_WHATSAPP_NUMBER}?text=${encodeURIComponent(
                    buildExternalSummaryText(createdBooking.reference)
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#20BD5A] text-black font-bold text-xs transition-colors flex items-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Envoyer sur WhatsApp</span>
                </a>
                <a
                  href={`mailto:${STUDIO_CONTACT_EMAIL}?subject=${encodeURIComponent(
                    `Réservation Studio ${createdBooking.reference}`
                  )}&body=${encodeURIComponent(
                    buildExternalSummaryText(createdBooking.reference)
                  )}`}
                  className="px-4 py-2.5 rounded-xl bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#333] text-white font-bold text-xs transition-colors flex items-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5 text-[#FFBF00]" />
                  <span>Envoyer par Email</span>
                </a>
                <button
                  type="button"
                  onClick={handleCloseAndReset}
                  className="px-6 py-2.5 rounded-xl bg-[#FFBF00] hover:bg-[#E6AC00] text-black font-bold text-xs transition-colors cursor-pointer"
                >
                  Fermer
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </ClientPortal>
  );
}
