"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import useSWR from "swr";
import { gsap } from "gsap";
import {
  Radio,
  LayoutDashboard,
  Settings,
  PlusCircle,
  BarChart3,
  Headphones,
  Mic2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ArrowLeft,
  User,
  ShieldCheck,
  Menu,
  X,
  Video,
  Rss,
  Sparkles,
  Calendar,
  Clapperboard,
} from "lucide-react";
import { fetchApi } from "@/lib/api";
import { NotificationBell } from "@/components/NotificationBell";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";

const fetcher = (url: string) => fetchApi(url).then((res) => res.data);

function getBreadcrumbLabel(pathname: string | null): string {
  if (!pathname || pathname === "/studio") return "Vue d'ensemble";
  if (pathname === "/studio/podcasts") return "Mes émissions";
  if (pathname === "/studio/podcasts/new") return "Nouvelle émission";
  if (/^\/studio\/podcasts\/[^/]+\/episodes\/new$/.test(pathname)) return "Nouvel épisode";
  if (/^\/studio\/podcasts\/[^/]+\/rss$/.test(pathname)) return "Flux RSS";
  if (/^\/studio\/podcasts\/[^/]+\/youtube$/.test(pathname)) return "Chaîne YouTube";
  if (/^\/studio\/podcasts\/[^/]+$/.test(pathname)) return "Gestion d'émission";
  if (pathname === "/studio/episodes") return "Mes épisodes";
  if (pathname === "/creator/clips") return "Mes clips";
  if (pathname === "/studio/episodes/new") return "Nouvel épisode";
  if (/^\/studio\/episodes\/[^/]+\/edit$/.test(pathname)) return "Édition d'épisode";
  if (/^\/studio\/episodes\/[^/]+\/transcript$/.test(pathname)) return "Transcription";
  if (pathname === "/studio/analytics") return "Statistiques";
  if (pathname === "/studio/import-rss") return "Importer un flux RSS";
  if (pathname === "/studio/import-youtube") return "Connecter YouTube";
  if (pathname === "/studio/settings") return "Paramètres Studio";
  if (pathname === "/studio/profile") return "Profil & Compte";
  if (pathname === "/studio/claims") return "Revendications";
  if (pathname === "/studio/pricing") return "Offres & accès";
  if (pathname === "/studio/onboarding") return "Activation Studio";
  return "Studio";
}

