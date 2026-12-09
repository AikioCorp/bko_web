"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import {
  Calendar,
  Clock,
  Building2,
  UserCheck,
  MessageSquareText,
  Download,
  FileText,
  Loader2,
  Mic,
  Compass,
  CheckCircle2,
  AlertCircle,
  XCircle,
  CalendarClock,
  Lock,
  X,
  Info,
  Layers,
} from "lucide-react";
import { API_BASE_URL, fetchApi } from "@/lib/api";
import { getAccessToken } from "@/lib/token";
import { useAuthStore } from "@/store/authStore";
import {
  StudioInvoiceModal,
  buildStudioBookingInvoice,
} from "@/components/studio/StudioInvoiceModal";
import {
  STUDIO_NEED_LABELS,
  STUDIO_STATUS_META,
  ScheduledSession,
  StudioAvailabilityResponse,
  StudioAvailabilitySlot,
  StudioBookingItem,
  computeSlotEndTime,
  filterAndNormalizeStudioSlots,
  formatClockLabel,
  formatStudioDuration,
  formatTimeSlotRangeLabel,
  getMinBookableIsoDate,
  getStudioSpaceDisplayLabel,
  isDateBookableIso,
  isSessionOutside48hBusinessWindow,
  isSessionOutside72hBusinessWindow,
  matchStudioSpaceKey,
} from "@/lib/studioBooking";
import { StudioDatePicker, formatDateFr } from "@/components/ui/StudioDatePicker";
import { ClientPortal } from "@/components/ui/ClientPortal";
import { backdropPointerDown, useEscapeDismiss } from "@/hooks/useModalDismiss";

const fetcher = (url: string) => fetchApi(url).then((res) => res.data);

interface MyStudioBookingsPanelProps {
  compact?: boolean;
  maxItems?: number;
  onBookNew?: (mode?: "BOOKING" | "STUDIO_VISIT") => void;
  showHeader?: boolean;
  bookingsOverride?: StudioBookingItem[];
  onMutateOverride?: () => Promise<any>;
}

