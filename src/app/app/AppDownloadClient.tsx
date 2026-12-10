"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ExternalLink,
  Headphones,
  Loader2,
  Smartphone,
  Sparkles,
  WifiOff,
} from "lucide-react";

type DetectedPlatform = "unknown" | "ios" | "android" | "desktop";

interface AppDownloadClientProps {
  appStoreUrl: string;
  playStoreUrl: string;
}

function detectPlatform(): DetectedPlatform {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent || "";
  const isAndroid = /Android/i.test(ua);
  if (isAndroid) return "android";

  const isIOS =
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (isIOS) return "ios";

  return "desktop";
}

function AppleIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.06.62-2.72 1.4-.58.68-1.1 1.78-.96 2.84 1.04.08 2.09-.52 2.72-1.3z" />
    </svg>
  );
}

function PlayStoreIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M3.609 1.814L13.792 12 3.61 22.186a1.96 1.96 0 0 1-.61-1.423V3.237c0-.547.224-1.053.609-1.423zm11.244 11.244l2.302 2.302-10.937 6.333 8.635-8.635zm3.199-3.198l2.807 1.626a1.15 1.15 0 0 1 0 1.988l-2.808 1.626L15.206 12l2.846-2.14zM6.218 2.307l10.937 6.333-2.302 2.302-8.635-8.635z" />
    </svg>
  );
}

