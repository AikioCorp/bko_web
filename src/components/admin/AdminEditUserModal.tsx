"use client";

import React, { useState, useEffect } from "react";
import useSWR from "swr";
import {
  X,
  User,
  Mail,
  Phone,
  AtSign,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ShieldCheck,
  Save,
  Shield,
  Crown,
  Sparkles,
  Radio,
  Users,
} from "lucide-react";
import { adminApi } from "@/lib/api";
import { ClientPortal } from "@/components/ui/ClientPortal";

const ROLE_INFO_MAP: Record<string, { label: string; badgeBg: string; badgeText: string; icon: any }> = {
  SUPER_ADMIN: {
    label: "Super Admin",
    badgeBg: "bg-[#FFF7DC] dark:bg-[#2E2405] border border-[#FFBF00]/50 dark:border-[#FFBF00]/40",
    badgeText: "text-[#9E6500] dark:text-[#FFBF00]",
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

interface AdminEditUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: {
    id: string;
    fullName?: string | null;
    email: string;
    username?: string | null;
    phoneNumber?: string | null;
    roles?: string[];
    isVerified?: boolean;
    isEmailVerified?: boolean;
    avatar?: string | null;
  } | null;
  onSuccess: (updatedUser: any) => void;
}

export function AdminEditUserModal({
  isOpen,
  onClose,
  user,
  onSuccess,
}: AdminEditUserModalProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isVerified, setIsVerified] = useState(false);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [initialRoles, setInitialRoles] = useState<string[]>([]);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { data: assignableRoles } = useSWR<any[]>(
    isOpen ? "/admin/assignable-roles" : null,
    (url: string) => adminApi(url).then((r) => r.data)
  );

  useEffect(() => {
    if (user && isOpen) {
      setFullName(user.fullName || "");
      setEmail(user.email || "");
      setUsername(user.username || "");
      setPhoneNumber(user.phoneNumber || "");
      setIsVerified(Boolean(user.isVerified ?? user.isEmailVerified));
      const currentRoles = user.roles || [];
      setSelectedRoles(currentRoles);
      setInitialRoles(currentRoles);
      setErrorMessage(null);
    }
  }, [user, isOpen]);

  if (!isOpen || !user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setErrorMessage("Le nom complet est obligatoire.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setErrorMessage("Veuillez saisir une adresse email valide.");
      return;
    }

    try {
      setIsLoading(true);
      setErrorMessage(null);

      const res = await adminApi(`/admin/users/${user.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          username: username.trim() || null,
          phoneNumber: phoneNumber.trim() || null,
          isVerified,
        }),
      });

      // Mettre à jour les rôles si modifiés
      const rolesChanged =
        JSON.stringify([...selectedRoles].sort()) !== JSON.stringify([...initialRoles].sort());
      if (rolesChanged && selectedRoles.length > 0) {
        try {
          await adminApi(`/admin/users/${user.id}/roles`, {
            method: "PUT",
            body: JSON.stringify({ roles: selectedRoles }),
          });
        } catch (roleErr: any) {
          console.warn("Échec mise à jour rôles:", roleErr.message);
        }
      }

      if (res.data) {
        onSuccess({ ...res.data, roles: selectedRoles });
        onClose();
      }
    } catch (err: any) {
      const msg = err.message || "";
      if (msg.includes("EMAIL_ALREADY_EXISTS")) {
        setErrorMessage("Cette adresse email est déjà attribuée à un autre compte.");
      } else if (msg.includes("PHONE_ALREADY_EXISTS")) {
        setErrorMessage("Ce numéro de téléphone est déjà associé à un autre compte.");
      } else if (msg.includes("USERNAME_ALREADY_EXISTS")) {
        setErrorMessage("Cet identifiant (@username) est déjà réservé.");
      } else if (msg.includes("SUPER_ADMIN_REQUIRED")) {
        setErrorMessage("Action réservée aux Super Administrateurs de la plateforme.");
      } else {
        setErrorMessage(msg || "Une erreur est survenue lors de la mise à jour.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ClientPortal>
      <div
        onPointerDown={(e) => {
          if (e.target === e.currentTarget && !isLoading) onClose();
        }}
        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      >
      <div className="relative w-full max-w-lg bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#262626] rounded-2xl text-[#0B0B0B] dark:text-white overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header Modal */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#E5E7EB] dark:border-[#222222] bg-[#F8F9FA] dark:bg-[#111111] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF7DC] dark:bg-[#221A05] border border-[#FFBF00]/50 dark:border-[#FFBF00]/40 flex items-center justify-center text-[#9E6500] dark:text-[#FFBF00]">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0B0B0B] dark:text-white">Modifier l&apos;utilisateur</h2>
              <p className="text-xs text-[#6B7280] dark:text-[#888888] font-mono">ID: {user.id}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-[#6B7280] dark:text-[#777777] hover:text-[#0B0B0B] dark:hover:text-white rounded-lg hover:bg-[#E5E7EB] dark:hover:bg-[#1F1F1F] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Message d'erreur */}
        {errorMessage && (
          <div className="mx-6 mt-4 p-3.5 rounded-xl bg-red-50 dark:bg-[#251012] border border-red-200 dark:border-red-900/50 flex items-start gap-2.5 text-xs text-red-700 dark:text-red-300 shrink-0">
            <AlertTriangle className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Formulaire */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
          {/* Nom complet */}
          <div>
            <label className="block text-xs font-semibold text-[#4B5563] dark:text-[#AAAAAA] uppercase tracking-wider mb-1.5">
              Nom complet *
            </label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] dark:text-[#666666]" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="ex. Mamadou Diarra"
                required
                className="w-full bg-[#F8F9FA] dark:bg-[#0D0D0D] border border-[#E5E7EB] dark:border-[#242424] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#0B0B0B] dark:text-white placeholder:text-[#9CA3AF] dark:placeholder:text-[#555555] outline-none focus:border-[#FFBF00] transition-colors"
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="block text-xs font-semibold text-[#4B5563] dark:text-[#AAAAAA] uppercase tracking-wider mb-1.5">
              Adresse email *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] dark:text-[#666666]" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="adresse@domaine.com"
                required
                className="w-full bg-[#F8F9FA] dark:bg-[#0D0D0D] border border-[#E5E7EB] dark:border-[#242424] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#0B0B0B] dark:text-white placeholder:text-[#9CA3AF] dark:placeholder:text-[#555555] outline-none focus:border-[#FFBF00] transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Username */}
            <div>
              <label className="block text-xs font-semibold text-[#4B5563] dark:text-[#AAAAAA] uppercase tracking-wider mb-1.5">
                Nom d&apos;utilisateur
              </label>
              <div className="relative">
                <AtSign className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] dark:text-[#666666]" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="nom_utilisateur"
                  className="w-full bg-[#F8F9FA] dark:bg-[#0D0D0D] border border-[#E5E7EB] dark:border-[#242424] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#0B0B0B] dark:text-white placeholder:text-[#9CA3AF] dark:placeholder:text-[#555555] outline-none focus:border-[#FFBF00] transition-colors"
                />
              </div>
            </div>

            {/* Téléphone */}
            <div>
              <label className="block text-xs font-semibold text-[#4B5563] dark:text-[#AAAAAA] uppercase tracking-wider mb-1.5">
                Téléphone
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] dark:text-[#666666]" />
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="+223 ..."
                  className="w-full bg-[#F8F9FA] dark:bg-[#0D0D0D] border border-[#E5E7EB] dark:border-[#242424] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#0B0B0B] dark:text-white placeholder:text-[#9CA3AF] dark:placeholder:text-[#555555] outline-none focus:border-[#FFBF00] transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Toggle Compte Vérifié */}
          <div className="p-3.5 rounded-xl bg-[#F8F9FA] dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#242424] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
              <div>
                <div className="text-xs font-bold text-[#0B0B0B] dark:text-white">Statut du compte vérifié</div>
                <div className="text-[11px] text-[#6B7280] dark:text-[#888888]">
                  Valide l&apos;adresse email et active les privilèges auditeur complets.
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsVerified(!isVerified)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                isVerified ? "bg-[#1DB954]" : "bg-[#D1D5DB] dark:bg-[#2E2E2E]"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  isVerified ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* Attribution des Rôles RBAC */}
          {assignableRoles && assignableRoles.length > 0 && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#4B5563] dark:text-[#AAAAAA] uppercase tracking-wider flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-[#9E6500] dark:text-[#FFBF00]" />
                  Rôles RBAC attribués
                </label>
                <span className="text-[11px] text-[#6B7280] dark:text-[#777777]">
                  {selectedRoles.length} sélectionné(s)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {assignableRoles.map((role: any) => {
                  const isSelected = selectedRoles.includes(role.name);
                  const meta = ROLE_INFO_MAP[role.name] || {
                    label: role.name,
                    badgeBg: "bg-[#F3F4F6] dark:bg-[#222222] border border-[#E5E7EB] dark:border-[#333333]",
                    badgeText: "text-[#374151] dark:text-gray-300",
                    icon: Users,
                  };
                  const RoleIcon = meta.icon;

                  return (
                    <label
                      key={role.id || role.name}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-[#FFF7DC] dark:bg-[#1C1C1C] border-[#FFBF00] dark:border-[#3E3E3E]"
                          : "bg-[#F8F9FA] dark:bg-[#111111] border-[#E5E7EB] dark:border-[#222222] hover:bg-[#F3F4F6] dark:hover:bg-[#161616]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedRoles([...selectedRoles, role.name]);
                          } else {
                            setSelectedRoles(selectedRoles.filter((r) => r !== role.name));
                          }
                        }}
                        className="w-4 h-4 rounded accent-[#FFBF00] bg-white dark:bg-[#222222] border-[#D1D5DB] dark:border-[#444444] text-[#FFBF00] focus:ring-[#FFBF00]"
                      />
                      <div className="flex items-center gap-1.5 min-w-0">
                        <RoleIcon className="w-3.5 h-3.5 shrink-0 text-[#6B7280] dark:text-[#888888]" />
                        <span className="text-xs font-semibold text-[#0B0B0B] dark:text-white truncate">
                          {meta.label}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E5E7EB] dark:border-[#222222]">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="px-4 py-2.5 rounded-xl bg-[#F3F4F6] hover:bg-[#E5E7EB] dark:bg-[#1C1C1C] dark:hover:bg-[#282828] text-[#0B0B0B] dark:text-white text-xs font-semibold border border-[#E5E7EB] dark:border-[#333333] transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2.5 rounded-xl bg-[#FFBF00] hover:bg-[#E5AB00] text-black text-xs font-bold transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Enregistrement...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Enregistrer les modifications</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
    </ClientPortal>
  );
}
