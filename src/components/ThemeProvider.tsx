"use client";

import { useEffect } from "react";
import {
  THEME_STORAGE_KEY,
  isValidThemePreference,
  useThemeStore,
} from "@/store/themeStore";

export function ThemeProvider() {
  const hydrate = useThemeStore((s) => s.hydrate);
  const syncFromSystem = useThemeStore((s) => s.syncFromSystem);
  const setTheme = useThemeStore((s) => s.setTheme);

  useEffect(() => {
    hydrate();

    if (typeof window === "undefined") return;

    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    const handleMediaChange = () => {
      syncFromSystem();
    };
    mq?.addEventListener?.("change", handleMediaChange);

    const handleStorage = (e: StorageEvent) => {
      if (e.key !== THEME_STORAGE_KEY) return;
      const next = isValidThemePreference(e.newValue) ? e.newValue : "system";
      setTheme(next);
    };
    window.addEventListener("storage", handleStorage);

    return () => {
      mq?.removeEventListener?.("change", handleMediaChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, [hydrate, syncFromSystem, setTheme]);

  return null;
}
