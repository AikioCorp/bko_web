"use client";
import { AdminPageAccess } from "@/components/admin/AdminAccess";
import { useAdminAccess } from "@/components/admin/AdminAccess";
import { hasPermission } from "@/lib/admin-permissions";
import { AdminAction } from "@/components/admin/AdminAccess";

import React, { useState, useEffect, useMemo } from "react";
import useSWR from "swr";
import Link from "next/link";
import { adminApi } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import {
  Search,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Shield,
  Ban,
  BadgeCheck,
  Loader2,
  Trash2,
  AlertTriangle,
  Copy,
  Check,
  Calendar,
  Lock,
  Unlock,
  AlertOctagon,
  Users,
  UserCheck,
  Sparkles,
  Radio,
  Crown,
  KeyRound,
  MailCheck,
  ChevronRight,
  Filter,
  X,
  Activity,
  Clock,
  Smartphone,
  Globe,
  Edit3,
  User,
  UserPlus,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminEditUserModal } from "@/components/admin/AdminEditUserModal";
import { AdminCreateUserModal } from "@/components/admin/AdminCreateUserModal";
import { AdminPasswordModal } from "@/components/admin/AdminPasswordModal";
import { AdminRaffleModal } from "@/components/admin/AdminRaffleModal";

function classNames(...classes: (string | boolean | undefined | null)[]) {
  return classes.filter(Boolean).join(" ");
}

function formatPlatformDuration(seconds?: number | null): string {
  const s = Number(seconds || 0);
  if (s <= 0) return "0 min";
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  if (hours > 0) {
    return `${hours}h ${minutes > 0 ? `${minutes}m` : ""}`.trim();
  }
  return `${Math.max(1, minutes)} min`;
}

const SUSPEND_REASON_PRESETS = [
  "Non-respect des règles de la communauté",
  "Suspicion de fraude ou activité abusive",
  "Spam ou usurpation d'identité",
  "Demande explicite de l'utilisateur",
  "Violation répétée des droits d'auteur",
];

const ROLE_INFO_MAP: Record<string, { label: string; badgeBg: string; badgeText: string; icon: any }> = {
  SUPER_ADMIN: {
    label: "Super Admin",
    badgeBg: "bg-amber-50 dark:bg-[#2E2405] border border-amber-300 dark:border-[#FFBF00]/40",
    badgeText: "text-[#E5A800] dark:text-[#FFBF00]",
    icon: Crown,
  },
  ADMIN: {
    label: "Admin",
    badgeBg: "bg-blue-50 dark:bg-[#0F223D] border border-blue-200 dark:border-[#3B82F6]/40",
    badgeText: "text-blue-700 dark:text-[#60A5FA]",
    icon: Shield,
  },
  EDITOR: {
    label: "Éditeur",
    badgeBg: "bg-teal-50 dark:bg-[#0E2C2C] border border-teal-200 dark:border-[#14B8A6]/40",
    badgeText: "text-teal-700 dark:text-[#2DD4BF]",
    icon: Sparkles,
  },
  CREATOR: {
    label: "Créateur",
    badgeBg: "bg-purple-50 dark:bg-[#27153E] border border-purple-200 dark:border-[#A855F7]/40",
    badgeText: "text-purple-700 dark:text-[#C084FC]",
    icon: Radio,
  },
  USER: {
    label: "Auditeur",
    badgeBg: "bg-[#F3F4F6] dark:bg-[#1E1E1E] border border-[#E5E7EB] dark:border-[#333333]",
    badgeText: "text-[#4B5563] dark:text-[#AAAAAA]",
    icon: Users,
  },
};

const PLATFORM_BADGES: Record<string, { label: string; className: string; isMobile: boolean }> = {
  IOS: {
    label: "iPhone (iOS)",
    className: "bg-sky-50 dark:bg-[#152232] text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800/50",
    isMobile: true,
  },
  ANDROID: {
    label: "Android",
    className: "bg-emerald-50 dark:bg-[#13261B] text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50",
    isMobile: true,
  },
  WEB: {
    label: "Web",
    className: "bg-amber-50 dark:bg-[#1E1E1E] text-amber-800 dark:text-amber-300 border-amber-200 dark:border-[#333333]",
    isMobile: false,
  },
};

