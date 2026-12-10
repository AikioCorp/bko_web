"use client";
import { AdminAction } from "@/components/admin/AdminAccess";

import React, { useMemo, useState } from "react";
import useSWR from "swr";
import { adminApi } from "@/lib/api";
import {
  Plus,
  Edit2,
  Trash2,
  Star,
  Package,
  Loader2,
  Radio,
  Building2,
  Sparkles,
  Eye,
  EyeOff,
  Check,
  Calendar,
  Mail,
  Phone,
  MessageSquare,
  Search,
  ExternalLink,
  Filter,
  X,
  UserCheck,
  Send,
  CheckCircle2,
  CalendarClock,
  Ban,
  Flag,
  AlertCircle,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  FALLBACK_STUDIO_SPACES,
  STUDIO_NEED_LABELS,
  STUDIO_STATUS_META,
  StudioBookingItem,
  StudioBookingStatus,
  StudioTeamMember,
  formatStudioDuration,
  getStudioSpaceDisplayLabel,
} from "@/lib/studioBooking";

function classNames(...classes: (string | boolean | undefined | null)[]) {
  return classes.filter(Boolean).join(" ");
}

const COMMON_SPACES = [
  "Studio Principal",
  "Salle de Conférence",
  "Salle VIP",
  "Extérieur (Hors studio)",
];

