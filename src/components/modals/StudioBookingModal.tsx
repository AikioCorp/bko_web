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
  Lock,
  Layers,
  Trash2,
  Rocket,
  Briefcase,
  CalendarClock,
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
  FALLBACK_PACK_OFFERS,
  FALLBACK_STUDIO_SPACES,
  ScheduledSession,
  StudioAvailabilityResponse,
  StudioAvailabilitySlot,
  StudioOfferItem,
  StudioSpaceInfo,
  computeSlotEndTime,
  formatClockLabel,
  formatStudioDuration,
  formatTimeSlotRangeLabel,
  getPackMetadata,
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

export type BaseFormulaId = "BRUT" | "EXPRESS" | "PACK" | "STUDIO_VISIT" | "OPTIONS_ONLY";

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
    id: "PACK",
    title: "Packs Podcast (Clé en main)",
    shortTitle: "Packs Podcast",
    tagline: "Forfaits 1 à 4 épisodes prêts à diffuser avec choix de vos jours de tournage.",
    startingLabel: "Dès 75 000 FCFA",
    badge: "Packs",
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

function getPackCardIcon(iconName?: string | null, name?: string) {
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

function parseSlotRangeMinutes(timeSlot: string, fallbackDurationHours: number): { start: number; end: number } | null {
  const parts = timeSlot.split(/\s*(?:-|–|—)\s*/);
  const parseHHMM = (raw: string) => {
    const m = raw.trim().match(/^(\d{1,2})\s*[:hH]\s*(\d{2})?$/);
    if (!m) return null;
    return parseInt(m[1], 10) * 60 + (m[2] ? parseInt(m[2], 10) : 0);
  };
  if (parts.length === 2) {
    const s = parseHHMM(parts[0]);
    const e = parseHHMM(parts[1]);
    if (s !== null && e !== null && e > s) return { start: s, end: e };
  }
  const s = parseHHMM(timeSlot);
  if (s !== null) {
    return { start: s, end: s + Math.round(fallbackDurationHours * 60) };
  }
  return null;
}

interface StudioBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedService?: string;
  preselectedPack?: StudioOfferItem | null;
  initialNeedType?: StudioNeedType;
}

