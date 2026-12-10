"use client";

import React, { useMemo, useState, useEffect, useRef } from "react";
import {
  Trophy,
  Sparkles,
  X,
  Calendar,
  Users,
  RotateCcw,
  Copy,
  Check,
  Mail,
  Phone,
} from "lucide-react";

interface RaffleUser {
  id: string;
  fullName?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  createdAt?: string | null;
  isSuspended?: boolean;
  isDeleted?: boolean;
  roles?: string[];
}

interface AdminRaffleModalProps {
  isOpen: boolean;
  onClose: () => void;
  users: RaffleUser[];
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function AdminRaffleModal({
  isOpen,
  onClose,
  users,
}: AdminRaffleModalProps) {
  const [scope, setScope] = useState<"today" | "date" | "all">("today");
  const [selectedDate, setSelectedDate] = useState<string>(getTodayIso);
  const [excludeAdmins, setExcludeAdmins] = useState<boolean>(true);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [displayedUser, setDisplayedUser] = useState<RaffleUser | null>(null);
  const [winner, setWinner] = useState<RaffleUser | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen && timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
      setIsSpinning(false);
    }
  }, [isOpen]);

  const eligibleUsers = useMemo(() => {
    const today = getTodayIso();
    return users.filter((u) => {
      if (u.isSuspended || u.isDeleted) return false;
      if ((u.email || "").endsWith("@bamakopodcast.deleted")) return false;
      if (excludeAdmins) {
        const roles = u.roles || [];
        if (roles.includes("SUPER_ADMIN") || roles.includes("ADMIN")) {
          return false;
        }
      }
      if (scope === "all") return true;
      if (!u.createdAt) return false;
      const userDay = String(u.createdAt).slice(0, 10);
      return userDay === (scope === "today" ? today : selectedDate);
    });
  }, [users, scope, selectedDate, excludeAdmins]);

  const startDraw = () => {
    if (eligibleUsers.length === 0 || isSpinning) return;
    setWinner(null);
    setCopied(false);
    setIsSpinning(true);

    const finalWinner =
      eligibleUsers[Math.floor(Math.random() * eligibleUsers.length)];
    let tick = 0;
    const totalTicks = 28;

    const step = () => {
      tick += 1;
      if (tick >= totalTicks) {
        setDisplayedUser(finalWinner);
        setWinner(finalWinner);
        setIsSpinning(false);
        timerRef.current = null;
        return;
      }
      const randomCandidate =
        eligibleUsers[Math.floor(Math.random() * eligibleUsers.length)];
      setDisplayedUser(randomCandidate);
      // Gradually slow down for suspense
      const delay = 55 + Math.pow(tick / totalTicks, 2.2) * 260;
      timerRef.current = window.setTimeout(step, delay);
    };

    step();
  };

  const copyWinner = () => {
    if (!winner) return;
    const text = [
      winner.fullName || "Sans nom",
      winner.email || "",
      winner.phoneNumber || "",
    ]
      .filter(Boolean)
      .join(" — ");
    navigator.clipboard?.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#141416] border border-[#E5E7EB] dark:border-[#26262A] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E7EB] dark:border-[#242428]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FFBF00]/15 flex items-center justify-center">
              <Trophy className="w-5 h-5 text-[#E5A800] dark:text-[#FFBF00]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0B0B0B] dark:text-white">
                Tirage au sort
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                1h de studio podcast offerte
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#6B7280] hover:text-[#0B0B0B] dark:hover:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#1F1F23]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* Filters */}
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  setScope("today");
                  setWinner(null);
                  setDisplayedUser(null);
                }}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  scope === "today"
                    ? "bg-[#FFBF00] text-[#0B0B0B] border-[#FFBF00]"
                    : "bg-[#F8F9FA] dark:bg-[#1A1A1E] text-[#4B5563] dark:text-[#A1A1AA] border-[#E5E7EB] dark:border-[#2A2A2E]"
                }`}
              >
                Aujourd&apos;hui
              </button>
              <button
                type="button"
                onClick={() => {
                  setScope("date");
                  setWinner(null);
                  setDisplayedUser(null);
                }}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  scope === "date"
                    ? "bg-[#FFBF00] text-[#0B0B0B] border-[#FFBF00]"
                    : "bg-[#F8F9FA] dark:bg-[#1A1A1E] text-[#4B5563] dark:text-[#A1A1AA] border-[#E5E7EB] dark:border-[#2A2A2E]"
                }`}
              >
                Choisir un jour
              </button>
              <button
                type="button"
                onClick={() => {
                  setScope("all");
                  setWinner(null);
                  setDisplayedUser(null);
                }}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  scope === "all"
                    ? "bg-[#FFBF00] text-[#0B0B0B] border-[#FFBF00]"
                    : "bg-[#F8F9FA] dark:bg-[#1A1A1E] text-[#4B5563] dark:text-[#A1A1AA] border-[#E5E7EB] dark:border-[#2A2A2E]"
                }`}
              >
                Tous les inscrits
              </button>
            </div>

            {scope === "date" && (
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#6B7280] shrink-0" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    setSelectedDate(e.target.value);
                    setWinner(null);
                    setDisplayedUser(null);
                  }}
                  className="w-full rounded-xl border border-[#E5E7EB] dark:border-[#2A2A2E] bg-white dark:bg-[#1A1A1E] px-3 py-2 text-xs text-[#0B0B0B] dark:text-white"
                />
              </div>
            )}

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 text-[#4B5563] dark:text-[#A1A1AA] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={excludeAdmins}
                  onChange={(e) => setExcludeAdmins(e.target.checked)}
                  className="rounded accent-[#FFBF00]"
                />
                Exclure les admins
              </label>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B0B0B] dark:text-white">
                <Users className="w-3.5 h-3.5 text-[#E5A800] dark:text-[#FFBF00]" />
                {eligibleUsers.length} participant
                {eligibleUsers.length > 1 ? "s" : ""}
              </span>
            </div>
          </div>

          {/* Roulette / Winner display */}
          <div
            className={`rounded-2xl border p-6 text-center transition-all ${
              winner
                ? "border-[#FFBF00] bg-[#FFFBEB] dark:bg-[#241E0A]"
                : "border-[#E5E7EB] dark:border-[#242428] bg-[#F8F9FA] dark:bg-[#101012]"
            }`}
          >
            {winner ? (
              <div className="space-y-3">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFBF00] text-[#0B0B0B] px-3 py-1 text-xs font-extrabold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" />
                  Gagnant tiré au sort
                </div>
                <div className="text-2xl font-extrabold text-[#0B0B0B] dark:text-white">
                  {winner.fullName || "Utilisateur Bamako Podcast"}
                </div>
                <div className="flex flex-col items-center gap-1 text-xs text-[#4B5563] dark:text-[#D4D4D8]">
                  {winner.email && (
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-[#E5A800] dark:text-[#FFBF00]" />
                      {winner.email}
                    </span>
                  )}
                  {winner.phoneNumber && (
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#E5A800] dark:text-[#FFBF00]" />
                      {winner.phoneNumber}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={copyWinner}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#333] bg-white dark:bg-[#1A1A1E] px-3 py-1.5 text-xs font-semibold text-[#0B0B0B] dark:text-white hover:border-[#FFBF00]"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Copié
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copier les coordonnées
                    </>
                  )}
                </button>
              </div>
            ) : isSpinning && displayedUser ? (
              <div className="py-4 space-y-1">
                <p className="text-xs uppercase tracking-wider font-semibold text-[#E5A800] dark:text-[#FFBF00]">
                  Tirage en cours…
                </p>
                <p className="text-2xl font-extrabold text-[#0B0B0B] dark:text-white truncate">
                  {displayedUser.fullName || displayedUser.email}
                </p>
              </div>
            ) : (
              <div className="py-4 space-y-1">
                <Trophy className="w-8 h-8 mx-auto text-[#E5A800] dark:text-[#FFBF00] opacity-80 mb-2" />
                <p className="text-sm font-semibold text-[#0B0B0B] dark:text-white">
                  {eligibleUsers.length > 0
                    ? "Prêt pour le tirage !"
                    : "Aucun inscrit pour cette date"}
                </p>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  {eligibleUsers.length > 0
                    ? "Clique ci-dessous pour tirer un gagnant au hasard."
                    : "Change la date ou passe sur « Tous les inscrits »."}
                </p>
              </div>
            )}
          </div>

          {/* Action button */}
          <button
            type="button"
            disabled={eligibleUsers.length === 0 || isSpinning}
            onClick={startDraw}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FFBF00] hover:bg-[#E5AB00] disabled:opacity-50 disabled:cursor-not-allowed text-[#0B0B0B] font-bold text-sm px-5 py-3.5 transition-colors"
          >
            {winner ? (
              <>
                <RotateCcw className="w-4 h-4" />
                Relancer un tirage
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                {isSpinning ? "Tirage en cours…" : "Lancer le tirage au sort"}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