export default function UsersPage() {
  const {access}=useAdminAccess();
  const canCreateUsers=hasPermission(access,"users.create");
  const canEditUsers=hasPermission(access,"users.edit");
  const { user: currentUser } = useAuthStore();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [activeTabFilter, setActiveTabFilter] = useState<"all" | "active" | "suspended" | "certified" | "admins" | "deleted">("all");
  const limit = 20;

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(handler);
  }, [search]);

  const fetcher = (url: string) => adminApi(url).then((res) => res.data);
  const { data: usersData, mutate, isLoading } = useSWR(
    `/admin/users?page=${page}&limit=${limit}${debouncedSearch ? `&search=${encodeURIComponent(debouncedSearch)}` : ""}`,
    fetcher
  );
  const { data: rolesData } = useSWR(canEditUsers?"/admin/assignable-roles":null, fetcher);

  // Panneau latéral
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [userRoles, setUserRoles] = useState<string[]>([]);
  const [suspendReason, setSuspendReason] = useState("");
  const [isSuspended, setIsSuspended] = useState(false);
  const [isCreatorVerified, setIsCreatorVerified] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  // Modale de suppression
  const [userToDelete, setUserToDelete] = useState<any>(null);
  const [deleteConfirmationInput, setDeleteConfirmationInput] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Modale de blocage rapide
  const [userToSuspend, setUserToSuspend] = useState<any>(null);
  const [quickSuspendReason, setQuickSuspendReason] = useState("");
  const [isQuickSuspending, setIsQuickSuspending] = useState(false);

  // Modale de création, d'édition et mot de passe
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isRaffleOpen, setIsRaffleOpen] = useState(false);
  const [userToEdit, setUserToEdit] = useState<any>(null);
  const [userToResetPassword, setUserToResetPassword] = useState<any>(null);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const openUserPanel = (user: any) => {
    setSelectedUser(user);
    setUserRoles(user.roles || user.userRoles?.map((ur: any) => ur.role?.name || ur.role) || []);
    setIsSuspended(Boolean(user.isSuspended));
    setSuspendReason(user.suspendedReason || "");
    // ATTENTION : La certification créateur est basée STRICTEMENT sur isCreatorVerified (et non sur la validation email/OTP)
    setIsCreatorVerified(Boolean(user.isCreatorVerified ?? user.creatorProfile?.isVerified));
    setIsPanelOpen(true);
  };

  const handleCopyId = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  // Mise à jour des rôles
  const handleUpdateRoles = async () => {
    if (!selectedUser) return;
    try {
      setIsUpdating(true);
      const nextRoles = userRoles.length > 0 ? userRoles : ["USER"];
      await adminApi(`/admin/users/${selectedUser.id}/roles`, {
        method: "PUT",
        body: JSON.stringify({ roles: nextRoles }),
      });
      setUserRoles(nextRoles);

      // Si le rôle CREATOR est retiré, retirer aussi la certification créateur
      if (!nextRoles.includes("CREATOR") && isCreatorVerified) {
        await adminApi(`/admin/users/${selectedUser.id}/creator-verification`, {
          method: "POST",
          body: JSON.stringify({ verified: false }),
        });
        setIsCreatorVerified(false);
      }

      await mutate();
      showToast("Rôles mis à jour avec succès.");
    } catch (e: any) {
      alert("Erreur: " + e.message);
    } finally {
      setIsUpdating(false);
    }
  };

  // Suspension / Blocage
  const handleToggleSuspension = async () => {
    if (!selectedUser) return;
    if (currentUser?.id === selectedUser.id) {
      alert("Impossible : vous ne pouvez pas bloquer votre propre compte administrateur.");
      return;
    }

    try {
      setIsUpdating(true);
      const nextSuspended = !isSuspended;
      await adminApi(`/admin/users/${selectedUser.id}/suspension`, {
        method: "POST",
        body: JSON.stringify({
          suspended: nextSuspended,
          reason: nextSuspended ? (suspendReason.trim() || "Bloqué par l'administration") : undefined,
        }),
      });

      setIsSuspended(nextSuspended);
      if (!nextSuspended) setSuspendReason("");
      await mutate();
      showToast(nextSuspended ? "Compte utilisateur suspendu avec succès." : "Accès du compte réactivé.");
    } catch (e: any) {
      alert("Erreur lors de la modification du statut : " + e.message);
    } finally {
      setIsUpdating(false);
    }
  };

  // Blocage rapide
  const handleQuickSuspendSubmit = async () => {
    if (!userToSuspend) return;
    try {
      setIsQuickSuspending(true);
      const nextSuspended = !userToSuspend.isSuspended;
      await adminApi(`/admin/users/${userToSuspend.id}/suspension`, {
        method: "POST",
        body: JSON.stringify({
          suspended: nextSuspended,
          reason: nextSuspended ? (quickSuspendReason.trim() || "Bloqué par l'administration") : undefined,
        }),
      });
      await mutate();
      showToast(nextSuspended ? `Compte de ${userToSuspend.fullName} bloqué.` : `Compte de ${userToSuspend.fullName} réactivé.`);
      setUserToSuspend(null);
      setQuickSuspendReason("");
    } catch (e: any) {
      alert("Erreur: " + e.message);
    } finally {
      setIsQuickSuspending(false);
    }
  };

  // Certification Créateur MANUELLE (exclusivement gérée par le super admin, jamais automatique)
  const handleToggleCertification = async () => {
    if (!selectedUser) return;
    try {
      setIsUpdating(true);
      const nextVerified = !isCreatorVerified;
      await adminApi(`/admin/users/${selectedUser.id}/creator-verification`, {
        method: "POST",
        body: JSON.stringify({ verified: nextVerified }),
      });
      setIsCreatorVerified(nextVerified);
      await mutate();
      showToast(
        nextVerified
          ? "Badge officiel de créateur certifié attribué."
          : "Certification officielle de créateur retirée."
      );
    } catch (e: any) {
      alert("Erreur lors de la mise à jour de la certification : " + e.message);
    } finally {
      setIsUpdating(false);
    }
  };

  // Suppression Définitive
  const handleDeleteUser = async () => {
    if (!userToDelete) return;
    if (currentUser?.id === userToDelete.id) {
      setDeleteError("Action impossible : vous ne pouvez pas supprimer votre propre compte.");
      return;
    }

    try {
      setIsDeleting(true);
      setDeleteError(null);
      await adminApi(`/admin/users/${userToDelete.id}`, {
        method: "DELETE",
      });

      await mutate();
      showToast(`Compte ${userToDelete.email} définitivement supprimé.`);

      if (selectedUser?.id === userToDelete.id) {
        setIsPanelOpen(false);
        setSelectedUser(null);
      }

      setUserToDelete(null);
      setDeleteConfirmationInput("");
    } catch (e: any) {
      setDeleteError(e.message || "Impossible de supprimer ce compte.");
    } finally {
      setIsDeleting(false);
    }
  };

  const isDeletedAccount = (u: any) =>
    Boolean(
      typeof u?.email === "string" &&
        (u.email.endsWith("@bamakopodcast.deleted") || u.email.startsWith("deleted_"))
    );

  // Filtrage local des données reçues
  const rawItems = usersData?.items || [];
  const filteredUsers = useMemo(() => {
    return rawItems.filter((u: any) => {
      const isDel = isDeletedAccount(u);
      const isSusp = Boolean(u.isSuspended);
      const isCert = Boolean(u.isCreatorVerified ?? u.creatorProfile?.isVerified);
      const roles = u.roles || u.userRoles?.map((ur: any) => ur.role?.name || ur.role) || [];
      const isAdmin = roles.some((r: string) => ["SUPER_ADMIN", "ADMIN"].includes(r));

      if (activeTabFilter === "deleted") return isDel;
      if (isDel) return false;
      if (activeTabFilter === "active") return !isSusp;
      if (activeTabFilter === "suspended") return isSusp;
      if (activeTabFilter === "certified") return isCert;
      if (activeTabFilter === "admins") return isAdmin;
      return true;
    });
  }, [rawItems, activeTabFilter]);

  // Statistiques d'ensemble
  const stats = useMemo(() => {
    const deleted = rawItems.filter((u: any) => isDeletedAccount(u)).length;
    const nonDeleted = rawItems.filter((u: any) => !isDeletedAccount(u));
    const total = Math.max(0, (usersData?.total || rawItems.length) - deleted);
    const suspended = nonDeleted.filter((u: any) => u.isSuspended).length;
    const active = nonDeleted.filter((u: any) => !u.isSuspended).length;
    const certified = nonDeleted.filter((u: any) => u.isCreatorVerified ?? u.creatorProfile?.isVerified).length;
    const admins = nonDeleted.filter((u: any) => {
      const roles = u.roles || u.userRoles?.map((ur: any) => ur.role?.name || ur.role) || [];
      return roles.some((r: string) => ["SUPER_ADMIN", "ADMIN"].includes(r));
    }).length;
    return { total, active, suspended, certified, admins, deleted };
  }, [rawItems, usersData]);

  return (
    <div className="w-full pb-20">
      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-white dark:bg-[#161616] border border-[#E5E7EB] dark:border-[#2E2E2E] text-[#0B0B0B] dark:text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-[#1DB954]" />
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Header & Titre */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-[#0B0B0B] dark:text-white tracking-tight">Utilisateurs & Rôles</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F3F4F6] dark:bg-[#1C1C1C] text-[#4B5563] dark:text-[#AAAAAA] border border-[#E5E7EB] dark:border-[#282828]">
              {stats.total} membres
            </span>
          </div>
          <p className="text-[#6B7280] dark:text-[#888888] text-xs md:text-sm mt-1">
            Supervision des membres, attribution des privilèges RBAC, certification créateur et sécurité des comptes.
          </p>
        </div>

        {/* Barre de Recherche + Création */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280] dark:text-[#777777]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher nom, email, identifiant..."
              className="w-full bg-[#F8F9FA] dark:bg-[#111111] border border-[#E5E7EB] dark:border-[#242424] rounded-xl pl-9 pr-9 py-2.5 text-xs md:text-sm text-[#0B0B0B] dark:text-white outline-none focus:border-[#9CA3AF] dark:focus:border-[#444444] transition-colors placeholder:text-[#9CA3AF] dark:placeholder:text-[#555555]"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] dark:text-[#777777] hover:text-[#0B0B0B] dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setIsRaffleOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-[#141414] hover:bg-[#FFFBEB] dark:hover:bg-[#1F1C10] border border-[#FFBF00]/60 text-[#E5A800] dark:text-[#FFBF00] text-xs md:text-sm font-bold transition-colors shrink-0"
          >
            <Trophy className="w-4 h-4" />
            Tirage au sort
          </button>
          {canCreateUsers && (
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFBF00] hover:bg-[#FFD038] text-[#0B0B0B] text-xs md:text-sm font-bold transition-colors shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              Créer un compte
            </button>
          )}
        </div>
      </div>

      {/* Cartes Métriques Synthétiques */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="p-4 rounded-xl bg-white dark:bg-[#111111] border border-[#E5E7EB] dark:border-[#222222]">
          <div className="flex items-center justify-between text-[#6B7280] dark:text-[#888888] text-xs font-medium mb-1">
            <span>Comptes Actifs</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-[#1DB954]" />
          </div>
          <div className="text-2xl font-bold text-[#0B0B0B] dark:text-white">{stats.active}</div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-[#111111] border border-[#E5E7EB] dark:border-[#222222]">
          <div className="flex items-center justify-between text-[#6B7280] dark:text-[#888888] text-xs font-medium mb-1">
            <span>Comptes Bloqués</span>
            <Ban className="w-4 h-4 text-red-600 dark:text-[#EF4444]" />
          </div>
          <div className="text-2xl font-bold text-red-600 dark:text-[#EF4444]">{stats.suspended}</div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-[#111111] border border-[#E5E7EB] dark:border-[#222222]">
          <div className="flex items-center justify-between text-[#6B7280] dark:text-[#888888] text-xs font-medium mb-1">
            <span>Créateurs Certifiés</span>
            <BadgeCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.certified}</div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-[#111111] border border-[#E5E7EB] dark:border-[#222222]">
          <div className="flex items-center justify-between text-[#6B7280] dark:text-[#888888] text-xs font-medium mb-1">
            <span>Administrateurs</span>
            <Shield className="w-4 h-4 text-[#E5A800] dark:text-[#FFBF00]" />
          </div>
          <div className="text-2xl font-bold text-[#E5A800] dark:text-[#FFBF00]">{stats.admins}</div>
        </div>
      </div>

      {/* Onglets Filtres */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-4 scrollbar-none">
        <button
          onClick={() => setActiveTabFilter("all")}
          className={classNames(
            "px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0",
            activeTabFilter === "all"
              ? "bg-[#0B0B0B] text-white dark:bg-white dark:text-black"
              : "bg-white dark:bg-[#141414] text-[#4B5563] dark:text-[#888888] hover:text-[#0B0B0B] dark:hover:text-white border border-[#E5E7EB] dark:border-[#242424]"
          )}
        >
          Tous ({rawItems.length})
        </button>
        <button
          onClick={() => setActiveTabFilter("active")}
          className={classNames(
            "px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 flex items-center gap-1.5",
            activeTabFilter === "active"
              ? "bg-[#1DB954] text-black"
              : "bg-white dark:bg-[#141414] text-[#4B5563] dark:text-[#888888] hover:text-[#0B0B0B] dark:hover:text-white border border-[#E5E7EB] dark:border-[#242424]"
          )}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          Actifs
        </button>
        <button
          onClick={() => setActiveTabFilter("suspended")}
          className={classNames(
            "px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 flex items-center gap-1.5",
            activeTabFilter === "suspended"
              ? "bg-[#EF4444] text-white"
              : "bg-white dark:bg-[#141414] text-[#4B5563] dark:text-[#888888] hover:text-[#0B0B0B] dark:hover:text-white border border-[#E5E7EB] dark:border-[#242424]"
          )}
        >
          <Ban className="w-3.5 h-3.5" />
          Bloqués ({stats.suspended})
        </button>
        <button
          onClick={() => setActiveTabFilter("certified")}
          className={classNames(
            "px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 flex items-center gap-1.5",
            activeTabFilter === "certified"
              ? "bg-blue-500 text-white"
              : "bg-white dark:bg-[#141414] text-[#4B5563] dark:text-[#888888] hover:text-[#0B0B0B] dark:hover:text-white border border-[#E5E7EB] dark:border-[#242424]"
          )}
        >
          <BadgeCheck className="w-3.5 h-3.5" />
          Certifiés uniquement ({stats.certified})
        </button>
        <button
          onClick={() => setActiveTabFilter("admins")}
          className={classNames(
            "px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 flex items-center gap-1.5",
            activeTabFilter === "admins"
              ? "bg-[#FFBF00] text-black"
              : "bg-white dark:bg-[#141414] text-[#4B5563] dark:text-[#888888] hover:text-[#0B0B0B] dark:hover:text-white border border-[#E5E7EB] dark:border-[#242424]"
          )}
        >
          <Crown className="w-3.5 h-3.5" />
          Équipe Admin ({stats.admins})
        </button>
        {stats.deleted > 0 && (
          <button
            onClick={() => setActiveTabFilter("deleted")}
            className={classNames(
              "px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 flex items-center gap-1.5",
              activeTabFilter === "deleted"
                ? "bg-[#FFBF00] text-black"
                : "bg-white dark:bg-[#141414] text-[#4B5563] dark:text-[#888888] hover:text-[#0B0B0B] dark:hover:text-white border border-[#E5E7EB] dark:border-[#242424]"
            )}
          >
            <Trash2 className="w-3.5 h-3.5" />
            Supprimés ({stats.deleted})
          </button>
        )}
      </div>

      {/* Tableau des Utilisateurs */}
      <div className="bg-white dark:bg-[#111111] border border-[#E5E7EB] dark:border-[#222222] rounded-2xl overflow-hidden shadow-sm dark:shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E7EB] dark:border-[#222222] bg-[#F8F9FA] dark:bg-[#0A0A0A]">
                <th className="px-6 py-4 text-xs font-semibold text-[#6B7280] dark:text-[#888888] uppercase tracking-wider">Membre</th>
                <th className="px-6 py-4 text-xs font-semibold text-[#6B7280] dark:text-[#888888] uppercase tracking-wider">Contact</th>
                <th className="px-6 py-4 text-xs font-semibold text-[#6B7280] dark:text-[#888888] uppercase tracking-wider">Rôles RBAC</th>
                <th className="px-6 py-4 text-xs font-semibold text-[#6B7280] dark:text-[#888888] uppercase tracking-wider">Activité &amp; Temps passé</th>
                <th className="px-6 py-4 text-xs font-semibold text-[#6B7280] dark:text-[#888888] uppercase tracking-wider">Statut & Badge</th>
                <th className="px-6 py-4 text-xs font-semibold text-[#6B7280] dark:text-[#888888] uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#1C1C1C]">
              {isLoading && !usersData ? (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center text-[#6B7280] dark:text-[#888888]">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-3 text-[#E5A800] dark:text-[#FFBF00]" />
                    Chargement des comptes utilisateurs...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center text-[#6B7280] dark:text-[#888888]">
                    Aucun utilisateur correspondant à ce filtre.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user: any) => {
                  const isCurrent = currentUser?.id === user.id;
                  const roles = user.roles || user.userRoles?.map((ur: any) => ur.role?.name || ur.role) || [];
                  const isCert = Boolean(user.isCreatorVerified ?? user.creatorProfile?.isVerified);

                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-[#F3F4F6] dark:hover:bg-[#161616] transition-colors group cursor-pointer"
                      onClick={() => openUserPanel(user)}
                    >
                      {/* Membre */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {user.avatar ? (
                            <img
                              src={user.avatar}
                              alt=""
                              className="w-10 h-10 rounded-full object-cover border border-[#E5E7EB] dark:border-[#2E2E2E]"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-[#F3F4F6] dark:bg-[#1C1C1C] border border-[#E5E7EB] dark:border-[#2E2E2E] flex items-center justify-center font-bold text-[#0B0B0B] dark:text-white text-sm">
                              {user.fullName?.charAt(0).toUpperCase() || "?"}
                            </div>
                          )}
                          <div>
                            <div className="font-semibold text-[#0B0B0B] dark:text-white flex items-center gap-1.5 text-sm">
                              {user.fullName || "Sans nom"}
                              {/* BADGE OFFICIEL : Apparaît UNIQUEMENT si le créateur est officiellement certifié */}
                              {isCert && (
                                <span title="Créateur Officiel Certifié">
                                  <BadgeCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                                </span>
                              )}
                              {isCurrent && (
                                <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-[#F3F4F6] dark:bg-[#222222] text-[#4B5563] dark:text-[#AAAAAA] ml-1">
                                  Vous
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#6B7280] dark:text-[#666666] font-mono mt-0.5 truncate max-w-[170px]">
                              {user.id}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Contact */}
                      <td className="px-6 py-4">
                        <div className="text-sm text-[#1F2937] dark:text-gray-200">{user.email}</div>
                        {user.phoneNumber ? (
                          <div className="text-xs text-[#6B7280] dark:text-[#777777] mt-0.5 font-mono">{user.phoneNumber}</div>
                        ) : (
                          <div className="text-[11px] text-[#9CA3AF] dark:text-[#555555] mt-0.5">Aucun téléphone</div>
                        )}
                      </td>

                      {/* Rôles */}
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1.5 max-w-[240px]">
                          {roles.length > 0 ? (
                            roles.map((roleName: string) => {
                              const meta = ROLE_INFO_MAP[roleName] || {
                                label: roleName,
                                badgeBg: "bg-[#F3F4F6] dark:bg-[#222222] border border-[#E5E7EB] dark:border-[#333333]",
                                badgeText: "text-[#374151] dark:text-gray-300",
                                icon: Users,
                              };
                              const Icon = meta.icon;
                              return (
                                <span
                                  key={roleName}
                                  className={classNames(
                                    "px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1",
                                    meta.badgeBg,
                                    meta.badgeText
                                  )}
                                >
                                  <Icon className="w-3 h-3" />
                                  {meta.label}
                                </span>
                              );
                            })
                          ) : (
                            <span className="text-xs text-[#6B7280] dark:text-[#555555]">Auditeur</span>
                          )}
                        </div>
                      </td>

                      {/* Activité & Temps passé */}
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1 items-start">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {user.isOnline ? (
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 dark:text-[#1DB954]">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-[#1DB954]" />
                                En ligne
                              </span>
                            ) : user.lastActiveAt || user.lastLoginAt ? (
                              <span className="text-xs text-[#374151] dark:text-gray-300">
                                {new Date(user.lastActiveAt || user.lastLoginAt).toLocaleString("fr-FR", {
                                  day: "2-digit",
                                  month: "2-digit",
                                  year: "2-digit",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            ) : (
                              <span className="text-[11px] text-[#6B7280] dark:text-[#666666]">Aucune connexion</span>
                            )}
                            {user.lastDeviceType && (() => {
                              const badge = PLATFORM_BADGES[String(user.lastDeviceType).toUpperCase()] || PLATFORM_BADGES.WEB;
                              return (
                                <span
                                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-semibold ${badge.className}`}
                                  title={user.lastDeviceName || badge.label}
                                >
                                  {badge.isMobile ? (
                                    <Smartphone className="w-2.5 h-2.5" />
                                  ) : (
                                    <Globe className="w-2.5 h-2.5" />
                                  )}
                                  {badge.label}
                                </span>
                              );
                            })()}
                          </div>
                          <span className="text-[11px] text-[#6B7280] dark:text-[#888888] flex items-center gap-1">
                            <Clock className="w-3 h-3 text-[#E5A800] dark:text-[#FFBF00]" />
                            {formatPlatformDuration(user.totalPlatformSeconds)} sur la plateforme
                          </span>
                        </div>
                      </td>

                      {/* Statut & Badge */}
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1 items-start">
                          {isDeletedAccount(user) ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#F3F4F6] dark:bg-[#222222] text-[#4B5563] dark:text-[#9A9A9A] border border-[#D1D5DB] dark:border-[#333333]">
                              <Trash2 className="w-3.5 h-3.5" /> Compte Supprimé
                            </span>
                          ) : user.isSuspended ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-red-50 dark:bg-[#2E1417] text-red-700 dark:text-[#EF4444] border border-red-200 dark:border-red-900/40">
                              <Ban className="w-3.5 h-3.5" /> Compte Bloqué
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-50 dark:bg-[#102A1A] text-emerald-700 dark:text-[#1DB954] border border-emerald-200 dark:border-emerald-900/40">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Actif
                            </span>
                          )}

                          {!isDeletedAccount(user) && (
                            isCert ? (
                              <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1">
                                <BadgeCheck className="w-3 h-3" /> Créateur Certifié
                              </span>
                            ) : user.isEmailVerified ?? user.isVerified ? (
                              <span className="text-[10px] text-[#6B7280] dark:text-[#777777] flex items-center gap-1">
                                <MailCheck className="w-3 h-3 text-emerald-600 dark:text-[#1DB954]" /> Email validé
                              </span>
                            ) : (
                              <span className="text-[10px] text-[#6B7280] dark:text-[#666666]">Non vérifié</span>
                            )
                          )}
                        </div>
                      </td>

                      {/* Actions Rapides */}
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                          {/* Bouton Modifier l'utilisateur - Mis en avant avec icône et texte */}
                          <AdminAction permission="users.edit"><button
                            title="Modifier les informations de l'utilisateur"
                            onClick={() => setUserToEdit(user)}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-[#251D08] dark:hover:bg-[#382C0C] text-[#E5A800] dark:text-[#FFBF00] border border-amber-300 dark:border-[#FFBF00]/40 text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Modifier</span>
                          </button></AdminAction>

                          {/* Bouton Fiche Utilisateur (remplace Vue 360°) */}
                          <AdminPageAccess href={`/admin/users/${user.id}`}><Link
                            href={`/admin/users/${user.id}`}
                            className="px-2.5 py-1.5 rounded-lg bg-[#F3F4F6] hover:bg-[#E5E7EB] dark:bg-[#181818] dark:hover:bg-[#242424] text-[#0B0B0B] dark:text-white border border-[#E5E7EB] dark:border-[#2E2E2E] text-xs font-semibold transition-colors flex items-center gap-1.5"
                            title="Consulter la fiche détaillée du membre"
                          >
                            <User className="w-3.5 h-3.5 text-[#E5A800] dark:text-[#FFBF00]" />
                            <span>Fiche</span>
                          </Link></AdminPageAccess>

                          {/* Bouton Volet Gérer */}
                          <button
                            onClick={() => openUserPanel(user)}
                            className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#F3F4F6] dark:bg-[#141414] dark:hover:bg-[#202020] text-[#4B5563] dark:text-[#AAAAAA] hover:text-[#0B0B0B] dark:hover:text-white text-xs font-medium transition-colors border border-[#E5E7EB] dark:border-[#242424]"
                            title="Ouvrir le panneau de gestion rapide"
                          >
                            Gérer
                          </button>

                          {/* Bouton Mot de passe & Sécurité */}
                          <AdminAction permission="users.edit"><button
                            title="Gérer / Réinitialiser le mot de passe"
                            onClick={() => setUserToResetPassword(user)}
                            className="p-2 rounded-lg bg-white hover:bg-[#F3F4F6] dark:bg-[#141414] dark:hover:bg-[#202020] text-[#6B7280] dark:text-[#888888] hover:text-[#E5A800] dark:hover:text-[#FFBF00] border border-[#E5E7EB] dark:border-[#242424] hover:border-amber-300 dark:hover:border-[#FFBF00]/40 transition-colors"
                          >
                            <KeyRound className="w-4 h-4" />
                          </button></AdminAction>

                          {!isCurrent ? (
                            <>
                              {/* Bouton Bloquer / Débloquer rapide */}
                              <AdminAction permission="users.edit"><button
                                title={user.isSuspended ? "Débloquer le compte" : "Bloquer le compte"}
                                onClick={() => {
                                  setUserToSuspend(user);
                                  setQuickSuspendReason("");
                                }}
                                className={classNames(
                                  "p-2 rounded-lg transition-colors border text-xs font-medium",
                                  user.isSuspended
                                    ? "bg-emerald-50 hover:bg-emerald-100 dark:bg-[#142318] dark:hover:bg-[#1B3021] text-emerald-700 dark:text-[#1DB954] border-emerald-200 dark:border-emerald-900/40"
                                    : "bg-red-50 hover:bg-red-100 dark:bg-[#1E1416] dark:hover:bg-[#2A1B1D] text-red-700 dark:text-[#EF4444] border-red-200 dark:border-red-900/40"
                                )}
                              >
                                {user.isSuspended ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                              </button></AdminAction>

                              {/* Bouton Supprimer rapide */}
                              <AdminAction permission="users.delete"><button
                                title="Supprimer définitivement ce compte"
                                onClick={() => {
                                  setUserToDelete(user);
                                  setDeleteConfirmationInput("");
                                  setDeleteError(null);
                                }}
                                className="p-2 rounded-lg bg-white hover:bg-red-50 dark:bg-[#141414] dark:hover:bg-[#2A1517] text-[#6B7280] dark:text-[#888888] hover:text-red-700 dark:hover:text-[#EF4444] border border-[#E5E7EB] dark:border-[#242424] hover:border-red-200 dark:hover:border-red-900/40 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button></AdminAction>
                            </>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {usersData && usersData.total > limit && (
          <div className="p-4 border-t border-[#E5E7EB] dark:border-[#222222] flex items-center justify-between bg-[#F8F9FA] dark:bg-[#0A0A0A]">
            <span className="text-xs text-[#6B7280] dark:text-[#888888]">
              Affichage {((page - 1) * limit) + 1} - {Math.min(page * limit, usersData.total)} sur {usersData.total}
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="ghost"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
                className="bg-white dark:bg-[#161616] text-[#0B0B0B] dark:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#222222] border border-[#E5E7EB] dark:border-[#262626] text-xs"
              >
                Précédent
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={page * limit >= usersData.total}
                onClick={() => setPage(page + 1)}
                className="bg-white dark:bg-[#161616] text-[#0B0B0B] dark:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#222222] border border-[#E5E7EB] dark:border-[#262626] text-xs"
              >
                Suivant
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Slide-over Panel de Gestion Complète */}
      {isPanelOpen && selectedUser && (
        <>
          <div
            className="fixed inset-0 bg-black/75 z-40 transition-opacity backdrop-blur-sm"
            onClick={() => setIsPanelOpen(false)}
          />
          <div className="fixed inset-y-0 right-0 z-50 w-full max-w-lg bg-[#F8F9FA] dark:bg-[#111111] border-l border-[#E5E7EB] dark:border-[#242424] shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
            {/* Header du Panel */}
            <div className="p-6 border-b border-[#E5E7EB] dark:border-[#222222] flex items-center justify-between bg-white dark:bg-[#0A0A0A]">
              <div className="flex items-center gap-2.5">
                <Shield className="w-5 h-5 text-[#E5A800] dark:text-[#FFBF00]" />
                <h2 className="text-lg font-bold text-[#0B0B0B] dark:text-white">Gestion du compte</h2>
              </div>
              <button
                onClick={() => setIsPanelOpen(false)}
                className="text-[#6B7280] dark:text-[#888888] hover:text-[#0B0B0B] dark:hover:text-white p-1 rounded-lg transition-colors"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {/* Corps du Panel */}
            <div className="flex-1 overflow-y-auto p-6 space-y-7">
              {/* Carte Utilisateur */}
              <div className="p-4 rounded-xl bg-white dark:bg-[#161616] border border-[#E5E7EB] dark:border-[#262626]">
                <div className="flex items-start gap-4">
                  {selectedUser.avatar ? (
                    <img
                      src={selectedUser.avatar}
                      alt=""
                      className="w-16 h-16 rounded-full object-cover border-2 border-[#E5E7EB] dark:border-[#333333] shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-[#F3F4F6] dark:bg-[#1F1F1F] border-2 border-[#E5E7EB] dark:border-[#333333] flex items-center justify-center text-xl font-bold text-[#0B0B0B] dark:text-white shrink-0">
                      {selectedUser.fullName?.charAt(0).toUpperCase() || "?"}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-[#0B0B0B] dark:text-white truncate">{selectedUser.fullName || "Sans nom"}</h3>
                      {isCreatorVerified && <BadgeCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />}
                    </div>
                    <p className="text-xs text-[#6B7280] dark:text-[#888888] truncate mt-0.5">{selectedUser.email}</p>
                    {selectedUser.phoneNumber && (
                      <p className="text-xs text-[#6B7280] dark:text-[#777777] font-mono mt-0.5">{selectedUser.phoneNumber}</p>
                    )}
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        onClick={() => handleCopyId(selectedUser.id)}
                        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#F3F4F6] dark:bg-[#202020] text-[#4B5563] dark:text-[#999999] hover:text-[#0B0B0B] dark:hover:text-white text-[10px] font-mono border border-[#E5E7EB] dark:border-[#2C2C2C] transition-colors"
                      >
                        {copiedId ? <Check className="w-3 h-3 text-emerald-600 dark:text-[#1DB954]" /> : <Copy className="w-3 h-3" />}
                        {copiedId ? "ID copié" : selectedUser.id}
                      </button>
                      {selectedUser.createdAt && (
                        <span className="text-[10px] text-[#6B7280] dark:text-[#666666] flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          Inscrit le {new Date(selectedUser.createdAt).toLocaleDateString("fr-FR")}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions principales d'administration */}
                <div className="mt-4 pt-4 border-t border-[#E5E7EB] dark:border-[#222222] space-y-2">
                  <AdminAction permission="users.edit"><button
                    type="button"
                    onClick={() => setUserToEdit(selectedUser)}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#FFBF00] hover:bg-[#E5AB00] text-black text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
                  >
                    <Edit3 className="w-4 h-4 text-black" />
                    <span>Modifier l&apos;utilisateur</span>
                  </button></AdminAction>

                  <div className="grid grid-cols-2 gap-2">
                    <AdminPageAccess href={`/admin/users/${selectedUser.id}`}><Link
                      href={`/admin/users/${selectedUser.id}`}
                      className="py-2 px-3 rounded-xl bg-[#F3F4F6] hover:bg-[#E5E7EB] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-[#0B0B0B] dark:text-white border border-[#E5E7EB] dark:border-[#2E2E2E] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <User className="w-3.5 h-3.5 text-[#E5A800] dark:text-[#FFBF00]" />
                      <span>Fiche Utilisateur</span>
                    </Link></AdminPageAccess>
                    <AdminAction permission="users.edit"><button
                      type="button"
                      onClick={() => setUserToResetPassword(selectedUser)}
                      className="py-2 px-3 rounded-xl bg-[#F3F4F6] hover:bg-[#E5E7EB] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-[#0B0B0B] dark:text-white border border-[#E5E7EB] dark:border-[#2E2E2E] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-[#E5A800] dark:text-[#FFBF00]" />
                      <span>Mot de passe</span>
                    </button></AdminAction>
                  </div>
                </div>
              </div>

              {/* État Actuel */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-[#6B7280] dark:text-[#888888] uppercase tracking-wider">Statut d'accès</h4>
                <div
                  className={classNames(
                    "p-3.5 rounded-xl border flex items-center justify-between",
                    isSuspended
                      ? "bg-red-50 dark:bg-[#201012] border-red-200 dark:border-red-900/40 text-red-700 dark:text-red-300"
                      : "bg-emerald-50 dark:bg-[#102014] border-emerald-200 dark:border-emerald-900/40 text-emerald-700 dark:text-emerald-300"
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    {isSuspended ? (
                      <Ban className="w-5 h-5 text-red-600 dark:text-[#EF4444] shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-[#1DB954] shrink-0" />
                    )}
                    <div>
                      <div className="text-sm font-bold text-[#0B0B0B] dark:text-white">
                        {isSuspended ? "Compte Suspendu (Bloqué)" : "Compte Actif"}
                      </div>
                      <div className="text-xs opacity-80 mt-0.5">
                        {isSuspended
                          ? (suspendReason ? `Raison: ${suspendReason}` : "Sessions révoquées et accès suspendu.")
                          : "Le membre peut se connecter et utiliser la plateforme."}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Rôles RBAC avec descriptions claires */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-[#6B7280] dark:text-[#888888] uppercase tracking-wider">
                    Privilèges & Rôles
                  </h4>
                  <span className="text-[11px] text-[#6B7280] dark:text-[#666666]">
                    {userRoles.length} rôle(s) sélectionné(s)
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  {rolesData?.map((role: any) => {
                    const isChecked = userRoles.includes(role.name);
                    const meta = ROLE_INFO_MAP[role.name];

                    return (
                      <label
                        key={role.name}
                        className={classNames(
                          "flex items-start gap-3 p-3.5 rounded-xl border transition-colors cursor-pointer",
                          isChecked
                            ? "bg-white dark:bg-[#181818] border-[#D1D5DB] dark:border-[#3E3E3E]"
                            : "bg-white dark:bg-[#131313] border-[#E5E7EB] dark:border-[#222222] hover:bg-[#F3F4F6] dark:hover:bg-[#171717]"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) setUserRoles([...userRoles, role.name]);
                            else setUserRoles(userRoles.filter((r) => r !== role.name));
                          }}
                          className="w-4 h-4 rounded bg-[#F8F9FA] dark:bg-[#222222] border-[#D1D5DB] dark:border-[#444444] text-[#FFBF00] focus:ring-[#FFBF00] mt-0.5"
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-[#0B0B0B] dark:text-white">{role.name}</span>
                            {meta && (
                              <span
                                className={classNames(
                                  "px-2 py-0.2 rounded text-[10px] font-semibold uppercase",
                                  meta.badgeBg,
                                  meta.badgeText
                                )}
                              >
                                {meta.label}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#6B7280] dark:text-[#888888] mt-1 leading-relaxed">
                            {role.description || "Aucune description renseignée."}
                          </p>
                        </div>
                      </label>
                    );
                  })}

                  <AdminAction permission="users.edit"><Button
                    onClick={handleUpdateRoles}
                    disabled={isUpdating}
                    className="mt-1 bg-[#FFBF00] text-black hover:bg-[#E5AB00] font-bold text-xs py-2.5 rounded-xl"
                  >
                    {isUpdating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    Enregistrer les rôles de l'utilisateur
                  </Button></AdminAction>
                </div>
              </div>

              {/* Certification Créateur (MANUELLE UNIQUEMENT — RÉSERVÉE AUX CRÉATEURS) */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-[#6B7280] dark:text-[#888888] uppercase tracking-wider">
                  Certification Officielle Créateur
                </h4>
                <div className="p-4 rounded-xl border border-[#E5E7EB] dark:border-[#242424] bg-white dark:bg-[#161616]">
                  {userRoles.includes("CREATOR") || isCreatorVerified ? (
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="text-sm font-bold text-[#0B0B0B] dark:text-white flex items-center gap-2">
                          {isCreatorVerified ? (
                            <>
                              <BadgeCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                              Créateur Officiellement Certifié
                            </>
                          ) : (
                            "Non certifié"
                          )}
                        </div>
                        <p className="text-xs text-[#6B7280] dark:text-[#888888] mt-1 leading-relaxed">
                          Cette certification attribue le badge bleu officiel au créateur. Elle n&apos;est <strong>jamais automatique</strong> et relève exclusivement de la décision de l&apos;administrateur.
                        </p>
                      </div>

                      <AdminAction permission="users.edit"><button
                        type="button"
                        onClick={handleToggleCertification}
                        disabled={isUpdating}
                        className={classNames(
                          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                          isCreatorVerified ? "bg-blue-500" : "bg-[#D1D5DB] dark:bg-[#333333]"
                        )}
                      >
                        <span
                          className={classNames(
                            "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out",
                            isCreatorVerified ? "translate-x-5" : "translate-x-0"
                          )}
                        />
                      </button></AdminAction>
                    </div>
                  ) : (
                    <p className="text-xs text-[#6B7280] dark:text-[#888888] leading-relaxed">
                      Réservé aux comptes ayant le rôle <strong>Créateur</strong>. Un simple auditeur n&apos;a pas besoin de badge officiel — activez d&apos;abord le rôle <strong>CREATOR</strong> ci-dessus si ce compte est un créateur.
                    </p>
                  )}
                </div>
              </div>

              {/* ZONE DE CONTRÔLE DE SÉCURITÉ */}
              <div className="space-y-4 pt-2 border-t border-[#E5E7EB] dark:border-[#222222]">
                <h4 className="text-xs font-bold text-red-600 dark:text-[#EF4444] uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4" /> Zone de Sécurité & Modération
                </h4>

                {/* 1. Blocage / Déblocage */}
                <div className="p-4 rounded-xl border border-red-200 dark:border-[#2E2426] bg-white dark:bg-[#161112]">
                  <div className="flex items-center gap-2 mb-2">
                    {isSuspended ? (
                      <Unlock className="w-4 h-4 text-emerald-600 dark:text-[#1DB954]" />
                    ) : (
                      <Lock className="w-4 h-4 text-red-600 dark:text-[#EF4444]" />
                    )}
                    <span className="text-sm font-bold text-[#0B0B0B] dark:text-white">
                      {isSuspended ? "Débloquer l'accès" : "Bloquer l'accès au compte"}
                    </span>
                  </div>
                  <p className="text-xs text-[#6B7280] dark:text-[#888888] mb-3">
                    {isSuspended
                      ? "Rétablit l'accès pour ce compte. L'utilisateur pourra à nouveau se connecter."
                      : "Coupe immédiatement toutes les sessions actives et empêche toute nouvelle connexion."}
                  </p>

                  {!isSuspended && (
                    <div className="space-y-2 mb-3">
                      <div className="flex flex-wrap gap-1">
                        {SUSPEND_REASON_PRESETS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setSuspendReason(preset)}
                            className={classNames(
                              "text-[10px] px-2 py-1 rounded border transition-colors",
                              suspendReason === preset
                                ? "bg-red-50 dark:bg-[#2E1417] text-red-700 dark:text-red-300 border-red-300 dark:border-red-800"
                                : "bg-[#F8F9FA] dark:bg-[#141414] text-[#4B5563] dark:text-[#888888] border-[#E5E7EB] dark:border-[#2E2E2E] hover:text-[#0B0B0B] dark:hover:text-white"
                            )}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        placeholder="Raison personnalisée..."
                        value={suspendReason}
                        onChange={(e) => setSuspendReason(e.target.value)}
                        className="w-full bg-[#F8F9FA] dark:bg-[#111111] border border-[#E5E7EB] dark:border-[#2E2E2E] rounded-lg px-3 py-2 text-xs text-[#0B0B0B] dark:text-white outline-none focus:border-red-500"
                      />
                    </div>
                  )}

                  <AdminAction permission="users.edit"><Button
                    onClick={handleToggleSuspension}
                    disabled={isUpdating || currentUser?.id === selectedUser.id}
                    className={classNames(
                      "w-full text-xs font-bold transition-colors py-2.5 rounded-xl",
                      isSuspended
                        ? "bg-emerald-50 hover:bg-emerald-100 dark:bg-[#102A1A] dark:hover:bg-[#183D26] text-emerald-700 dark:text-[#1DB954] border border-emerald-200 dark:border-emerald-900/50"
                        : "bg-red-50 hover:bg-red-100 dark:bg-[#2E1417] dark:hover:bg-[#401B20] text-red-700 dark:text-[#EF4444] border border-red-200 dark:border-red-900/50"
                    )}
                  >
                    {isUpdating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    {isSuspended ? "Débloquer le compte" : "Bloquer ce compte maintenant"}
                  </Button></AdminAction>
                </div>

                {/* 2. Suppression Définitive */}
                <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-[#160E10]">
                  <div className="flex items-center gap-2 mb-1.5">
                    <Trash2 className="w-4 h-4 text-red-600 dark:text-[#EF4444]" />
                    <span className="text-sm font-bold text-red-700 dark:text-red-400">Suppression définitive du compte</span>
                  </div>
                  <p className="text-xs text-[#4B5563] dark:text-[#999999] mb-4 leading-relaxed">
                    Supprime l'intégralité du compte, ses sessions, ses préférences et ses données associées.
                    <strong className="text-[#0B0B0B] dark:text-white"> Cette action est irréversible.</strong>
                  </p>

                  {currentUser?.id === selectedUser.id ? (
                    <div className="p-3 rounded-lg bg-[#F3F4F6] dark:bg-[#222222] text-[#6B7280] dark:text-[#888888] text-xs">
                      Vous ne pouvez pas supprimer votre propre compte administrateur.
                    </div>
                  ) : (
                    <AdminAction permission="users.delete"><Button
                      onClick={() => {
                        setUserToDelete(selectedUser);
                        setDeleteConfirmationInput("");
                        setDeleteError(null);
                      }}
                      className="w-full bg-[#EF4444] hover:bg-[#DC2626] text-white font-bold text-xs py-2.5 rounded-xl"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Supprimer définitivement ce compte
                    </Button></AdminAction>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* MODALE DE CONFIRMATION DE SUPPRESSION DÉFINITIVE */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div
            className="w-full max-w-md bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl shadow-2xl p-6 overflow-hidden animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-[#2E1417] border border-red-200 dark:border-red-900/50 flex items-center justify-center text-red-600 dark:text-[#EF4444] shrink-0">
                <AlertOctagon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#0B0B0B] dark:text-white">Supprimer définitivement ce compte ?</h3>
                <p className="text-xs text-[#6B7280] dark:text-[#888888]">Opération irréversible de sécurité</p>
              </div>
            </div>

            {/* Détails Utilisateur */}
            <div className="p-3.5 rounded-xl bg-[#F8F9FA] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#282828] mb-4">
              <div className="text-sm font-semibold text-[#0B0B0B] dark:text-white">{userToDelete.fullName}</div>
              <div className="text-xs text-[#4B5563] dark:text-[#AAAAAA] mt-0.5 break-all">{userToDelete.email}</div>
              <div className="text-[10px] text-[#6B7280] dark:text-[#666666] font-mono mt-1">ID: {userToDelete.id}</div>
            </div>

            <p className="text-xs text-[#4B5563] dark:text-[#AAAAAA] mb-4 leading-relaxed">
              Toutes les données associées (profil créateur, playlists, écoutes, avis, abonnements et jetons) seront
              immédiatement purgées de la base de données.
            </p>

            {deleteError && (
              <div className="p-3 rounded-lg bg-red-50 dark:bg-[#2E1417] border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-300 text-xs mb-4">
                {deleteError}
              </div>
            )}

            {/* Champ de confirmation */}
            <div className="space-y-1.5 mb-5">
              <label className="text-[11px] font-semibold text-[#6B7280] dark:text-[#888888] uppercase tracking-wider">
                {isDeletedAccount(userToDelete)
                  ? "Pour purger ce compte déjà supprimé, tapez SUPPRIMER :"
                  : "Pour confirmer, saisissez l'adresse email exacte :"}
              </label>
              <input
                type="text"
                placeholder={isDeletedAccount(userToDelete) ? "SUPPRIMER" : userToDelete.email}
                value={deleteConfirmationInput}
                onChange={(e) => setDeleteConfirmationInput(e.target.value)}
                className="w-full bg-[#F8F9FA] dark:bg-[#0D0D0D] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl px-3 py-2 text-xs text-[#0B0B0B] dark:text-white outline-none focus:border-red-500 font-mono"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3">
              <Button
                variant="ghost"
                onClick={() => {
                  setUserToDelete(null);
                  setDeleteConfirmationInput("");
                  setDeleteError(null);
                }}
                disabled={isDeleting}
                className="bg-[#F3F4F6] hover:bg-[#E5E7EB] dark:bg-[#202020] dark:hover:bg-[#2A2A2A] text-[#0B0B0B] dark:text-white text-xs font-semibold px-4 py-2 rounded-xl"
              >
                Annuler
              </Button>
              <AdminAction permission="users.delete"><Button
                onClick={handleDeleteUser}
                disabled={
                  isDeleting ||
                  (isDeletedAccount(userToDelete)
                    ? deleteConfirmationInput.trim().toUpperCase() !== "SUPPRIMER"
                    : deleteConfirmationInput.trim().toLowerCase() !== userToDelete.email.trim().toLowerCase())
                }
                className="bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-bold px-4 py-2 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isDeleting ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : <Trash2 className="w-4 h-4 mr-1.5" />}
                {isDeleting ? "Suppression en cours..." : "Confirmer la suppression"}
              </Button></AdminAction>
            </div>
          </div>
        </div>
      )}

      {/* MODALE DE BLOCAGE RAPIDE */}
      {userToSuspend && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div
            className="w-full max-w-md bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl shadow-2xl p-6 overflow-hidden animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-4">
              <div
                className={classNames(
                  "w-10 h-10 rounded-full border flex items-center justify-center shrink-0",
                  userToSuspend.isSuspended
                    ? "bg-emerald-50 dark:bg-[#102A1A] border-emerald-200 dark:border-emerald-900/50 text-emerald-600 dark:text-[#1DB954]"
                    : "bg-red-50 dark:bg-[#2E1417] border-red-200 dark:border-red-900/50 text-red-600 dark:text-[#EF4444]"
                )}
              >
                {userToSuspend.isSuspended ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="text-base font-bold text-[#0B0B0B] dark:text-white">
                  {userToSuspend.isSuspended ? "Débloquer cet utilisateur ?" : "Bloquer cet utilisateur ?"}
                </h3>
                <p className="text-xs text-[#6B7280] dark:text-[#888888]">{userToSuspend.fullName} ({userToSuspend.email})</p>
              </div>
            </div>

            <p className="text-xs text-[#4B5563] dark:text-[#AAAAAA] mb-4 leading-relaxed">
              {userToSuspend.isSuspended
                ? "L'utilisateur sera réactivé et pourra se reconnecter sur l'application mobile et le site web."
                : "Toutes les sessions de l'utilisateur seront immédiatement révoquées et son accès sera bloqué."}
            </p>

            {!userToSuspend.isSuspended && (
              <div className="space-y-2 mb-5">
                <label className="text-[11px] font-semibold text-[#6B7280] dark:text-[#888888] uppercase tracking-wider">
                  Motif du blocage :
                </label>
                <div className="flex flex-wrap gap-1">
                  {SUSPEND_REASON_PRESETS.slice(0, 3).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setQuickSuspendReason(preset)}
                      className={classNames(
                        "text-[10px] px-2 py-1 rounded border transition-colors",
                        quickSuspendReason === preset
                          ? "bg-red-50 dark:bg-[#2E1417] text-red-700 dark:text-red-300 border-red-300 dark:border-red-800"
                          : "bg-[#F8F9FA] dark:bg-[#141414] text-[#4B5563] dark:text-[#888888] border-[#E5E7EB] dark:border-[#2E2E2E] hover:text-[#0B0B0B] dark:hover:text-white"
                      )}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  placeholder="Motif (ex: violation des règles)..."
                  value={quickSuspendReason}
                  onChange={(e) => setQuickSuspendReason(e.target.value)}
                  className="w-full bg-[#F8F9FA] dark:bg-[#0D0D0D] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl px-3 py-2 text-xs text-[#0B0B0B] dark:text-white outline-none focus:border-red-500"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-3 mt-4">
              <Button
                variant="ghost"
                onClick={() => {
                  setUserToSuspend(null);
                  setQuickSuspendReason("");
                }}
                disabled={isQuickSuspending}
                className="bg-[#F3F4F6] hover:bg-[#E5E7EB] dark:bg-[#202020] dark:hover:bg-[#2A2A2A] text-[#0B0B0B] dark:text-white text-xs font-semibold px-4 py-2 rounded-xl"
              >
                Annuler
              </Button>
              <AdminAction permission="users.edit"><Button
                onClick={handleQuickSuspendSubmit}
                disabled={isQuickSuspending}
                className={classNames(
                  "text-xs font-bold px-4 py-2 rounded-xl text-white",
                  userToSuspend.isSuspended ? "bg-[#1DB954] hover:bg-[#199E47]" : "bg-[#EF4444] hover:bg-[#DC2626]"
                )}
              >
                {isQuickSuspending ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-1.5" />
                ) : userToSuspend.isSuspended ? (
                  <Unlock className="w-4 h-4 mr-1.5" />
                ) : (
                  <Lock className="w-4 h-4 mr-1.5" />
                )}
                {userToSuspend.isSuspended ? "Débloquer le compte" : "Bloquer le compte"}
              </Button></AdminAction>
            </div>
          </div>
        </div>
      )}

      {/* Modale de création utilisateur */}
      <AdminRaffleModal
        isOpen={isRaffleOpen}
        onClose={() => setIsRaffleOpen(false)}
        users={rawItems}
      />

      <AdminCreateUserModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={async (created) => {
          await mutate();
          showToast(`Compte ${created?.fullName || created?.email || ""} créé avec succès.`);
        }}
      />

      {/* Modale d'édition utilisateur */}
      <AdminEditUserModal
        isOpen={Boolean(userToEdit)}
        user={userToEdit}
        onClose={() => setUserToEdit(null)}
        onSuccess={async (updated) => {
          await mutate();
          if (selectedUser?.id === updated.id) {
            setSelectedUser((prev: any) => ({ ...prev, ...updated }));
          }
          showToast(`Informations de ${updated.fullName || updated.email} mises à jour.`);
        }}
      />

      {/* Modale de réinitialisation / mot de passe */}
      <AdminPasswordModal
        isOpen={Boolean(userToResetPassword)}
        user={userToResetPassword}
        onClose={() => setUserToResetPassword(null)}
        onSuccess={async () => {
          await mutate();
          showToast("Mot de passe mis à jour avec succès.");
        }}
      />
    </div>
  );
}
