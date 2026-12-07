export type StudioSpaceKey =
  | "STUDIO_PRINCIPAL"
  | "SALLE_CONFERENCE"
  | "SALLE_VIP"
  | "EXTERIEUR";

export type StudioSpaceStatus = "AVAILABLE" | "COMING_SOON";

export interface StudioSpaceInfo {
  key: StudioSpaceKey;
  label: string;
  shortLabel: string;
  status: StudioSpaceStatus;
  bookable: boolean;
  statusLabel: string;
  unavailableReason: string | null;
  description: string;
  pricing: {
    rawPerHour: number;
    expressPerHour: number;
    expressWithTeaserPerHour: number;
    currency: string;
  };
}

export type StudioBookingStatus =
  | "PENDING"
  | "REVIEWING"
  | "CONFIRMED"
  | "RESCHEDULED"
  | "COMPLETED"
  | "CANCELLED";

export type StudioBookingNeed =
  | "AUDIO_PODCAST"
  | "VIDEO_PODCAST"
  | "STUDIO_VISIT"
  | "EDITING"
  | "SNIPPETS"
  | "COACHING"
  | "CUSTOM";

export interface StudioAvailabilitySlot {
  start: string;
  end: string;
  label: string;
  status: "available" | "booked" | "past" | "unavailable";
  available: boolean;
  reason?: string;
}

export interface StudioAvailabilityResponse {
  date: string;
  room: StudioSpaceKey;
  studioLocation: StudioSpaceKey;
  roomLabel: string;
  roomStatus: StudioSpaceStatus;
  bookable: boolean;
  statusLabel: string;
  unavailableReason: string | null;
  timezone: string;
  openingHours: {
    start: string;
    end: string;
  };
  slotIntervalMinutes: number;
  requestedDurationHours: number;
  slots: StudioAvailabilitySlot[];
  bookedSlots: string[];
  confirmedBookingsCount: number;
}

export interface StudioTeamMember {
  id: string;
  fullName: string;
  email: string;
  avatar?: string | null;
  roles: string[];
}

export type StudioOfferType = "PACKAGE" | "SERVICE" | "PACK";

export interface StudioOfferItem {
  id: string;
  type: StudioOfferType;
  name: string;
  price: string;
  originalPrice?: string | null;
  unit?: string | null;
  badge?: string | null;
  studioOnly?: boolean;
  isPack?: boolean;
  description: string;
  features: string[];
  isPopular: boolean;
  iconName?: string | null;
  isActive: boolean;
  order: number;
}

export interface ScheduledSession {
  index?: number;
  date: string;
  timeSlot: string;
  durationHours?: number;
  studioLocation?: string;
  label?: string;
  notes?: string;
}

