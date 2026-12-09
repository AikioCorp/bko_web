"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { Sun, Moon, Check } from "lucide-react";
import { ResolvedTheme, useThemeStore } from "@/store/themeStore";

interface ThemeSwitcherProps {
  variant?: "popover" | "segmented" | "cards";
  className?: string;
}

/**
 * Triggers a smooth GSAP radial wave transition from the clicked control
 * while switching between Light and Dark themes.
 */
function animateThemeTransition(
  nextTheme: ResolvedTheme,
  originEl: HTMLElement | null,
  applyChange: () => void
) {
  if (typeof window === "undefined" || typeof document === "undefined") {
    applyChange();
    return;
  }

  const prefersReduced =
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
  if (prefersReduced) {
    applyChange();
    return;
  }

  let x = window.innerWidth / 2;
  let y = 32;
  if (originEl) {
    const rect = originEl.getBoundingClientRect();
    x = rect.left + rect.width / 2;
    y = rect.top + rect.height / 2;
  }

  const maxRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  const overlay = document.createElement("div");
  overlay.setAttribute("aria-hidden", "true");
  overlay.style.position = "fixed";
  overlay.style.inset = "0";
  overlay.style.zIndex = "99999";
  overlay.style.pointerEvents = "none";
  overlay.style.background =
    nextTheme === "dark"
      ? "radial-gradient(circle at center, rgba(255,191,0,0.14) 0%, rgba(11,11,11,0.32) 60%, rgba(11,11,11,0.12) 100%)"
      : "radial-gradient(circle at center, rgba(255,191,0,0.18) 0%, rgba(255,255,255,0.38) 60%, rgba(248,249,250,0.12) 100%)";
  overlay.style.clipPath = `circle(0px at ${x}px ${y}px)`;
  overlay.style.opacity = "0";
  document.body.appendChild(overlay);

  const root = document.documentElement;
  root.classList.add("bko-theme-transitioning");
  applyChange();

  const tl = gsap.timeline({
    onComplete: () => {
      overlay.remove();
      window.setTimeout(() => {
        root.classList.remove("bko-theme-transitioning");
      }, 120);
    },
  });

  tl.to(overlay, {
    opacity: 1,
    clipPath: `circle(${Math.ceil(maxRadius)}px at ${x}px ${y}px)`,
    duration: 0.52,
    ease: "sine.inOut",
  }).to(
    overlay,
    {
      opacity: 0,
      duration: 0.38,
      ease: "power2.out",
    },
    "-=0.18"
  );
}

