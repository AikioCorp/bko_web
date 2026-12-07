"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, Bookmark, User } from "lucide-react";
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
  
  if (pathname.startsWith("/admin") || pathname.startsWith("/studio")) {
    return <>{children}</>;
  }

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
            <div className="relative z-10 h-full bg-[#0F0F0F] border-r border-[#1F1F1F]">
              <Suspense fallback={null}>
                <Sidebar />
              </Suspense>
            </div>
          </div>
        )}

        {/* Right Main Column with Sticky Header & Scrollable Content */}
        <div data-app-main-col className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-[#0B0B0B] print:block print:h-auto print:overflow-visible print:bg-white">
          <div className="print:hidden">
            <Suspense fallback={null}><Header onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)} /></Suspense>
          </div>

          <div data-app-scroll ref={scrollRef} className="flex-1 overflow-y-auto relative scrollbar-thin scrollbar-thumb-[#262626] scrollbar-track-transparent print:overflow-visible print:h-auto">
            <main className="min-h-full pb-40 lg:pb-28 print:min-h-0 print:pb-0">
              {children}
            </main>
            <Footer />
          </div>
        </div>
      </div>

      {/* Navigation basse mobile (4 destinations alignées sur Bko_app) */}
      <nav
        aria-label="Navigation mobile"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-[#0F0F0F]/95 backdrop-blur-xl border-t border-[#1F1F1F] px-2 flex items-center justify-around select-none print:hidden"
      >
        {[
          { label: "Accueil", href: "/", icon: Home, active: pathname === "/" },
          {
            label: "Explorer",
            href: "/explore",
            icon: Compass,
            active: pathname.startsWith("/explore") || pathname.startsWith("/search"),
          },
          {
            label: "Bibliothèque",
            href: "/library",
            icon: Bookmark,
            active: pathname.startsWith("/library"),
          },
          {
            label: "Profil",
            href: "/profile",
            icon: User,
            active: pathname.startsWith("/profile"),
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-1 min-w-[64px] min-h-[48px] rounded-xl px-2 py-1 text-[11px] transition-colors ${
                item.active ? "text-[#FFBF00] font-bold" : "text-[#8E8E8E] font-medium hover:text-white"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Global Persistent Player */}
      <div className="print:hidden">
        <PersistentPlayer />
      </div>

    </>
  );
}