export interface StudioBookingItem {
  id: string;
  reference: string;
  needType: StudioBookingNeed;
  needLabel?: string;
  offerId?: string | null;
  offer?: {
    id: string;
    name: string;
    type?: StudioOfferType;
    price?: string;
    unit?: string | null;
    badge?: string | null;
    studioOnly?: boolean;
  } | null;
  contactName: string;
  podcastName?: string | null;
  company?: string | null;
  email: string;
  phone: string;
  countryCode?: string | null;
  preferredDate?: string | null;
  timeSlot?: string | null;
  durationHours?: number | null;
  scheduledSessions?: ScheduledSession[] | null;
  participantsCount?: number | null;
  studioLocation?: string | null;
  spaceLabel?: string;
  shootingNeeds?: string | null;
  mediaFilesUrl?: string | null;
  notes?: string | null;
  adminNotes?: string | null;
  estimatedPrice?: string | null;
  currency?: string | null;
  status: StudioBookingStatus;
  statusLabel?: string;
  canReschedule?: boolean;
  rescheduleLockReason?: string | null;
  rescheduleDeadline?: string | null;
  clientReply?: string | null;
  clientRepliedAt?: string | null;
  assignedToId?: string | null;
  assignedToName?: string | null;
  assignedTo?: {
    id: string;
    fullName?: string | null;
    email?: string | null;
    avatar?: string | null;
  } | null;
  depositAmount?: number | null;
  depositStatus?: string | null;
  depositMethod?: string | null;
  depositRef?: string | null;
  depositPaidAt?: string | null;
  deliverablesUrl?: string | null;
  deliverablesNote?: string | null;
  deliveredAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export const FALLBACK_PACK_OFFERS: StudioOfferItem[] = [
  {
    id: "fallback-pack-lancement",
    type: "PACK",
    isPack: true,
    name: "Pack Lancement",
    price: "75 000",
    originalPrice: "80 000",
    unit: "FCFA",
    badge: "Validité 30 jours",
    studioOnly: true,
    description:
      "Tout ce qu'il faut pour lancer votre podcast en beauté au Studio Principal : premier épisode clé en main, identité visuelle et sonore animée, extraits sociaux et mise en ligne.",
    features: [
      "1 épisode Express (1h, Studio Principal — prêt à diffuser)",
      "1 Générique & Habillage animé personnalisé inclus",
      "2 Reels / extraits verticaux sous-titrés",
      "1 miniature d'annonce prête à publier",
      "Mise en ligne sur Bamako Podcast",
      "Valable en studio uniquement (Studio Principal) — validité 30 jours",
      "Créneau modifiable gratuitement jusqu'à 24h avant la séance",
    ],
    isPopular: false,
    iconName: "rocket",
    isActive: true,
    order: 5,
  },
  {
    id: "fallback-pack-createur",
    type: "PACK",
    isPack: true,
    name: "Pack Créateur",
    price: "145 000",
    originalPrice: "160 000",
    unit: "FCFA / mois",
    badge: "Populaire • 45 jours",
    studioOnly: true,
    description:
      "La formule mensuelle pensée pour les créateurs réguliers : 4 épisodes prêts à diffuser par mois au Studio Principal, habillés et découpés pour les réseaux sociaux.",
    features: [
      "4 épisodes Express (4 × 1h, Studio Principal — prêts à diffuser)",
      "4 Reels / extraits verticaux sous-titrés",
      "4 miniatures personnalisées",
      "Créneau fixe réservé (choix de vos dates dès la commande)",
      "Mise en avant sur Bamako Podcast",
      "Valable en studio uniquement (Studio Principal) — validité 45 jours",
      "Créneaux modifiables gratuitement jusqu'à 24h avant chaque séance",
    ],
    isPopular: true,
    iconName: "crown",
    isActive: true,
    order: 6,
  },
  {
    id: "fallback-pack-business",
    type: "PACK",
    isPack: true,
    name: "Pack Business & Marque",
    price: "200 000",
    originalPrice: "220 000",
    unit: "FCFA / mois",
    badge: "Entreprises • 45 jours",
    studioOnly: true,
    description:
      "Conçu pour les entreprises, institutions et marques qui veulent une présence forte : 4 épisodes Express avec teaser, 8 Reels, photos coulisses et visibilité éditoriale prioritaire.",
    features: [
      "4 épisodes Express avec Teaser (4 × 1h, Studio Principal)",
      "8 Reels / extraits verticaux sous-titrés",
      "4 miniatures personnalisées",
      "5 photos coulisses haute définition",
      "Priorité planning (choix de vos dates dès la commande)",
      "Mise en avant éditoriale sur Bamako Podcast",
      "Valable en studio uniquement (Studio Principal) — validité 45 jours",
      "Créneaux modifiables gratuitement jusqu'à 24h avant chaque séance",
    ],
    isPopular: false,
    iconName: "briefcase",
    isActive: true,
    order: 7,
  },
  {
    id: "fallback-pack-sur-mesure",
    type: "PACK",
    isPack: true,
    name: "Pack Sur Mesure & Extérieur",
    price: "Sur devis",
    originalPrice: null,
    unit: null,
    badge: "Hors studio & Événements",
    studioOnly: false,
    description:
      "Accompagnement personnalisé pour vos tournages hors studio, couvertures d'événements, saisons complètes ou captations grand format en Salle de Conférence.",
    features: [
      "Tournages hors studio (captation mobile audio & vidéo sur site)",
      "Couverture d'événements, conférences et tables rondes",
      "Production de saisons complètes sur mesure",
      "Accès Salle de Conférence pour panels et émissions collectives",
      "Planning multi-dates flexible et équipe dédiée",
    ],
    isPopular: false,
    iconName: "sliders",
    isActive: true,
    order: 8,
  },
];

export interface PackMetadata {
  maxSessions: number;
  defaultDurationHours: number;
  validityLabel: string;
  isQuote: boolean;
  studioOnly: boolean;
}

export function getPackMetadata(offer?: Partial<StudioOfferItem> | null): PackMetadata {
  const nameLower = (offer?.name || "").toLowerCase();
  const priceLower = (offer?.price || "").toLowerCase();
  const isQuote = priceLower.includes("devis") || nameLower.includes("mesure");
  const studioOnly =
    typeof offer?.studioOnly === "boolean" ? offer.studioOnly : !isQuote;

  if (nameLower.includes("lancement")) {
    return {
      maxSessions: 1,
      defaultDurationHours: 1,
      validityLabel: "30 jours",
      isQuote: false,
      studioOnly,
    };
  }
  if (nameLower.includes("créateur") || nameLower.includes("createur")) {
    return {
      maxSessions: 4,
      defaultDurationHours: 1,
      validityLabel: "45 jours",
      isQuote: false,
      studioOnly,
    };
  }
  if (nameLower.includes("business") || nameLower.includes("marque")) {
    return {
      maxSessions: 4,
      defaultDurationHours: 1,
      validityLabel: "45 jours",
      isQuote: false,
      studioOnly,
    };
  }
  if (isQuote) {
    return {
      maxSessions: 6,
      defaultDurationHours: 2,
      validityLabel: "Sur mesure",
      isQuote: true,
      studioOnly: false,
    };
  }
  return {
    maxSessions: 4,
    defaultDurationHours: 1,
    validityLabel: offer?.badge || "45 jours",
    isQuote: false,
    studioOnly,
  };
}

export function isSessionOutside24hWindow(
  dateStr?: string | null,
  timeSlot?: string | null,
  nowMs: number = Date.now()
): boolean {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) return true;
  const [y, m, d] = dateStr.trim().split("-").map(Number);
  let hour = 9;
  let minute = 0;
  if (timeSlot) {
    const startPart = timeSlot.split(/\s*(?:-|–|—|à|to)\s*/i)[0]?.trim() || "";
    const match = startPart.match(/^(\d{1,2})\s*[:hH]\s*(\d{2})?$/);
    if (match) {
      hour = parseInt(match[1], 10);
      minute = match[2] ? parseInt(match[2], 10) : 0;
    }
  }
  const sessionStartUtc = Date.UTC(y, m - 1, d, hour, minute, 0, 0);
  return sessionStartUtc - nowMs > 24 * 60 * 60 * 1000;
}

