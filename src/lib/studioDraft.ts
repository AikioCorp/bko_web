import { fetchApi } from "@/lib/api";
import type { ScheduledSession } from "@/lib/studioBooking";

export type StudioDraftFormulaId =
  | "BRUT"
  | "EXPRESS"
  | "PACK"
  | "STUDIO_VISIT"
  | "OPTIONS_ONLY";

export interface StudioDraftPricingItem {
  id: string;
  label: string;
  detail: string;
  amount: number;
}

export interface StudioBookingDraft {
  version: 1;
  updatedAt: string;
  currentStep: 1 | 2 | 3;
  baseFormula: StudioDraftFormulaId;
  selectedPackKey: string;
  studioLocation: string;
  durationHours: number;
  includeTeaser: boolean;
  includeBranding: boolean;
  reelsCount: number;
  preferredDate: string;
  selectedSlotStart: string;
  timeSlot: string;
  scheduledSessions: ScheduledSession[];
  draftPackDate: string;
  participantsCount: number;
  aspectRatios: string[];
  subtitlesNeeded: boolean;
  mediaFilesUrl: string;
  notes: string;
  contactName: string;
  podcastName: string;
  company: string;
  email: string;
  countryCode: string;
  phone: string;
  // Résumé calculé pour affichage immédiat dans le bandeau panier
  summaryTitle: string;
  summaryItems: StudioDraftPricingItem[];
  estimatedTotal: number;
  formattedTotal: string;
}

const STORAGE_KEY = "bko_studio_booking_draft_v1";
export const STUDIO_DRAFT_UPDATED_EVENT = "bko:studio-draft-updated";

const VALID_FORMULAS: StudioDraftFormulaId[] = [
  "BRUT",
  "EXPRESS",
  "PACK",
  "STUDIO_VISIT",
  "OPTIONS_ONLY",
];

function isValidDraftObject(raw: any): raw is Partial<StudioBookingDraft> {
  if (!raw || typeof raw !== "object") return false;
  if (typeof raw.baseFormula === "string" && VALID_FORMULAS.includes(raw.baseFormula as StudioDraftFormulaId)) {
    return true;
  }
  return false;
}

function normalizeDraft(raw: any): StudioBookingDraft | null {
  if (!raw || typeof raw !== "object") return null;

  // Supporte aussi un format enveloppé { payload: {...}, updatedAt, estimatedTotal }
  const source = isValidDraftObject(raw.payload)
    ? { ...raw.payload, updatedAt: raw.payload.updatedAt || raw.updatedAt }
    : isValidDraftObject(raw.draft)
    ? { ...raw.draft, updatedAt: raw.draft.updatedAt || raw.updatedAt }
    : isValidDraftObject(raw)
    ? raw
    : null;

  if (!source || !source.baseFormula) return null;

  const baseFormula = source.baseFormula as StudioDraftFormulaId;
  const rawDuration =
    typeof source.durationHours === "number" && Number.isFinite(source.durationHours)
      ? source.durationHours
      : baseFormula === "STUDIO_VISIT"
      ? 0.5
      : 2;

  // Règle visite gratuite : 15 à 30 min max (0.25 ou 0.5)
  const durationHours =
    baseFormula === "STUDIO_VISIT"
      ? rawDuration <= 0.25
        ? 0.25
        : 0.5
      : Math.max(1, rawDuration);

  const rawStep = Number(source.currentStep);
  const currentStep: 1 | 2 | 3 = rawStep === 3 ? 3 : rawStep === 2 ? 2 : 1;

  return {
    version: 1,
    updatedAt:
      typeof source.updatedAt === "string" && source.updatedAt
        ? source.updatedAt
        : new Date().toISOString(),
    currentStep,
    baseFormula,
    selectedPackKey: typeof source.selectedPackKey === "string" ? source.selectedPackKey : "Pack Créateur",
    studioLocation: typeof source.studioLocation === "string" ? source.studioLocation : "STUDIO_PRINCIPAL",
    durationHours,
    includeTeaser: Boolean(source.includeTeaser) && baseFormula === "EXPRESS",
    includeBranding: Boolean(source.includeBranding) && baseFormula !== "STUDIO_VISIT",
    reelsCount:
      baseFormula === "STUDIO_VISIT"
        ? 0
        : Math.max(0, Math.min(30, Number(source.reelsCount) || 0)),
    preferredDate: typeof source.preferredDate === "string" ? source.preferredDate : "",
    selectedSlotStart: typeof source.selectedSlotStart === "string" ? source.selectedSlotStart : "",
    timeSlot: typeof source.timeSlot === "string" ? source.timeSlot : "",
    scheduledSessions: Array.isArray(source.scheduledSessions) ? source.scheduledSessions : [],
    draftPackDate: typeof source.draftPackDate === "string" ? source.draftPackDate : "",
    participantsCount: Math.max(1, Number(source.participantsCount) || 2),
    aspectRatios:
      Array.isArray(source.aspectRatios) && source.aspectRatios.length > 0
        ? source.aspectRatios
        : ["9:16"],
    subtitlesNeeded: typeof source.subtitlesNeeded === "boolean" ? source.subtitlesNeeded : true,
    mediaFilesUrl: typeof source.mediaFilesUrl === "string" ? source.mediaFilesUrl : "",
    notes: typeof source.notes === "string" ? source.notes : "",
    contactName: typeof source.contactName === "string" ? source.contactName : "",
    podcastName: typeof source.podcastName === "string" ? source.podcastName : "",
    company: typeof source.company === "string" ? source.company : "",
    email: typeof source.email === "string" ? source.email : "",
    countryCode: typeof source.countryCode === "string" ? source.countryCode : "+223",
    phone: typeof source.phone === "string" ? source.phone : "",
    summaryTitle: typeof source.summaryTitle === "string" ? source.summaryTitle : "Réservation Studio",
    summaryItems: Array.isArray(source.summaryItems) ? source.summaryItems : [],
    estimatedTotal:
      typeof source.estimatedTotal === "number" && Number.isFinite(source.estimatedTotal)
        ? source.estimatedTotal
        : typeof raw.estimatedTotal === "number"
        ? raw.estimatedTotal
        : 0,
    formattedTotal:
      typeof source.formattedTotal === "string" && source.formattedTotal
        ? source.formattedTotal
        : baseFormula === "STUDIO_VISIT"
        ? "Gratuit (Visite du studio)"
        : "0 FCFA",
  };
}

