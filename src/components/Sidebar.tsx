"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import { normalizeLanguage } from "@/lib/catalog-filters";
import {
  Home,
  Compass,
  Bookmark,
  User,
  Radio,
  Smartphone,
  ShieldCheck,
  Sparkles,
  Mic,
  Crown,
  MessageCircle,
} from "lucide-react";
import { useConsoleAccess } from "@/hooks/useConsoleAccess";
import { AppDownloadModal } from "./modals/AppDownloadModal";
import { useAuthStore } from "@/store/authStore";

export const Sidebar: React.FC = () => {
  const pathname = usePathname() || "";
  const searchParams = useSearchParams();
  const activeLang = normalizeLanguage(searchParams.get("lang"));
  const withActiveLang = (href: string) => {
    if (activeLang === "ALL") return href;
    if (!["/", "/explore", "/podcasts"].includes(href)) return href;
    return `${href}?lang=${encodeURIComponent(activeLang)}`;
  };
  const { hasConsole, landing } = useConsoleAccess();
  const { user, isAuthenticated } = useAuthStore();

  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => setIsMounted(true), []);

  const isCreator =
    isMounted &&
    isAuthenticated &&
    Boolean(
      user?.roles?.includes("CREATOR") ||
        user?.roles?.includes("ADMIN") ||
        user?.permissions?.includes("publish:episodes")
    );

  const showConsole = hasConsole;
  const [isModalOpen, setIsModalOpen] = useState(false);

  // 4 destinations clés alignées sur le mobile (Apple Podcasts / Bko_app)
  const primaryNavItems = [
    { label: "Accueil", href: "/", icon: Home, exact: true },
    { label: "Explorer", href: "/explore", icon: Compass, exact: false },
    { label: "Bibliothèque", href: "/library", icon: Bookmark, exact: false },
    { label: "Profil", href: "/profile", icon: User, exact: false },
  ];

  // Liens secondaires propres et discrets (Studio, Contact, Création, Admin)
  const secondaryNavItems = [
    isCreator
      ? { label: "Espace Studio", href: "/studio", icon: Radio, exact: false }
      : { label: "Devenir créateur", href: "/become-creator", icon: Sparkles, exact: false },
    { label: "Tarifs studio", href: "/tarifs", icon: Mic, exact: false },
    { label: "Contact", href: "/contact", icon: MessageCircle, exact: true },
    ...(showConsole
      ? [{ label: "Administration", href: landing, icon: ShieldCheck, exact: false }]
      : []),
  ];

  const isPremiumActive = pathname === "/premium";

  const isItemActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    if (href === "/explore") {
      return pathname.startsWith("/explore") || pathname.startsWith("/search");
    }
    return pathname.startsWith(href);
  };

  return (
    <aside className="w-60 bg-[#0F0F0F] border-r border-[#1F1F1F] flex flex-col justify-between shrink-0 h-full p-4 overflow-y-auto scrollbar-none select-none">
      <div className="space-y-6">
        {/* Marque */}
        <div className="px-2 pt-1 pb-1">
          <Link href={withActiveLang("/")} className="inline-block focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00] rounded-lg">
            <Image
              src="/brand/logo.webp"
              alt="Bamako Podcast"
              width={150}
              height={46}
              className="w-auto h-10 object-contain"
              priority
            />
          </Link>
        </div>

        {/* Navigation principale (4 entrées clés) */}
        <nav aria-label="Navigation principale" className="flex flex-col gap-1">
          {primaryNavItems.map((item) => {
            const active = isItemActive(item.href, item.exact);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={withActiveLang(item.href)}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 min-h-[42px] px-3.5 py-2.5 rounded-xl text-[13px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00] ${
                  active
                    ? "bg-[#1C1C1C] text-[#FFBF00] font-bold"
                    : "text-[#C8C8C8] font-medium hover:text-white hover:bg-[#161616]"
                }`}
              >
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${
                    active ? "text-[#FFBF00]" : "text-[#888888]"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Accès secondaires discrets (Studio, Contact) */}
        <div className="pt-4 border-t border-[#1C1C1C] space-y-1.5">
          <p className="px-3.5 text-[10px] font-bold uppercase tracking-wider text-[#666666]">
            Studio &amp; Plus
          </p>
          <nav aria-label="Studio et liens secondaires" className="flex flex-col gap-0.5">
            {secondaryNavItems.map((item) => {
              const active = isItemActive(item.href, item.exact);
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 min-h-[38px] px-3.5 py-2 rounded-xl text-xs transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00] ${
                    active
                      ? "bg-[#1A1A1A] text-[#FFBF00] font-semibold"
                      : "text-[#9A9A9A] font-medium hover:text-white hover:bg-[#161616]"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? "text-[#FFBF00]" : "text-[#707070]"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}

            <Link
              href="/premium"
              aria-current={isPremiumActive ? "page" : undefined}
              className={`flex items-center justify-between gap-2 min-h-[38px] px-3.5 py-2 rounded-xl text-xs transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00] ${
                isPremiumActive
                  ? "bg-[#1A1A1A] text-[#FFBF00] font-semibold"
                  : "text-[#9A9A9A] font-medium hover:text-white hover:bg-[#161616]"
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Crown
                  className={`w-4 h-4 shrink-0 ${
                    isPremiumActive ? "text-[#FFBF00]" : "text-[#707070]"
                  }`}
                />
                <span className="truncate">Premium</span>
              </span>
              <span className="text-[10px] font-semibold text-[#8A8A8A]">Bientôt</span>
            </Link>
          </nav>
        </div>
      </div>

      {/* Pied discret : une seule entrée compacte pour l'application mobile */}
      <div className="pt-4 border-t border-[#1C1C1C] pb-24 lg:pb-20">
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#141414] hover:bg-[#1A1A1A] border border-[#222222] hover:border-[#323232] text-left transition-colors group"
        >
          <Smartphone className="w-4 h-4 text-[#FFBF00] shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-white group-hover:text-[#FFBF00] transition-colors truncate">
              Application mobile
            </p>
            <p className="text-[11px] text-[#7E7E7E] truncate">iOS &amp; Android</p>
          </div>
        </button>
      </div>

      <AppDownloadModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </aside>
  );
};
