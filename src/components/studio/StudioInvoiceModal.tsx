"use client";

import React, { useEffect, useMemo } from "react";
import {
  X,
  Printer,
  Download,
  Headphones,
  CheckCircle2,
  Clock,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { ClientPortal } from "@/components/ui/ClientPortal";
import { StudioBookingItem, formatStudioDuration } from "@/lib/studioBooking";

export interface InvoiceLineItem {
  label: string;
  details?: string;
  quantity: string;
  unitPrice?: string;
  total: string;
}

export interface InvoiceDocumentData {
  kind: "STUDIO_BOOKING" | "SUBSCRIPTION_RECEIPT";
  documentTitle: string;
  invoiceNumber: string;
  issuedAt: string;
  statusLabel: string;
  statusTone: "paid" | "pending" | "confirmed" | "cancelled";
  clientName: string;
  clientSubtitle?: string;
  clientEmail?: string;
  clientPhone?: string;
  lines: InvoiceLineItem[];
  subtotalLabel: string;
  depositPaidAmount?: number | null;
  depositMeta?: string | null;
  balanceDueLabel?: string | null;
  totalLabel: string;
  paymentMethod?: string | null;
  paymentRef?: string | null;
  notes?: string | null;
}

function parseFcfaAmount(raw?: string | null): number | null {
  if (!raw) return null;
  const match = raw.replace(/\s+/g, "").match(/(\d{3,})/);
  if (!match) return null;
  const num = Number(match[1]);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function formatFcfa(amount: number): string {
  return `${Math.round(amount).toLocaleString("fr-FR")} FCFA`;
}

export function buildStudioBookingInvoice(b: StudioBookingItem): InvoiceDocumentData {
  const totalNumeric = parseFcfaAmount(b.estimatedPrice);
  const depositPaid = b.depositStatus === "PAID" && b.depositAmount ? b.depositAmount : null;
  const remaining =
    totalNumeric !== null && depositPaid !== null
      ? Math.max(0, totalNumeric - depositPaid)
      : null;

  const sessions = Array.isArray(b.scheduledSessions) ? b.scheduledSessions : [];
  const durationLabel = b.durationHours ? formatStudioDuration(b.durationHours) : "1h";

  const lines: InvoiceLineItem[] = [];

  // Ligne principale (offre / pack / prestation)
  const mainTitle = b.offer?.name || b.needLabel || "Prestation Studio Bamako Podcast";
  const spacePart = b.spaceLabel || b.studioLocation || "Studio Principal";

  const scheduleSummary =
    sessions.length > 0
      ? sessions
          .map(
            (s, i) =>
              `Séance ${i + 1} : ${new Date(s.date).toLocaleDateString("fr-FR", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })} (${s.timeSlot})`
          )
          .join(" · ")
      : b.preferredDate
      ? `${new Date(b.preferredDate).toLocaleDateString("fr-FR", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })}${b.timeSlot ? ` · ${b.timeSlot}` : ""}`
      : "Créneau à confirmer";

  lines.push({
    label: mainTitle,
    details: `${spacePart} · ${scheduleSummary}`,
    quantity: sessions.length > 1 ? `${sessions.length} séances` : durationLabel,
    unitPrice: b.offer?.price ? `${b.offer.price}${b.offer.unit ? ` ${b.offer.unit}` : ""}` : "—",
    total: b.estimatedPrice || "Sur devis",
  });

  // Extraction d'éventuelles options mentionnées dans shootingNeeds (séparées par · ou , ou ;)
  if (b.shootingNeeds && b.shootingNeeds.trim().length > 0) {
    const rawOptions = b.shootingNeeds
      .split(/[•·\n;]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 2 && !s.toLowerCase().startsWith("espace"));

    rawOptions.forEach((opt) => {
      lines.push({
        label: opt,
        details: "Option / détail technique associé à la session",
        quantity: "Inclus / Option",
        unitPrice: "—",
        total: "Inclus",
      });
    });
  }

  let statusTone: InvoiceDocumentData["statusTone"] = "pending";
  let statusLabel = b.statusLabel || b.status;
  if (b.status === "CANCELLED") {
    statusTone = "cancelled";
    statusLabel = "Annulée";
  } else if (b.status === "COMPLETED") {
    statusTone = "paid";
    statusLabel = "Terminée";
  } else if (b.depositStatus === "PAID") {
    statusTone = "paid";
    statusLabel = "Acompte réglé";
  } else if (b.status === "CONFIRMED") {
    statusTone = "confirmed";
    statusLabel = "Confirmée";
  } else {
    statusTone = "pending";
    statusLabel = b.statusLabel || "En attente de validation";
  }

  return {
    kind: "STUDIO_BOOKING",
    documentTitle: "FACTURE / DEVIS STUDIO",
    invoiceNumber: `FAC-${b.reference}`,
    issuedAt: new Date(b.createdAt).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }),
    statusLabel,
    statusTone,
    clientName: b.contactName || "Client Studio",
    clientSubtitle: [b.podcastName, b.company].filter(Boolean).join(" · ") || undefined,
    clientEmail: b.email,
    clientPhone: b.phone,
    lines,
    subtotalLabel: b.estimatedPrice || "Sur devis",
    depositPaidAmount: depositPaid,
    depositMeta: depositPaid
      ? [
          b.depositMethod ? b.depositMethod : null,
          b.depositRef ? `Réf. ${b.depositRef}` : null,
          b.depositPaidAt
            ? `le ${new Date(b.depositPaidAt).toLocaleDateString("fr-FR")}`
            : null,
        ]
          .filter(Boolean)
          .join(" · ")
      : null,
    balanceDueLabel:
      remaining !== null ? formatFcfa(remaining) : b.estimatedPrice || "Sur devis",
    totalLabel: b.estimatedPrice || "Sur devis",
    notes: b.notes || undefined,
  };
}