export function MyStudioBookingsPanel({
  compact = false,
  maxItems,
  onBookNew,
  showHeader = true,
  bookingsOverride,
  onMutateOverride,
}: MyStudioBookingsPanelProps) {
  const { isAuthenticated } = useAuthStore();
  const {
    data: fetchedBookings,
    isLoading,
    mutate,
  } = useSWR<StudioBookingItem[]>(
    !bookingsOverride && isAuthenticated ? "/studio/bookings/me" : null,
    fetcher,
    { revalidateOnFocus: false }
  );

  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [invoiceBooking, setInvoiceBooking] = useState<StudioBookingItem | null>(null);

  // État de la modale de modification de créneau (règle 72h ouvrées)
  const [rescheduleTarget, setRescheduleTarget] = useState<StudioBookingItem | null>(null);
  const [rescheduleSessionIndex, setRescheduleSessionIndex] = useState<number>(0);
  const [rescheduleDate, setRescheduleDate] = useState<string>("");
  const [rescheduleSlotStart, setRescheduleSlotStart] = useState<string>("");
  const [rescheduleTimeSlot, setRescheduleTimeSlot] = useState<string>("");
  const [rescheduleReason, setRescheduleReason] = useState<string>("");
  const [rescheduleAvailability, setRescheduleAvailability] =
    useState<StudioAvailabilityResponse | null>(null);
  const [loadingRescheduleSlots, setLoadingRescheduleSlots] = useState<boolean>(false);
  const [rescheduleSlotsError, setRescheduleSlotsError] = useState<string>("");
  const [rescheduleSubmitError, setRescheduleSubmitError] = useState<string>("");
  const [isSubmittingReschedule, setIsSubmittingReschedule] = useState<boolean>(false);

  const getNextDefaultIsoDate = (): string => {
    return getMinBookableIsoDate();
  };

  const openRescheduleModal = (b: StudioBookingItem) => {
    setActionError(null);
    setRescheduleSubmitError("");
    setRescheduleSlotsError("");
    setRescheduleReason("");
    setRescheduleAvailability(null);
    setRescheduleSlotStart("");
    setRescheduleTimeSlot("");

    const sessions = Array.isArray(b.scheduledSessions) ? b.scheduledSessions : [];
    if (sessions.length > 0) {
      const firstModifiableIdx = sessions.findIndex((s) =>
        isSessionOutside72hBusinessWindow(s.date, s.timeSlot)
      );
      const chosenIdx = firstModifiableIdx >= 0 ? firstModifiableIdx : 0;
      setRescheduleSessionIndex(chosenIdx);
      setRescheduleDate(sessions[chosenIdx]?.date || getNextDefaultIsoDate());
    } else {
      setRescheduleSessionIndex(0);
      setRescheduleDate(b.preferredDate || getNextDefaultIsoDate());
    }
    setRescheduleTarget(b);
  };

  const closeRescheduleModal = () => {
    if (isSubmittingReschedule) return;
    setRescheduleTarget(null);
    setRescheduleSubmitError("");
  };

  useEscapeDismiss(Boolean(rescheduleTarget), closeRescheduleModal, !isSubmittingReschedule);

  // Charger les créneaux disponibles pour la modale de modification
  useEffect(() => {
    if (!rescheduleTarget || !rescheduleDate) {
      setRescheduleAvailability(null);
      return;
    }

    if (!isDateBookableIso(rescheduleDate)) {
      setRescheduleAvailability(null);
      setRescheduleSlotsError(
        "Choisissez un jour ouvré (lundi–vendredi), jamais le même jour (min. 7h d'avance)."
      );
      setRescheduleSlotStart("");
      setRescheduleTimeSlot("");
      return;
    }

    let active = true;
    setLoadingRescheduleSlots(true);
    setRescheduleSlotsError("");

    const sessions = Array.isArray(rescheduleTarget.scheduledSessions)
      ? rescheduleTarget.scheduledSessions
      : [];
    const activeSession: ScheduledSession | undefined = sessions[rescheduleSessionIndex];
    const isVisit = rescheduleTarget.needType === "STUDIO_VISIT";
    const resolvedDuration =
      activeSession?.durationHours ||
      rescheduleTarget.durationHours ||
      (isVisit ? 0.5 : 1);
    const resolvedRoom =
      rescheduleTarget.offer?.studioOnly || isVisit
        ? "STUDIO_PRINCIPAL"
        : matchStudioSpaceKey(activeSession?.studioLocation || rescheduleTarget.studioLocation) ||
          "STUDIO_PRINCIPAL";

    const params = new URLSearchParams({
      date: rescheduleDate,
      room: resolvedRoom,
      duration: String(resolvedDuration),
    });
    if (isVisit) {
      params.set("type", "STUDIO_VISIT");
    }

    fetchApi<StudioAvailabilityResponse>(`/studio/availability?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        const rawData = res?.data || null;
        const filteredSlots = rawData
          ? filterAndNormalizeStudioSlots(rawData.slots, rescheduleDate, resolvedDuration, {
              isVisit,
            })
          : [];
        const data = rawData
          ? { ...rawData, openingHours: { start: "09:00", end: "18:00" }, slots: filteredSlots }
          : null;
        setRescheduleAvailability(data);
        if (data && Array.isArray(data.slots)) {
          const firstAvail = data.slots.find((sl) => sl.available);
          if (firstAvail) {
            const endTime = computeSlotEndTime(firstAvail.start, resolvedDuration);
            setRescheduleSlotStart(firstAvail.start);
            setRescheduleTimeSlot(endTime ? `${firstAvail.start}-${endTime}` : firstAvail.start);
          } else {
            setRescheduleSlotStart("");
            setRescheduleTimeSlot("");
          }
        }
      })
      .catch((err) => {
        if (!active) return;
        setRescheduleAvailability(null);
        setRescheduleSlotsError(err?.message || "Impossible de vérifier les créneaux disponibles.");
      })
      .finally(() => {
        if (active) setLoadingRescheduleSlots(false);
      });

    return () => {
      active = false;
    };
  }, [rescheduleTarget, rescheduleDate, rescheduleSessionIndex]);

  const handleSelectRescheduleSlot = (slot: StudioAvailabilitySlot) => {
    if (!slot.available || !rescheduleTarget) return;
    const sessions = Array.isArray(rescheduleTarget.scheduledSessions)
      ? rescheduleTarget.scheduledSessions
      : [];
    const activeSession = sessions[rescheduleSessionIndex];
    const dur =
      activeSession?.durationHours ||
      rescheduleTarget.durationHours ||
      (rescheduleTarget.needType === "STUDIO_VISIT" ? 0.5 : 1);
    const endTime = computeSlotEndTime(slot.start, dur);
    setRescheduleSlotStart(slot.start);
    setRescheduleTimeSlot(endTime ? `${slot.start}-${endTime}` : slot.start);
  };

  const handleConfirmReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget || !rescheduleDate || !rescheduleTimeSlot) {
      setRescheduleSubmitError("Veuillez choisir une date et un créneau disponible.");
      return;
    }

    setIsSubmittingReschedule(true);
    setRescheduleSubmitError("");
    setActionError(null);
    setActionSuccess(null);

    try {
      const sessions = Array.isArray(rescheduleTarget.scheduledSessions)
        ? rescheduleTarget.scheduledSessions
        : [];
      const payload: Record<string, unknown> = {
        preferredDate: rescheduleDate,
        timeSlot: rescheduleTimeSlot,
        ...(sessions.length > 0 ? { sessionIndex: rescheduleSessionIndex } : {}),
        ...(rescheduleReason.trim() ? { reason: rescheduleReason.trim() } : {}),
      };

      const res = await fetchApi(`/studio/bookings/me/${rescheduleTarget.id}/reschedule`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });

      if (!res?.success) {
        throw new Error(
          res?.error?.message ||
            res?.message ||
            "Impossible de modifier le créneau de cette réservation."
        );
      }

      const ref = rescheduleTarget.reference;
      setRescheduleTarget(null);
      setActionSuccess(
        `Demande de modification envoyée par email à toutes les parties (${ref}).`
      );
      await refreshList();
    } catch (err: any) {
      setRescheduleSubmitError(
        err?.message || "Impossible de modifier le créneau de cette réservation."
      );
    } finally {
      setIsSubmittingReschedule(false);
    }
  };

  const allBookings: StudioBookingItem[] = Array.isArray(bookingsOverride)
    ? bookingsOverride
    : Array.isArray(fetchedBookings)
      ? fetchedBookings
      : [];

  const visibleBookings = maxItems ? allBookings.slice(0, maxItems) : allBookings;

  const refreshList = async () => {
    if (onMutateOverride) {
      await onMutateOverride();
    } else {
      await mutate();
    }
  };

  const handlePayDeposit = async (b: StudioBookingItem) => {
    const rawMatch = (b.estimatedPrice || "").replace(/\s/g, "").match(/\d+/);
    const est = rawMatch ? parseInt(rawMatch[0], 10) : 20000;
    const depositAmount = Math.max(5000, Math.round(est * 0.3));
    if (
      !confirm(
        `Régler un acompte de 30% (${depositAmount.toLocaleString("fr-FR")} FCFA) via Orange Money pour confirmer immédiatement votre créneau ?`
      )
    ) {
      return;
    }
    setBusyId(b.id);
    setActionError(null);
    setActionSuccess(null);
    try {
      await fetchApi(`/studio/bookings/${b.id}/deposit`, {
        method: "POST",
        body: JSON.stringify({ depositAmount, paymentMethod: "ORANGE_MONEY" }),
      });
      setActionSuccess(`Acompte validé pour ${b.reference}.`);
      await refreshList();
    } catch (e: any) {
      setActionError(e?.message || "Impossible de régler l'acompte pour le moment.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDownloadInvoice = async (b: StudioBookingItem) => {
    setBusyId(b.id);
    setActionError(null);
    try {
      const token = getAccessToken();
      const res = await fetch(`${API_BASE_URL}/studio/bookings/${b.id}/invoice`, {
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (!res.ok) {
        throw new Error("Impossible de télécharger la facture.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `facture-${b.reference}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      setActionError(e?.message || "Erreur lors du téléchargement de la facture.");
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelBooking = async (b: StudioBookingItem) => {
    const isFreeCancel =
      b.canCancelFree !== undefined
        ? b.canCancelFree
        : isSessionOutside48hBusinessWindow(b.preferredDate, b.timeSlot);
    const confirmMsg = isFreeCancel
      ? `Voulez-vous annuler votre demande ${b.reference} ?`
      : `Attention : cette séance est à moins de 48h ouvrées (sam. & dim. non comptés), toute annulation est décomptée. Confirmer l'annulation de ${b.reference} ?`;
    if (!confirm(confirmMsg)) return;
    setBusyId(b.id);
    setActionError(null);
    setActionSuccess(null);
    try {
      await fetchApi(`/studio/bookings/${b.id}/cancel`, { method: "PATCH" });
      setActionSuccess(`Demande ${b.reference} annulée.`);
      await refreshList();
    } catch (e: any) {
      setActionError(e?.message || "Impossible d'annuler cette réservation.");
    } finally {
      setBusyId(null);
    }
  };

  if (!isAuthenticated) return null;

  return (
    <div className="space-y-5">
      {showHeader && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white tracking-tight flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#FFBF00]" />
              <span>Mes réservations studio</span>
              {allBookings.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-[#F3F4F6] dark:bg-[#1F1F1F] border border-[#303030] text-xs font-bold text-[#FFBF00]">
                  {allBookings.length}
                </span>
              )}
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#8E8E8E] mt-0.5">
              Suivez vos demandes de session et visites, l&apos;interlocuteur assigné et les réponses de notre équipe.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onBookNew ? (
              <>
                <button
                  type="button"
                  onClick={() => onBookNew("STUDIO_VISIT")}
                  className="px-3.5 py-2 rounded-xl bg-[#F3F4F6] dark:bg-[#1A1A1A] hover:bg-[#242424] border border-[#303030] hover:border-[#FFBF00]/50 text-white text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5 text-[#FFBF00]" />
                  <span>Visite gratuite</span>
                </button>
                <button
                  type="button"
                  onClick={() => onBookNew("BOOKING")}
                  className="px-3.5 py-2 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-black text-xs font-black transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Nouvelle réservation</span>
                </button>
              </>
            ) : (
              <Link
                href="/tarifs"
                className="px-4 py-2 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-black text-xs font-black transition-colors flex items-center gap-1.5"
              >
                <Mic className="w-3.5 h-3.5" />
                <span>Réserver un créneau / visite</span>
              </Link>
            )}
          </div>
        </div>
      )}

      {actionError && (
        <div className="p-3 rounded-xl bg-red-950/30 border border-red-800/50 text-red-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {actionSuccess && (
        <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-800/50 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {!bookingsOverride && isLoading ? (
        <div className="flex items-center justify-center py-12 bg-white dark:bg-[#121212] border border-[#E5E7EB] dark:border-[#222222] rounded-2xl">
          <Loader2 className="w-6 h-6 text-[#FFBF00] animate-spin" />
        </div>
      ) : visibleBookings.length === 0 ? (
        <div className="bg-white dark:bg-[#121212] border border-[#E5E7EB] dark:border-[#242424] border-dashed rounded-2xl p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F3F4F6] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#2A2A2A] flex items-center justify-center mx-auto text-[#FFBF00]">
            <Calendar className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-white">Aucune réservation studio pour le moment</h3>
            <p className="text-xs text-[#888888] max-w-md mx-auto">
              Réservez votre prochaine session audio/vidéo ou planifiez une visite gratuite de nos locaux à Bamako.
            </p>
          </div>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            {onBookNew ? (
              <>
                <button
                  type="button"
                  onClick={() => onBookNew("STUDIO_VISIT")}
                  className="px-4 py-2 rounded-xl bg-[#F3F4F6] dark:bg-[#1C1C1C] hover:bg-[#252525] border border-[#303030] text-white text-xs font-bold cursor-pointer"
                >
                  Réserver une visite gratuite
                </button>
                <button
                  type="button"
                  onClick={() => onBookNew("BOOKING")}
                  className="px-4 py-2 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-black text-xs font-black cursor-pointer"
                >
                  Réserver un créneau
                </button>
              </>
            ) : (
              <Link
                href="/tarifs"
                className="px-5 py-2.5 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-black text-xs font-black inline-flex items-center gap-1.5"
              >
                <Mic className="w-3.5 h-3.5" />
                <span>Découvrir les espaces & réserver</span>
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className={`grid grid-cols-1 ${compact ? "md:grid-cols-2" : "lg:grid-cols-2"} gap-4`}>
          {visibleBookings.map((b) => {
            const meta = STUDIO_STATUS_META[b.status] || STUDIO_STATUS_META.PENDING;
            const statusLabel = b.statusLabel || meta.label;
            const isVisit = b.needType === "STUDIO_VISIT";
            const needLabel =
              b.needLabel || STUDIO_NEED_LABELS[b.needType] || b.needType;
            const spaceLabel =
              b.spaceLabel || getStudioSpaceDisplayLabel(b.studioLocation);
            const assigneeName = b.assignedToName || b.assignedTo?.fullName || null;
            const durationText = formatStudioDuration(b.durationHours);
            const dateText = b.preferredDate
              ? formatDateFr(b.preferredDate) || b.preferredDate
              : "Date à convenir";
            const sessionsList: ScheduledSession[] = Array.isArray(b.scheduledSessions)
              ? b.scheduledSessions
              : [];
            const isTerminalStatus =
              b.status === "CANCELLED" || b.status === "COMPLETED";
            const canReschedule = b.canReschedule === true && !isTerminalStatus;
            const showLockNotice =
              b.canReschedule === false &&
              !isTerminalStatus &&
              Boolean(b.rescheduleLockReason);

            return (
              <div
                key={b.id}
                className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#262626] hover:border-[#343434] transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {/* Top row: reference + status badge */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="font-mono text-xs font-black text-[#FFBF00]">
                        {b.reference}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${
                          isVisit
                            ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                            : "bg-[#1F1F1F] text-[#BDBDBD] border-[#303030]"
                        }`}
                      >
                        {needLabel}
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-bold shrink-0 ${meta.badgeClass}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                      {statusLabel}
                    </span>
                  </div>

                  {/* Offer title & Details */}
                  <div className="space-y-1.5 text-xs">
                    {b.offer?.name && (
                      <p className="font-bold text-white text-sm">{b.offer.name}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#BDBDBD]">
                      <span className="inline-flex items-center gap-1.5 capitalize">
                        <Calendar className="w-3.5 h-3.5 text-[#FFBF00] shrink-0" />
                        {dateText}
                      </span>
                      {b.timeSlot && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#FFBF00] shrink-0" />
                          {formatTimeSlotRangeLabel(b.timeSlot)}
                          {durationText ? ` (${durationText})` : ""}
                        </span>
                      )}
                      {b.studioLocation && (
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-[#FFBF00] shrink-0" />
                          {spaceLabel}
                        </span>
                      )}
                    </div>

                    {/* Planning multi-dates (Packs Podcast) */}
                    {sessionsList.length > 0 && (
                      <div className="mt-2 p-2.5 rounded-xl bg-[#F3F4F6] dark:bg-[#181818] border border-[#E5E7EB] dark:border-[#262626] space-y-1.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#9A9A9A] flex items-center gap-1.5">
                          <Layers className="w-3 h-3 text-[#FFBF00]" />
                          <span>Séances planifiées ({sessionsList.length})</span>
                        </p>
                        <div className="space-y-1">
                          {sessionsList.map((sess, idx) => {
                            const sessionUnlocked = isSessionOutside72hBusinessWindow(
                              sess.date,
                              sess.timeSlot
                            );
                            return (
                              <div
                                key={`${sess.date}-${sess.timeSlot}-${idx}`}
                                className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]"
                              >
                                <span className="text-[#374151] dark:text-[#D4D4D4] capitalize">
                                  <strong className="text-[#FFBF00]">
                                    {sess.label || `Séance ${sess.index ?? idx + 1}`} :
                                  </strong>{" "}
                                  {formatDateFr(sess.date) || sess.date} •{" "}
                                  {formatTimeSlotRangeLabel(sess.timeSlot)}
                                </span>
                                {!sessionUnlocked && !isTerminalStatus && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[9px] font-bold">
                                    <Lock className="w-2.5 h-2.5" />
                                    &lt; 72h ouvrées
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Verrouillage 24h renvoyé par le serveur */}
                    {showLockNotice && (
                      <div className="mt-2 p-2.5 rounded-xl bg-amber-950/30 border border-amber-500/35 text-amber-200 text-[11px] flex items-start gap-2 leading-snug">
                        <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                        <span>{b.rescheduleLockReason}</span>
                      </div>
                    )}
                  </div>

                  {/* Assigned team member */}
                  {assigneeName && (
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F3F4F6] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#2B2B2B] text-xs">
                      <UserCheck className="w-3.5 h-3.5 text-[#FFBF00] shrink-0" />
                      <span className="text-[#999]">Interlocuteur assigné :</span>
                      <span className="text-white font-bold">{assigneeName}</span>
                    </div>
                  )}

                  {/* Team reply visible to client */}
                  {b.clientReply ? (
                    <div className="p-3.5 rounded-xl bg-[#1A1710] border border-[#FFBF00]/35 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-[#FFBF00] flex items-center gap-1.5">
                          <MessageSquareText className="w-3.5 h-3.5" />
                          Réponse de l&apos;équipe Studio
                        </span>
                        {b.clientRepliedAt && (
                          <span className="text-[#6B7280] dark:text-[#8E8E8E] text-[10px]">
                            {new Date(b.clientRepliedAt).toLocaleDateString("fr-FR", {
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#EAEAEA] whitespace-pre-line leading-relaxed">
                        {b.clientReply}
                      </p>
                    </div>
                  ) : (
                    b.status === "PENDING" && (
                      <div className="px-3 py-2 rounded-xl bg-[#F3F4F6] dark:bg-[#181818] border border-[#E5E7EB] dark:border-[#242424] text-[11px] text-[#6B7280] dark:text-[#8E8E8E]">
                        En attente de confirmation par notre équipe. Vous recevrez un email et la réponse s&apos;affichera ici.
                      </div>
                    )
                  )}

                  {/* Deliverables */}
                  {b.deliverablesUrl && (
                    <div className="p-3 rounded-xl bg-emerald-950/25 border border-emerald-500/30 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-emerald-300">
                          Vos fichiers sont prêts !
                        </p>
                        {b.deliverablesNote && (
                          <p className="text-[11px] text-emerald-200/80 truncate">
                            {b.deliverablesNote}
                          </p>
                        )}
                      </div>
                      <a
                        href={b.deliverablesUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 text-xs font-bold flex items-center gap-1.5 shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Télécharger</span>
                      </a>
                    </div>
                  )}
                </div>

                {/* Footer price + actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#202020]">
                  <div className="text-xs">
                    {b.estimatedPrice ? (
                      <span
                        className={`font-mono font-bold ${
                          isVisit ? "text-emerald-400" : "text-[#FFBF00]"
                        }`}
                      >
                        {b.estimatedPrice}
                      </span>
                    ) : (
                      <span className="text-[#777]">
                        Demande du {new Date(b.createdAt).toLocaleDateString("fr-FR")}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {canReschedule && (
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => openRescheduleModal(b)}
                        className="px-2.5 py-1 rounded-lg bg-[#1F1A0F] hover:bg-[#FFBF00] border border-[#FFBF00]/50 text-[#FFBF00] hover:text-black text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <CalendarClock className="w-3.5 h-3.5" />
                        <span>Modifier le créneau</span>
                      </button>
                    )}

                    {!isVisit &&
                      b.depositStatus !== "PAID" &&
                      b.status !== "CANCELLED" &&
                      b.status !== "COMPLETED" && (
                        <button
                          type="button"
                          disabled={busyId === b.id}
                          onClick={() => handlePayDeposit(b)}
                          className="px-2.5 py-1 rounded-lg bg-[#FFBF00] hover:bg-[#E6AC00] text-black text-[11px] font-black cursor-pointer disabled:opacity-50"
                        >
                          Acompte 30%
                        </button>
                      )}

                    {b.depositStatus === "PAID" && (
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold">
                        Acompte réglé
                      </span>
                    )}

                    {!isVisit && (
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => setInvoiceBooking(b)}
                        className="px-2.5 py-1 rounded-lg bg-[#F3F4F6] dark:bg-[#1F1F1F] hover:bg-[#2A2A2A] border border-[#333] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <FileText className="w-3 h-3 text-[#FFBF00]" />
                        <span>Facture</span>
                      </button>
                    )}

                    {(b.status === "PENDING" || b.status === "REVIEWING") && (
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => handleCancelBooking(b)}
                        className="px-2 py-1 rounded-lg text-[11px] font-semibold text-red-400 hover:text-red-300 hover:bg-red-950/30 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-3 h-3" />
                        <span>Annuler</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODALE DE MODIFICATION DE CRÉNEAU (RÈGLE 72H OUVRÉES) */}
      {rescheduleTarget && (() => {
        const targetSessions = Array.isArray(rescheduleTarget.scheduledSessions)
          ? rescheduleTarget.scheduledSessions
          : [];
        const activeSession = targetSessions[rescheduleSessionIndex];
        const isVisit = rescheduleTarget.needType === "STUDIO_VISIT";
        const effectiveDuration =
          activeSession?.durationHours ||
          rescheduleTarget.durationHours ||
          (isVisit ? 0.5 : 1);

        return (
          <ClientPortal>
            <div
              onPointerDown={backdropPointerDown(closeRescheduleModal, !isSubmittingReschedule)}
              className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm overflow-y-auto"
            >
              <form
                onSubmit={handleConfirmReschedule}
                className="relative w-full max-w-lg bg-white dark:bg-[#121212] border border-[#E5E7EB] dark:border-[#282828] rounded-3xl p-5 sm:p-6 text-white shadow-2xl my-auto space-y-4"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] dark:border-[#222222] pb-3.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="p-2 rounded-xl bg-[#1F1A0F] border border-[#FFBF00]/35 text-[#FFBF00] shrink-0">
                      <CalendarClock className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-white leading-tight">
                        Modifier mon créneau
                      </h3>
                      <p className="text-[11px] text-[#6B7280] dark:text-[#9A9A9A] truncate">
                        {rescheduleTarget.reference}
                        {rescheduleTarget.offer?.name
                          ? ` • ${rescheduleTarget.offer.name}`
                          : ""}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={closeRescheduleModal}
                    className="p-1.5 rounded-xl text-[#888] hover:text-white hover:bg-[#222] transition-colors cursor-pointer"
                    aria-label="Fermer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {rescheduleSubmitError && (
                  <div className="p-3 rounded-xl bg-red-950/40 border border-red-800/60 text-red-200 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
                    <span>{rescheduleSubmitError}</span>
                  </div>
                )}

                {/* Choix de la séance si Pack multi-dates */}
                {targetSessions.length > 0 && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-white">
                      Séance à déplacer
                    </label>
                    <div className="grid grid-cols-1 gap-1.5">
                      {targetSessions.map((sess, idx) => {
                        const unlocked = isSessionOutside72hBusinessWindow(sess.date, sess.timeSlot);
                        const active = rescheduleSessionIndex === idx;
                        return (
                          <button
                            key={`${sess.date}-${sess.timeSlot}-${idx}`}
                            type="button"
                            disabled={!unlocked}
                            onClick={() => {
                              setRescheduleSessionIndex(idx);
                              setRescheduleDate(sess.date);
                            }}
                            className={`p-2.5 rounded-xl border text-left text-xs flex items-center justify-between gap-2 transition-all ${
                              !unlocked
                                ? "bg-[#151515] border-[#242424] text-[#666] cursor-not-allowed"
                                : active
                                ? "bg-[#1C1810] border-[#FFBF00] text-white cursor-pointer"
                                : "bg-[#181818] border-[#2C2C2C] text-[#CCC] hover:border-[#444] cursor-pointer"
                            }`}
                          >
                            <span className="capitalize truncate">
                              <strong className={unlocked ? "text-[#FFBF00]" : "text-[#777]"}>
                                {sess.label || `Séance ${sess.index ?? idx + 1}`}
                              </strong>{" "}
                              — {formatDateFr(sess.date) || sess.date} (
                              {formatTimeSlotRangeLabel(sess.timeSlot)})
                            </span>
                            {!unlocked && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[10px] font-bold shrink-0">
                                <Lock className="w-3 h-3" />
                                Verrouillé &lt; 72h ouvrées
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Nouvelle date */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#FFBF00]" />
                    <span>Nouvelle date souhaitée</span>
                  </label>
                  <StudioDatePicker
                    value={rescheduleDate}
                    onChange={(iso) => setRescheduleDate(iso)}
                  />
                </div>

                {/* Créneaux disponibles */}
                {rescheduleDate && (
                  <div className="space-y-2.5 p-3.5 rounded-2xl bg-white dark:bg-[#161616] border border-[#E5E7EB] dark:border-[#262626]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#FFBF00]" />
                        <span>
                          Créneaux libres (
                          {rescheduleAvailability?.roomLabel ||
                            getStudioSpaceDisplayLabel(rescheduleTarget.studioLocation)}
                          )
                        </span>
                      </span>
                      {loadingRescheduleSlots && (
                        <Loader2 className="w-3.5 h-3.5 text-[#FFBF00] animate-spin" />
                      )}
                    </div>

                    {rescheduleSlotsError && (
                      <p className="text-[11px] text-red-300">{rescheduleSlotsError}</p>
                    )}

                    {loadingRescheduleSlots ? (
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {Array.from({ length: 8 }).map((_, idx) => (
                          <div
                            key={idx}
                            className="h-11 rounded-xl bg-[#1D1D1D] border border-[#252525] animate-pulse"
                          />
                        ))}
                      </div>
                    ) : rescheduleAvailability &&
                      Array.isArray(rescheduleAvailability.slots) &&
                      rescheduleAvailability.slots.length > 0 ? (
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
                        {rescheduleAvailability.slots.map((slot) => {
                          const selected =
                            rescheduleSlotStart === slot.start && slot.available;
                          const endTime = computeSlotEndTime(slot.start, effectiveDuration);
                          if (!slot.available) {
                            return (
                              <button
                                key={slot.start}
                                type="button"
                                disabled
                                className="px-2 py-2 rounded-xl border border-[#222] bg-white dark:bg-[#131313] text-[#555] cursor-not-allowed flex flex-col items-center text-center"
                              >
                                <span className="text-xs font-mono font-bold line-through">
                                  {formatClockLabel(slot.start)}
                                </span>
                                <span className="text-[9px] uppercase">
                                  {slot.status === "booked" ? "Pris" : "Indispo"}
                                </span>
                              </button>
                            );
                          }
                          return (
                            <button
                              key={slot.start}
                              type="button"
                              onClick={() => handleSelectRescheduleSlot(slot)}
                              className={`px-2 py-2 rounded-xl border transition-all cursor-pointer flex flex-col items-center text-center ${
                                selected
                                  ? "bg-[#FFBF00] text-black border-[#FFBF00] font-black"
                                  : "bg-emerald-500/10 border-emerald-500/35 text-emerald-300 hover:border-[#FFBF00] hover:text-[#FFBF00]"
                              }`}
                            >
                              <span className="text-xs font-mono font-bold">
                                {formatClockLabel(slot.start)}
                              </span>
                              {endTime && (
                                <span className="text-[9px] opacity-80">
                                  → {formatClockLabel(endTime)}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-[11px] text-[#888]">
                        Aucun créneau standard libre ce jour. Choisissez un autre jour ou demandez un accord commun.
                      </p>
                    )}

                    <div className="pt-2 border-t border-[#222] flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleSlotStart("ACCORD_COMMUN");
                          setRescheduleTimeSlot("ACCORD_COMMUN");
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                          rescheduleTimeSlot === "ACCORD_COMMUN"
                            ? "bg-[#FFBF00] text-black border-[#FFBF00]"
                            : "bg-[#181818] text-amber-300 border-dashed border-amber-500/40"
                        }`}
                      >
                        Autre horaire (accord commun)
                      </button>
                      {rescheduleTimeSlot && (
                        <span className="text-[11px] font-semibold text-[#FFBF00]">
                          {formatTimeSlotRangeLabel(rescheduleTimeSlot)}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Motif optionnel */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#CCC]">
                    Motif ou précision (Optionnel)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Ex: Empêchement de mon invité, décalage souhaité à la semaine suivante..."
                    value={rescheduleReason}
                    onChange={(e) => setRescheduleReason(e.target.value)}
                    className="w-full bg-[#F3F4F6] dark:bg-[#181818] border border-[#E5E7EB] dark:border-[#2E2E2E] rounded-xl px-3 py-2 text-xs text-white placeholder-[#606060] outline-none focus:border-[#FFBF00] resize-none"
                  />
                </div>

                {/* Info notification email toutes parties */}
                <div className="p-3 rounded-xl bg-[#1A1710] border border-[#FFBF00]/30 text-[11px] text-[#E5D399] flex items-start gap-2 leading-relaxed">
                  <Info className="w-4 h-4 text-[#FFBF00] shrink-0 mt-0.5" />
                  <span>
                    Modification gratuite jusqu&apos;à <strong className="text-white">72h ouvrées</strong> avant la séance (samedi et dimanche non comptés). Annulation à moins de <strong className="text-white">48h ouvrées</strong> décomptée. Un email récapitulatif est envoyé automatiquement à toutes les parties.
                  </span>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isSubmittingReschedule}
                    onClick={closeRescheduleModal}
                    className="px-4 py-2 rounded-xl bg-[#F3F4F6] dark:bg-[#1E1E1E] hover:bg-[#2A2A2A] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={
                      isSubmittingReschedule || !rescheduleDate || !rescheduleTimeSlot
                    }
                    className="px-5 py-2 rounded-xl bg-[#FFBF00] hover:bg-[#E6AC00] text-black text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isSubmittingReschedule && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    )}
                    <span>Confirmer la modification</span>
                  </button>
                </div>
              </form>
            </div>
          </ClientPortal>
        );
      })()}

      <StudioInvoiceModal
        invoice={invoiceBooking ? buildStudioBookingInvoice(invoiceBooking) : null}
        onClose={() => setInvoiceBooking(null)}
        onDownloadServerPdf={
          invoiceBooking ? () => handleDownloadInvoice(invoiceBooking) : undefined
        }
        downloadingPdf={Boolean(invoiceBooking && busyId === invoiceBooking.id)}
      />
    </div>
  );
}