export default function StudioOffersAdminPage() {
  const fetcher = (url: string) => adminApi(url).then((res) => res.data);
  const { data: offers, mutate, isLoading } = useSWR("/admin/studio-offers", fetcher);

  const [isEditing, setIsEditing] = useState<any>(null);
  const [formData, setFormData] = useState<any>({});
  const [featureInput, setFeatureInput] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [statusTogglingId, setStatusTogglingId] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"offers" | "bookings">("offers");
  const [bookingStatusFilter, setBookingStatusFilter] = useState<string>("ALL");
  const [bookingSpaceFilter, setBookingSpaceFilter] = useState<string>("ALL");
  const [bookingAssigneeFilter, setBookingAssigneeFilter] = useState<string>("ALL");
  const [bookingSearch, setBookingSearch] = useState<string>("");
  const [selectedBookingForStatus, setSelectedBookingForStatus] = useState<StudioBookingItem | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState<StudioBookingStatus>("PENDING");
  const [updatingNotes, setUpdatingNotes] = useState<string>("");
  const [updatingClientReply, setUpdatingClientReply] = useState<string>("");
  const [updatingAssignedToId, setUpdatingAssignedToId] = useState<string>("");
  const [updatingPreferredDate, setUpdatingPreferredDate] = useState<string>("");
  const [updatingTimeSlot, setUpdatingTimeSlot] = useState<string>("");
  const [isSavingBookingStatus, setIsSavingBookingStatus] = useState(false);
  const [quickBusyBookingId, setQuickBusyBookingId] = useState<string | null>(null);
  const [bookingFeedback, setBookingFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const bookingsQueryUrl = useMemo(() => {
    const params = new URLSearchParams();
    params.set("limit", "100");
    if (bookingStatusFilter !== "ALL") params.set("status", bookingStatusFilter);
    if (bookingSpaceFilter !== "ALL") params.set("room", bookingSpaceFilter);
    if (bookingAssigneeFilter !== "ALL") params.set("assignedToId", bookingAssigneeFilter);
    if (bookingSearch.trim()) params.set("search", bookingSearch.trim());
    return `/admin/studio/bookings?${params.toString()}`;
  }, [bookingStatusFilter, bookingSpaceFilter, bookingAssigneeFilter, bookingSearch]);

  const { data: bookingsResult, mutate: mutateBookings, isLoading: isBookingsLoading } = useSWR(
    bookingsQueryUrl,
    fetcher
  );
  const { data: teamMembersData } = useSWR<StudioTeamMember[]>(
    "/admin/studio/team",
    fetcher
  );

  const teamMembers: StudioTeamMember[] = Array.isArray(teamMembersData) ? teamMembersData : [];
  const bookingsList: StudioBookingItem[] = bookingsResult?.items || (Array.isArray(bookingsResult) ? bookingsResult : []);
  const pendingBookingsCount = bookingsList.filter((b) => b.status === "PENDING").length;
  const filteredBookings = bookingsList;

  const showBookingToast = (type: "success" | "error", text: string) => {
    setBookingFeedback({ type, text });
    setTimeout(() => {
      setBookingFeedback((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  const openManageBookingModal = (b: StudioBookingItem) => {
    setSelectedBookingForStatus(b);
    setUpdatingStatus(b.status);
    setUpdatingNotes(b.adminNotes || "");
    setUpdatingClientReply(b.clientReply || "");
    setUpdatingAssignedToId(b.assignedToId || "");
    setUpdatingPreferredDate(b.preferredDate || "");
    setUpdatingTimeSlot(b.timeSlot || "");
  };

  const handleQuickAssign = async (bookingId: string, nextAssignedToId: string) => {
    setQuickBusyBookingId(bookingId);
    try {
      await adminApi(`/admin/studio/bookings/${bookingId}`, {
        method: "PATCH",
        body: JSON.stringify({
          assignedToId: nextAssignedToId || null,
          notifyClient: false,
        }),
      });
      await mutateBookings();
      showBookingToast(
        "success",
        nextAssignedToId ? "Interlocuteur assigné à la réservation." : "Assignation retirée."
      );
    } catch (err: any) {
      showBookingToast("error", err?.message || "Impossible d'assigner ce membre.");
    } finally {
      setQuickBusyBookingId(null);
    }
  };

  const handleQuickStatusAction = async (
    booking: StudioBookingItem,
    nextStatus: StudioBookingStatus
  ) => {
    setQuickBusyBookingId(booking.id);
    try {
      await adminApi(`/admin/studio/bookings/${booking.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: nextStatus,
          notifyClient: true,
        }),
      });
      await mutateBookings();
      const label = STUDIO_STATUS_META[nextStatus]?.label || nextStatus;
      showBookingToast(
        "success",
        `Demande ${booking.reference} passée en « ${label} » — email & notification envoyés au client.`
      );
    } catch (err: any) {
      showBookingToast("error", err?.message || "Erreur lors de la mise à jour du statut.");
    } finally {
      setQuickBusyBookingId(null);
    }
  };

  const packages = offers?.filter((o: any) => o.type === "PACKAGE") || [];
  const services = offers?.filter((o: any) => o.type === "SERVICE") || [];

  const handleOpenEdit = (offer?: any) => {
    if (offer) {
      setIsEditing(offer);
      setFormData({
        ...offer,
        features: offer.features || [],
      });
    } else {
      setIsEditing({ isNew: true });
      setFormData({
        type: "PACKAGE",
        name: "",
        price: "",
        unit: "FCFA / h",
        description: "",
        features: [],
        isPopular: false,
        isActive: true,
        order: (offers?.length || 0) + 1,
      });
    }
  };

  const handleAddFeature = (textToAdd?: string) => {
    const text = (textToAdd || featureInput).trim();
    if (!text) return;
    setFormData((prev: any) => ({
      ...prev,
      features: [...(prev.features || []), text],
    }));
    if (!textToAdd) setFeatureInput("");
  };

  const handleAddSpaceHelper = (spaceName: string) => {
    const samplePrice = spaceName.includes("Extérieur") ? "60 000 FCFA / h" : "25 000 FCFA / h";
    const line = `${spaceName} : ${samplePrice}`;
    handleAddFeature(line);
  };

  const handleRemoveFeature = (idx: number) => {
    setFormData((prev: any) => ({
      ...prev,
      features: prev.features.filter((_: any, i: number) => i !== idx),
    }));
  };

  const handleUpdateFeature = (idx: number, newVal: string) => {
    setFormData((prev: any) => {
      const copy = [...(prev.features || [])];
      copy[idx] = newVal;
      return { ...prev, features: copy };
    });
  };

  const handleToggleActive = async (offer: any) => {
    try {
      setStatusTogglingId(offer.id);
      await adminApi(`/admin/studio-offers/${offer.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !offer.isActive }),
      });
      await mutate();
    } catch (err: any) {
      alert("Erreur: " + err.message);
    } finally {
      setStatusTogglingId(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      if (isEditing.isNew) {
        await adminApi("/admin/studio-offers", {
          method: "POST",
          body: JSON.stringify(formData),
        });
      } else {
        await adminApi(`/admin/studio-offers/${isEditing.id}`, {
          method: "PATCH",
          body: JSON.stringify(formData),
        });
      }
      await mutate();
      setIsEditing(null);
    } catch (err: any) {
      alert("Erreur: " + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Voulez-vous vraiment supprimer l'offre "${name}" ?`)) return;
    try {
      await adminApi(`/admin/studio-offers/${id}`, { method: "DELETE" });
      await mutate();
    } catch (err: any) {
      alert("Erreur: " + err.message);
    }
  };

  const saveBookingUpdate = async (overrideStatus?: StudioBookingStatus) => {
    if (!selectedBookingForStatus) return;
    const statusToSave = overrideStatus ?? updatingStatus;
    setIsSavingBookingStatus(true);
    try {
      await adminApi(`/admin/studio/bookings/${selectedBookingForStatus.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: statusToSave,
          adminNotes: updatingNotes.trim() || null,
          clientReply: updatingClientReply.trim() || null,
          assignedToId: updatingAssignedToId || null,
          preferredDate: updatingPreferredDate.trim() || null,
          timeSlot: updatingTimeSlot.trim() || null,
          notifyClient: true,
        }),
      });
      await mutateBookings();
      const label = STUDIO_STATUS_META[statusToSave]?.label || statusToSave;
      showBookingToast(
        "success",
        `Demande ${selectedBookingForStatus.reference} mise à jour (« ${label} ») — client notifié par email.`
      );
      setSelectedBookingForStatus(null);
    } catch (err: any) {
      showBookingToast("error", "Erreur lors de la mise à jour : " + (err.message || err));
    } finally {
      setIsSavingBookingStatus(false);
    }
  };

  const handleUpdateBookingStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveBookingUpdate();
  };

  return (
    <div className="w-full pb-32">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 gap-4 border-b border-[#E5E7EB] dark:border-[#222222] pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="p-1.5 rounded-lg bg-[#FFF8E1] dark:bg-[#181818] text-[#E5A800] dark:text-[#FFBF00]">
              <Radio className="w-4 h-4" />
            </span>
            <h1 className="text-2xl font-black text-[#0B0B0B] dark:text-white tracking-tight">Studio & Tarification</h1>
          </div>
          <p className="text-sm text-[#6B7280] dark:text-[#888888]">
            Gestion des formules tarifaires et des demandes de réservation de sessions physiques.
          </p>
        </div>

        {activeTab === "offers" && (
          <AdminAction permission="offers.create"><Button
            onClick={() => handleOpenEdit()}
            className="bg-[#FFBF00] text-[#0B0B0B] font-black hover:bg-[#E5AB00] transition-colors rounded-xl px-5 py-2.5 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Créer une Offre</span>
          </Button></AdminAction>
        )}
      </div>

      {/* Navigation Onglets */}
      <div className="flex items-center gap-2 mb-8 border-b border-[#E5E7EB] dark:border-[#222222] pb-3">
        <button
          onClick={() => setActiveTab("offers")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            activeTab === "offers"
              ? "bg-[#FFBF00] text-[#0B0B0B]"
              : "bg-[#F3F4F6] dark:bg-[#181818] text-[#4B5563] dark:text-[#888888] hover:text-[#0B0B0B] dark:hover:text-white"
          }`}
        >
          Grille Tarifaire ({offers?.length || 0})
        </button>
        <button
          onClick={() => setActiveTab("bookings")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 ${
            activeTab === "bookings"
              ? "bg-[#FFBF00] text-[#0B0B0B]"
              : "bg-[#F3F4F6] dark:bg-[#181818] text-[#4B5563] dark:text-[#888888] hover:text-[#0B0B0B] dark:hover:text-white"
          }`}
        >
          <span>Demandes de Réservation Studio</span>
          {pendingBookingsCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-black text-[10px] font-black">
              {pendingBookingsCount}
            </span>
          )}
        </button>
      </div>

      {activeTab === "offers" ? (
        isLoading && !offers ? (
        <div className="flex justify-center p-16">
          <Loader2 className="w-8 h-8 text-[#E5A800] dark:text-[#FFBF00] animate-spin" />
        </div>
      ) : offers?.length === 0 ? (
        <div className="text-center py-16 border border-[#E5E7EB] dark:border-[#222] border-dashed rounded-3xl bg-[#F8F9FA] dark:bg-[#111]">
          <Package className="w-12 h-12 text-[#9CA3AF] dark:text-[#444] mx-auto mb-4" />
          <h3 className="text-lg font-bold text-[#0B0B0B] dark:text-white mb-2">Aucune offre configurée</h3>
          <p className="text-sm text-[#6B7280] dark:text-[#888888] mb-6 max-w-sm mx-auto">
            Initialisez les formules d'enregistrement ou créez votre première offre de studio.
          </p>
          <AdminAction permission="offers.create"><Button onClick={() => handleOpenEdit()} className="bg-[#FFBF00] text-[#0B0B0B] font-bold">
            <Plus className="w-4 h-4 mr-2" />
            Créer la première offre
          </Button></AdminAction>
        </div>
      ) : (
        <div className="space-y-12">
          {/* 1. FORMULES D'ENREGISTREMENT STUDIO (PACKAGES) */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#0B0B0B] dark:text-white flex items-center gap-2">
                  <Radio className="w-4 h-4 text-[#E5A800] dark:text-[#FFBF00]" />
                  <span>Formules d'Enregistrement Studio ({packages.length})</span>
                </h2>
                <p className="text-xs text-[#6B7280] dark:text-[#777777]">
                  Les formules présentées aux créateurs avec la grille tarifaire par espace.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {packages.map((pkg: any) => {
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
                    className={classNames(
                      "relative bg-white dark:bg-[#141414] border rounded-3xl p-6 transition-all flex flex-col justify-between",
                      pkg.isPopular ? "border-[#FFBF00]/70" : "border-[#E5E7EB] dark:border-[#262626]",
                      !pkg.isActive && "opacity-60"
                    )}
                  >
                    {pkg.isPopular && (
                      <div className="absolute -top-3 left-6 bg-[#FFBF00] text-[#0B0B0B] text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full flex items-center gap-1 shadow">
                        <Star className="w-3 h-3 fill-black" />
                        Recommandé
                      </div>
                    )}

                    <div className="space-y-5">
                      <div className="flex justify-between items-start gap-4">
                        <div>
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[#F3F4F6] dark:bg-[#202020] text-[#4B5563] dark:text-[#A0A0A0] mb-2">
                            Formule Studio
                          </span>
                          <h3 className="text-xl font-bold text-[#0B0B0B] dark:text-white">{pkg.name}</h3>
                          <p className="text-xs text-[#6B7280] dark:text-[#8E8E8E] mt-1 leading-relaxed">
                            {pkg.description}
                          </p>
                        </div>

                        {/* Top Actions */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <AdminAction permission="offers.edit"><button
                            onClick={() => handleToggleActive(pkg)}
                            disabled={statusTogglingId === pkg.id}
                            title={pkg.isActive ? "Masquer l'offre" : "Activer l'offre"}
                            className="p-2 text-[#6B7280] dark:text-[#888] hover:text-[#0B0B0B] dark:hover:text-white bg-[#F3F4F6] dark:bg-[#1E1E1E] hover:bg-[#E5E7EB] dark:hover:bg-[#282828] rounded-xl transition-colors cursor-pointer"
                          >
                            {pkg.isActive ? (
                              <Eye className="w-4 h-4 text-emerald-600 dark:text-green-400" />
                            ) : (
                              <EyeOff className="w-4 h-4 text-red-600 dark:text-red-400" />
                            )}
                          </button></AdminAction>
                          <AdminAction permission="offers.edit"><button
                            onClick={() => handleOpenEdit(pkg)}
                            title="Modifier l'offre"
                            className="p-2 text-[#6B7280] dark:text-[#888] hover:text-[#0B0B0B] dark:hover:text-white bg-[#F3F4F6] dark:bg-[#1E1E1E] hover:bg-[#E5E7EB] dark:hover:bg-[#282828] rounded-xl transition-colors cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button></AdminAction>
                          <AdminAction permission="offers.delete"><button
                            onClick={() => handleDelete(pkg.id, pkg.name)}
                            title="Supprimer l'offre"
                            className="p-2 text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 bg-red-50 dark:bg-red-950/20 hover:bg-red-100 dark:hover:bg-red-950/40 rounded-xl transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button></AdminAction>
                        </div>
                      </div>

                      {/* Prix d'appel */}
                      <div className="p-3 rounded-2xl bg-[#F8F9FA] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#242424] flex items-baseline justify-between">
                        <span className="text-xs text-[#6B7280] dark:text-[#808080] font-medium">Prix d'appel (dès) :</span>
                        <div className="flex items-baseline gap-1">
                          <span className="text-lg font-black text-[#E5A800] dark:text-[#FFBF00] font-mono">{pkg.price}</span>
                          <span className="text-xs text-[#6B7280] dark:text-[#808080]">{pkg.unit}</span>
                        </div>
                      </div>

                      {/* Tarifs par espace / salle */}
                      <div className="space-y-2">
                        <span className="text-[10px] font-bold text-[#6B7280] dark:text-[#666666] uppercase tracking-wider block">
                          Tarifs par salle configurés :
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {spaceRates.map((space, idx) => {
                            const [basePrice, teaserPrice] = space.price
                              .split(" | ")
                              .map((p) => p.trim());
                            const isVip = space.label.toLowerCase().includes("vip");
                            return (
                              <div
                                key={idx}
                                className={classNames(
                                  "px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs",
                                  isVip
                                    ? "bg-[#F8F9FA] dark:bg-[#151515] border-[#E5E7EB] dark:border-[#242424] opacity-70"
                                    : "bg-[#F8F9FA] dark:bg-[#1B1B1B] border-[#E5E7EB] dark:border-[#262626]"
                                )}
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="text-[#374151] dark:text-[#CCC] font-medium truncate">{space.label}</span>
                                  {isVip && (
                                    <span className="px-1.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/40 text-amber-700 dark:text-amber-300 text-[9px] font-black uppercase shrink-0">
                                      En cours
                                    </span>
                                  )}
                                </div>
                                <div className="text-right shrink-0">
                                  <span className="text-[#E5A800] dark:text-[#FFBF00] font-bold font-mono block">{basePrice}</span>
                                  {teaserPrice && (
                                    <span className="text-[10px] text-[#6B7280] dark:text-[#9A9A9A] block">{teaserPrice}</span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Inclusions */}
                      {inclusions.length > 0 && (
                        <div className="space-y-1.5 pt-2 border-t border-[#E5E7EB] dark:border-[#1F1F1F]">
                          <span className="text-[10px] font-bold text-[#6B7280] dark:text-[#666666] uppercase tracking-wider block">
                            Avantages inclus :
                          </span>
                          <ul className="space-y-1.5">
                            {inclusions.map((inc, i) => (
                              <li key={i} className="flex items-start gap-2 text-xs text-[#4B5563] dark:text-[#A0A0A0]">
                                <Check className="w-3.5 h-3.5 text-[#E5A800] dark:text-[#FFBF00] shrink-0 mt-0.5" />
                                <span>{inc}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    <div className="pt-4 mt-4 border-t border-[#E5E7EB] dark:border-[#202020] flex items-center justify-between text-[11px] text-[#6B7280] dark:text-[#707070]">
                      <span>Ordre : {pkg.order}</span>
                      <span className={pkg.isActive ? "text-emerald-600 dark:text-green-500 font-bold" : "text-[#6B7280] dark:text-neutral-500"}>
                        {pkg.isActive ? "● En ligne sur /tarifs" : "○ Masquée"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. SERVICES ADDITIONNELS & PRESTATIONS À LA CARTE */}
          <div className="space-y-4 pt-6 border-t border-[#E5E7EB] dark:border-[#222222]">
            <div>
              <h2 className="text-lg font-bold text-[#0B0B0B] dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#E5A800] dark:text-[#FFBF00]" />
                <span>Prestations à la Carte & Post-production ({services.length})</span>
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-[#777777]">
                Options additionnelles (montage, packs réseaux sociaux, coaching) sélectionnables par les clients.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {services.map((service: any) => (
                <div
                  key={service.id}
                  className={classNames(
                    "bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#242424] rounded-2xl p-5 flex flex-col justify-between transition-all",
                    !service.isActive && "opacity-60"
                  )}
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-base font-bold text-[#0B0B0B] dark:text-white">{service.name}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        <AdminAction permission="offers.edit"><button
                          onClick={() => handleToggleActive(service)}
                          disabled={statusTogglingId === service.id}
                          className="p-1.5 text-[#6B7280] dark:text-[#888] hover:text-[#0B0B0B] dark:hover:text-white bg-[#F3F4F6] dark:bg-[#1E1E1E] rounded-lg transition-colors cursor-pointer"
                        >
                          {service.isActive ? (
                            <Eye className="w-3.5 h-3.5 text-emerald-600 dark:text-green-400" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                          )}
                        </button></AdminAction>
                        <AdminAction permission="offers.edit"><button
                          onClick={() => handleOpenEdit(service)}
                          className="p-1.5 text-[#6B7280] dark:text-[#888] hover:text-[#0B0B0B] dark:hover:text-white bg-[#F3F4F6] dark:bg-[#1E1E1E] rounded-lg transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button></AdminAction>
                        <AdminAction permission="offers.delete"><button
                          onClick={() => handleDelete(service.id, service.name)}
                          className="p-1.5 text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 bg-red-50 dark:bg-red-950/20 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button></AdminAction>
                      </div>
                    </div>

                    <div className="flex items-baseline gap-1.5">
                      <span className="text-lg font-black text-[#E5A800] dark:text-[#FFBF00] font-mono">{service.price}</span>
                      {service.unit && <span className="text-xs text-[#6B7280] dark:text-[#777]">{service.unit}</span>}
                    </div>

                    <p className="text-xs text-[#6B7280] dark:text-[#8E8E8E] leading-relaxed line-clamp-2">
                      {service.description}
                    </p>

                    {Array.isArray(service.features) && service.features.length > 0 && (
                      <ul className="space-y-1.5 pt-2 border-t border-[#E5E7EB] dark:border-[#1E1E1E]">
                        {service.features.map((f: string, idx: number) => (
                          <li key={idx} className="flex items-start gap-2 text-[11px] text-[#4B5563] dark:text-[#A0A0A0]">
                            <Check className="w-3 h-3 text-[#E5A800] dark:text-[#FFBF00] shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="pt-3 mt-3 border-t border-[#E5E7EB] dark:border-[#1C1C1C] flex items-center justify-between text-[11px] text-[#6B7280] dark:text-[#707070]">
                    <span>Ordre : {service.order}</span>
                    <span className={service.isActive ? "text-emerald-600 dark:text-green-500 font-bold" : "text-[#6B7280] dark:text-neutral-500"}>
                      {service.isActive ? "Actif" : "Masqué"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )) : (
        /* VUE DES RÉSERVATIONS STUDIO */
        <div className="space-y-6">
          {/* Notification feedback */}
          {bookingFeedback && (
            <div
              className={classNames(
                "p-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2.5",
                bookingFeedback.type === "success"
                  ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
                  : "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-500/40 text-red-700 dark:text-red-300"
              )}
            >
              {bookingFeedback.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{bookingFeedback.text}</span>
            </div>
          )}

          {/* Barre de filtres et recherche (Statut / Espace / Membre assigné) */}
          <div className="flex flex-col gap-3 bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#222222] p-4 rounded-2xl">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#6B7280] dark:text-[#777] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Référence, contact, email, émission..."
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  className="w-full bg-[#F8F9FA] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#282828] rounded-xl pl-9 pr-3 py-2 text-xs text-[#0B0B0B] dark:text-white placeholder-[#9CA3AF] dark:placeholder-[#666] outline-none focus:border-[#FFBF00]"
                />
              </div>

              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#888] shrink-0" />
                <select
                  value={bookingStatusFilter}
                  onChange={(e) => setBookingStatusFilter(e.target.value)}
                  className="w-full bg-[#F8F9FA] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#282828] rounded-xl px-3 py-2 text-xs text-[#0B0B0B] dark:text-white outline-none focus:border-[#FFBF00]"
                >
                  <option value="ALL">Tous les statuts</option>
                  <option value="PENDING">En attente</option>
                  <option value="REVIEWING">En cours d&apos;étude</option>
                  <option value="CONFIRMED">Confirmées</option>
                  <option value="RESCHEDULED">Reportées</option>
                  <option value="COMPLETED">Terminées</option>
                  <option value="CANCELLED">Annulées</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <Building2 className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#888] shrink-0" />
                <select
                  value={bookingSpaceFilter}
                  onChange={(e) => setBookingSpaceFilter(e.target.value)}
                  className="w-full bg-[#F8F9FA] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#282828] rounded-xl px-3 py-2 text-xs text-[#0B0B0B] dark:text-white outline-none focus:border-[#FFBF00]"
                >
                  <option value="ALL">Tous les espaces</option>
                  {FALLBACK_STUDIO_SPACES.map((space) => (
                    <option key={space.key} value={space.key}>
                      {space.label}
                      {!space.bookable ? " (En cours)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <UserCheck className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#888] shrink-0" />
                <select
                  value={bookingAssigneeFilter}
                  onChange={(e) => setBookingAssigneeFilter(e.target.value)}
                  className="w-full bg-[#F8F9FA] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#282828] rounded-xl px-3 py-2 text-xs text-[#0B0B0B] dark:text-white outline-none focus:border-[#FFBF00]"
                >
                  <option value="ALL">Toute l&apos;équipe</option>
                  <option value="UNASSIGNED">Non assignée</option>
                  {teamMembers.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.fullName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {(bookingStatusFilter !== "ALL" ||
              bookingSpaceFilter !== "ALL" ||
              bookingAssigneeFilter !== "ALL" ||
              bookingSearch.trim()) && (
              <div className="flex items-center justify-between text-[11px] text-[#6B7280] dark:text-[#8E8E8E] pt-1 border-t border-[#E5E7EB] dark:border-[#1E1E1E]">
                <span>{filteredBookings.length} réservation(s) affichée(s)</span>
                <button
                  type="button"
                  onClick={() => {
                    setBookingStatusFilter("ALL");
                    setBookingSpaceFilter("ALL");
                    setBookingAssigneeFilter("ALL");
                    setBookingSearch("");
                  }}
                  className="text-[#E5A800] dark:text-[#FFBF00] hover:underline font-semibold cursor-pointer"
                >
                  Réinitialiser les filtres
                </button>
              </div>
            )}
          </div>

          {/* Liste des demandes */}
          {isBookingsLoading && !bookingsResult ? (
            <div className="flex justify-center p-16">
              <Loader2 className="w-8 h-8 text-[#E5A800] dark:text-[#FFBF00] animate-spin" />
            </div>
          ) : filteredBookings.length === 0 ? (
            <div className="text-center py-16 border border-[#E5E7EB] dark:border-[#222] border-dashed rounded-3xl bg-[#F8F9FA] dark:bg-[#111]">
              <Package className="w-12 h-12 text-[#9CA3AF] dark:text-[#444] mx-auto mb-4" />
              <h3 className="text-lg font-bold text-[#0B0B0B] dark:text-white mb-1">Aucune demande de réservation trouvée</h3>
              <p className="text-xs text-[#6B7280] dark:text-[#888888] max-w-sm mx-auto">
                Les demandes soumises depuis le formulaire public ou l&apos;application mobile apparaîtront ici.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredBookings.map((b) => {
                const statusMeta = STUDIO_STATUS_META[b.status] || STUDIO_STATUS_META.PENDING;
                const needLabel =
                  b.needLabel || STUDIO_NEED_LABELS[b.needType] || b.needType;
                const isVisit = b.needType === "STUDIO_VISIT";
                const spaceLabel =
                  b.spaceLabel || getStudioSpaceDisplayLabel(b.studioLocation);
                const durationText = formatStudioDuration(b.durationHours);
                const isQuickBusy = quickBusyBookingId === b.id;

                const cleanPhone = b.phone?.replace(/[^0-9]/g, "");
                const waUrl = b.countryCode && cleanPhone
                  ? `https://wa.me/${b.countryCode.replace("+", "")}${cleanPhone}?text=Bonjour%20${encodeURIComponent(b.contactName)},%20concernant%20votre%20demande%20Studio%20${b.reference}`
                  : null;

                return (
                  <div
                    key={b.id}
                    className="bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#242424] hover:border-[#D1D5DB] dark:hover:border-[#333] rounded-2xl p-5 transition-all space-y-4"
                  >
                    {/* Header carte */}
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E5E7EB] dark:border-[#202020] pb-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#E5A800] dark:text-[#FFBF00]">{b.reference}</span>
                          <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${statusMeta.badgeClass}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
                            {b.statusLabel || statusMeta.label}
                          </span>
                          <span
                            className={classNames(
                              "text-[10px] font-semibold px-2 py-0.5 rounded-full border",
                              isVisit
                                ? "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30"
                                : "bg-[#F3F4F6] dark:bg-[#1E1E1E] text-[#4B5563] dark:text-[#AAA] border-[#E5E7EB] dark:border-[#2E2E2E]"
                            )}
                          >
                            {needLabel}
                          </span>
                        </div>
                        <h4 className="text-base font-bold text-[#0B0B0B] dark:text-white flex flex-wrap items-center gap-2">
                          <span>{b.contactName}</span>
                          {b.company && <span className="text-xs text-[#6B7280] dark:text-[#888] font-normal">({b.company})</span>}
                          {b.podcastName && <span className="text-xs text-[#E5A800] dark:text-[#FFBF00] font-normal">— « {b.podcastName} »</span>}
                        </h4>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-[#25D366]/10 hover:bg-emerald-100 dark:hover:bg-[#25D366]/20 text-emerald-700 dark:text-[#25D366] text-xs font-semibold flex items-center gap-1.5 border border-emerald-200 dark:border-[#25D366]/20 transition-colors"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        )}

                        <AdminAction permission="offers.edit">
                          <button
                            type="button"
                            onClick={() => openManageBookingModal(b)}
                            className="px-3.5 py-1.5 rounded-xl bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Répondre / Gérer</span>
                          </button>
                        </AdminAction>
                      </div>
                    </div>

                    {/* Assignation équipe + Actions rapides statut en 1 clic */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3 rounded-xl bg-[#F8F9FA] dark:bg-[#181818] border border-[#E5E7EB] dark:border-[#232323]">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <UserCheck className="w-4 h-4 text-[#E5A800] dark:text-[#FFBF00] shrink-0" />
                        <span className="text-[#4B5563] dark:text-[#999] font-semibold">Assigné à :</span>
                        <AdminAction permission="offers.edit">
                          <select
                            value={b.assignedToId || ""}
                            disabled={isQuickBusy}
                            onChange={(e) => handleQuickAssign(b.id, e.target.value)}
                            className="bg-white dark:bg-[#121212] border border-[#E5E7EB] dark:border-[#2F2F2F] rounded-lg px-2.5 py-1.5 text-xs text-[#0B0B0B] dark:text-white outline-none focus:border-[#FFBF00] disabled:opacity-50"
                          >
                            <option value="">Non assignée</option>
                            {teamMembers.map((member) => (
                              <option key={member.id} value={member.id}>
                                {member.fullName}
                              </option>
                            ))}
                          </select>
                        </AdminAction>
                        {b.assignedToName && !teamMembers.some((m) => m.id === b.assignedToId) && (
                          <span className="text-xs font-semibold text-[#0B0B0B] dark:text-white">{b.assignedToName}</span>
                        )}
                      </div>

                      <AdminAction permission="offers.edit">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isQuickBusy || b.status === "CONFIRMED"}
                            onClick={() => handleQuickStatusAction(b, "CONFIRMED")}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 border border-emerald-200 dark:border-emerald-500/35 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold flex items-center gap-1 disabled:opacity-40 cursor-pointer transition-colors"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Confirmer</span>
                          </button>
                          <button
                            type="button"
                            disabled={isQuickBusy || b.status === "RESCHEDULED"}
                            onClick={() => handleQuickStatusAction(b, "RESCHEDULED")}
                            className="px-2.5 py-1.5 rounded-lg bg-orange-50 dark:bg-orange-500/15 hover:bg-orange-100 dark:hover:bg-orange-500/25 border border-orange-200 dark:border-orange-500/35 text-orange-700 dark:text-orange-300 text-[11px] font-bold flex items-center gap-1 disabled:opacity-40 cursor-pointer transition-colors"
                          >
                            <CalendarClock className="w-3.5 h-3.5" />
                            <span>Reporter</span>
                          </button>
                          <button
                            type="button"
                            disabled={isQuickBusy || b.status === "COMPLETED"}
                            onClick={() => handleQuickStatusAction(b, "COMPLETED")}
                            className="px-2.5 py-1.5 rounded-lg bg-purple-50 dark:bg-purple-500/15 hover:bg-purple-100 dark:hover:bg-purple-500/25 border border-purple-200 dark:border-purple-500/35 text-purple-700 dark:text-purple-300 text-[11px] font-bold flex items-center gap-1 disabled:opacity-40 cursor-pointer transition-colors"
                          >
                            <Flag className="w-3.5 h-3.5" />
                            <span>Terminer</span>
                          </button>
                          <button
                            type="button"
                            disabled={isQuickBusy || b.status === "CANCELLED"}
                            onClick={() => handleQuickStatusAction(b, "CANCELLED")}
                            className="px-2.5 py-1.5 rounded-lg bg-red-50 dark:bg-red-500/15 hover:bg-red-100 dark:hover:bg-red-500/25 border border-red-200 dark:border-red-500/35 text-red-700 dark:text-red-300 text-[11px] font-bold flex items-center gap-1 disabled:opacity-40 cursor-pointer transition-colors"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Annuler</span>
                          </button>
                        </div>
                      </AdminAction>
                    </div>

                    {/* Détails du projet */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                      {b.preferredDate && (
                        <div className="p-2.5 rounded-xl bg-[#F8F9FA] dark:bg-[#181818] border border-[#E5E7EB] dark:border-[#222]">
                          <span className="text-[10px] uppercase font-bold text-[#6B7280] dark:text-[#777] block">Date & Horaire</span>
                          <span className="text-[#0B0B0B] dark:text-white font-medium">
                            {b.preferredDate} ({b.timeSlot || "Flexible"})
                          </span>
                        </div>
                      )}

                      {b.durationHours && (
                        <div className="p-2.5 rounded-xl bg-[#F8F9FA] dark:bg-[#181818] border border-[#E5E7EB] dark:border-[#222]">
                          <span className="text-[10px] uppercase font-bold text-[#6B7280] dark:text-[#777] block">Durée & Participants</span>
                          <span className="text-[#0B0B0B] dark:text-white font-medium">
                            {durationText || `${b.durationHours}h`}
                            {b.participantsCount ? ` — ${b.participantsCount} personne(s)` : ""}
                          </span>
                        </div>
                      )}

                      {b.studioLocation && (
                        <div className="p-2.5 rounded-xl bg-[#F8F9FA] dark:bg-[#181818] border border-[#E5E7EB] dark:border-[#222]">
                          <span className="text-[10px] uppercase font-bold text-[#6B7280] dark:text-[#777] block">Espace souhaité</span>
                          <span className="text-[#0B0B0B] dark:text-white font-medium">{spaceLabel}</span>
                        </div>
                      )}

                      {b.estimatedPrice && (
                        <div className="p-2.5 rounded-xl bg-[#F8F9FA] dark:bg-[#181818] border border-[#E5E7EB] dark:border-[#222]">
                          <span className="text-[10px] uppercase font-bold text-[#6B7280] dark:text-[#777] block">Tarif indicatif</span>
                          <span className={isVisit ? "text-emerald-600 dark:text-emerald-400 font-bold" : "text-[#E5A800] dark:text-[#FFBF00] font-bold"}>
                            {b.estimatedPrice}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Fichiers, Réponse client & Notes */}
                    {(b.mediaFilesUrl || b.notes || b.clientReply || b.adminNotes) && (
                      <div className="space-y-2 text-xs pt-1 border-t border-[#E5E7EB] dark:border-[#1C1C1C]">
                        {b.mediaFilesUrl && (
                          <div className="flex items-center gap-2 text-[#4B5563] dark:text-[#AAA]">
                            <ExternalLink className="w-3.5 h-3.5 text-[#E5A800] dark:text-[#FFBF00]" />
                            <span>Fichiers bruts :</span>
                            <a
                              href={b.mediaFilesUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#0B0B0B] dark:text-white hover:underline truncate max-w-md"
                            >
                              {b.mediaFilesUrl}
                            </a>
                          </div>
                        )}
                        {b.notes && (
                          <div className="text-[#4B5563] dark:text-[#888] whitespace-pre-line">
                            <strong className="text-[#0B0B0B] dark:text-[#CCC]">Précisions client :</strong> {b.notes}
                          </div>
                        )}
                        {b.clientReply && (
                          <div className="p-3 rounded-xl bg-amber-50 dark:bg-[#1A1710] border border-amber-200 dark:border-[#FFBF00]/35 text-amber-950 dark:text-[#F0E2B6] text-[11px] space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <strong className="text-[#E5A800] dark:text-[#FFBF00] flex items-center gap-1.5">
                                <Send className="w-3 h-3" />
                                Réponse envoyée au client (visible dans son profil)
                              </strong>
                              {b.clientRepliedAt && (
                                <span className="text-[10px] text-[#6B7280] dark:text-[#9A9A9A]">
                                  {new Date(b.clientRepliedAt).toLocaleDateString("fr-FR", {
                                    day: "2-digit",
                                    month: "short",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                              )}
                            </div>
                            <p className="whitespace-pre-line leading-relaxed">{b.clientReply}</p>
                          </div>
                        )}
                        {b.adminNotes && (
                          <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30 text-amber-800 dark:text-amber-200 text-[11px]">
                            <strong>Note interne régie :</strong> {b.adminNotes}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Footer coordonnées */}
                    <div className="flex flex-wrap items-center justify-between text-[11px] text-[#6B7280] dark:text-[#777] pt-1">
                      <div className="flex flex-wrap items-center gap-4">
                        <span className="flex items-center gap-1">
                          <Mail className="w-3 h-3" />
                          <a href={`mailto:${b.email}`} className="text-[#4B5563] dark:text-[#AAA] hover:underline">{b.email}</a>
                        </span>
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          <span>{b.countryCode} {b.phone}</span>
                        </span>
                      </div>
                      <span>Reçu le {new Date(b.createdAt).toLocaleDateString("fr-FR")} à {new Date(b.createdAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODAL DE GESTION, ASSIGNATION & RÉPONSE CLIENT */}
      {selectedBookingForStatus && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            onClick={() => setSelectedBookingForStatus(null)}
          />
          <div className="relative bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#282828] w-full max-w-xl rounded-3xl shadow-2xl p-6 sm:p-7 flex flex-col space-y-4 animate-in zoom-in-95 text-[#0B0B0B] dark:text-white my-auto max-h-[92vh] overflow-y-auto custom-scrollbar">
            <div className="flex items-start justify-between border-b border-[#E5E7EB] dark:border-[#242424] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0B0B0B] dark:text-white">Gérer & Répondre au client</h3>
                <p className="text-xs font-mono text-[#E5A800] dark:text-[#FFBF00]">
                  {selectedBookingForStatus.reference} • {selectedBookingForStatus.contactName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBookingForStatus(null)}
                className="p-1 rounded-lg text-[#6B7280] dark:text-[#777] hover:text-[#0B0B0B] dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateBookingStatus} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#374151] dark:text-[#CCC]">Statut de la demande</label>
                  <select
                    value={updatingStatus}
                    onChange={(e) => setUpdatingStatus(e.target.value as StudioBookingStatus)}
                    className="w-full bg-[#F8F9FA] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-2.5 text-xs text-[#0B0B0B] dark:text-white outline-none focus:border-[#FFBF00]"
                  >
                    <option value="PENDING">En attente</option>
                    <option value="REVIEWING">En cours d&apos;étude</option>
                    <option value="CONFIRMED">Confirmée</option>
                    <option value="RESCHEDULED">Reportée</option>
                    <option value="COMPLETED">Terminée</option>
                    <option value="CANCELLED">Annulée</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#374151] dark:text-[#CCC] flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-[#E5A800] dark:text-[#FFBF00]" />
                    <span>Membre d&apos;équipe assigné</span>
                  </label>
                  <select
                    value={updatingAssignedToId}
                    onChange={(e) => setUpdatingAssignedToId(e.target.value)}
                    className="w-full bg-[#F8F9FA] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-2.5 text-xs text-[#0B0B0B] dark:text-white outline-none focus:border-[#FFBF00]"
                  >
                    <option value="">Non assignée</option>
                    {teamMembers.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.fullName} ({member.email})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Ajustement date / créneau (pratique en cas de report) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#374151] dark:text-[#CCC] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#E5A800] dark:text-[#FFBF00]" />
                    <span>Date (YYYY-MM-DD)</span>
                  </label>
                  <input
                    type="date"
                    value={updatingPreferredDate}
                    onChange={(e) => setUpdatingPreferredDate(e.target.value)}
                    className="w-full bg-[#F8F9FA] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-2.5 text-xs text-[#0B0B0B] dark:text-white outline-none focus:border-[#FFBF00]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#374151] dark:text-[#CCC]">Créneau horaire</label>
                  <input
                    type="text"
                    value={updatingTimeSlot}
                    onChange={(e) => setUpdatingTimeSlot(e.target.value)}
                    placeholder="Ex: 10:00-12:00"
                    className="w-full bg-[#F8F9FA] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-2.5 text-xs text-[#0B0B0B] dark:text-white outline-none focus:border-[#FFBF00]"
                  />
                </div>
              </div>

              {/* Réponse visible par le client */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#E5A800] dark:text-[#FFBF00] flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Send className="w-3.5 h-3.5" />
                    <span>Réponse visible par le client (Email + Profil)</span>
                  </span>
                </label>
                <textarea
                  rows={3}
                  value={updatingClientReply}
                  onChange={(e) => setUpdatingClientReply(e.target.value)}
                  placeholder="Bonjour, votre créneau est bien confirmé ! Voici les informations pratiques d'accès au studio..."
                  className="w-full bg-amber-50/50 dark:bg-[#1A1710] border border-amber-300 dark:border-[#FFBF00]/40 rounded-xl p-2.5 text-xs text-[#0B0B0B] dark:text-white placeholder-[#9CA3AF] dark:placeholder-[#777] outline-none focus:border-[#FFBF00] resize-none"
                />
              </div>

              {/* Notes internes */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#374151] dark:text-[#CCC]">Notes internes de production (non visibles par le client)</label>
                <textarea
                  rows={2}
                  value={updatingNotes}
                  onChange={(e) => setUpdatingNotes(e.target.value)}
                  placeholder="Instructions internes pour le régisseur, matériel à préparer..."
                  className="w-full bg-[#F8F9FA] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-2.5 text-xs text-[#0B0B0B] dark:text-white outline-none focus:border-[#FFBF00] resize-none"
                />
              </div>

              {/* Actions rapides en 1 clic (envoient email + notification au client) */}
              <div className="space-y-2 pt-2 border-t border-[#E5E7EB] dark:border-[#242424]">
                <span className="text-[11px] font-bold text-[#4B5563] dark:text-[#A0A0A0] block">
                  Actions en un clic (enregistre la réponse + envoie l&apos;email &amp; la notification au client) :
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    disabled={isSavingBookingStatus}
                    onClick={() => saveBookingUpdate("CONFIRMED")}
                    className="py-2 px-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/20 hover:bg-emerald-100 dark:hover:bg-emerald-500/30 border border-emerald-200 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-xs font-black flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Confirmer</span>
                  </button>
                  <button
                    type="button"
                    disabled={isSavingBookingStatus}
                    onClick={() => saveBookingUpdate("RESCHEDULED")}
                    className="py-2 px-2.5 rounded-xl bg-orange-50 dark:bg-orange-500/20 hover:bg-orange-100 dark:hover:bg-orange-500/30 border border-orange-200 dark:border-orange-500/40 text-orange-700 dark:text-orange-300 text-xs font-black flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <CalendarClock className="w-3.5 h-3.5" />
                    <span>Reporter</span>
                  </button>
                  <button
                    type="button"
                    disabled={isSavingBookingStatus}
                    onClick={() => saveBookingUpdate("COMPLETED")}
                    className="py-2 px-2.5 rounded-xl bg-purple-50 dark:bg-purple-500/20 hover:bg-purple-100 dark:hover:bg-purple-500/30 border border-purple-200 dark:border-purple-500/40 text-purple-700 dark:text-purple-300 text-xs font-black flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>Terminer</span>
                  </button>
                  <button
                    type="button"
                    disabled={isSavingBookingStatus}
                    onClick={() => saveBookingUpdate("CANCELLED")}
                    className="py-2 px-2.5 rounded-xl bg-red-50 dark:bg-red-500/20 hover:bg-red-100 dark:hover:bg-red-500/30 border border-red-200 dark:border-red-500/40 text-red-700 dark:text-red-300 text-xs font-black flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Annuler</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#E5E7EB] dark:border-[#242424]">
                <label className="text-xs font-bold text-[#E5A800] dark:text-[#FFBF00] block">
                  Livraison des fichiers post-session (WAV/MP4/Montage)
                </label>
                <input
                  type="url"
                  defaultValue={selectedBookingForStatus.deliverablesUrl || ""}
                  id="booking-deliverables-url"
                  placeholder="https://drive.google.com/... ou lien de téléchargement"
                  className="w-full bg-[#F8F9FA] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-2.5 text-xs text-[#0B0B0B] dark:text-white outline-none focus:border-[#FFBF00]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const el = document.getElementById("booking-deliverables-url") as HTMLInputElement | null;
                    const url = el?.value?.trim();
                    if (!url) return;
                    await adminApi(`/admin/studio/bookings/${selectedBookingForStatus.id}/deliverables`, {
                      method: "PATCH",
                      body: JSON.stringify({
                        deliverablesUrl: url,
                        deliverablesNote: updatingNotes || undefined,
                      }),
                    });
                    setSelectedBookingForStatus(null);
                    mutateBookings();
                    showBookingToast("success", "Livrables enregistrés et client notifié par email.");
                  }}
                  className="w-full py-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 border border-emerald-200 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300 font-bold text-xs cursor-pointer"
                >
                  Livrer les fichiers &amp; notifier le client
                </button>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-[#E5E7EB] dark:border-[#242424]">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setSelectedBookingForStatus(null)}
                  className="text-xs text-[#6B7280] dark:text-[#888] hover:text-[#0B0B0B] dark:hover:text-white"
                >
                  Fermer
                </Button>
                <Button
                  type="submit"
                  disabled={isSavingBookingStatus}
                  className="bg-[#FFBF00] text-[#0B0B0B] font-black text-xs rounded-xl px-5"
                >
                  {isSavingBookingStatus ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : null}
                  Enregistrer &amp; notifier
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE CRÉATION / MODIFICATION */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setIsEditing(null)} />
          <div className="relative bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#282828] w-full max-w-xl rounded-3xl shadow-2xl p-6 sm:p-8 flex flex-col max-h-[90vh] animate-in zoom-in-95">
            <h2 className="text-xl font-headline font-black text-[#0B0B0B] dark:text-white mb-6 border-b border-[#E5E7EB] dark:border-[#242424] pb-4">
              {isEditing.isNew ? "Créer une nouvelle offre" : `Modifier l'offre : ${formData.name || ""}`}
            </h2>

            <AdminAction permission={isEditing?.id ? "offers.edit" : "offers.create"}><form onSubmit={handleSave} className="overflow-y-auto pr-2 space-y-5 pb-4 custom-scrollbar flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888] uppercase mb-1">Catégorie</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full bg-[#F8F9FA] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-2.5 text-xs text-[#0B0B0B] dark:text-white outline-none focus:border-[#FFBF00]"
                  >
                    <option value="PACKAGE">Formule Studio (Package)</option>
                    <option value="SERVICE">Service à la carte (Post-prod / Prestation)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888] uppercase mb-1">Nom de la formule *</label>
                  <input
                    required
                    type="text"
                    value={formData.name || ""}
                    placeholder="Ex: Enregistrement Brut"
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-[#F8F9FA] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-2.5 text-xs text-[#0B0B0B] dark:text-white outline-none focus:border-[#FFBF00]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888] uppercase mb-1">
                    Prix de base (ex: 20 000) *
                  </label>
                  <input
                    required
                    type="text"
                    value={formData.price || ""}
                    placeholder="Ex: 20 000"
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full bg-[#F8F9FA] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-2.5 text-xs text-[#0B0B0B] dark:text-white outline-none focus:border-[#FFBF00]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888] uppercase mb-1">Unité (ex: FCFA / h)</label>
                  <input
                    type="text"
                    value={formData.unit || ""}
                    placeholder="Ex: FCFA / h ou FCFA / épisode"
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="w-full bg-[#F8F9FA] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-2.5 text-xs text-[#0B0B0B] dark:text-white outline-none focus:border-[#FFBF00]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888] uppercase mb-1">Description courte *</label>
                <textarea
                  required
                  rows={2}
                  value={formData.description || ""}
                  placeholder="Ex: Pour ceux qui souhaitent récupérer leurs fichiers audio et vidéo afin de réaliser leur propre montage."
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-[#F8F9FA] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-2.5 text-xs text-[#0B0B0B] dark:text-white outline-none focus:border-[#FFBF00] resize-none"
                />
              </div>

              {/* ASSISTANT D'AJOUT RAPIDE DES TARIFS PAR SALLE */}
              {formData.type === "PACKAGE" && (
                <div className="p-3.5 rounded-2xl bg-[#F8F9FA] dark:bg-[#181818] border border-[#E5E7EB] dark:border-[#282828] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#E5A800] dark:text-[#FFBF00] uppercase tracking-wider flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5" />
                      <span>Ajouter un tarif de salle</span>
                    </span>
                    <span className="text-[10px] text-[#6B7280] dark:text-[#777]">Format: Nom de salle : Prix</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {COMMON_SPACES.map((space) => (
                      <button
                        key={space}
                        type="button"
                        onClick={() => handleAddSpaceHelper(space)}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#222222] hover:bg-[#F3F4F6] dark:hover:bg-[#2A2A2A] border border-[#E5E7EB] dark:border-[#333333] hover:border-[#FFBF00]/50 text-[#0B0B0B] dark:text-white text-[11px] font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3 text-[#E5A800] dark:text-[#FFBF00]" />
                        <span>{space}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* LISTE DES TARIFS DE SALLES & AVANTAGES */}
              <div>
                <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888] uppercase mb-2">
                  Tarifs par salle & Avantages inclus ({formData.features?.length || 0})
                </label>
                <ul className="space-y-2 mb-3 max-h-52 overflow-y-auto pr-1 custom-scrollbar">
                  {formData.features?.map((feat: string, idx: number) => {
                    const isSpaceRate = feat.includes(" : ");
                    return (
                      <li
                        key={idx}
                        className={classNames(
                          "flex items-center gap-2 p-2.5 rounded-xl border text-xs",
                          isSpaceRate
                            ? "bg-amber-50/50 dark:bg-[#1E1E1E] border-amber-300 dark:border-[#FFBF00]/30"
                            : "bg-[#F8F9FA] dark:bg-[#181818] border-[#E5E7EB] dark:border-[#2A2A2A]"
                        )}
                      >
                        <span className="text-[#E5A800] dark:text-[#FFBF00] shrink-0">
                          {isSpaceRate ? <Building2 className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                        </span>
                        <input
                          type="text"
                          value={feat}
                          onChange={(e) => handleUpdateFeature(idx, e.target.value)}
                          className="flex-1 bg-transparent text-[#0B0B0B] dark:text-white outline-none focus:underline"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveFeature(idx)}
                          className="text-[#6B7280] dark:text-[#777] hover:text-red-600 dark:hover:text-red-400 p-1 transition-colors"
                          title="Supprimer cette ligne"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={featureInput}
                    onChange={(e) => setFeatureInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddFeature();
                      }
                    }}
                    placeholder="Ajouter une salle ou un avantage (ex: Studio VIP : 25 000 FCFA / h)..."
                    className="flex-1 bg-[#F8F9FA] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl px-3 py-2 text-xs text-[#0B0B0B] dark:text-white outline-none focus:border-[#FFBF00]"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => handleAddFeature()}
                    className="bg-[#F3F4F6] dark:bg-[#242424] hover:bg-[#E5E7EB] dark:hover:bg-[#303030] text-[#0B0B0B] dark:text-white text-xs font-bold rounded-xl"
                  >
                    Ajouter
                  </Button>
                </div>
              </div>

              {/* OPTIONS TOGGLE */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#E5E7EB] dark:border-[#242424]">
                <div>
                  <label className="block text-xs font-bold text-[#4B5563] dark:text-[#888] uppercase mb-1">Ordre d'affichage</label>
                  <input
                    type="number"
                    value={formData.order ?? 0}
                    onChange={(e) => setFormData({ ...formData, order: e.target.value })}
                    className="w-full bg-[#F8F9FA] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-2 text-xs text-[#0B0B0B] dark:text-white outline-none focus:border-[#FFBF00]"
                  />
                </div>

                <label className="flex items-center gap-3 cursor-pointer pt-4">
                  <input
                    type="checkbox"
                    checked={formData.isPopular || false}
                    onChange={(e) => setFormData({ ...formData, isPopular: e.target.checked })}
                    className="w-4 h-4 rounded bg-[#F3F4F6] dark:bg-[#222] border-[#D1D5DB] dark:border-[#444] accent-[#FFBF00] text-[#FFBF00] focus:ring-[#FFBF00]"
                  />
                  <span className="text-xs font-medium text-[#0B0B0B] dark:text-white">Recommandé (Star)</span>
                </label>

                <label className="flex items-center gap-3 cursor-pointer pt-4">
                  <input
                    type="checkbox"
                    checked={formData.isActive !== undefined ? formData.isActive : true}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="w-4 h-4 rounded bg-[#F3F4F6] dark:bg-[#222] border-[#D1D5DB] dark:border-[#444] accent-[#FFBF00] text-[#FFBF00] focus:ring-[#FFBF00]"
                  />
                  <span className="text-xs font-medium text-[#0B0B0B] dark:text-white">Afficher en ligne</span>
                </label>
              </div>
            </form></AdminAction>

            <div className="pt-6 border-t border-[#E5E7EB] dark:border-[#242424] flex items-center justify-end gap-3 mt-auto">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsEditing(null)}
                className="text-[#6B7280] dark:text-[#888] hover:text-[#0B0B0B] dark:hover:text-white"
              >
                Annuler
              </Button>
              <AdminAction permission={isEditing?.id ? "offers.edit" : "offers.create"}><Button
                onClick={handleSave}
                disabled={isSaving}
                className="bg-[#FFBF00] text-[#0B0B0B] hover:bg-[#E5AB00] font-black rounded-xl px-6"
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Enregistrer les Tarifs
              </Button></AdminAction>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