export function ThemeSwitcher({
  variant = "popover",
  className = "",
}: ThemeSwitcherProps) {
  const { resolvedTheme, hydrated, setTheme } = useThemeStore();
  const iconRef = useRef<HTMLSpanElement>(null);

  const isDark = hydrated ? resolvedTheme === "dark" : false;

  const switchTo = (
    target: ResolvedTheme,
    originEl: HTMLElement | null
  ) => {
    if (hydrated && resolvedTheme === target) return;

    if (iconRef.current) {
      gsap.fromTo(
        iconRef.current,
        { rotate: target === "dark" ? -120 : 120, scale: 0.65 },
        { rotate: 0, scale: 1, duration: 0.5, ease: "back.out(1.7)" }
      );
    }

    animateThemeTransition(target, originEl, () => {
      setTheme(target);
    });
  };

  // Sidebar / Drawer modern 2-state pill switch (Clair / Sombre)
  if (variant === "segmented") {
    return (
      <div
        role="group"
        aria-label="Mode d'affichage"
        className={`relative grid grid-cols-2 p-1 rounded-full bg-[#F1F3F5] dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#242424] ${className}`}
      >
        {/* Sliding pill indicator */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-[#FFBF00] shadow-sm transition-transform duration-300 ease-out ${
            isDark ? "translate-x-full" : "translate-x-0"
          }`}
        />
        <button
          type="button"
          aria-pressed={!isDark}
          onClick={(e) => switchTo("light", e.currentTarget)}
          className={`relative z-10 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-full text-xs font-bold transition-colors ${
            !isDark
              ? "text-[#0B0B0B]"
              : "text-[#6B7280] dark:text-[#9A9A9A] hover:text-[#0B0B0B] dark:hover:text-white"
          }`}
        >
          <Sun className="w-3.5 h-3.5 shrink-0" />
          <span>Clair</span>
        </button>
        <button
          type="button"
          aria-pressed={isDark}
          onClick={(e) => switchTo("dark", e.currentTarget)}
          className={`relative z-10 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-full text-xs font-bold transition-colors ${
            isDark
              ? "text-[#0B0B0B]"
              : "text-[#6B7280] dark:text-[#9A9A9A] hover:text-[#0B0B0B] dark:hover:text-white"
          }`}
        >
          <Moon className="w-3.5 h-3.5 shrink-0" />
          <span>Sombre</span>
        </button>
      </div>
    );
  }

  // Settings page: 2 clean cards (Clair / Sombre)
  if (variant === "cards") {
    const cards: {
      value: ResolvedTheme;
      label: string;
      description: string;
      icon: React.ComponentType<{ className?: string }>;
    }[] = [
      {
        value: "light",
        label: "Mode clair",
        description: "Fond lumineux, contrastes nets et accents jaune or.",
        icon: Sun,
      },
      {
        value: "dark",
        label: "Mode sombre",
        description: "Interface sombre confortable pour l'écoute nocturne.",
        icon: Moon,
      },
    ];

    return (
      <div
        role="radiogroup"
        aria-label="Thème de l'interface"
        className={`grid grid-cols-1 sm:grid-cols-2 gap-3 ${className}`}
      >
        {cards.map((opt) => {
          const Icon = opt.icon;
          const active = (isDark ? "dark" : "light") === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={(e) => switchTo(opt.value, e.currentTarget)}
              className={`text-left p-4 rounded-2xl border transition-all flex flex-col gap-2.5 ${
                active
                  ? "border-[#FFBF00] bg-[#FFBF00]/12 dark:bg-[#FFBF00]/10 ring-1 ring-[#FFBF00]/40"
                  : "border-[#E5E7EB] dark:border-[#242424] bg-white dark:bg-[#141414] hover:border-[#D1D5DB] dark:hover:border-[#333333]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    active
                      ? "bg-[#FFBF00] text-[#0B0B0B]"
                      : "bg-[#F3F4F6] dark:bg-[#1F1F1F] text-[#4B5563] dark:text-[#9A9A9A]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                {active && (
                  <span className="w-5 h-5 rounded-full bg-[#FFBF00] text-[#0B0B0B] flex items-center justify-center">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
              </div>
              <div>
                <p className="text-sm font-bold text-[#0B0B0B] dark:text-white">
                  {opt.label}
                </p>
                <p className="text-xs text-[#6B7280] dark:text-[#8E8E8E] mt-0.5 leading-relaxed">
                  {opt.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    );
  }

  // Header default: sleek modern sliding toggle switch (no dropdown, no Auto)
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "Passer en mode clair" : "Passer en mode sombre"}
      title={isDark ? "Passer en mode clair" : "Passer en mode sombre"}
      onClick={(e) => switchTo(isDark ? "light" : "dark", e.currentTarget)}
      className={`group relative inline-flex items-center w-[62px] h-[34px] p-1 rounded-full border transition-colors shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00] ${
        isDark
          ? "bg-[#161616] border-[#2C2C2C] hover:border-[#FFBF00]/50"
          : "bg-[#F1F3F5] border-[#E5E7EB] hover:border-[#FFBF00]"
      } ${className}`}
    >
      {/* Background Sun & Moon hints */}
      <span
        aria-hidden="true"
        className="w-full flex items-center justify-between px-1.5 pointer-events-none"
      >
        <Sun className="w-3.5 h-3.5 text-[#9E6500] opacity-50" />
        <Moon className="w-3.5 h-3.5 text-[#9CA3AF] opacity-60" />
      </span>

      {/* Sliding Gold Thumb */}
      <span
        className={`absolute top-1 left-1 w-[24px] h-[24px] rounded-full bg-[#FFBF00] text-[#0B0B0B] flex items-center justify-center shadow-sm transition-transform duration-300 ease-out ${
          isDark ? "translate-x-[28px]" : "translate-x-0"
        }`}
      >
        <span ref={iconRef} className="flex items-center justify-center">
          {isDark ? (
            <Moon className="w-3.5 h-3.5 stroke-[2.4]" />
          ) : (
            <Sun className="w-3.5 h-3.5 stroke-[2.4]" />
          )}
        </span>
      </span>
    </button>
  );
}
