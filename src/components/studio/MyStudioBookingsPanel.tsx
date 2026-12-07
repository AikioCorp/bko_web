"use client";

import React, { useState } from "react";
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
} from "lucide-react";
import { API_BASE_URL, fetchApi } from "@/lib/api";
import { getAccessToken } from "@/lib/token";
import { useAuthStore } from "@/store/authStore";
import {
  STUDIO_NEED_LABELS,
  STUDIO_STATUS_META,
  StudioBookingItem,
  formatStudioDuration,
  getStudioSpaceDisplayLabel,
} from "@/lib/studioBooking";
import { formatDateFr } from "@/components/ui/StudioDatePicker";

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
    if (!confirm(`Voulez-vous annuler votre demande ${b.reference} ?`)) return;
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
                <span className="px-2 py-0.5 rounded-full bg-[#1F1F1F] border border-[#303030] text-xs font-bold text-[#FFBF00]">
                  {allBookings.length}
                </span>
              )}
            </h2>
            <p className="text-xs text-[#8E8E8E] mt-0.5">
              Suivez vos demandes de session et visites, l&apos;interlocuteur assigné et les réponses de notre équipe.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onBookNew ? (
              <>
                <button
                  type="button"
                  onClick={() => onBookNew("STUDIO_VISIT")}
                  className="px-3.5 py-2 rounded-xl bg-[#1A1A1A] hover:bg-[#242424] border border-[#303030] hover:border-[#FFBF00]/50 text-white text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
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
        <div className="flex items-center justify-center py-12 bg-[#121212] border border-[#222222] rounded-2xl">
          <Loader2 className="w-6 h-6 text-[#FFBF00] animate-spin" />
        </div>
      ) : visibleBookings.length === 0 ? (
        <div className="bg-[#121212] border border-[#242424] border-dashed rounded-2xl p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#1A1A1A] border border-[#2A2A2A] flex items-center justify-center mx-auto text-[#FFBF00]">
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
                  className="px-4 py-2 rounded-xl bg-[#1C1C1C] hover:bg-[#252525] border border-[#303030] text-white text-xs font-bold cursor-pointer"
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

            return (
              <div
                key={b.id}
                className="p-4 sm:p-5 rounded-2xl bg-[#141414] border border-[#262626] hover:border-[#343434] transition-colors flex flex-col justify-between gap-4"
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
                          {b.timeSlot}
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
                  </div>

                  {/* Assigned team member */}
                  {assigneeName && (
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#1A1A1A] border border-[#2B2B2B] text-xs">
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
                          <span className="text-[#8E8E8E] text-[10px]">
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
                      <div className="px-3 py-2 rounded-xl bg-[#181818] border border-[#242424] text-[11px] text-[#8E8E8E]">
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
                        onClick={() => handleDownloadInvoice(b)}
                        className="px-2.5 py-1 rounded-lg bg-[#1F1F1F] hover:bg-[#2A2A2A] border border-[#333] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <FileText className="w-3 h-3 text-[#FFBF00]" />
                        <span>Facture PDF</span>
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
    </div>
  );
}