export function dispatchStudioDraftUpdated(draft: StudioBookingDraft | null): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(STUDIO_DRAFT_UPDATED_EVENT, { detail: draft }));
}

export function readLocalStudioDraft(): StudioBookingDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return normalizeDraft(parsed);
  } catch {
    return null;
  }
}

export function writeLocalStudioDraft(draft: StudioBookingDraft): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    dispatchStudioDraftUpdated(draft);
  } catch {
    // Stockage plein ou désactivé
  }
}

export function removeLocalStudioDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    dispatchStudioDraftUpdated(null);
  } catch {}
}

/**
 * Lit le brouillon côté serveur (`GET /api/v1/studio/draft`).
 * Absorbe proprement un 404/401 si l'endpoint n'est pas encore déployé ou hors session.
 */
export async function fetchServerStudioDraft(): Promise<StudioBookingDraft | null> {
  try {
    const res = await fetchApi<any>("/studio/draft", { method: "GET" });
    if (!res?.success || !res?.data) return null;
    return normalizeDraft(res.data);
  } catch {
    return null;
  }
}

/**
 * Enregistre le brouillon côté serveur (`PUT /api/v1/studio/draft`).
 * Retourne true si synchronisé, false si non disponible (localStorage reste intact).
 */
export async function saveServerStudioDraft(draft: StudioBookingDraft): Promise<boolean> {
  try {
    await fetchApi("/studio/draft", {
      method: "PUT",
      body: JSON.stringify({
        payload: draft,
        step: draft.currentStep,
        formula: draft.baseFormula,
        summaryTitle: draft.summaryTitle,
        estimatedTotal: draft.estimatedTotal,
        formattedTotal: draft.formattedTotal,
        currency: "XOF",
        updatedAt: draft.updatedAt,
      }),
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Supprime le brouillon côté serveur (`DELETE /api/v1/studio/draft`).
 */
export async function deleteServerStudioDraft(): Promise<void> {
  try {
    await fetchApi("/studio/draft", { method: "DELETE" });
  } catch {
    // Non bloquant
  }
}

/**
 * Charge le brouillon le plus récent entre localStorage et serveur (si connecté).
 */
export async function loadMergedStudioDraft(
  isAuthenticated: boolean
): Promise<StudioBookingDraft | null> {
  const localDraft = readLocalStudioDraft();
  if (!isAuthenticated) {
    return localDraft;
  }

  const serverDraft = await fetchServerStudioDraft();
  if (!serverDraft && !localDraft) return null;
  if (!serverDraft) return localDraft;
  if (!localDraft) {
    writeLocalStudioDraft(serverDraft);
    return serverDraft;
  }

  const localTs = Date.parse(localDraft.updatedAt || "") || 0;
  const serverTs = Date.parse(serverDraft.updatedAt || "") || 0;
  const winner = serverTs > localTs ? serverDraft : localDraft;
  if (winner === serverDraft) {
    writeLocalStudioDraft(serverDraft);
  }
  return winner;
}

/**
 * Vide le panier/brouillon localement ET sur le serveur si connecté.
 */
export async function clearAllStudioDraft(isAuthenticated: boolean): Promise<void> {
  removeLocalStudioDraft();
  if (isAuthenticated) {
    await deleteServerStudioDraft();
  }
}