export function formatTimeSlotRangeLabel(timeSlot?: string | null): string {
  if (!timeSlot) return "";
  if (timeSlot === "ACCORD_COMMUN") return "Sur accord commun";
  if (timeSlot === "FLEXIBLE") return "Flexible";
  const parts = timeSlot.split(/\s*(?:-|–|—)\s*/);
  if (parts.length === 2) {
    return `${formatClockLabel(parts[0])} – ${formatClockLabel(parts[1])}`;
  }
  return formatClockLabel(timeSlot);
}

export const FALLBACK_STUDIO_SPACES: StudioSpaceInfo[] = [
  {
    key: "STUDIO_PRINCIPAL",
    label: "Studio Principal",
    shortLabel: "Studio Principal",
    status: "AVAILABLE",
    bookable: true,
    statusLabel: "Disponible",
    unavailableReason: null,
    description:
      "Plateau principal traité acoustiquement avec micros Shure SM7B broadcast, caméras 4K et ingénieur du son dédié.",
    pricing: {
      rawPerHour: 20000,
      expressPerHour: 35000,
      expressWithTeaserPerHour: 45000,
      currency: "XOF",
    },
  },
  {
    key: "SALLE_CONFERENCE",
    label: "Salle de Conférence",
    shortLabel: "Salle Conférence",
    status: "AVAILABLE",
    bookable: true,
    statusLabel: "Disponible",
    unavailableReason: null,
    description:
      "Espace grand format pensé pour les tables rondes, panels, débats et émissions collectives.",
    pricing: {
      rawPerHour: 25000,
      expressPerHour: 40000,
      expressWithTeaserPerHour: 50000,
      currency: "XOF",
    },
  },
  {
    key: "SALLE_VIP",
    label: "Salle VIP",
    shortLabel: "Salle VIP",
    status: "COMING_SOON",
    bookable: false,
    statusLabel: "En cours d'aménagement",
    unavailableReason:
      "La Salle VIP est actuellement en cours d'aménagement et n'est pas encore ouverte à la réservation.",
    description:
      "Espace premium en cours d'aménagement — bientôt disponible à la réservation.",
    pricing: {
      rawPerHour: 25000,
      expressPerHour: 50000,
      expressWithTeaserPerHour: 60000,
      currency: "XOF",
    },
  },
  {
    key: "EXTERIEUR",
    label: "Extérieur (Hors studio)",
    shortLabel: "Extérieur",
    status: "AVAILABLE",
    bookable: true,
    statusLabel: "Disponible",
    unavailableReason: null,
    description:
      "Captation mobile audio & vidéo sur le lieu de votre choix (entreprise, événement, plateau externe).",
    pricing: {
      rawPerHour: 60000,
      expressPerHour: 75000,
      expressWithTeaserPerHour: 85000,
      currency: "XOF",
    },
  },
];

