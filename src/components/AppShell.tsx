"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, Folder, CircleUserRound, Clapperboard } from "lucide-react";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import { Footer } from "./Footer";
import { PersistentPlayer } from "./player/PersistentPlayer";
import { StudioShell } from "./studio/StudioShell";
import { AdminShell } from "./admin/AdminShell";
import { useAuthStore } from "@/store/authStore";
import { readPendingAction } from "@/store/authPromptStore";
import { fetchApi } from "@/lib/api";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";
  const scrollRef = useRef<HTMLDivElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) return;

    const sendPing = (activeSeconds: number) => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      fetchApi("/me/activity-ping", {
        method: "POST",
        body: JSON.stringify({
          activeSeconds,
          deviceType: "WEB",
          deviceName: "Navigateur Web",
        }),
      }).catch(() => {});
    };

    const initialTimer = setTimeout(() => sendPing(15), 4000);
    const interval = setInterval(() => sendPing(60), 60000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [isAuthenticated]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    const pending = readPendingAction();
    const currentUrl = window.location.pathname + window.location.search + window.location.hash;
    const top = pending?.returnUrl === currentUrl ? pending.scrollTop : 0;
    container.scrollTop = top;
    window.scrollTo(0, 0);
  }, [pathname]);
  
  if (pathname.startsWith("/admin") || pathname.startsWith("/studio") || pathname.startsWith("/creator")) {
    return <>{children}</>;
  }

  const isClipsPage = pathname === "/clips" || pathname.startsWith("/clips/");

  // Otherwise, use the standard public App Shell with music player
  return (
    <>
      <div data-app-shell className="flex flex-1 overflow-hidden print:block print:overflow-visible print:h-auto">
        {/* Left Sidebar (Desktop) */}
        <div className="hidden lg:block shrink-0 h-full print:hidden">
          <Suspense fallback={null}>
            <Sidebar />
          </Suspense>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex print:hidden">
            <div
              className="fixed inset-0 bg-black/70"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 h-full bg-white dark:bg-[#0F0F0F] border-r border-[#E5E7EB] dark:border-[#1F1F1F]">
              <Suspense fallback={null}>
                <Sidebar />
              </Suspense>
            </div>
          </div>
        )}

        {/* Right Main Column with Sticky Header & Scrollable Content */}
        <div data-app-main-col className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-[#F8F9FA] dark:bg-[#0B0B0B] print:block print:h-auto print:overflow-visible print:bg-white">
          <div className="print:hidden">
            <Suspense fallback={null}><Header onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)} /></Suspense>
          </div>

          <div
            data-app-scroll
            ref={scrollRef}
            className={`flex-1 relative scrollbar-thin scrollbar-thumb-[#262626] scrollbar-track-transparent print:overflow-visible print:h-auto ${
              isClipsPage ? "overflow-hidden" : "overflow-y-auto"
            }`}
          >
            <main className={isClipsPage ? "h-full" : "min-h-full pb-44 lg:pb-28 print:min-h-0 print:pb-0"}>
              {children}
            </main>
            {!isClipsPage && <Footer />}
          </div>
        </div>
      </div>

      {/* Navigation basse mobile flottante (AudioLivingBottomBar alignée sur Bko_app) */}
      {(() => {
        const navItems = [
          { label: "Accueil", href: "/", icon: Home, active: pathname === "/" },
          {
            label: "Clips",
            href: "/clips",
            icon: Clapperboard,
            active: pathname === "/clips" || pathname.startsWith("/clips/"),
          },
          {
            label: "Explorer",
            href: "/explore",
            icon: Compass,
            active: pathname.startsWith("/explore") || pathname.startsWith("/search"),
          },
          {
            label: "Bibliothèque",
            href: "/library",
            icon: Folder,
            active: pathname.startsWith("/library") || pathname.startsWith("/favorites"),
          },
          {
            label: "Profil",
            href: "/profile",
            icon: CircleUserRound,
            active: pathname.startsWith("/profile") || pathname.startsWith("/settings"),
          },
        ];
        const selectedIndex = navItems.findIndex((item) => item.active);

        return (
          <nav
            aria-label="Navigation mobile"
            className="lg:hidden fixed bottom-[calc(12px+env(safe-area-inset-bottom))] inset-x-3 z-40 mx-auto max-w-[560px] select-none print:hidden"
          >
            <div className="h-[68px] rounded-[34px] bg-white/95 dark:bg-[#121212]/95 backdrop-blur-xl border border-[#E5E7EB] dark:border-[#FFBF00]/20 p-1.5 shadow-[0_8px_28px_rgba(0,0,0,0.12)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.45)]">
              <div className="relative grid grid-cols-5 h-full">
                {selectedIndex >= 0 && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-1/5 rounded-[28px] bg-[#FFBF00] transition-transform duration-300 ease-out"
                    style={{ transform: `translateX(${selectedIndex * 100}%)` }}
                  />
                )}
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={item.active ? "page" : undefined}
                      className={`relative z-10 flex flex-col items-center justify-center gap-0.5 rounded-[28px] px-1 min-h-[48px] transition-colors ${
                        item.active
                          ? "text-[#0B0B0B] font-extrabold"
                          : "text-[#4B5563] dark:text-[#B8B8B8] font-semibold hover:text-[#0B0B0B] dark:hover:text-white"
                      }`}
                    >
                      <Icon className="w-[21px] h-[21px] shrink-0" strokeWidth={item.active ? 2.2 : 1.8} />
                      <span className="text-[10px] leading-tight truncate max-w-full">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </nav>
        );
      })()}

      {/* Global Persistent Player */}
      <div className="print:hidden">
        <PersistentPlayer />
      </div>

    </>
  );
}