export function buildTransactionReceiptInvoice(
  tx: any,
  user?: { fullName?: string; email?: string; phone?: string } | null
): InvoiceDocumentData {
  const designation = tx.subscription?.plan?.name
    ? `Abonnement ${tx.subscription.plan.name}`
    : tx.episode?.title
    ? `Achat épisode : ${tx.episode.title}`
    : tx.note || "Prestation Bamako Podcast";

  const amountStr = `${Number(tx.amount || 0).toLocaleString("fr-FR")} ${
    tx.currency === "XOF" || !tx.currency ? "FCFA" : tx.currency
  }`;

  return {
    kind: "SUBSCRIPTION_RECEIPT",
    documentTitle: "REÇU DE PAIEMENT",
    invoiceNumber: `REC-${(tx.transactionRef || tx.id || "BKO").slice(0, 14).toUpperCase()}`,
    issuedAt: new Date(tx.createdAt).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }),
    statusLabel: "Réglé",
    statusTone: "paid",
    clientName: user?.fullName || "Membre Bamako Podcast",
    clientEmail: user?.email,
    clientPhone: user?.phone,
    lines: [
      {
        label: designation,
        details: tx.subscription?.plan?.description || "Accès numérique Bamako Podcast",
        quantity: "1",
        unitPrice: amountStr,
        total: amountStr,
      },
    ],
    subtotalLabel: amountStr,
    totalLabel: amountStr,
    balanceDueLabel: "0 FCFA",
    paymentMethod: tx.paymentMethod || "Mobile Money",
    paymentRef: tx.transactionRef || tx.id,
  };
}

interface StudioInvoiceModalProps {
  invoice: InvoiceDocumentData | null;
  onClose: () => void;
  onDownloadServerPdf?: () => void;
  downloadingPdf?: boolean;
}

