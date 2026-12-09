"use client";

import React, { useEffect, useRef, useState } from "react";
import { Sun, Moon, Monitor, Check } from "lucide-react";
import { ThemePreference, useThemeStore } from "@/store/themeStore";

interface ThemeOption {
  value: ThemePreference;
  label: string;
  shortLabel: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const THEME_OPTIONS: ThemeOption[] = [
  {
    value: "system",
    label: "Auto (Navigateur)",
    shortLabel: "Auto",
    description: "S'adapte automatiquement au thème de votre appareil.",
    icon: Monitor,
  },
  {
    value: "light",
    label: "Mode clair",
    shortLabel: "Clair",
    description: "Fond lumineux, contrastes nets et accents jaune or.",
    icon: Sun,
  },
  {
    value: "dark",
    label: "Mode sombre",
    shortLabel: "Sombre",
    description: "Interface sombre confortable pour l'écoute nocturne.",
    icon: Moon,
  },
];

interface ThemeSwitcherProps {
  variant?: "popover" | "segmented" | "cards";
  className?: string;
}

export function ThemeSwitcher({ variant = "popover", className = "" }: ThemeSwitcherProps) {
  const { theme, resolvedTheme, hydrated, setTheme } = useThemeStore();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  const activePref: ThemePreference = hydrated ? theme : "system";
  const ActiveIcon =
    activePref === "light"
      ? Sun
      : activePref === "dark"
      ? Moon
      : resolvedTheme === "light"
      ? Sun
      : Moon;

  if (variant === "segmented") {
    return (
      <div
        role="radiogroup"
        aria-label="Choix du thème"
        className={`grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F1F3F5] dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#242424] ${className}`}
      >
        {THEME_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = activePref === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setTheme(opt.value)}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-lg text-[10px] font-bold transition-all ${
                active
                  ? "bg-[#FFBF00] text-[#0B0B0B] shadow-sm"
                  : "text-[#4B5563] dark:text-[#9A9A9A] hover:text-[#0B0B0B] dark:hover:text-white hover:bg-white/70 dark:hover:bg-[#1D1D1D]"
              }`}
              title={opt.label}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{opt.shortLabel}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (variant === "cards") {
    return (
      <div
        role="radiogroup"
        aria-label="Apparence de l'interface"
        className={`grid grid-cols-1 sm:grid-cols-3 gap-3 ${className}`}
      >
        {THEME_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = activePref === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setTheme(opt.value)}
              className={`text-left p-4 rounded-2xl border transition-all flex flex-col gap-2.5 ${
                active
                  ? "bg-[#FFBF00] border-[#E5AB00] text-[#0B0B0B] shadow-sm"
                  : "bg-[#F8F9FA] dark:bg-[#181818] border-[#E5E7EB] dark:border-[#2A2A2A] text-[#0B0B0B] dark:text-white hover:border-[#FFBF00]/70"
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    active
                      ? "bg-[#0B0B0B]/10 text-[#0B0B0B]"
                      : "bg-white dark:bg-[#222222] border border-[#E5E7EB] dark:border-[#303030] text-[#0B0B0B] dark:text-[#FFBF00]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                {active && (
                  <span className="w-5 h-5 rounded-full bg-[#0B0B0B] text-[#FFBF00] flex items-center justify-center">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
              </div>
              <div>
                <p className="text-sm font-bold leading-tight">{opt.label}</p>
                <p
                  className={`text-xs mt-1 leading-snug ${
                    active ? "text-[#0B0B0B]/80 font-medium" : "text-[#4B5563] dark:text-[#9A9A9A]"
                  }`}
                >
                  {opt.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    );
  }

  // Default: "popover" pour le Header desktop
  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Changer le thème (Clair, Sombre, Auto)"
        aria-expanded={open}
        aria-haspopup="menu"
        title={
          activePref === "system"
            ? `Thème : Auto (${resolvedTheme === "light" ? "Clair" : "Sombre"})`
            : activePref === "light"
            ? "Thème : Clair"
            : "Thème : Sombre"
        }
        className="w-8 h-8 rounded-full flex items-center justify-center bg-[#F1F3F5] hover:bg-[#E5E7EB] dark:bg-[#181818] dark:hover:bg-[#222222] border border-[#E5E7EB] dark:border-[#2D2D2D] hover:border-[#FFBF00] dark:hover:border-[#FFBF00]/50 text-[#0B0B0B] dark:text-[#D4D4D4] dark:hover:text-white transition-all"
      >
        <ActiveIcon className="w-4 h-4" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Sélection du thème"
          className="absolute right-0 top-full mt-2 w-48 rounded-2xl bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#282828] shadow-xl p-1.5 z-50 animate-fade-in space-y-0.5"
        >
          <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#757575]">
            Apparence
          </p>
          {THEME_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = activePref === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  setTheme(opt.value);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs transition-colors ${
                  active
                    ? "bg-[#FFBF00] text-[#0B0B0B] font-bold"
                    : "text-[#0B0B0B] dark:text-[#D4D4D4] font-medium hover:bg-[#F3F4F6] dark:hover:bg-[#1E1E1E]"
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{opt.label}</span>
                </span>
                {active && <Check className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
