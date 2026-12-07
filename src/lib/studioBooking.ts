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
  canCancelFree?: boolean;
  cancelDeadline?: string | null;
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
      "Créneau modifiable gratuitement jusqu'à 72h ouvrées avant la séance (sam. & dim. non comptés)",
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
      "Créneaux modifiables gratuitement jusqu'à 72h ouvrées avant chaque séance (sam. & dim. non comptés)",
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
      "Créneaux modifiables gratuitement jusqu'à 72h ouvrées avant chaque séance (sam. & dim. non comptés)",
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

export const RESCHEDULE_MIN_BUSINESS_HOURS = 72;
export const CANCEL_MIN_BUSINESS_HOURS = 48;

export const STUDIO_OPEN_MINUTES = 9 * 60; // 09h00
export const STUDIO_CLOSE_MINUTES = 18 * 60; // 18h00
export const STUDIO_VISIT_LATEST_START_MINUTES = 17 * 60 + 30; // 17h30 max pour visite 15–30 min
export const STUDIO_MIN_ADVANCE_HOURS = 7;

const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

/**
 * Retourne la date du jour au format YYYY-MM-DD en fuseau Africa/Bamako (UTC+00:00).
 */
export function getBamakoTodayIso(nowMs: number = Date.now()): string {
  const d = new Date(nowMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Retourne true si la date ISO (YYYY-MM-DD) tombe un jour ouvré (lundi à vendredi).
 */
export function isBusinessDayIso(isoDate?: string | null): boolean {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate.trim())) return false;
  const [y, m, d] = isoDate.trim().split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return dow !== 0 && dow !== 6;
}

/**
 * Retourne le premier jour ouvré réservable (jamais le même jour, lundi–vendredi uniquement,
 * en fuseau Africa/Bamako = UTC+00:00).
 */
export function getMinBookableIsoDate(nowMs: number = Date.now()): string {
  const d = new Date(nowMs);
  const cursor = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  do {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  } while (cursor.getUTCDay() === 0 || cursor.getUTCDay() === 6);
  const y = cursor.getUTCFullYear();
  const m = String(cursor.getUTCMonth() + 1).padStart(2, "0");
  const day = String(cursor.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Vérifie si une date ISO est réservable : lundi–vendredi uniquement et strictement après aujourd'hui.
 */
export function isDateBookableIso(
  isoDate?: string | null,
  nowMs: number = Date.now()
): boolean {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate.trim())) return false;
  const trimmed = isoDate.trim();
  if (!isBusinessDayIso(trimmed)) return false;
  return trimmed > getBamakoTodayIso(nowMs);
}

/**
 * Parse une heure HH:MM (ou HHhMM) en minutes depuis minuit.
 */
export function parseClockToMinutes(raw?: string | null): number | null {
  if (!raw) return null;
  const m = raw.trim().match(/^(\d{1,2})\s*[:hH]\s*(\d{2})?$/);
  if (!m) return null;
  const h = parseInt(m[1], 10);
  const min = m[2] ? parseInt(m[2], 10) : 0;
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

/**
 * Calcule l'heure de début maximale (en minutes) pour une durée donnée afin de finir au plus tard à 18h00
 * (et 17h30 max pour une visite gratuite 15–30 min).
 */
export function getLatestStartMinutes(durationHours: number, isVisit = false): number {
  const durationMinutes = Math.max(15, Math.round(durationHours * 60));
  const byClose = STUDIO_CLOSE_MINUTES - durationMinutes;
  if (isVisit) {
    return Math.min(byClose, STUDIO_VISIT_LATEST_START_MINUTES);
  }
  return byClose;
}

export function getLatestStartLabel(durationHours: number, isVisit = false): string {
  const mins = Math.max(STUDIO_OPEN_MINUTES, getLatestStartMinutes(durationHours, isVisit));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}h${String(m).padStart(2, "0")}`;
}

/**
 * Applique strictement côté client les règles horaires du studio sur les créneaux reçus :
 * - Lundi–vendredi uniquement (week-ends désactivés)
 * - Jamais le même jour
 * - Horaires 09h00–18h00 avec fin max à 18h00 selon la durée (17h max pour 1h, 16h pour 2h, 17h30 pour visite 15–30 min)
 * - Minimum 7h d'avance avant le début du créneau
 */
export function filterAndNormalizeStudioSlots(
  slots: StudioAvailabilitySlot[] | undefined | null,
  dateIso: string,
  durationHours: number,
  opts?: { isVisit?: boolean; nowMs?: number }
): StudioAvailabilitySlot[] {
  if (!Array.isArray(slots) || slots.length === 0) return [];
  const nowMs = opts?.nowMs ?? Date.now();
  if (!isDateBookableIso(dateIso, nowMs)) return [];

  const isVisit = Boolean(opts?.isVisit);
  const durationMinutes = Math.max(15, Math.round(durationHours * 60));
  const latestStartMin = getLatestStartMinutes(durationHours, isVisit);
  const minStartUtcMs = nowMs + STUDIO_MIN_ADVANCE_HOURS * MS_PER_HOUR;

  const result: StudioAvailabilitySlot[] = [];

  for (const slot of slots) {
    const startMin = parseClockToMinutes(slot.start);
    if (startMin === null) continue;
    if (startMin < STUDIO_OPEN_MINUTES) continue;
    if (startMin > latestStartMin) continue;
    if (startMin + durationMinutes > STUDIO_CLOSE_MINUTES) continue;

    const slotStartUtcMs = parseSessionStartUtcMs(dateIso, slot.start);
    if (slotStartUtcMs !== null && slotStartUtcMs < minStartUtcMs) {
      result.push({
        ...slot,
        available: false,
        status: "unavailable",
        reason: `Minimum ${STUDIO_MIN_ADVANCE_HOURS}h d'avance requis`,
      });
      continue;
    }

    result.push(slot);
  }

  return result;
}