export function StudioInvoiceModal({
  invoice,
  onClose,
  onDownloadServerPdf,
  downloadingPdf,
}: StudioInvoiceModalProps) {
  useEffect(() => {
    if (!invoice) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [invoice, onClose]);

  const statusBadgeStyle = useMemo(() => {
    if (!invoice) return "";
    switch (invoice.statusTone) {
      case "paid":
        return "bg-emerald-50 text-emerald-800 border-emerald-200";
      case "confirmed":
        return "bg-amber-50 text-amber-900 border-amber-200";
      case "cancelled":
        return "bg-red-50 text-red-700 border-red-200";
      default:
        return "bg-zinc-100 text-zinc-700 border-zinc-200";
    }
  }, [invoice]);

  if (!invoice) return null;

  const handlePrint = () => {
    document.body.classList.add("bko-printing-invoice");
    const cleanup = () => {
      document.body.classList.remove("bko-printing-invoice");
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
    setTimeout(cleanup, 1500);
  };

  return (
    <ClientPortal>
      <div
        className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-sm flex items-start justify-center overflow-y-auto p-3 sm:p-6 print:p-0 print:bg-white"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="w-full max-w-3xl my-4 sm:my-6 space-y-3">
          {/* Barre d'actions top (masquée à l'impression) */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-[#111113] border border-[#27272A] rounded-2xl px-4 py-3 print:hidden">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-2 h-2 rounded-full bg-[#FFBF00] shrink-0" />
              <span className="text-xs font-semibold text-white truncate">
                Aperçu officiel · {invoice.invoiceNumber}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                className="px-3.5 py-2 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] text-xs font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimer / PDF</span>
              </button>

              {onDownloadServerPdf && (
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={onDownloadServerPdf}
                  className="px-3 py-2 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#222227] border border-[#27272A] text-[#374151] dark:text-[#D4D4D8] hover:text-white text-xs font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {downloadingPdf ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5 text-[#FFBF00]" />
                  )}
                  <span className="hidden sm:inline">PDF serveur</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer l'aperçu de facture"
                className="p-2 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#27272A] text-[#6B7280] dark:text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* FEUILLE FACTURE A4 PRO (FOND BLANC PUR, IMPRIMABLE) */}
          <article className="bko-invoice-sheet bg-white text-[#09090B] rounded-2xl border border-zinc-200 overflow-hidden">
            {/* Bandeau doré supérieur très fin */}
            <div className="h-1.5 w-full bg-[#FFBF00]" />

            <div className="p-6 sm:p-10 space-y-8">
              {/* En-tête : Marque & Métadonnées facture */}
              <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 border-b border-zinc-200 pb-7">
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] flex items-center justify-center shrink-0">
                      <Headphones className="w-5 h-5 text-[#FFBF00]" />
                    </div>
                    <div>
                      <p className="text-base font-headline font-bold tracking-tight text-[#09090B] leading-tight">
                        Studio Bamako Podcast
                      </p>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                        Aikio Corp. S.A.S
                      </p>
                    </div>
                  </div>

                  <div className="text-xs text-zinc-600 leading-relaxed space-y-0.5">
                    <p>Faladié Sema, Rue 826, Porte 272 · Bamako, Mali</p>
                    <p>Tél. +223 90 75 90 90 · studio@bamakopodcast.studio</p>
                    <p className="font-mono text-[11px] text-zinc-500 pt-0.5">
                      RCCM : MA.BKO.2017.B.8613 · NIF : 084130402C
                    </p>
                  </div>
                </div>

                <div className="sm:text-right space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-zinc-500 block">
                    {invoice.documentTitle}
                  </span>
                  <p className="text-xl font-mono font-bold text-[#09090B] tracking-tight tabular-nums">
                    {invoice.invoiceNumber}
                  </p>
                  <p className="text-xs text-zinc-500">
                    Émise le <strong className="text-zinc-800">{invoice.issuedAt}</strong>
                  </p>
                  <div className="pt-1">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${statusBadgeStyle}`}
                    >
                      {invoice.statusTone === "paid" ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : invoice.statusTone === "cancelled" ? (
                        <AlertCircle className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      <span>{invoice.statusLabel}</span>
                    </span>
                  </div>
                </div>
              </header>

              {/* Bloc Client & Règlement */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="rounded-xl bg-zinc-50 border border-zinc-200/80 p-4 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-500 block">
                    Facturé à
                  </span>
                  <p className="text-sm font-bold text-[#09090B]">{invoice.clientName}</p>
                  {invoice.clientSubtitle && (
                    <p className="text-xs font-medium text-zinc-700">{invoice.clientSubtitle}</p>
                  )}
                  {invoice.clientEmail && (
                    <p className="text-xs text-zinc-600">{invoice.clientEmail}</p>
                  )}
                  {invoice.clientPhone && (
                    <p className="text-xs font-mono text-zinc-600">{invoice.clientPhone}</p>
                  )}
                </div>

                <div className="rounded-xl bg-zinc-50 border border-zinc-200/80 p-4 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-500 block">
                    Informations de règlement
                  </span>
                  <p className="text-xs text-zinc-700">
                    <span className="text-zinc-500">Devise :</span>{" "}
                    <strong className="font-mono">FCFA (XOF)</strong>
                  </p>
                  {invoice.paymentMethod && (
                    <p className="text-xs text-zinc-700">
                      <span className="text-zinc-500">Moyen :</span>{" "}
                      <strong>{invoice.paymentMethod}</strong>
                    </p>
                  )}
                  {invoice.paymentRef && (
                    <p className="text-xs text-zinc-700">
                      <span className="text-zinc-500">Référence :</span>{" "}
                      <span className="font-mono">{invoice.paymentRef}</span>
                    </p>
                  )}
                  {invoice.kind === "STUDIO_BOOKING" && (
                    <p className="text-xs text-zinc-600 pt-0.5">
                      Orange Money · Moov Money · Wave · Virement · Espèces
                    </p>
                  )}
                </div>
              </div>

              {/* Tableau détaillé des prestations */}
              <div className="rounded-xl border border-zinc-200 overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F8F9FA] dark:bg-[#09090B] text-white text-[10px] uppercase tracking-[0.14em]">
                      <th className="py-3 px-4 font-semibold">Désignation &amp; Détails</th>
                      <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">
                        Qté / Durée
                      </th>
                      <th className="py-3 px-3 font-semibold text-right whitespace-nowrap hidden sm:table-cell">
                        Tarif unitaire
                      </th>
                      <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">
                        Montant
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 text-xs">
                    {invoice.lines.map((line, idx) => (
                      <tr key={idx} className="align-top">
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-[#09090B]">{line.label}</p>
                          {line.details && (
                            <p className="text-[11px] text-zinc-500 mt-0.5 leading-relaxed">
                              {line.details}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-right text-zinc-700 whitespace-nowrap font-mono tabular-nums">
                          {line.quantity}
                        </td>
                        <td className="py-3.5 px-3 text-right text-zinc-600 whitespace-nowrap font-mono tabular-nums hidden sm:table-cell">
                          {line.unitPrice || "—"}
                        </td>
                        <td className="py-3.5 px-4 text-right font-semibold text-[#09090B] whitespace-nowrap font-mono tabular-nums">
                          {line.total}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Bloc Totaux */}
              <div className="flex flex-col sm:flex-row justify-between gap-6 items-start">
                <div className="flex-1 text-[11px] text-zinc-500 leading-relaxed space-y-1.5">
                  {invoice.notes && (
                    <div className="rounded-lg bg-zinc-50 border border-zinc-200 p-3 text-zinc-700">
                      <span className="font-semibold text-[#09090B] block mb-0.5">
                        Notes de réservation :
                      </span>
                      <span>{invoice.notes}</span>
                    </div>
                  )}
                  {invoice.kind === "STUDIO_BOOKING" && (
                    <p>
                      <strong className="text-zinc-700">Conditions studio :</strong> facturation stricte à l&apos;heure (dépassement &gt; 15 min = +1h). Modification gratuite jusqu&apos;à 72h ouvrées avant la séance (sam. &amp; dim. non comptés). Annulation à moins de 48h ouvrées décomptée.
                    </p>
                  )}
                </div>

                <div className="w-full sm:w-72 rounded-xl border border-zinc-200 overflow-hidden shrink-0">
                  <div className="p-4 space-y-2 text-xs bg-zinc-50">
                    <div className="flex items-center justify-between text-zinc-600">
                      <span>Sous-total</span>
                      <span className="font-mono font-semibold text-zinc-900 tabular-nums">
                        {invoice.subtotalLabel}
                      </span>
                    </div>

                    {invoice.depositPaidAmount ? (
                      <div className="flex items-start justify-between gap-2 text-emerald-700">
                        <div>
                          <span className="font-medium block">Acompte réglé</span>
                          {invoice.depositMeta && (
                            <span className="text-[10px] text-emerald-600 block">
                              {invoice.depositMeta}
                            </span>
                          )}
                        </div>
                        <span className="font-mono font-semibold whitespace-nowrap tabular-nums">
                          − {formatFcfa(invoice.depositPaidAmount)}
                        </span>
                      </div>
                    ) : null}

                    {invoice.balanceDueLabel && invoice.depositPaidAmount ? (
                      <div className="flex items-center justify-between pt-2 border-t border-zinc-200 text-zinc-800 font-semibold">
                        <span>Reste à régler</span>
                        <span className="font-mono tabular-nums">{invoice.balanceDueLabel}</span>
                      </div>
                    ) : null}
                  </div>

                  <div className="px-4 py-3.5 bg-[#F8F9FA] dark:bg-[#09090B] text-white flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#374151] dark:text-zinc-300">
                      Total TTC
                    </span>
                    <span className="text-base font-mono font-bold text-[#FFBF00] tabular-nums">
                      {invoice.totalLabel}
                    </span>
                  </div>
                </div>
              </div>

              {/* Pied de page légal officiel */}
              <footer className="pt-6 border-t border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10px] text-zinc-500">
                <p>
                  <strong className="text-zinc-700">Aikio Corp. S.A.S</strong> — RCCM MA.BKO.2017.B.8613 — NIF 084130402C
                </p>
                <p>Faladié Sema, Rue 826, Porte 272, Bamako, Mali · +223 90 75 90 90</p>
              </footer>
            </div>
          </article>
        </div>
      </div>
    </ClientPortal>
  );
}