export function StudioBookingModal({
  isOpen,
  onClose,
  preselectedService,
  preselectedPack,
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
  const [selectedPackKey, setSelectedPackKey] = useState<string>("Pack Créateur");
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
  const [scheduledSessions, setScheduledSessions] = useState<ScheduledSession[]>([]);
  const [draftPackDate, setDraftPackDate] = useState<string>("");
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

  // Liste des Packs Podcast (dynamiques depuis API ou fallback fiable)
  const packOffers = useMemo<StudioOfferItem[]>(() => {
    const apiPacks = serverOffers
      .filter((o: any) => o.type === "PACK")
      .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));
    return apiPacks.length > 0 ? apiPacks : FALLBACK_PACK_OFFERS;
  }, [serverOffers]);

  const selectedPack = useMemo<StudioOfferItem>(() => {
    const needle = selectedPackKey.trim().toLowerCase();
    const matched = packOffers.find(
      (p) => p.id.toLowerCase() === needle || p.name.toLowerCase() === needle
    );
    return matched || packOffers[0] || FALLBACK_PACK_OFFERS[0];
  }, [packOffers, selectedPackKey]);

  const packMeta = useMemo(() => getPackMetadata(selectedPack), [selectedPack]);

  const isSpaceBookable = (spaceId: string): boolean => {
    const found = studioSpaces.find((s) => s.key === spaceId);
    if (found) return found.bookable && found.status !== "COMING_SOON";
    return spaceId !== "SALLE_VIP";
  };

  const isStudioSession = baseFormula === "BRUT" || baseFormula === "EXPRESS";
  const isPack = baseFormula === "PACK";
  const isPackStudioLocked = isPack && packMeta.studioOnly;
  const isStudioVisit = baseFormula === "STUDIO_VISIT";
  const needsCalendarSlots = isStudioSession || isStudioVisit || isPack;
  const effectiveTeaser = baseFormula === "EXPRESS" && includeTeaser;

  // Sécurité : verrouiller Studio Principal pour les packs studioOnly, sinon repli si espace indispo (Salle VIP)
  useEffect(() => {
    if (isPackStudioLocked) {
      if (studioLocation !== "STUDIO_PRINCIPAL") {
        setStudioLocation("STUDIO_PRINCIPAL");
      }
      return;
    }
    if (!isSpaceBookable(studioLocation)) {
      const firstBookable = studioSpaces.find((s) => s.bookable && s.status !== "COMING_SOON");
      setStudioLocation(firstBookable?.key || "STUDIO_PRINCIPAL");
    }
  }, [studioSpaces, studioLocation, isPackStudioLocked]);

  // Ajuster les séances déjà choisies si on change de pack (ex: de 4 séances vers 1 séance, ou passage en studioOnly)
  useEffect(() => {
    if (!isPack) return;
    setScheduledSessions((prev) => {
      let next = prev;
      let changed = false;
      if (next.length > packMeta.maxSessions) {
        next = next.slice(0, packMeta.maxSessions);
        changed = true;
      }
      if (packMeta.studioOnly && next.some((s) => s.studioLocation !== "STUDIO_PRINCIPAL")) {
        next = next.map((s) => ({ ...s, studioLocation: "STUDIO_PRINCIPAL" }));
        changed = true;
      }
      return changed
        ? next.map((s, idx) => ({ ...s, index: idx + 1, label: `Séance ${idx + 1}` }))
        : prev;
    });
  }, [isPack, packMeta.maxSessions, packMeta.studioOnly]);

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
    setScheduledSessions([]);
    setDraftPackDate("");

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

    if (preselectedPack || s.includes("pack ")) {
      const matchedPack =
        preselectedPack ||
        FALLBACK_PACK_OFFERS.find((p) => s.includes(p.name.toLowerCase())) ||
        FALLBACK_PACK_OFFERS.find((p) => {
          if (s.includes("lancement")) return p.name.toLowerCase().includes("lancement");
          if (s.includes("créateur") || s.includes("createur")) return p.name.toLowerCase().includes("créateur");
          if (s.includes("business") || s.includes("marque")) return p.name.toLowerCase().includes("business");
          if (s.includes("mesure") || s.includes("extérieur") || s.includes("exterieur")) {
            return p.name.toLowerCase().includes("mesure");
          }
          return false;
        }) ||
        FALLBACK_PACK_OFFERS[1];

      const meta = getPackMetadata(matchedPack);
      setBaseFormula("PACK");
      setSelectedPackKey(matchedPack.name);
      setStudioLocation(meta.studioOnly ? "STUDIO_PRINCIPAL" : "STUDIO_PRINCIPAL");
      setDurationHours(meta.defaultDurationHours);
      setIncludeTeaser(false);
      setIncludeBranding(false);
      setReelsCount(0);
      setPreferredDate("");
      setDraftPackDate(getDefaultVisitIsoDate());
      setCurrentStep(1);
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
  }, [isOpen, preselectedService, preselectedPack, initialNeedType]);

  const activeAvailabilityDate = isPack ? draftPackDate : preferredDate;
  const activeAvailabilityRoom =
    isStudioVisit || isPackStudioLocked ? "STUDIO_PRINCIPAL" : studioLocation;
  const activeAvailabilityDuration = isPack ? packMeta.defaultDurationHours : durationHours;

  // Vérifier les créneaux disponibles façon Calendly via GET /api/studio/availability
  useEffect(() => {
    if (!isOpen || !needsCalendarSlots || !activeAvailabilityDate) {
      setAvailability(null);
      setAvailabilityError("");
      return;
    }
    let active = true;
    setLoadingAvailability(true);
    setAvailabilityError("");

    const params = new URLSearchParams({
      date: activeAvailabilityDate,
      room: activeAvailabilityRoom,
      duration: String(activeAvailabilityDuration),
    });
    if (isStudioVisit) {
      params.set("type", "STUDIO_VISIT");
    }

    fetchApi<StudioAvailabilityResponse>(`/studio/availability?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        const data = res?.data || null;
        setAvailability(data);

        if (!isPack && data && Array.isArray(data.slots)) {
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
  }, [
    isOpen,
    needsCalendarSlots,
    isStudioVisit,
    isPack,
    activeAvailabilityDate,
    activeAvailabilityRoom,
    activeAvailabilityDuration,
  ]);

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
      baseFormula === "PACK"
        ? selectedPack?.name || "Pack Podcast"
        : baseFormula === "EXPRESS"
        ? expressOffer?.name || "Formule Express — Prêt à diffuser"
        : baseFormula === "BRUT"
        ? brutOffer?.name || "Enregistrement Brut"
        : baseFormula === "STUDIO_VISIT"
        ? "Visite du studio Bamako Podcast"
        : "Option seule (sans session studio)";

    const effectiveSpaceId = isPackStudioLocked ? "STUDIO_PRINCIPAL" : studioLocation;
    const activeSpace =
      STUDIO_LOCATIONS.find((l) => l.id === effectiveSpaceId) || STUDIO_LOCATIONS[0];
    const hourlyRate = isStudioSession
      ? activeSpaceRates[studioLocation] ||
        (baseFormula === "EXPRESS" ? 35000 : 20000)
      : 0;

    if (isStudioVisit) {
      items.push({
        id: "visit",
        label: "Visite guidée du studio — Studio Principal",
        detail: formatStudioDuration(durationHours) || "30 min",
        amount: 0,
      });
    } else if (isPack && selectedPack) {
      const packPriceAmount = packMeta.isQuote ? 0 : parseFcfaAmount(selectedPack.price);
      items.push({
        id: "pack",
        label: `${selectedPack.name} — ${activeSpace.title}`,
        detail: packMeta.isQuote
          ? "Tarif sur devis"
          : `${selectedPack.unit || "FCFA"} • Validité ${packMeta.validityLabel}`,
        amount: packPriceAmount,
      });
    } else if (isStudioSession) {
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

    if (!isStudioVisit && includeBranding) {
      items.push({
        id: "branding",
        label: "Générique & Habillage animé personnalisé",
        detail: "Forfait unique",
        amount: brandingPrice,
      });
    }

    if (!isStudioVisit && reelsCount > 0) {
      const reelsAmount = reelUnitPrice * reelsCount;
      items.push({
        id: "reels",
        label: `Extraits / Reels supplémentaires (×${reelsCount})`,
        detail: `${reelsCount} × ${formatFcfa(reelUnitPrice)}`,
        amount: reelsAmount,
      });
    }

    const total = items.reduce((acc, item) => acc + item.amount, 0);

    const formattedTotal = isStudioVisit
      ? "Gratuit (Visite du studio)"
      : isPack && packMeta.isQuote
      ? total > 0
        ? `Sur devis (+ ${formatFcfa(total)} d'options)`
        : "Sur devis"
      : isPack && selectedPack?.unit?.includes("/ mois") && !includeBranding && reelsCount === 0
      ? `${formatFcfa(total)} / mois`
      : formatFcfa(total);

    return {
      items,
      total,
      hourlyRate,
      activeFormulaTitle,
      activeSpace,
      formattedTotal,
    };
  }, [
    baseFormula,
    selectedPack,
    packMeta,
    isPack,
    isPackStudioLocked,
    brutOffer,
    expressOffer,
    studioLocation,
    activeSpaceRates,
    isStudioSession,
    isStudioVisit,
    durationHours,
    effectiveTeaser,
    includeBranding,
    brandingPrice,
    reelsCount,
    reelUnitPrice,
  ]);

  // Offre serveur principale associée (pour le backend)
  const primaryServerOffer = useMemo(() => {
    if (baseFormula === "STUDIO_VISIT") return null;
    if (baseFormula === "PACK") {
      if (!selectedPack) return null;
      const fromServer = serverOffers.find(
        (o) =>
          o.type === "PACK" &&
          (o.id === selectedPack.id ||
            o.name?.toLowerCase() === selectedPack.name.toLowerCase())
      );
      return fromServer || null;
    }
    if (baseFormula === "BRUT") return brutOffer;
    if (baseFormula === "EXPRESS") return expressOffer;
    if (includeBranding && reelsCount === 0) return brandingOffer;
    if (!includeBranding && reelsCount > 0) return reelOffer;
    return brandingOffer || reelOffer || null;
  }, [
    baseFormula,
    selectedPack,
    serverOffers,
    brutOffer,
    expressOffer,
    brandingOffer,
    reelOffer,
    includeBranding,
    reelsCount,
  ]);

  // Type de besoin backend compatible
  const derivedNeedType: StudioNeedType = useMemo(() => {
    if (baseFormula === "STUDIO_VISIT") return "STUDIO_VISIT";
    if (baseFormula === "PACK") return packMeta.isQuote ? "CUSTOM" : "VIDEO_PODCAST";
    if (baseFormula === "BRUT") return "AUDIO_PODCAST";
    if (baseFormula === "EXPRESS") return "VIDEO_PODCAST";
    if (reelsCount > 0 && !includeBranding) return "SNIPPETS";
    return "CUSTOM";
  }, [baseFormula, packMeta.isQuote, reelsCount, includeBranding]);

  useEscapeDismiss(isOpen, onClose, !isSubmitting);

  if (!isOpen) return null;

  const isSelectedSlotValid = (() => {
    if (!needsCalendarSlots || !preferredDate) return true;
    if (selectedSlotStart === "ACCORD_COMMUN" || timeSlot === "ACCORD_COMMUN") return true;
    if (!selectedSlotStart || !timeSlot) return false;
    if (!availability || !Array.isArray(availability.slots)) return true;
    const match = availability.slots.find((sl) => sl.start === selectedSlotStart);
    return Boolean(match && match.available);
  })();

  const formattedSelectedSlot = (() => {
    if (!timeSlot) return "";
    if (timeSlot === "ACCORD_COMMUN") return "Autre horaire (sur accord commun)";
    const parts = timeSlot.split("-");
    if (parts.length === 2) {
      return `${formatClockLabel(parts[0])} — ${formatClockLabel(parts[1])}`;
    }
    return formatClockLabel(timeSlot);
  })();

  // Validation par étape
  const canGoToStep2 = () => {
    if (isStudioVisit) return durationHours > 0;
    if (isPack) {
      return Boolean(selectedPack) && (isPackStudioLocked || isSpaceBookable(studioLocation));
    }
    if (isStudioSession) return durationHours > 0 && isSpaceBookable(studioLocation);
    return includeBranding || reelsCount > 0;
  };

  const canGoToStep3 = () => {
    if (isStudioVisit) {
      return Boolean(preferredDate && timeSlot && isSelectedSlotValid);
    }
    if (isPack) {
      return true;
    }
    if (isStudioSession && preferredDate) {
      return Boolean(timeSlot && isSelectedSlotValid);
    }
    return true;
  };

  const canSubmit = () => {
    return Boolean(
      contactName.trim() &&
        email.trim() &&
        isPhoneValidForCountry(phone, countryCode) &&
        (isStudioVisit || (isPack && packMeta.isQuote) || pricing.total > 0)
    );
  };

  const isCommonAgreement = Boolean(
    isPack
      ? scheduledSessions.some(
          (s) => isWeekendIsoDate(s.date) || s.timeSlot === "ACCORD_COMMUN"
        )
      : preferredDate &&
          (isWeekendIsoDate(preferredDate) ||
            (needsCalendarSlots &&
              (timeSlot === "ACCORD_COMMUN" || selectedSlotStart === "ACCORD_COMMUN")))
  );

  const handleSelectAvailabilitySlot = (slot: StudioAvailabilitySlot) => {
    if (!slot.available) return;
    const endTime = computeSlotEndTime(slot.start, durationHours);
    setSelectedSlotStart(slot.start);
    setTimeSlot(endTime ? `${slot.start}-${endTime}` : slot.start);
  };

  const isPackSlotAlreadyPicked = (dateIso: string, slotStart: string): boolean => {
    const candidateRange = parseSlotRangeMinutes(slotStart, packMeta.defaultDurationHours);
    if (!candidateRange) return false;
    return scheduledSessions.some((s) => {
      if (s.date !== dateIso) return false;
      const existingRange = parseSlotRangeMinutes(
        s.timeSlot,
        s.durationHours || packMeta.defaultDurationHours
      );
      if (!existingRange) return false;
      return candidateRange.start < existingRange.end && candidateRange.end > existingRange.start;
    });
  };

  const handleAddPackSession = (slotStart: string, customTimeSlot?: string) => {
    if (!draftPackDate) return;
    if (scheduledSessions.length >= packMeta.maxSessions) return;
    if (!customTimeSlot && isPackSlotAlreadyPicked(draftPackDate, slotStart)) return;

    const endTime = customTimeSlot
      ? ""
      : computeSlotEndTime(slotStart, packMeta.defaultDurationHours);
    const resolvedTimeSlot =
      customTimeSlot || (endTime ? `${slotStart}-${endTime}` : slotStart);

    const newItem: ScheduledSession = {
      date: draftPackDate,
      timeSlot: resolvedTimeSlot,
      durationHours: packMeta.defaultDurationHours,
      studioLocation: isPackStudioLocked ? "STUDIO_PRINCIPAL" : studioLocation,
    };

    setScheduledSessions((prev) => {
      const merged = [...prev, newItem].sort((a, b) =>
        `${a.date}T${a.timeSlot}`.localeCompare(`${b.date}T${b.timeSlot}`)
      );
      return merged.map((item, idx) => ({
        ...item,
        index: idx + 1,
        label: `Séance ${idx + 1}`,
      }));
    });
  };

  const handleRemovePackSession = (indexToRemove: number) => {
    setScheduledSessions((prev) =>
      prev
        .filter((_, idx) => idx !== indexToRemove)
        .map((item, idx) => ({
          ...item,
          index: idx + 1,
          label: `Séance ${idx + 1}`,
        }))
    );
  };

  // Message WhatsApp & Email structuré, propre et adapté aux prestations choisies
  const buildExternalSummaryText = (reference?: string) => {
    const sections: string[] = [];

    sections.push(
      isStudioVisit
        ? "Bonjour Bamako Podcast 👋\nJe souhaite réserver une visite gratuite du studio."
        : isPack
        ? `Bonjour Bamako Podcast 👋\nJe souhaite réserver le ${pricing.activeFormulaTitle}.`
        : isStudioSession
        ? "Bonjour Bamako Podcast 👋\nJe souhaite réserver une session studio."
        : "Bonjour Bamako Podcast 👋\nJe souhaite commander une prestation studio."
    );

    if (reference) {
      sections.push(`*Référence :* ${reference}`);
    }

    // 1. Formule & Espace / Durée
    const prestationLines: string[] = ["*Prestation choisie*"];
    prestationLines.push(`• Formule : ${pricing.activeFormulaTitle}`);
    if (isStudioVisit) {
      prestationLines.push(`• Lieu : Studio Principal Bamako Podcast`);
      prestationLines.push(`• Durée : ${formatStudioDuration(durationHours) || "30 min"}`);
    } else if (isPack) {
      prestationLines.push(`• Espace : ${pricing.activeSpace.title}${isPackStudioLocked ? " (Studio uniquement)" : ""}`);
      if (!packMeta.isQuote) {
        prestationLines.push(`• Validité : ${packMeta.validityLabel}`);
      }
      prestationLines.push(
        `• Participants : ${participantsCount} participant${participantsCount > 1 ? "s" : ""}`
      );
    } else if (isStudioSession) {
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
    const plusPrefix = isStudioSession || isPack ? "+" : "";

    if (effectiveTeaser) {
      const teaserTotal = EXPRESS_TEASER_HOURLY_EXTRA * durationHours;
      optionLines.push(
        `• Option Teaser : ${plusPrefix}${formatFcfa(teaserTotal)} (${durationHours}h × ${formatFcfa(
          EXPRESS_TEASER_HOURLY_EXTRA
        )}/h)`
      );
    }

    if (!isStudioVisit && includeBranding) {
      optionLines.push(
        `• Générique & Habillage animé personnalisé : ${plusPrefix}${formatFcfa(
          brandingPrice
        )} (forfait unique)`
      );
    }

    if (!isStudioVisit && reelsCount > 0) {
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

    // 3. Date(s) souhaitée(s) (uniquement si renseignée(s))
    if (isPack && scheduledSessions.length > 0) {
      const packDateLines: string[] = [
        `*Jours de tournage sélectionnés (${scheduledSessions.length}/${packMeta.maxSessions})*`,
      ];
      scheduledSessions.forEach((s, idx) => {
        const weekendNote = isWeekendIsoDate(s.date) ? " (Week-end — accord commun)" : "";
        packDateLines.push(
          `• Séance ${idx + 1} : ${formatDateFr(s.date)}${weekendNote} — ${formatTimeSlotRangeLabel(s.timeSlot)}`
        );
      });
      sections.push(packDateLines.join("\n"));
    } else if (preferredDate) {
      const dateLines: string[] = ["*Date souhaitée*"];
      const weekendNote = isWeekendIsoDate(preferredDate)
        ? " (Week-end — sur accord commun)"
        : "";
      dateLines.push(`• Date : ${formatDateFr(preferredDate)}${weekendNote}`);

      if (needsCalendarSlots && formattedSelectedSlot) {
        dateLines.push(`• Créneau : ${formattedSelectedSlot}`);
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
      if (isPack) optionTokens.push("PACK_PODCAST");
      if (effectiveTeaser) optionTokens.push("TEASER");
      if (!isStudioVisit && includeBranding) optionTokens.push("CUSTOM_BRANDING");
      if (!isStudioVisit && reelsCount > 0) optionTokens.push(`REELS_x${reelsCount}`);

      const breakdownSummary = pricing.items
        .map((item) =>
          item.amount > 0
            ? `- ${item.label} (${item.detail}) : ${formatFcfa(item.amount)}`
            : isPack && packMeta.isQuote && item.id === "pack"
            ? `- ${item.label} (${item.detail}) : Sur devis`
            : `- ${item.label} (${item.detail}) : Gratuit`
        )
        .join("\n");

      const packSessionsText =
        isPack && scheduledSessions.length > 0
          ? `[Séances planifiées (${scheduledSessions.length}/${packMeta.maxSessions})]\n` +
            scheduledSessions
              .map(
                (s, idx) =>
                  `- Séance ${idx + 1} : ${s.date} (${formatTimeSlotRangeLabel(s.timeSlot)})`
              )
              .join("\n")
          : null;

      const composedNotes = [
        `[Détail prestation]\n${breakdownSummary}\nTotal estimé : ${pricing.formattedTotal}`,
        packSessionsText,
        !isPack && needsCalendarSlots && preferredDate && formattedSelectedSlot
          ? `[Créneau choisi : ${formattedSelectedSlot}]`
          : null,
        isCommonAgreement
          ? "[Demande hors ouverture standard — à valider sur accord commun avec le studio]"
          : null,
        notes.trim() ? `[Notes client]\n${notes.trim()}` : null,
      ]
        .filter(Boolean)
        .join("\n\n");

      const safeOfferId =
        primaryServerOffer?.id && !String(primaryServerOffer.id).startsWith("fallback-")
          ? primaryServerOffer.id
          : undefined;

      const effectiveStudioLocation = isStudioVisit
        ? "STUDIO_PRINCIPAL"
        : isPack
        ? isPackStudioLocked
          ? "STUDIO_PRINCIPAL"
          : studioLocation
        : isStudioSession
        ? studioLocation
        : undefined;

      const normalizedPackSessions =
        isPack && scheduledSessions.length > 0
          ? scheduledSessions.map((s, idx) => ({
              index: idx + 1,
              date: s.date,
              timeSlot: s.timeSlot,
              durationHours: s.durationHours || packMeta.defaultDurationHours,
              studioLocation: isPackStudioLocked
                ? "STUDIO_PRINCIPAL"
                : s.studioLocation || studioLocation,
              label: `Séance ${idx + 1}`,
            }))
          : undefined;

      const payload = {
        needType: derivedNeedType,
        offerId: safeOfferId,
        contactName: contactName.trim(),
        podcastName: podcastName.trim() || undefined,
        company: company.trim() || undefined,
        email: email.trim(),
        phone: extractDigits(phone),
        countryCode,
        preferredDate: isPack
          ? normalizedPackSessions?.[0]?.date || undefined
          : preferredDate || undefined,
        timeSlot: isPack
          ? normalizedPackSessions?.[0]?.timeSlot || undefined
          : needsCalendarSlots && preferredDate
          ? timeSlot || undefined
          : undefined,
        durationHours: isPack
          ? packMeta.defaultDurationHours
          : needsCalendarSlots
          ? durationHours
          : undefined,
        scheduledSessions: normalizedPackSessions,
        participantsCount: isStudioSession || isPack ? participantsCount : undefined,
        studioLocation: effectiveStudioLocation,
        shootingNeeds: optionTokens.length > 0 ? optionTokens.join(",") : undefined,
        mediaFilesUrl: !isStudioVisit && mediaFilesUrl.trim() ? mediaFilesUrl.trim() : undefined,
        snippetsCount: !isStudioVisit && reelsCount > 0 ? reelsCount : undefined,
        aspectRatios: !isStudioVisit && reelsCount > 0 ? aspectRatios : undefined,
        subtitlesNeeded: !isStudioVisit && reelsCount > 0 ? subtitlesNeeded : undefined,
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
    if (formulaId === "PACK") {
      const meta = getPackMetadata(selectedPack);
      if (meta.studioOnly) {
        setStudioLocation("STUDIO_PRINCIPAL");
      }
      setDurationHours(meta.defaultDurationHours);
      if (!draftPackDate) {
        setDraftPackDate(getDefaultVisitIsoDate());
      }
      return;
    }
    if (formulaId === "STUDIO_VISIT") {
      setStudioLocation("STUDIO_PRINCIPAL");
      setDurationHours(0.5);
      setIncludeTeaser(false);
      setIncludeBranding(false);
      setReelsCount(0);
      if (!preferredDate) {
        setPreferredDate(getDefaultVisitIsoDate());
      }
      return;
    }
    if (formulaId === "BRUT" || formulaId === "EXPRESS") {
      if (durationHours < 1) setDurationHours(2);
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
                  {isStudioVisit ? <Compass className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </span>
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-xl font-bold text-white leading-tight">
                    {isStudioVisit
                      ? "Réserver une visite du studio (Gratuit)"
                      : "Réserver le Studio Bamako Podcast"}
                  </h2>
                  <p className="text-xs text-[#8E8E8E]">
                    {isStudioVisit
                      ? "Choisissez un créneau disponible pour visiter nos locaux et rencontrer notre équipe."
                      : "Composez votre formule sur mesure avec estimation immédiate."}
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {BASE_FORMULAS.map((formula) => {
                    const isSelected = baseFormula === formula.id;
                    const IconComp =
                      formula.id === "BRUT"
                        ? Mic
                        : formula.id === "EXPRESS"
                        ? Video
                        : formula.id === "PACK"
                        ? Layers
                        : formula.id === "STUDIO_VISIT"
                        ? Compass
                        : Sparkles;
                    const isFreeBadge = formula.id === "STUDIO_VISIT";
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
                                  : isFreeBadge
                                  ? "bg-emerald-500/15 text-emerald-400"
                                  : "bg-[#222222] text-[#AAA]"
                              }`}
                            >
                              <IconComp className="w-4 h-4" />
                            </span>
                            {formula.badge && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wide ${
                                  isFreeBadge
                                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                                    : "bg-[#FFBF00] text-[#0B0B0B]"
                                }`}
                              >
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

                        <span
                          className={`text-[11px] font-mono font-bold pt-1 border-t border-[#262626] ${
                            isFreeBadge ? "text-emerald-400" : "text-[#FFBF00]"
                          }`}
                        >
                          {formula.startingLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 1A-bis. Durée pour une Visite du studio */}
              {isStudioVisit && (
                <div className="p-4 rounded-2xl bg-[#161A16] border border-emerald-500/30 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-emerald-400" />
                      <span>2. Durée souhaitée pour la visite</span>
                    </label>
                    <span className="text-[11px] font-bold text-emerald-400">
                      100% Gratuit
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {VISIT_DURATION_CHOICES.map((d) => (
                      <button
                        key={d.v}
                        type="button"
                        onClick={() => setDurationHours(d.v)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          durationHours === d.v
                            ? "bg-[#FFBF00] text-black border-[#FFBF00]"
                            : "bg-[#181818] text-[#CCCCCC] border-[#2E2E2E] hover:border-[#4A4A4A]"
                        }`}
                      >
                        {d.l}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-[#A0A0A0] leading-relaxed">
                    Visite guidée du Studio Principal, découverte du matériel (Shure SM7B, caméras 4K, régie) et échanges sur votre projet.
                  </p>
                </div>
              )}

              {/* 1A-ter. Sélection du Pack Podcast & Espace verrouillé/libre */}
              {isPack && (
                <div className="space-y-4 pt-1">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-[#FFBF00]" />
                        <span>2. Choisissez votre Pack Podcast</span>
                      </label>
                      <span className="text-[10px] text-[#9A9A9A]">
                        Choix des dates à l&apos;étape suivante
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {packOffers.map((pack) => {
                        const meta = getPackMetadata(pack);
                        const isPicked =
                          selectedPack?.id === pack.id ||
                          selectedPack?.name.toLowerCase() === pack.name.toLowerCase();
                        return (
                          <button
                            key={pack.id}
                            type="button"
                            onClick={() => {
                              setSelectedPackKey(pack.name);
                              setDurationHours(meta.defaultDurationHours);
                              if (meta.studioOnly) {
                                setStudioLocation("STUDIO_PRINCIPAL");
                              }
                            }}
                            className={`relative p-3.5 rounded-2xl border text-left transition-all flex flex-col justify-between gap-2 cursor-pointer ${
                              isPicked
                                ? "bg-[#1C1810] border-[#FFBF00] ring-1 ring-[#FFBF00]/30"
                                : "bg-[#161616] border-[#262626] hover:border-[#3D3D3D]"
                            }`}
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="flex items-center gap-2 min-w-0">
                                  <span className="p-1.5 rounded-lg bg-[#222222] shrink-0">
                                    {getPackCardIcon(pack.iconName, pack.name)}
                                  </span>
                                  <span className="text-xs font-bold text-white leading-snug">
                                    {pack.name}
                                  </span>
                                </span>
                                {pack.isPopular && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#FFBF00] text-black text-[9px] font-black uppercase shrink-0">
                                    Populaire
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] text-[#9A9A9A] leading-snug">
                                {meta.isQuote
                                  ? "Tournages hors studio, événements & saisons complètes"
                                  : meta.maxSessions === 1
                                  ? `1 séance (1h) • Validité ${meta.validityLabel} • Studio Principal`
                                  : `Jusqu'à ${meta.maxSessions} séances (1h) • Validité ${meta.validityLabel} • Studio Principal`}
                              </p>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#242424]">
                              <div className="flex items-baseline gap-1.5">
                                {pack.originalPrice && (
                                  <span className="text-[10px] font-mono text-[#707070] line-through">
                                    {pack.originalPrice}
                                  </span>
                                )}
                                <span className="text-xs font-mono font-black text-[#FFBF00]">
                                  {pack.price} {pack.unit || ""}
                                </span>
                              </div>
                              <span className="text-[10px] font-semibold text-[#B5B5B5]">
                                {meta.studioOnly ? "Studio uniquement" : "Studio & Ext."}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Espace de tournage (verrouillé Studio Principal si studioOnly === true) */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-[#FFBF00]" />
                      <span>3. Espace de tournage</span>
                    </label>

                    {isPackStudioLocked ? (
                      <div className="p-3.5 rounded-2xl bg-[#19160E] border border-[#FFBF00]/45 flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span className="p-2 rounded-xl bg-[#FFBF00]/15 text-[#FFBF00] shrink-0">
                            <Lock className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white flex items-center gap-2 flex-wrap">
                              <span>Studio Principal</span>
                              <span className="px-2 py-0.5 rounded-full bg-[#FFBF00]/20 text-[#FFBF00] text-[10px] font-black uppercase">
                                Verrouillé par le pack
                              </span>
                            </p>
                            <p className="text-[11px] text-[#C8B888] mt-0.5 leading-snug">
                              Le {selectedPack.name} est valable exclusivement en Studio Principal (hors extérieur). Pour un tournage extérieur, choisissez le Pack Sur Mesure &amp; Extérieur.
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {STUDIO_LOCATIONS.map((loc) => {
                          const spaceInfo = studioSpaces.find((s) => s.key === loc.id);
                          const isComingSoon = spaceInfo
                            ? !spaceInfo.bookable || spaceInfo.status === "COMING_SOON"
                            : loc.id === "SALLE_VIP";
                          const isPicked = studioLocation === loc.id && !isComingSoon;

                          if (isComingSoon) {
                            return (
                              <button
                                key={loc.id}
                                type="button"
                                disabled
                                className="p-2.5 rounded-xl border border-[#242424] bg-[#141414] opacity-55 cursor-not-allowed text-left flex items-center justify-between gap-2"
                              >
                                <span className="text-xs font-bold text-[#999]">{loc.title}</span>
                                <span className="text-[10px] font-bold text-amber-300">En cours</span>
                              </button>
                            );
                          }

                          return (
                            <button
                              key={loc.id}
                              type="button"
                              onClick={() => setStudioLocation(loc.id)}
                              className={`p-2.5 rounded-xl border text-left transition-all flex items-center gap-2 cursor-pointer ${
                                isPicked
                                  ? "bg-[#1C1810] border-[#FFBF00] text-white"
                                  : "bg-[#171717] border-[#2A2A2A] text-[#CCC] hover:border-[#444]"
                              }`}
                            >
                              <span className="p-1 rounded-lg bg-[#222222] shrink-0">
                                {getSpaceIcon(loc.id)}
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-white leading-tight">{loc.title}</p>
                                <p className="text-[10px] text-[#8A8A8A] truncate">{loc.subtitle}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Rappel règles pack */}
                  <div className="p-3 rounded-xl bg-[#161616] border border-[#282828] text-[11px] text-[#BDBDBD] flex items-start gap-2 leading-relaxed">
                    <CalendarClock className="w-4 h-4 text-[#FFBF00] shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-white">Règles des packs :</strong> Modification gratuite de vos créneaux jusqu&apos;à 24h avant chaque séance (email envoyé à toutes les parties). Annulation à moins de 24h décomptée · Paiement d&apos;avance.
                    </span>
                  </div>
                </div>
              )}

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
                        const spaceInfo = studioSpaces.find((s) => s.key === loc.id);
                        const isComingSoon = spaceInfo
                          ? !spaceInfo.bookable || spaceInfo.status === "COMING_SOON"
                          : loc.id === "SALLE_VIP";
                        const isSelected = studioLocation === loc.id && !isComingSoon;

                        if (isComingSoon) {
                          return (
                            <button
                              key={loc.id}
                              type="button"
                              disabled
                              title={spaceInfo?.unavailableReason || "En cours d'aménagement — non réservable"}
                              className="p-3 rounded-xl border border-[#242424] bg-[#141414] opacity-60 cursor-not-allowed text-left flex flex-col justify-between gap-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="flex items-center gap-2 min-w-0">
                                  <span className="p-1 rounded-lg bg-[#1F1F1F] shrink-0 grayscale opacity-70">
                                    {getSpaceIcon(loc.id)}
                                  </span>
                                  <span className="text-xs font-bold text-[#9A9A9A] leading-snug">
                                    {loc.title}
                                  </span>
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[10px] font-black uppercase tracking-wide shrink-0 whitespace-nowrap">
                                  En cours
                                </span>
                              </div>
                              <p className="text-[10px] text-[#7D7D7D] leading-snug pl-7">
                                {spaceInfo?.statusLabel || "En cours d'aménagement"} • Non réservable
                              </p>
                            </button>
                          );
                        }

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

              {/* 1C. Options complémentaires (masquées pour une visite gratuite) */}
              {!isStudioVisit && (
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-white flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#FFBF00]" />
                    <span>
                      {isStudioSession || isPack
                        ? "4. Options complémentaires (cumulables)"
                        : "2. Sélectionnez vos options (cumulables)"}
                    </span>
                  </label>
                  <span className="text-[10px] text-[#888888]">
                    {isStudioSession || isPack ? "Facultatif" : "Au moins 1 option requise"}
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
              )}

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
                          <span
                            className={`font-mono font-semibold shrink-0 ${
                              item.amount === 0
                                ? item.id === "pack" && packMeta.isQuote
                                  ? "text-[#FFBF00]"
                                  : "text-emerald-400"
                                : "text-white"
                            }`}
                          >
                            {item.amount === 0
                              ? item.id === "pack" && packMeta.isQuote
                                ? "Sur devis"
                                : "Gratuit"
                              : formatFcfa(item.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="pt-2.5 border-t border-[#262626] flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#CCCCCC]">Total estimé en direct</span>
                      <span className={`text-base sm:text-lg font-mono font-black ${isStudioVisit ? "text-emerald-400" : "text-[#FFBF00]"}`}>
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
          {/* ÉTAPE 2 : PLANNING FAÇON CALENDLY & DÉTAILS PRATIQUES                     */}
          {/* ========================================================================= */}
          {currentStep === 2 && (
            <div className="space-y-5 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white mb-0.5">
                    {isStudioVisit
                      ? "Choisissez la date et le créneau de votre visite"
                      : isPack
                      ? `Planifiez vos jours de tournage — ${selectedPack.name}`
                      : "Planning & Créneaux disponibles"}
                  </h3>
                  <p className="text-xs text-[#8E8E8E]">
                    {isStudioVisit
                      ? "Sélectionnez un jour et un horaire disponible au Studio Principal (30 min ou 1h, gratuit)."
                      : isPack
                      ? packMeta.maxSessions === 1
                        ? "Sélectionnez votre jour et créneau de tournage disponible (1 séance incluse, modifiable jusqu'à 24h avant)."
                        : `Sélectionnez jusqu'à ${packMeta.maxSessions} jours et créneaux disponibles. Vous pourrez les modifier gratuitement jusqu'à 24h avant chaque séance.`
                      : "Choisissez une date pour afficher en direct les créneaux disponibles façon Calendly."}
                  </p>
                </div>
                <span
                  className={`text-xs font-mono font-bold px-3 py-1 rounded-lg border ${
                    isStudioVisit
                      ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/40"
                      : "bg-[#1C1810] text-[#FFBF00] border-[#FFBF00]/40"
                  }`}
                >
                  {isStudioVisit ? "Gratuit" : `Total : ${pricing.formattedTotal}`}
                </span>
              </div>

              {/* Sélecteur rapide de durée pour Visite du studio */}
              {isStudioVisit && (
                <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#161A16] border border-emerald-500/30">
                  <span className="text-xs font-semibold text-[#D8E8D8] flex items-center gap-1.5">
                    <Compass className="w-4 h-4 text-emerald-400" />
                    <span>Durée de la visite :</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    {VISIT_DURATION_CHOICES.map((d) => (
                      <button
                        key={d.v}
                        type="button"
                        onClick={() => setDurationHours(d.v)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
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
              )}

              {/* ===================================================================== */}
              {/* PLANNING MULTI-DATES POUR LES PACKS PODCAST                           */}
              {/* ===================================================================== */}
              {isPack ? (
                <div className="space-y-4">
                  {/* Bandeau progression + règle 24h */}
                  <div className="p-3.5 rounded-2xl bg-[#1A1710] border border-[#FFBF00]/35 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <CalendarClock className="w-4 h-4 text-[#FFBF00]" />
                        <span>
                          Séances planifiées :{" "}
                          <span className="text-[#FFBF00] font-mono">
                            {scheduledSessions.length} / {packMeta.maxSessions}
                          </span>
                        </span>
                      </span>
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#241F12] border border-[#FFBF00]/30 text-[#E8C96D]">
                        {isPackStudioLocked
                          ? "Studio Principal uniquement"
                          : pricing.activeSpace.title}
                        {" • "}
                        {formatStudioDuration(packMeta.defaultDurationHours)} / séance
                      </span>
                    </div>
                    <p className="text-[11px] text-[#E5D399] leading-relaxed">
                      Choisissez vos jours de tournage dès maintenant (ou planifiez le reste plus tard). Vos créneaux sont <strong className="text-white">modifiables gratuitement jusqu&apos;à 24h avant</strong> chaque séance et chaque modification est envoyée par email à toutes les parties.
                    </p>
                  </div>

                  {/* Liste des séances déjà ajoutées */}
                  {scheduledSessions.length > 0 && (
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-white flex items-center justify-between gap-2">
                        <span>Vos jours de tournage sélectionnés</span>
                        <span className="text-[10px] text-emerald-400 font-semibold">
                          {scheduledSessions.length === packMeta.maxSessions
                            ? "Toutes les séances sont planifiées"
                            : `Encore ${packMeta.maxSessions - scheduledSessions.length} séance${packMeta.maxSessions - scheduledSessions.length > 1 ? "s" : ""} disponible${packMeta.maxSessions - scheduledSessions.length > 1 ? "s" : ""}`}
                        </span>
                      </label>
                      <div className="space-y-2">
                        {scheduledSessions.map((sess, idx) => (
                          <div
                            key={`${sess.date}-${sess.timeSlot}-${idx}`}
                            className="p-3 rounded-xl bg-[#181818] border border-[#2C2C2C] flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="px-2 py-1 rounded-lg bg-[#FFBF00] text-black text-[10px] font-black shrink-0">
                                Séance {idx + 1}
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-white capitalize truncate">
                                  {formatDateFr(sess.date) || sess.date}
                                </p>
                                <p className="text-[11px] text-[#FFBF00] font-semibold">
                                  {formatTimeSlotRangeLabel(sess.timeSlot)}
                                  {isWeekendIsoDate(sess.date) ? " • Accord commun" : ""}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemovePackSession(idx)}
                              className="p-1.5 rounded-lg text-[#888] hover:text-red-400 hover:bg-red-950/30 transition-colors shrink-0 cursor-pointer"
                              aria-label={`Retirer la séance ${idx + 1}`}
                              title="Retirer cette séance"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Sélecteur de date + créneaux disponibles pour ajouter la séance suivante */}
                  {scheduledSessions.length < packMeta.maxSessions && (
                    <div className="space-y-3 p-4 rounded-2xl bg-[#161616] border border-[#262626]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-xs font-bold text-white flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#FFBF00]" />
                          <span>
                            Ajouter la séance {scheduledSessions.length + 1} / {packMeta.maxSessions}
                          </span>
                        </label>
                        {loadingAvailability ? (
                          <span className="inline-flex items-center gap-1.5 text-[11px] text-[#FFBF00] font-semibold">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Chargement...
                          </span>
                        ) : availability && Array.isArray(availability.slots) ? (
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
                            {availability.slots.filter((s) => s.available).length} créneau
                            {availability.slots.filter((s) => s.available).length > 1 ? "x" : ""} libre
                            {availability.slots.filter((s) => s.available).length > 1 ? "s" : ""}
                          </span>
                        ) : null}
                      </div>

                      <StudioDatePicker
                        value={draftPackDate}
                        onChange={(iso) => setDraftPackDate(iso)}
                      />

                      {draftPackDate && (
                        <div className="space-y-2.5 pt-2 border-t border-[#222222]">
                          <p className="text-[11px] text-[#9A9A9A]">
                            Cliquez sur un créneau disponible pour l&apos;ajouter à votre planning ({availability?.roomLabel || (isPackStudioLocked ? "Studio Principal" : pricing.activeSpace.title)}) :
                          </p>

                          {availabilityError && (
                            <div className="p-2.5 rounded-xl bg-red-950/30 border border-red-800/40 text-[11px] text-red-300 flex items-center gap-2">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>{availabilityError}</span>
                            </div>
                          )}

                          {loadingAvailability ? (
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                              {Array.from({ length: 8 }).map((_, idx) => (
                                <div
                                  key={idx}
                                  className="h-12 rounded-xl bg-[#1C1C1C] border border-[#242424] animate-pulse"
                                />
                              ))}
                            </div>
                          ) : availability && Array.isArray(availability.slots) && availability.slots.length > 0 ? (
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-56 overflow-y-auto pr-1 custom-scrollbar">
                              {availability.slots.map((slot) => {
                                const alreadyPicked = isPackSlotAlreadyPicked(draftPackDate, slot.start);
                                const computedEnd = computeSlotEndTime(
                                  slot.start,
                                  packMeta.defaultDurationHours
                                );
                                const rangePreview = computedEnd
                                  ? `${formatClockLabel(slot.start)} – ${formatClockLabel(computedEnd)}`
                                  : formatClockLabel(slot.start);

                                if (alreadyPicked) {
                                  return (
                                    <button
                                      key={slot.start}
                                      type="button"
                                      disabled
                                      className="px-2.5 py-2 rounded-xl border border-[#FFBF00]/50 bg-[#FFBF00]/15 text-[#FFBF00] cursor-not-allowed flex flex-col items-center justify-center gap-0.5 text-center"
                                    >
                                      <span className="text-xs font-mono font-bold">
                                        {formatClockLabel(slot.start)}
                                      </span>
                                      <span className="text-[9px] font-bold uppercase tracking-wide">
                                        Déjà ajouté
                                      </span>
                                    </button>
                                  );
                                }

                                if (!slot.available) {
                                  const statusTag =
                                    slot.status === "booked"
                                      ? "Pris"
                                      : slot.status === "past"
                                      ? "Passé"
                                      : "Indispo";
                                  return (
                                    <button
                                      key={slot.start}
                                      type="button"
                                      disabled
                                      className="px-2.5 py-2 rounded-xl border border-[#222222] bg-[#131313] text-[#555555] cursor-not-allowed flex flex-col items-center justify-center gap-0.5 text-center"
                                    >
                                      <span className="text-xs font-mono font-bold line-through">
                                        {formatClockLabel(slot.start)}
                                      </span>
                                      <span className="text-[9px] font-semibold uppercase tracking-wide text-[#666666]">
                                        {statusTag}
                                      </span>
                                    </button>
                                  );
                                }

                                return (
                                  <button
                                    key={slot.start}
                                    type="button"
                                    onClick={() => handleAddPackSession(slot.start)}
                                    className="px-2.5 py-2 rounded-xl border bg-emerald-500/10 border-emerald-500/35 text-emerald-300 hover:bg-[#FFBF00] hover:border-[#FFBF00] hover:text-black transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 text-center"
                                  >
                                    <span className="text-xs font-mono font-black">
                                      + {formatClockLabel(slot.start)}
                                    </span>
                                    <span className="text-[9px] font-semibold whitespace-nowrap opacity-85">
                                      {rangePreview}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-xs text-[#888888] text-center py-3">
                              Aucun créneau affiché pour cette date. Essayez un autre jour ou ajoutez sur accord commun ci-dessous.
                            </p>
                          )}

                          <div className="pt-2 border-t border-[#222222] flex flex-wrap items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => handleAddPackSession("ACCORD_COMMUN", "ACCORD_COMMUN")}
                              className="px-3 py-1.5 rounded-lg text-[11px] font-bold border bg-[#181818] text-amber-300 border-dashed border-amber-500/40 hover:border-amber-400 transition-colors cursor-pointer"
                            >
                              + Ajouter cette date sur accord commun
                            </button>
                            <span className="text-[10px] text-[#8E8E8E]">
                              Vous pouvez choisir plusieurs dates différentes
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <>
              {/* Date souhaitée */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#CCC] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#FFBF00]" />
                    <span>
                      {isStudioVisit
                        ? "Date de visite souhaitée *"
                        : isStudioSession
                        ? "Date de session souhaitée (optionnelle • créneaux en direct)"
                        : "Date / échéance souhaitée (optionnelle)"}
                    </span>
                  </label>
                  {preferredDate && !isStudioVisit && (
                    <button
                      type="button"
                      onClick={() => {
                        setPreferredDate("");
                        setSelectedSlotStart("");
                        setTimeSlot("");
                      }}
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
                {!preferredDate && !isStudioVisit && (
                  <p className="text-[11px] text-[#7E7E7E]">
                    Sélectionnez une date pour voir les créneaux disponibles, ou laissez vide pour convenir ensemble avec l&apos;équipe.
                  </p>
                )}
              </div>

              {/* Grille visuelle de créneaux façon Calendly (GET /api/studio/availability) */}
              {needsCalendarSlots && preferredDate && (
                <div className="space-y-3 p-4 rounded-2xl bg-[#161616] border border-[#262626]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <label className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#FFBF00]" />
                        <span>
                          Créneaux disponibles —{" "}
                          {availability?.roomLabel ||
                            (isStudioVisit ? "Studio Principal" : pricing.activeSpace.title)}
                        </span>
                      </label>
                      <p className="text-[11px] text-[#8E8E8E] mt-0.5">
                        Durée : {formatStudioDuration(durationHours)} • Horaires{" "}
                        {availability?.openingHours
                          ? `${formatClockLabel(availability.openingHours.start)} – ${formatClockLabel(availability.openingHours.end)}`
                          : "09h00 – 20h00"}{" "}
                        (Bamako)
                      </p>
                    </div>

                    {loadingAvailability ? (
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-[#FFBF00] font-semibold">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Chargement...
                      </span>
                    ) : availability && Array.isArray(availability.slots) ? (
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
                        {availability.slots.filter((s) => s.available).length} créneau
                        {availability.slots.filter((s) => s.available).length > 1 ? "x" : ""} libre
                        {availability.slots.filter((s) => s.available).length > 1 ? "s" : ""}
                      </span>
                    ) : null}
                  </div>

                  {/* Légende visuelle */}
                  <div className="flex flex-wrap items-center gap-3 text-[10px] text-[#9A9A9A] pb-1 border-b border-[#222222]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/30 border border-emerald-400" />
                      Disponible
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#FFBF00]" />
                      Sélectionné
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#222] border border-[#333]" />
                      <span className="line-through">Déjà pris / Passé</span>
                    </span>
                  </div>

                  {availabilityError && (
                    <div className="p-2.5 rounded-xl bg-red-950/30 border border-red-800/40 text-[11px] text-red-300 flex items-center gap-2">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{availabilityError}</span>
                    </div>
                  )}

                  {!loadingAvailability && availability && !availability.bookable ? (
                    <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/40 text-xs text-amber-200">
                      {availability.unavailableReason ||
                        "Cet espace est actuellement en cours d'aménagement et non réservable."}
                    </div>
                  ) : loadingAvailability ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                      {Array.from({ length: 8 }).map((_, idx) => (
                        <div
                          key={idx}
                          className="h-12 rounded-xl bg-[#1C1C1C] border border-[#242424] animate-pulse"
                        />
                      ))}
                    </div>
                  ) : availability && Array.isArray(availability.slots) && availability.slots.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                      {availability.slots.map((slot) => {
                        const isSelected = selectedSlotStart === slot.start && slot.available;
                        const computedEnd = computeSlotEndTime(slot.start, durationHours);
                        const rangePreview = computedEnd
                          ? `${formatClockLabel(slot.start)} – ${formatClockLabel(computedEnd)}`
                          : formatClockLabel(slot.start);

                        if (!slot.available) {
                          const statusTag =
                            slot.status === "booked"
                              ? "Pris"
                              : slot.status === "past"
                              ? "Passé"
                              : "Indispo";
                          return (
                            <button
                              key={slot.start}
                              type="button"
                              disabled
                              title={
                                slot.status === "booked"
                                  ? "Créneau déjà réservé"
                                  : slot.status === "past"
                                  ? "Créneau déjà passé"
                                  : "Créneau indisponible pour cette durée"
                              }
                              className="px-2.5 py-2 rounded-xl border border-[#222222] bg-[#131313] text-[#555555] cursor-not-allowed flex flex-col items-center justify-center gap-0.5 text-center"
                            >
                              <span className="text-xs font-mono font-bold line-through">
                                {formatClockLabel(slot.start)}
                              </span>
                              <span className="text-[9px] font-semibold uppercase tracking-wide text-[#666666]">
                                {statusTag}
                              </span>
                            </button>
                          );
                        }

                        return (
                          <button
                            key={slot.start}
                            type="button"
                            onClick={() => handleSelectAvailabilitySlot(slot)}
                            className={`px-2.5 py-2 rounded-xl border transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 text-center ${
                              isSelected
                                ? "bg-[#FFBF00] text-black border-[#FFBF00] shadow-md ring-2 ring-[#FFBF00]/30"
                                : "bg-emerald-500/10 border-emerald-500/35 text-emerald-300 hover:bg-[#FFBF00]/15 hover:border-[#FFBF00] hover:text-[#FFBF00]"
                            }`}
                          >
                            <span className="text-xs font-mono font-black">
                              {formatClockLabel(slot.start)}
                            </span>
                            <span
                              className={`text-[9px] font-semibold whitespace-nowrap ${
                                isSelected ? "text-black/80" : "text-emerald-200/80"
                              }`}
                            >
                              {rangePreview}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-[#888888] text-center py-4">
                      Aucun créneau affiché pour cette date. Vous pouvez choisir un autre jour ou demander un accord commun ci-dessous.
                    </p>
                  )}

                  {/* Option flexible sur accord commun */}
                  <div className="pt-2 border-t border-[#222222] flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSlotStart("ACCORD_COMMUN");
                        setTimeSlot("ACCORD_COMMUN");
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                        selectedSlotStart === "ACCORD_COMMUN" || timeSlot === "ACCORD_COMMUN"
                          ? "bg-[#FFBF00] text-black border-[#FFBF00]"
                          : "bg-[#181818] text-amber-300 border-dashed border-amber-500/40 hover:border-amber-400"
                      }`}
                    >
                      Autre horaire / Soirée (sur accord commun)
                    </button>

                    {formattedSelectedSlot && (
                      <span className="text-[11px] font-semibold text-[#FFBF00]">
                        Sélection : {formattedSelectedSlot}
                      </span>
                    )}
                  </div>

                  {isCommonAgreement && (
                    <div className="p-2.5 rounded-xl bg-amber-950/30 border border-amber-500/30 text-[11px] text-amber-300">
                      Demande hors plage standard : ce jour ou cet horaire fera l&apos;objet d&apos;un accord commun avec notre régisseur.
                    </div>
                  )}

                  {/* Rappel clair de confirmation par l'équipe */}
                  <div className="p-3 rounded-xl bg-[#1A1710] border border-[#FFBF00]/30 text-[11px] text-[#E5D399] flex items-start gap-2 leading-relaxed">
                    <Info className="w-4 h-4 text-[#FFBF00] shrink-0 mt-0.5" />
                    <span>
                      Votre créneau est soumis à confirmation par notre équipe (vous recevrez un email). Modifiable gratuitement jusqu&apos;à 24h avant la séance.
                    </span>
                  </div>
                </div>
              )}
                </>
              )}

              {/* Participants (si session studio ou pack) */}
              {(isStudioSession || isPack) && (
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
                      <span
                        className={`font-mono font-bold shrink-0 ${
                          item.amount === 0
                            ? item.id === "pack" && packMeta.isQuote
                              ? "text-[#FFBF00]"
                              : "text-emerald-400"
                            : "text-white"
                        }`}
                      >
                        {item.amount === 0
                          ? item.id === "pack" && packMeta.isQuote
                            ? "Sur devis"
                            : "Gratuit"
                          : formatFcfa(item.amount)}
                      </span>
                    </div>
                  ))}
                </div>

                {isPack ? (
                  <div className="pt-2 border-t border-[#222222] space-y-1.5">
                    <div className="flex items-center justify-between text-[#AAA]">
                      <span>Jours de tournage ({scheduledSessions.length}/{packMeta.maxSessions}) :</span>
                      {scheduledSessions.length === 0 && (
                        <span className="text-[#CCCCCC]">À planifier avec l&apos;équipe</span>
                      )}
                    </div>
                    {scheduledSessions.length > 0 && (
                      <div className="space-y-1">
                        {scheduledSessions.map((sess, idx) => (
                          <div
                            key={`${sess.date}-${sess.timeSlot}-${idx}`}
                            className="flex items-center justify-between gap-2 text-[11px] bg-[#1C1C1C] px-2.5 py-1.5 rounded-lg"
                          >
                            <span className="text-[#FFBF00] font-bold">Séance {idx + 1}</span>
                            <span className="text-white text-right">
                              <span className="capitalize">{formatDateFr(sess.date)}</span>
                              {" — "}
                              <span className="text-[#FFBF00] font-semibold">
                                {formatTimeSlotRangeLabel(sess.timeSlot)}
                              </span>
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : preferredDate ? (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#222222] text-[#AAA]">
                    <span>Date souhaitée :</span>
                    <span className="text-white text-right">
                      <span className="capitalize">{formatDateFr(preferredDate)}</span>
                      {needsCalendarSlots && formattedSelectedSlot && (
                        <>
                          {" — "}
                          <span className="font-semibold text-[#FFBF00]">{formattedSelectedSlot}</span>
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
                  <strong className={`text-base font-mono font-black ${isStudioVisit ? "text-emerald-400" : "text-[#FFBF00]"}`}>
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

              <div className="p-3 bg-[#1A1710] border border-[#FFBF00]/30 rounded-xl text-[11px] text-[#E5D399] leading-relaxed flex items-start gap-2">
                <Info className="w-4 h-4 text-[#FFBF00] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Processus de validation :</strong>{" "}
                  {isPack
                    ? "Vos créneaux sont soumis à confirmation par notre équipe (email envoyé à toutes les parties). Modification gratuite jusqu'à 24h avant chaque séance · Annulation < 24h décomptée · Paiement d'avance à la validation."
                    : "Votre créneau est soumis à confirmation par notre équipe (vous recevrez un email). Aucun paiement immédiat requis."}
                </span>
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
                  <strong className="text-white font-medium">{contactName}</strong> a été enregistrée. Un email récapitulatif vient d&apos;être envoyé à <strong className="text-white">{email}</strong>. Votre créneau est soumis à confirmation par notre équipe.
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
                {(isStudioSession || isStudioVisit || isPack) && (
                  <div className="flex items-center justify-between text-[#8E8E8E]">
                    <span>Espace &amp; Durée :</span>
                    <span className="text-white font-medium text-right">
                      {isStudioVisit || isPackStudioLocked
                        ? "Studio Principal"
                        : pricing.activeSpace.title}{" "}
                      •{" "}
                      {isPack
                        ? `${formatStudioDuration(packMeta.defaultDurationHours)} / séance`
                        : formatStudioDuration(durationHours)}
                    </span>
                  </div>
                )}
                {!isStudioVisit && (effectiveTeaser || includeBranding || reelsCount > 0) && (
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
                {isPack && scheduledSessions.length > 0 ? (
                  <div className="pt-1.5 border-t border-[#222222] space-y-1">
                    <span className="text-[#8E8E8E] block">
                      Séances choisies ({scheduledSessions.length}) :
                    </span>
                    {scheduledSessions.map((sess, idx) => (
                      <div
                        key={`${sess.date}-${sess.timeSlot}-${idx}`}
                        className="flex items-center justify-between gap-2 text-[11px]"
                      >
                        <span className="text-[#FFBF00] font-bold">Séance {idx + 1}</span>
                        <span className="text-white font-medium text-right">
                          <span className="capitalize">{formatDateFr(sess.date)}</span>
                          {" • "}
                          {formatTimeSlotRangeLabel(sess.timeSlot)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : preferredDate ? (
                  <div className="flex items-center justify-between text-[#8E8E8E]">
                    <span>Date &amp; Créneau :</span>
                    <span className="text-white font-medium text-right">
                      <span className="capitalize">{formatDateFr(preferredDate)}</span>
                      {formattedSelectedSlot ? ` • ${formattedSelectedSlot}` : ""}
                    </span>
                  </div>
                ) : null}
                <div className="flex items-center justify-between pt-2 border-t border-[#242424] text-[#8E8E8E]">
                  <span>Total estimé :</span>
                  <span className={`font-mono font-black ${isStudioVisit ? "text-emerald-400" : "text-[#FFBF00]"}`}>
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