/**
 * Parse une date ISO (YYYY-MM-DD) et un créneau horaire en timestamp UTC (Africa/Bamako = UTC+00:00).
 */
export function parseSessionStartUtcMs(
  dateStr?: string | null,
  timeSlot?: string | null
): number | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) return null;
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
  return Date.UTC(y, m - 1, d, hour, minute, 0, 0);
}

/**
 * Calcule le nombre d'heures ouvrées (Lundi–Vendredi, samedi et dimanche exclus)
 * entre deux timestamps en UTC / Africa/Bamako (UTC+00:00).
 */
export function computeBusinessHoursBetween(startMs: number, endMs: number): number {
  if (endMs <= startMs) return 0;

  let cursor = startMs;
  let totalBusinessMs = 0;

  while (cursor < endMs) {
    const d = new Date(cursor);
    const dayOfWeek = d.getUTCDay(); // 0 = Dimanche, 6 = Samedi
    const nextMidnightUtc = Date.UTC(
      d.getUTCFullYear(),
      d.getUTCMonth(),
      d.getUTCDate() + 1,
      0,
      0,
      0,
      0
    );
    const sliceEnd = Math.min(endMs, nextMidnightUtc);

    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      totalBusinessMs += sliceEnd - cursor;
    }

    cursor = sliceEnd;
  }

  return totalBusinessMs / MS_PER_HOUR;
}

/**
 * Retourne la date limite correspondant à `businessHours` heures ouvrées avant `targetMs`
 * (Lundi–Vendredi, samedi et dimanche non comptés).
 */
export function subtractBusinessHours(targetMs: number, businessHours: number): Date {
  let remainingMs = Math.max(0, businessHours) * MS_PER_HOUR;
  let cursor = targetMs;

  while (remainingMs > 0) {
    const d = new Date(cursor);
    const dayStartUtc = Date.UTC(
      d.getUTCFullYear(),
      d.getUTCMonth(),
      d.getUTCDate(),
      0,
      0,
      0,
      0
    );

    if (cursor === dayStartUtc) {
      const prevDay = new Date(dayStartUtc - MS_PER_DAY);
      const prevDow = prevDay.getUTCDay();
      if (prevDow === 0 || prevDow === 6) {
        cursor = dayStartUtc - MS_PER_DAY;
        continue;
      }
      const step = Math.min(remainingMs, MS_PER_DAY);
      cursor -= step;
      remainingMs -= step;
    } else {
      const dow = d.getUTCDay();
      if (dow === 0 || dow === 6) {
        cursor = dayStartUtc;
        continue;
      }
      const availableInDay = cursor - dayStartUtc;
      const step = Math.min(remainingMs, availableInDay);
      cursor -= step;
      remainingMs -= step;
    }
  }

  return new Date(cursor);
}

/**
 * Vérifie si une séance est encore à plus de `minBusinessHours` heures ouvrées
 * (samedi et dimanche non comptés, fuseau Africa/Bamako = UTC+0).
 */
export function isSessionOutsideBusinessHoursWindow(
  dateStr?: string | null,
  timeSlot?: string | null,
  minBusinessHours: number = RESCHEDULE_MIN_BUSINESS_HOURS,
  nowMs: number = Date.now()
): boolean {
  const sessionStartUtc = parseSessionStartUtcMs(dateStr, timeSlot);
  if (sessionStartUtc === null) return true;
  return computeBusinessHoursBetween(nowMs, sessionStartUtc) > minBusinessHours;
}

/**
 * Modification gratuite autorisée jusqu'à 72h ouvrées avant la séance (sam. & dim. exclus).
 */
export function isSessionOutside72hBusinessWindow(
  dateStr?: string | null,
  timeSlot?: string | null,
  nowMs: number = Date.now()
): boolean {
  return isSessionOutsideBusinessHoursWindow(
    dateStr,
    timeSlot,
    RESCHEDULE_MIN_BUSINESS_HOURS,
    nowMs
  );
}

/**
 * Annulation sans décompte autorisée jusqu'à 48h ouvrées avant la séance (sam. & dim. exclus).
 */
export function isSessionOutside48hBusinessWindow(
  dateStr?: string | null,
  timeSlot?: string | null,
  nowMs: number = Date.now()
): boolean {
  return isSessionOutsideBusinessHoursWindow(
    dateStr,
    timeSlot,
    CANCEL_MIN_BUSINESS_HOURS,
    nowMs
  );
}

/** @deprecated Utiliser `isSessionOutside72hBusinessWindow` (règle 72h ouvrées). */
export function isSessionOutside24hWindow(
  dateStr?: string | null,
  timeSlot?: string | null,
  nowMs: number = Date.now()
): boolean {
  return isSessionOutside72hBusinessWindow(dateStr, timeSlot, nowMs);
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
