"use client";

import { create } from "zustand";

export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "bko-theme";

export function isValidThemePreference(value: unknown): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}

export function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined" || !window.matchMedia) return "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function resolveTheme(pref: ThemePreference): ResolvedTheme {
  return pref === "system" ? getSystemTheme() : pref;
}

export function applyThemeToDom(pref: ThemePreference): ResolvedTheme {
  const resolved = resolveTheme(pref);
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    root.classList.toggle("dark", resolved === "dark");
    root.classList.toggle("light", resolved === "light");
    root.dataset.theme = resolved;
    root.dataset.themePref = pref;
    root.style.colorScheme = resolved;
  }
  return resolved;
}

interface ThemeState {
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  hydrated: boolean;
  setTheme: (theme: ThemePreference) => void;
  hydrate: () => void;
  syncFromSystem: () => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: "system",
  resolvedTheme: "dark",
  hydrated: false,

  setTheme: (theme: ThemePreference) => {
    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(THEME_STORAGE_KEY, theme);
      }
    } catch {
      // Ignorer si localStorage est indisponible
    }
    const resolvedTheme = applyThemeToDom(theme);
    set({ theme, resolvedTheme, hydrated: true });
  },

  hydrate: () => {
    let stored: ThemePreference = "system";
    try {
      if (typeof window !== "undefined") {
        const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (isValidThemePreference(raw)) {
          stored = raw;
        }
      }
    } catch {
      // Ignorer si localStorage est indisponible
    }
    const resolvedTheme = applyThemeToDom(stored);
    set({ theme: stored, resolvedTheme, hydrated: true });
  },

  syncFromSystem: () => {
    const current = get().theme;
    if (current !== "system") return;
    const resolvedTheme = applyThemeToDom("system");
    set({ resolvedTheme });
  },
}));