export function matchStudioSpaceKey(raw?: string | null): StudioSpaceKey | null {
  if (!raw || !raw.trim()) return null;
  const normalized = raw
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[\s-]+/g, "_");

  if (normalized.includes("VIP")) return "SALLE_VIP";
  if (normalized.includes("CONFERENCE")) return "SALLE_CONFERENCE";
  if (normalized.includes("EXTERIEUR") || normalized.includes("HORS_STUDIO")) {
    return "EXTERIEUR";
  }
  if (normalized.includes("PRINCIPAL") || normalized === "STUDIO_1" || normalized === "MAIN") {
    return "STUDIO_PRINCIPAL";
  }
  return null;
}

export function findStudioSpace(
  spaces: StudioSpaceInfo[] | undefined,
  raw?: string | null
): StudioSpaceInfo | undefined {
  const list = Array.isArray(spaces) && spaces.length > 0 ? spaces : FALLBACK_STUDIO_SPACES;
  const key = matchStudioSpaceKey(raw);
  if (!key) return undefined;
  return list.find((s) => s.key === key);
}

export function getStudioSpaceDisplayLabel(
  raw?: string | null,
  spaces?: StudioSpaceInfo[]
): string {
  const info = findStudioSpace(spaces, raw);
  if (info) return info.label;
  return raw?.trim() || "Studio Principal";
}

export const STUDIO_STATUS_META: Record<
  StudioBookingStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  PENDING: {
    label: "En attente",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/35",
    dotClass: "bg-amber-400",
  },
  REVIEWING: {
    label: "En cours d'étude",
    badgeClass: "bg-blue-500/15 text-blue-300 border-blue-500/35",
    dotClass: "bg-blue-400",
  },
  CONFIRMED: {
    label: "Confirmée",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35",
    dotClass: "bg-emerald-400",
  },
  RESCHEDULED: {
    label: "Reportée",
    badgeClass: "bg-orange-500/15 text-orange-300 border-orange-500/35",
    dotClass: "bg-orange-400",
  },
  COMPLETED: {
    label: "Terminée",
    badgeClass: "bg-purple-500/15 text-purple-300 border-purple-500/35",
    dotClass: "bg-purple-400",
  },
  CANCELLED: {
    label: "Annulée",
    badgeClass: "bg-red-500/15 text-red-300 border-red-500/35",
    dotClass: "bg-red-400",
  },
};

export const STUDIO_NEED_LABELS: Record<StudioBookingNeed, string> = {
  AUDIO_PODCAST: "Podcast Audio",
  VIDEO_PODCAST: "Podcast Vidéo / Multi-caméras",
  STUDIO_VISIT: "Visite du studio (Gratuite)",
  EDITING: "Montage & Post-production",
  SNIPPETS: "Extraits / Reels verticaux",
  COACHING: "Coaching & Accompagnement",
  CUSTOM: "Demande sur mesure",
};

export function formatStudioDuration(hours?: number | null): string {
  if (!hours || !Number.isFinite(hours) || hours <= 0) return "";
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  if (Number.isInteger(hours)) return `${hours}h`;
  const whole = Math.floor(hours);
  const mins = Math.round((hours - whole) * 60);
  return `${whole}h${String(mins).padStart(2, "0")}`;
}

export function formatClockLabel(hhmm: string): string {
  const m = hhmm.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return hhmm;
  return `${m[1].padStart(2, "0")}h${m[2]}`;
}

export function computeSlotEndTime(startHHMM: string, durationHours: number): string {
  const m = startHHMM.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return "";
  const startMin = parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
  const endMin = startMin + Math.round(durationHours * 60);
  const h = Math.floor(endMin / 60);
  const min = endMin % 60;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}