export function StudioShell({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [isMobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const sidebarRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const { data: creatorProfile } = useSWR("/me/creator-profile", fetcher, {
    revalidateOnFocus: false,
  });

  useEffect(() => {
    if (sidebarRef.current && window.innerWidth >= 768) {
      gsap.to(sidebarRef.current, {
        width: isSidebarOpen ? 264 : 76,
        duration: 0.3,
        ease: "power3.inOut",
      });
    }
  }, [isSidebarOpen]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const isNavItemActive = (href: string, exact?: boolean) => {
    if (!pathname) return false;
    if (exact) return pathname === href;
    if (href === "/studio/podcasts") {
      return (
        pathname === "/studio/podcasts" ||
        (pathname.startsWith("/studio/podcasts/") && pathname !== "/studio/podcasts/new")
      );
    }
    if (href === "/studio/episodes") {
      return (
        pathname === "/studio/episodes" ||
        (pathname.startsWith("/studio/episodes/") && pathname !== "/studio/episodes/new")
      );
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const mainNav = [
    { name: "Vue d'ensemble", href: "/studio", icon: LayoutDashboard, exact: true },
    { name: "Mes Podcasts", href: "/studio/podcasts", icon: Radio },
    { name: "Mes Épisodes", href: "/studio/episodes", icon: Headphones },
    { name: "Clips", href: "/creator/clips", icon: Clapperboard },
    { name: "Statistiques", href: "/studio/analytics", icon: BarChart3 },
  ];

  const creationNav = [
    { name: "Nouvel Épisode", href: "/studio/episodes/new", icon: PlusCircle, exact: true },
    { name: "Nouvelle Émission", href: "/studio/podcasts/new", icon: Mic2, exact: true },
    { name: "Importer un flux RSS", href: "/studio/import-rss", icon: Rss, exact: true },
    { name: "Connecter YouTube", href: "/studio/import-youtube", icon: Video, exact: true },
  ];

  const configNav = [
    { name: "Paramètres Studio", href: "/studio/settings", icon: Settings, exact: true },
    { name: "Profil & Compte", href: "/studio/profile", icon: User, exact: true },
    { name: "Revendications", href: "/studio/claims", icon: ShieldCheck, exact: true },
    { name: "Offres & accès", href: "/studio/pricing", icon: Sparkles, exact: true },
  ];

  const expanded = isSidebarOpen || isMobileMenuOpen;

  const renderNavLink = (item: {
    name: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    exact?: boolean;
  }) => {
    const isActive = isNavItemActive(item.href, item.exact);
    const Icon = item.icon;

    return (
      <Link
        key={item.href}
        href={item.href}
        title={item.name}
        aria-current={isActive ? "page" : undefined}
        className={`group flex items-center gap-3 rounded-xl text-[13px] transition-all duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBF00]/70 ${
          expanded ? "px-3 py-2.5" : "px-0 py-2.5 justify-center"
        } ${
          isActive
            ? "bg-[#18181B] text-white font-semibold ring-1 ring-inset ring-[#FFBF00]/20"
            : "text-[#A1A1AA] font-medium hover:bg-[#141417] hover:text-white"
        }`}
      >
        <Icon
          className={`w-[17px] h-[17px] shrink-0 transition-colors ${
            isActive ? "text-[#FFBF00]" : "text-[#71717A] group-hover:text-[#D4D4D8]"
          }`}
        />
        {expanded && (
          <>
            <span className="truncate flex-1">{item.name}</span>
            {isActive && (
              <span
                aria-hidden="true"
                className="w-1.5 h-1.5 rounded-full bg-[#FFBF00] shrink-0"
              />
            )}
          </>
        )}
      </Link>
    );
  };

  return (
    <div className="flex h-screen w-full bg-[#F8F9FA] dark:bg-[#09090B] text-[#F4F4F5] font-sans overflow-hidden selection:bg-[#FFBF00] selection:text-[#09090B]">
      {/* Mobile Drawer Backdrop */}
      {isMobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-40 md:hidden transition-opacity"
        />
      )}

      {/* Studio Sidebar (Desktop + Mobile Drawer) */}
      <aside
        ref={sidebarRef}
        className={`fixed md:relative inset-y-0 left-0 z-50 md:z-20 flex flex-col h-full bg-[#0E0E11] border-r border-[#1F1F23] shrink-0 transition-transform md:transition-none duration-300 ${
          isMobileMenuOpen ? "translate-x-0 w-72" : "-translate-x-full md:translate-x-0"
        } ${isSidebarOpen ? "md:w-[264px]" : "md:w-[76px]"}`}
      >
        {/* Brand Header */}
        <div className="flex items-center h-16 px-4 shrink-0 justify-between border-b border-[#E5E7EB] dark:border-[#1C1C20]">
          <Link
            href="/studio"
            className="flex items-center gap-3 overflow-hidden whitespace-nowrap group"
          >
            <div className="w-9 h-9 rounded-xl bg-[#FFBF00] flex items-center justify-center shrink-0">
              <Headphones className="w-[18px] h-[18px] text-[#09090B]" />
            </div>
            {expanded && (
              <div className="flex flex-col min-w-0">
                <span className="font-headline font-bold tracking-tight text-white text-[15px] leading-tight group-hover:text-[#FFBF00] transition-colors">
                  Bamako Studio
                </span>
                <span className="text-[10px] font-semibold text-[#71717A] tracking-[0.14em] uppercase">
                  Espace Créateur
                </span>
              </div>
            )}
          </Link>

          <button
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden p-1.5 rounded-lg text-[#6B7280] dark:text-[#A1A1AA] hover:text-white hover:bg-[#18181B]"
            aria-label="Fermer le menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Creator Identity Card */}
        {expanded && (
          <div className="px-3 pt-3.5 pb-1 shrink-0">
            <div className="p-2.5 rounded-2xl bg-white dark:bg-[#141417] border border-[#E5E7EB] dark:border-[#222227] flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] shrink-0 overflow-hidden flex items-center justify-center text-xs font-bold text-[#FFBF00]">
                {creatorProfile?.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={creatorProfile.avatar}
                    alt={creatorProfile.displayName || "Créateur"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  creatorProfile?.displayName?.slice(0, 2).toUpperCase() || "BK"
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-white truncate block">
                    {creatorProfile?.displayName || "Studio Créateur"}
                  </span>
                  <ShieldCheck className="w-3.5 h-3.5 text-[#FFBF00] shrink-0" />
                </div>
                {creatorProfile?.slug ? (
                  <Link
                    href={`/creators/${creatorProfile.slug}`}
                    target="_blank"
                    className="text-[11px] text-[#71717A] hover:text-[#FFBF00] flex items-center gap-1 transition-colors mt-0.5 truncate"
                  >
                    <span>Page publique</span>
                    <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                  </Link>
                ) : (
                  <span className="text-[11px] text-[#71717A] block truncate">
                    Espace actif
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Navigation Sections */}
        <nav
          aria-label="Navigation Studio"
          className="flex-1 overflow-y-auto py-4 px-3 flex flex-col gap-6 no-scrollbar"
        >
          {/* Section 1: Pilotage */}
          <div className="flex flex-col gap-1">
            {expanded && (
              <span className="text-[10px] font-semibold text-[#52525B] uppercase tracking-[0.14em] px-3 mb-1">
                Tableau de bord
              </span>
            )}
            {mainNav.map(renderNavLink)}
          </div>

          {/* Section 2: Création & Imports */}
          <div className="flex flex-col gap-1">
            {expanded && (
              <span className="text-[10px] font-semibold text-[#52525B] uppercase tracking-[0.14em] px-3 mb-1">
                Création & Imports
              </span>
            )}
            {creationNav.map(renderNavLink)}
          </div>

          {/* Section 3: Paramètres */}
          <div className="flex flex-col gap-1">
            {expanded && (
              <span className="text-[10px] font-semibold text-[#52525B] uppercase tracking-[0.14em] px-3 mb-1">
                Espace & Compte
              </span>
            )}
            {configNav.map(renderNavLink)}
          </div>
        </nav>

        {/* Bottom Actions */}
        <div className="p-3 border-t border-[#E5E7EB] dark:border-[#1C1C20] shrink-0 flex flex-col gap-1.5">
          {expanded && (
            <div className="pb-1">
              <ThemeSwitcher variant="segmented" />
            </div>
          )}
          <Link
            href="/studio-booking"
            title="Réserver le studio physique"
            className={`flex items-center gap-3 rounded-xl text-xs font-medium text-[#D4D4D8] bg-[#141417] hover:bg-[#18181B] border border-[#222227] hover:border-[#FFBF00]/35 transition-colors whitespace-nowrap ${
              expanded ? "px-3 py-2.5" : "px-0 py-2.5 justify-center"
            }`}
          >
            <Calendar className="w-4 h-4 shrink-0 text-[#FFBF00]" />
            {expanded && <span className="truncate">Réserver le studio</span>}
          </Link>

          <Link
            href="/"
            title="Retour au site public"
            className={`flex items-center gap-3 rounded-xl text-xs font-medium text-[#71717A] hover:text-white hover:bg-[#141417] transition-colors whitespace-nowrap ${
              expanded ? "px-3 py-2" : "px-0 py-2 justify-center"
            }`}
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            {expanded && <span>Retour au site public</span>}
          </Link>

          <button
            onClick={() => setSidebarOpen(!isSidebarOpen)}
            className="hidden md:flex items-center justify-center w-full h-8 rounded-xl hover:bg-[#18181B] transition-colors text-[#52525B] hover:text-white"
            aria-label={isSidebarOpen ? "Réduire le menu latéral" : "Agrandir le menu latéral"}
          >
            {isSidebarOpen ? (
              <ChevronLeft className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#F8F9FA] dark:bg-[#09090B] relative overflow-hidden">
        {/* Top Header */}
        <header className="h-16 shrink-0 flex items-center justify-between px-4 md:px-8 border-b border-[#E5E7EB] dark:border-[#1C1C20] bg-white/90 dark:bg-[#09090B]/90 backdrop-blur-md z-10 sticky top-0">
          {/* Left: Mobile Toggle & Breadcrumbs */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-xl text-[#6B7280] dark:text-[#A1A1AA] hover:text-white hover:bg-[#18181B]"
              aria-label="Ouvrir le menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-xs md:text-[13px] min-w-0">
              <Link
                href="/studio"
                className="font-semibold text-[#71717A] hover:text-white transition-colors shrink-0"
              >
                Studio
              </Link>
              <span className="text-[#3F3F46]">/</span>
              <span className="font-semibold text-white truncate">
                {getBreadcrumbLabel(pathname)}
              </span>
            </div>
          </div>

          {/* Right: Quick Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <NotificationBell align="right" allHref="/notifications" />

            {creatorProfile?.slug && (
              <Link
                href={`/creators/${creatorProfile.slug}`}
                target="_blank"
                className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#27272A] bg-white dark:bg-[#141417] hover:bg-[#18181B] text-[#6B7280] dark:text-[#A1A1AA] hover:text-white text-xs font-medium transition-colors"
              >
                <span>Profil public</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}

            <Link
              href="/studio/podcasts/new"
              className="hidden lg:flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#27272A] bg-white dark:bg-[#141417] hover:bg-[#18181B] text-white text-xs font-semibold transition-colors"
            >
              <Mic2 className="w-3.5 h-3.5 text-[#FFBF00]" />
              <span>Nouvelle émission</span>
            </Link>

            <Link
              href="/studio/episodes/new"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] text-xs font-bold transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              <span className="hidden xs:inline">Publier un épisode</span>
              <span className="xs:hidden">Publier</span>
            </Link>
          </div>
        </header>

        {/* Scrollable Page Content */}
        <main
          ref={contentRef}
          className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-6 md:px-8 md:py-7 no-scrollbar relative"
        >
          <div className="w-full max-w-[1360px] mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