export function AppDownloadClient({
  appStoreUrl,
  playStoreUrl,
}: AppDownloadClientProps) {
  const [platform, setPlatform] = useState<DetectedPlatform>("unknown");
  const [redirectTarget, setRedirectTarget] = useState<{
    storeName: string;
    url: string;
  } | null>(null);

  useEffect(() => {
    const detected = detectPlatform();
    setPlatform(detected);

    let target: { storeName: string; url: string } | null = null;
    if (detected === "ios" && appStoreUrl) {
      target = { storeName: "l'App Store", url: appStoreUrl };
    } else if (detected === "android" && playStoreUrl) {
      target = { storeName: "Google Play", url: playStoreUrl };
    }

    if (!target) return;

    setRedirectTarget(target);
    const timer = window.setTimeout(() => {
      window.location.href = target!.url;
    }, 400);

    return () => window.clearTimeout(timer);
  }, [appStoreUrl, playStoreUrl]);

  const isIosRecommended = platform === "ios";
  const isAndroidRecommended = platform === "android";

  return (
    <section className="relative min-h-[calc(100vh-10rem)] flex items-center justify-center px-4 sm:px-6 py-10 sm:py-16 overflow-hidden">
      {/* Lueur dorée discrète en arrière-plan */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full bg-[#FFBF00]/[0.07] blur-[120px]"
      />

      <div className="relative z-10 w-full max-w-2xl mx-auto">
        <div className="rounded-3xl border border-[#E5E7EB] dark:border-[#262626] bg-white dark:bg-[#121212]/95 backdrop-blur-xl p-6 sm:p-10 shadow-xl shadow-black/[0.06] dark:shadow-2xl dark:shadow-black/40">
          {/* En-tête identité Bamako Podcast */}
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-6">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-[22px] overflow-hidden border border-[#FFBF00]/40 dark:border-[#FFBF00]/30 bg-[#0B0B0B] p-1.5 shadow-lg shadow-[#FFBF00]/15 dark:shadow-[#FFBF00]/10">
                <Image
                  src="/brand/app-icon.png"
                  alt="Application Bamako Podcast"
                  width={96}
                  height={96}
                  priority
                  className="w-full h-full object-contain rounded-2xl"
                />
              </div>
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 rounded-full bg-white dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#2E2E2E] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#9E6500] dark:text-[#FFBF00] shadow-sm whitespace-nowrap">
                <Smartphone className="w-3 h-3" />
                Mobile
              </span>
            </div>

            <h1 className="font-headline text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0B0B0B] dark:text-white">
              Bamako Podcast{" "}
              <span className="text-[#9E6500] dark:text-[#FFBF00]">
                dans votre poche
              </span>
            </h1>

            <p className="mt-3 max-w-lg text-sm sm:text-base text-[#4B5563] dark:text-[#B8B8B8] leading-relaxed">
              Retrouvez les meilleurs podcasts du Mali et d&apos;Afrique sur
              iPhone et Android, ou commencez à écouter tout de suite sur le
              Web.
            </p>
          </div>

          {/* Bandeau de redirection automatique si mobile + lien configuré */}
          {redirectTarget && (
            <div
              role="status"
              aria-live="polite"
              className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-[#FFBF00]/40 dark:border-[#FFBF00]/35 bg-[#FFBF00]/10 px-4 py-3.5 text-sm text-[#0B0B0B] dark:text-white"
            >
              <div className="flex items-center gap-2.5">
                <Loader2 className="w-4 h-4 text-[#9E6500] dark:text-[#FFBF00] animate-spin shrink-0" />
                <span>
                  Redirection vers <strong>{redirectTarget.storeName}</strong>…
                </span>
              </div>
              <a
                href={redirectTarget.url}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9E6500] dark:text-[#FFBF00] hover:text-[#7A4E00] dark:hover:text-[#FFD24D] underline underline-offset-4 shrink-0"
              >
                <span>Ouvrir maintenant</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {/* Boutons App Store & Google Play */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* App Store */}
            {appStoreUrl ? (
              <a
                href={appStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`group flex items-center justify-between gap-3 rounded-2xl border px-5 py-4 transition-all ${
                  isIosRecommended
                    ? "border-[#FFBF00] bg-[#FFFBEB] hover:bg-[#FEF3C7]/60 dark:bg-[#1A1A1A] dark:hover:bg-[#222222]"
                    : "border-[#E5E7EB] bg-[#F8F9FA] hover:border-[#FFBF00] hover:bg-white dark:border-[#2A2A2A] dark:bg-[#181818] dark:hover:border-[#FFBF00]/60 dark:hover:bg-[#1F1F1F]"
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-black/[0.06] dark:bg-white/10 text-[#0B0B0B] dark:text-white flex items-center justify-center shrink-0 group-hover:bg-[#FFBF00] group-hover:text-[#0B0B0B] transition-colors">
                    <AppleIcon className="w-6 h-6" />
                  </div>
                  <div className="text-left min-w-0">
                    <span className="block text-[11px] text-[#6B7280] dark:text-[#A1A1AA] leading-tight">
                      Télécharger sur
                    </span>
                    <span className="block font-headline text-base font-bold text-[#0B0B0B] dark:text-white leading-tight mt-0.5">
                      App Store
                    </span>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-[#6B7280] dark:text-[#757575] group-hover:text-[#9E6500] dark:group-hover:text-[#FFBF00] shrink-0 transition-colors" />
              </a>
            ) : (
              <div
                aria-disabled="true"
                className={`flex items-center justify-between gap-3 rounded-2xl border px-5 py-4 select-none ${
                  isIosRecommended
                    ? "border-[#FFBF00]/50 bg-[#FFFBEB]/60 dark:border-[#FFBF00]/40 dark:bg-[#171717]"
                    : "border-[#E5E7EB] bg-[#F8F9FA] dark:border-[#242424] dark:bg-[#161616]"
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0 opacity-85 dark:opacity-75">
                  <div className="w-11 h-11 rounded-xl bg-black/[0.05] dark:bg-white/[0.06] text-[#374151] dark:text-white/80 flex items-center justify-center shrink-0">
                    <AppleIcon className="w-6 h-6" />
                  </div>
                  <div className="text-left min-w-0">
                    <span className="block font-headline text-base font-bold text-[#0B0B0B] dark:text-white leading-tight">
                      App Store
                    </span>
                    <span className="inline-flex items-center mt-1 rounded-full bg-[#FFBF00]/15 border border-[#FFBF00]/30 dark:border-[#FFBF00]/25 px-2 py-0.5 text-[10px] font-semibold text-[#9E6500] dark:text-[#FFBF00]">
                      Bientôt disponible
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Google Play */}
            {playStoreUrl ? (
              <a
                href={playStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`group flex items-center justify-between gap-3 rounded-2xl border px-5 py-4 transition-all ${
                  isAndroidRecommended
                    ? "border-[#FFBF00] bg-[#FFFBEB] hover:bg-[#FEF3C7]/60 dark:bg-[#1A1A1A] dark:hover:bg-[#222222]"
                    : "border-[#E5E7EB] bg-[#F8F9FA] hover:border-[#FFBF00] hover:bg-white dark:border-[#2A2A2A] dark:bg-[#181818] dark:hover:border-[#FFBF00]/60 dark:hover:bg-[#1F1F1F]"
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-black/[0.06] dark:bg-white/10 text-[#0B0B0B] dark:text-white flex items-center justify-center shrink-0 group-hover:bg-[#FFBF00] group-hover:text-[#0B0B0B] transition-colors">
                    <PlayStoreIcon className="w-5 h-5" />
                  </div>
                  <div className="text-left min-w-0">
                    <span className="block text-[11px] text-[#6B7280] dark:text-[#A1A1AA] leading-tight">
                      Disponible sur
                    </span>
                    <span className="block font-headline text-base font-bold text-[#0B0B0B] dark:text-white leading-tight mt-0.5">
                      Google Play
                    </span>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-[#6B7280] dark:text-[#757575] group-hover:text-[#9E6500] dark:group-hover:text-[#FFBF00] shrink-0 transition-colors" />
              </a>
            ) : (
              <div
                aria-disabled="true"
                className={`flex items-center justify-between gap-3 rounded-2xl border px-5 py-4 select-none ${
                  isAndroidRecommended
                    ? "border-[#FFBF00]/50 bg-[#FFFBEB]/60 dark:border-[#FFBF00]/40 dark:bg-[#171717]"
                    : "border-[#E5E7EB] bg-[#F8F9FA] dark:border-[#242424] dark:bg-[#161616]"
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0 opacity-85 dark:opacity-75">
                  <div className="w-11 h-11 rounded-xl bg-black/[0.05] dark:bg-white/[0.06] text-[#374151] dark:text-white/80 flex items-center justify-center shrink-0">
                    <PlayStoreIcon className="w-5 h-5" />
                  </div>
                  <div className="text-left min-w-0">
                    <span className="block font-headline text-base font-bold text-[#0B0B0B] dark:text-white leading-tight">
                      Google Play
                    </span>
                    <span className="inline-flex items-center mt-1 rounded-full bg-[#FFBF00]/15 border border-[#FFBF00]/30 dark:border-[#FFBF00]/25 px-2 py-0.5 text-[10px] font-semibold text-[#9E6500] dark:text-[#FFBF00]">
                      Bientôt disponible
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bouton principal : Écouter sur le Web */}
          <div className="mt-5">
            <Link
              href="/"
              className="w-full inline-flex items-center justify-center gap-2.5 rounded-2xl bg-[#FFBF00] hover:bg-[#E5AB00] active:bg-[#CC9900] text-[#0B0B0B] font-headline font-bold text-sm sm:text-base px-6 py-4 transition-colors shadow-sm"
            >
              <Headphones className="w-5 h-5 shrink-0" />
              <span>Écouter sur le Web</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </Link>
          </div>

          {/* 3 points forts simples */}
          <div className="mt-8 pt-6 border-t border-[#E5E7EB] dark:border-[#1F1F23] grid grid-cols-1 sm:grid-cols-3 gap-3 text-center sm:text-left">
            <div className="rounded-2xl bg-[#F8F9FA] dark:bg-[#161618] border border-[#E5E7EB] dark:border-[#222226] p-3.5 flex sm:flex-col items-center sm:items-start gap-3 sm:gap-1.5">
              <Headphones className="w-4 h-4 text-[#9E6500] dark:text-[#FFBF00] shrink-0" />
              <div>
                <p className="text-xs font-semibold text-[#0B0B0B] dark:text-white">
                  Audio &amp; Vidéo
                </p>
                <p className="text-[11px] text-[#4B5563] dark:text-[#8E8E93]">
                  Des émissions locales en français et bambara.
                </p>
              </div>
            </div>
            <div className="rounded-2xl bg-[#F8F9FA] dark:bg-[#161618] border border-[#E5E7EB] dark:border-[#222226] p-3.5 flex sm:flex-col items-center sm:items-start gap-3 sm:gap-1.5">
              <WifiOff className="w-4 h-4 text-[#9E6500] dark:text-[#FFBF00] shrink-0" />
              <div>
                <p className="text-xs font-semibold text-[#0B0B0B] dark:text-white">
                  Écoute hors ligne
                </p>
                <p className="text-[11px] text-[#4B5563] dark:text-[#8E8E93]">
                  Emportez vos épisodes même sans connexion.
                </p>
              </div>
            </div>
            <div className="rounded-2xl bg-[#F8F9FA] dark:bg-[#161618] border border-[#E5E7EB] dark:border-[#222226] p-3.5 flex sm:flex-col items-center sm:items-start gap-3 sm:gap-1.5">
              <Sparkles className="w-4 h-4 text-[#9E6500] dark:text-[#FFBF00] shrink-0" />
              <div>
                <p className="text-xs font-semibold text-[#0B0B0B] dark:text-white">
                  Accès gratuit
                </p>
                <p className="text-[11px] text-[#4B5563] dark:text-[#8E8E93]">
                  Découvrez et suivez vos créateurs préférés.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
