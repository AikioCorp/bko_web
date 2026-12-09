"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { X } from "lucide-react";

const DISMISS_STORAGE_KEY = "bko_open_in_app_banner_dismissed";
const ANDROID_PACKAGE = "studio.bamakopodcast.app";

interface OpenInAppBannerProps {
  /** Chemin relatif courant, ex: /podcasts/mon-emission ou /podcasts/mon-emission/episodes/ep-1 */
  deepLinkPath: string;
}

export function OpenInAppBanner({ deepLinkPath }: OpenInAppBannerProps) {
  const [dismissed, setDismissed] = useState(false);
  const fallbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(DISMISS_STORAGE_KEY) === "1") {
        setDismissed(true);
      }
    } catch {
      // sessionStorage indisponible (navigation privée stricte)
    }

    return () => {
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
      }
    };
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_STORAGE_KEY, "1");
    } catch {
      // noop
    }
  };

  const handleOpenInApp = () => {
    if (typeof window === "undefined") return;

    const normalizedPath = deepLinkPath.startsWith("/")
      ? deepLinkPath
      : `/${deepLinkPath}`;
    const origin = window.location.origin;
    const host = window.location.host;
    const fallbackUrl = `${origin}/app`;
    const ua = navigator.userAgent || "";

    const isAndroid = /Android/i.test(ua);
    const isIOS =
      /iPhone|iPad|iPod/i.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

    if (isAndroid) {
      // Intent Android : ouvre directement l'app si installée, sinon renvoie vers /app
      const intentUrl = `intent://${host}${normalizedPath}#Intent;scheme=https;package=${ANDROID_PACKAGE};S.browser_fallback_url=${encodeURIComponent(
        fallbackUrl
      )};end`;
      window.location.href = intentUrl;
      return;
    }

    if (isIOS) {
      let didLeavePage = false;

      const cleanup = () => {
        didLeavePage = true;
        if (fallbackTimerRef.current !== null) {
          window.clearTimeout(fallbackTimerRef.current);
          fallbackTimerRef.current = null;
        }
        document.removeEventListener("visibilitychange", onVisibilityChange);
        window.removeEventListener("pagehide", cleanup);
      };

      const onVisibilityChange = () => {
        if (document.hidden) cleanup();
      };

      document.addEventListener("visibilitychange", onVisibilityChange);
      window.addEventListener("pagehide", cleanup);

      // Tente d'ouvrir l'application via son schéma natif
      window.location.href = `bko://podcast${normalizedPath}`;

      // Si l'app n'est pas installée, redirection douce vers /app
      fallbackTimerRef.current = window.setTimeout(() => {
        document.removeEventListener("visibilitychange", onVisibilityChange);
        window.removeEventListener("pagehide", cleanup);
        if (!didLeavePage && !document.hidden) {
          window.location.href = fallbackUrl;
        }
      }, 1200);
      return;
    }

    window.location.href = fallbackUrl;
  };

  if (dismissed) return null;

  return (
    <div
      role="region"
      aria-label="Ouvrir dans l'app Bamako Podcast"
      className="md:hidden flex items-center gap-3 rounded-2xl border border-[#E5E7EB] dark:border-[#262626] bg-[#141414]/95 px-3 py-2.5 shadow-lg shadow-black/30"
    >
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Fermer le bandeau"
        className="shrink-0 p-1 -ml-0.5 rounded-lg text-[#7A7A7A] hover:text-white transition-colors"
      >
        <X className="w-4 h-4" />
      </button>

      <div className="shrink-0 w-9 h-9 rounded-xl overflow-hidden border border-[#FFBF00]/25 bg-[#F8F9FA] dark:bg-[#0B0B0B] p-0.5">
        <Image
          src="/brand/app-icon.png"
          alt="Bamako Podcast"
          width={36}
          height={36}
          className="w-full h-full object-contain rounded-lg"
        />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-white leading-tight truncate">
          Ouvrir dans l&apos;app Bamako Podcast
        </p>
        <p className="text-[11px] text-[#6B7280] dark:text-[#9A9A9A] leading-tight truncate mt-0.5">
          Écoute fluide et hors-ligne
        </p>
      </div>

      <button
        type="button"
        onClick={handleOpenInApp}
        className="shrink-0 rounded-full bg-[#FFBF00] hover:bg-[#e6ac00] active:scale-[0.98] text-[#0B0B0B] text-xs font-extrabold px-3.5 py-1.5 transition-all"
      >
        Ouvrir
      </button>
    </div>
  );
}
