"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, Plus, Menu, ShieldCheck, Smartphone, X, Bell, User } from "lucide-react";
import { useAuthStore } from "../store/authStore";
import { BkoLogo } from "./ui/BkoLogo";
import { NotificationBell } from "./NotificationBell";
import { UserDropdown } from "./UserDropdown";
import { useConsoleAccess } from "@/hooks/useConsoleAccess";
import { normalizeLanguage } from "@/lib/catalog-filters";
import { fetchApi } from "@/lib/api";
import { buildExploreSearchUrl, saveRecentSearch } from "@/lib/search-utils";
import { NetflixSearchPanel } from "./search/NetflixSearchPanel";
import { AppDownloadModal } from "./modals/AppDownloadModal";
import { ThemeSwitcher } from "./ThemeSwitcher";

interface HeaderProps {
  onToggleMobileMenu?: () => void;
}

interface LanguageItem {
  code: string;
  name: string;
}

export const Header: React.FC<HeaderProps> = ({ onToggleMobileMenu }) => {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, checkAuth } = useAuthStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchParams = useSearchParams();
  const activeLang = normalizeLanguage(searchParams.get("lang"));
  const [languages, setLanguages] = useState<LanguageItem[]>([
    { code: "ALL", name: "Tout" },
    { code: "fr", name: "Français" },
    { code: "en", name: "English" },
    { code: "bm", name: "Bamanakan" },
  ]);

  useEffect(() => {
    let active = true;
    fetchApi("/languages?hasContent=true")
      .then((res: any) => {
        if (!active) return;
        const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
        if (list.length === 0) return;
        const labelFor = (item: any) => {
          const c = String(item.code || "").toLowerCase();
          if (c === "bm") return "Bamanakan";
          if (c === "en") return "English";
          return item.name || item.nativeName || c.toUpperCase();
        };
        const order = ["fr", "en", "bm", "snk", "pl", "ff"];
        const sorted = [...list].sort((a: any, b: any) => {
          const ia = order.indexOf(String(a.code || "").toLowerCase());
          const ib = order.indexOf(String(b.code || "").toLowerCase());
          return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
        });
        const items: LanguageItem[] = [
          { code: "ALL", name: "Tout" },
          ...sorted
            .filter((item: any) => item?.code)
            .map((item: any) => ({
              code: String(item.code).toLowerCase(),
              name: labelFor(item),
            })),
        ];
        setLanguages(items);
      })
      .catch(() => {
        // Garde la liste par défaut en cas d'erreur réseau
      });
    return () => {
      active = false;
    };
  }, []);
  const [isAppModalOpen, setIsAppModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { hasConsole } = useConsoleAccess();
  const searchAreaRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = activeLang === "ALL" ? "fr" : activeLang;
    try {
      if (activeLang === "ALL") {
        localStorage.removeItem("bko-catalog-lang");
      } else {
        localStorage.setItem("bko-catalog-lang", activeLang);
      }
    } catch {
      // Ignorer si le stockage local est indisponible
    }
  }, [activeLang]);

  useEffect(() => { setSearchQuery(searchParams.get("q") || ""); }, [searchParams]);

  // Fermer le panneau de recherche lors d'un changement de page
  useEffect(() => {
    setIsSearchOpen(false);
  }, [pathname]);

  // Raccourcis clavier : Ctrl+K / Cmd+K pour ouvrir, Échap pour fermer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsSearchOpen(true);
        searchInputRef.current?.focus();
      } else if (e.key === "Escape" && isSearchOpen) {
        setIsSearchOpen(false);
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isSearchOpen]);

  // Fermer sur clic extérieur
  useEffect(() => {
    if (!isSearchOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (searchAreaRef.current && !searchAreaRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [isSearchOpen]);

  // Check user authentication status on mount
  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const isSuperAdmin = Boolean(
    user?.roles?.some((r) => r.toUpperCase() === "SUPER_ADMIN")
  );
  const isAdmin = Boolean(
    isSuperAdmin || user?.roles?.some((r) => r.toUpperCase() === "ADMIN")
  );
  const isCreator =
    isAuthenticated &&
    Boolean(
      isAdmin ||
      user?.roles?.some((r) => ["CREATOR", "EDITOR"].includes(r.toUpperCase())) ||
      user?.permissions?.includes("publish:episodes")
    );
  const canAccessConsole = hasConsole || isAdmin;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (query) saveRecentSearch(query);
    setIsSearchOpen(false);
    searchInputRef.current?.blur();
    const target = buildExploreSearchUrl({
      query,
      lang: activeLang,
      baseParams: pathname === "/explore" ? searchParams : undefined,
    });
    router.push(target);
  };

  const handleLanguageChange = (code: string) => {
    const normalized = normalizeLanguage(code);
    const params = new URLSearchParams(searchParams.toString());
    if (normalized === "ALL") params.delete("lang"); else params.set("lang", normalized);
    params.delete("offset"); params.delete("page");
    try {
      if (normalized === "ALL") localStorage.removeItem("bko-catalog-lang");
      else localStorage.setItem("bko-catalog-lang", normalized);
    } catch {
      // Ignorer si le stockage local est indisponible
    }
    const destination = ["/", "/explore", "/podcasts"].includes(pathname || "") ? pathname : "/explore";
    const qs = params.toString();
    router.push(qs ? `${destination}?${qs}` : destination, { scroll: false });
  };

  const handleSelectSuggestion = (term: string) => {
    setSearchQuery(term);
    setIsSearchOpen(true);
    searchInputRef.current?.focus();
  };

  const mobileUserName = (user?.fullName || "").trim();
  const mobileUserInitial = mobileUserName ? mobileUserName.charAt(0).toUpperCase() : "";
  const mobileAvatarUrl = mounted && isAuthenticated ? (user?.avatar || "").trim() : "";

  return (
    <header
      ref={searchAreaRef}
      className="sticky top-0 z-40 w-full bg-white/95 dark:bg-[#0B0B0B]/95 backdrop-blur border-b border-[#E5E7EB] dark:border-[#1A1A1A] select-none"
    >
      {/* En-tête mobile (< md) aligné 1:1 sur BkoAppHeader de l'application Flutter (sans téléchargement local) */}
      <div className="flex md:hidden items-center justify-between gap-1 px-2 py-1.5 min-h-[56px]">
        <div className="flex items-center gap-1 min-w-0 flex-1">
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label={mounted && isAuthenticated ? "Profil et menu" : "Menu et connexion"}
            className="w-11 h-11 flex items-center justify-center shrink-0 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00]"
          >
            <span className="w-[34px] h-[34px] rounded-full bg-[#FFBF00] dark:bg-[#1A1A1A] border-[1.5px] border-[#E5AB00] dark:border-[#333333] overflow-hidden flex items-center justify-center text-[#0B0B0B] dark:text-[#FFBF00]">
              {mobileAvatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={mobileAvatarUrl}
                  alt={mobileUserName || "Profil"}
                  className="w-full h-full object-cover"
                />
              ) : mounted && isAuthenticated && mobileUserInitial ? (
                <span className="text-[14px] font-bold leading-none">{mobileUserInitial}</span>
              ) : (
                <User className="w-[17px] h-[17px]" />
              )}
            </span>
          </button>

          <Link
            href="/"
            className="flex items-center gap-1.5 min-w-0 py-1 pr-2 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00]"
          >
            <Image
              src="/logo-noir.png"
              alt="Bamako Podcast"
              width={150}
              height={36}
              className="h-9 w-auto object-contain block dark:hidden"
              priority
            />
            <span className="hidden dark:inline-flex items-center gap-1.5 min-w-0">
              <span className="w-6 h-6 rounded-[6px] bg-[#121212] border border-[#262626] overflow-hidden shrink-0 flex items-center justify-center">
                <Image
                  src="/brand/app-icon.png"
                  alt=""
                  width={24}
                  height={24}
                  className="w-6 h-6 object-cover"
                  priority
                />
              </span>
              <span className="text-[14px] font-bold tracking-[-0.02em] text-white truncate">
                Bamako Podcast
              </span>
            </span>
          </Link>
        </div>

        <div className="flex items-center shrink-0">
          <Link
            href="/explore"
            aria-label="Rechercher"
            className="w-10 h-11 flex items-center justify-center text-[#0B0B0B] dark:text-white hover:text-[#B38300] dark:hover:text-[#FFBF00] transition-colors rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00]"
          >
            <Search className="w-[18px] h-[18px]" />
          </Link>

          {mounted && isAuthenticated ? (
            <NotificationBell minimal />
          ) : (
            <Link
              href="/login"
              aria-label="Notifications"
              className="w-10 h-11 flex items-center justify-center text-[#0B0B0B] dark:text-white hover:text-[#B38300] dark:hover:text-[#FFBF00] transition-colors rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00]"
            >
              <Bell className="w-[18px] h-[18px]" />
            </Link>
          )}
        </div>
      </div>

      {/* En-tête tablette & ordinateur (>= md) */}
      <div className="hidden md:flex items-center justify-between gap-4 px-4 md:px-8 py-2.5">
      {/* Left: Mobile Menu + Navigation Links */}
      <div className="flex items-center gap-6 min-w-0">
        <button
          onClick={onToggleMobileMenu}
          className="lg:hidden p-2 text-[#4B5563] dark:text-[#B8B8B8] hover:text-[#0B0B0B] dark:hover:text-white rounded-lg bg-[#F1F3F5] dark:bg-[#161616] border border-[#E5E7EB] dark:border-transparent"
          aria-label="Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Brand logo shown on mobile or when sidebar hidden */}
        <div className="lg:hidden shrink-0">
          <BkoLogo size="sm" showText={false} />
        </div>


      </div>

      {/* Center: Search Bar with Language Filters inside */}
      <form
        onSubmit={handleSearchSubmit}
        className={`flex-1 max-w-2xl flex items-center bg-[#F3F4F6] dark:bg-[#141414] border rounded-full px-3 py-1.5 transition-colors shadow-inner ${
          isSearchOpen
            ? "border-[#FFBF00] bg-white dark:bg-[#181818]"
            : "border-[#E5E7EB] dark:border-[#242424] focus-within:border-[#FFBF00]"
        }`}
      >
        <Search className={`w-4 h-4 shrink-0 ml-1 mr-2.5 transition-colors ${isSearchOpen ? "text-[#0B0B0B] dark:text-[#FFBF00]" : "text-[#6B7280] dark:text-[#757575]"}`} />
        <input
          ref={searchInputRef}
          type="text"
          value={searchQuery}
          onFocus={() => setIsSearchOpen(true)}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            if (!isSearchOpen) setIsSearchOpen(true);
          }}
          placeholder="Rechercher une émission, un épisode, un thème..."
          aria-label="Rechercher dans Bamako Podcast"
          aria-expanded={isSearchOpen}
          autoComplete="off"
          className="w-full bg-transparent text-xs text-[#0B0B0B] dark:text-white placeholder-[#6B7280] dark:placeholder-[#757575] outline-none"
        />

        {searchQuery && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setIsSearchOpen(true);
              searchInputRef.current?.focus();
            }}
            aria-label="Effacer la recherche"
            className="p-1 text-[#6B7280] dark:text-[#757575] hover:text-[#0B0B0B] dark:hover:text-white transition-colors shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}

        <select aria-label="Langue du catalogue" value={activeLang} onChange={e => handleLanguageChange(e.target.value)} className="md:hidden max-w-24 bg-[#F3F4F6] dark:bg-[#141414] text-xs text-[#0B0B0B] dark:text-white outline-none focus:ring-1 focus:ring-[#FFBF00]">{languages.map(lang => <option key={lang.code} value={lang.code}>{lang.name}</option>)}</select>

        {/* Functional Language Filter Pills */}
        <div className="hidden md:flex items-center gap-1 ml-2 shrink-0">
          {languages.map((lang) => {
            const isSelected = activeLang === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleLanguageChange(lang.code)}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-colors ${
                  isSelected
                    ? "bg-[#FFBF00] text-[#0B0B0B] font-bold"
                    : "text-[#4B5563] dark:text-[#888888] hover:text-[#0B0B0B] dark:hover:text-[#B8B8B8] hover:bg-white dark:hover:bg-[#1F1F1F]"
                }`}
              >
                {lang.name}
              </button>
            );
          })}
        </div>
      </form>

      {/* Right Actions: Theme Switcher + App Mobile CTA + Publier + Admin + Notifs + User */}
      <div className="flex items-center gap-2.5 shrink-0">
        {/* Sélecteur de thème (Auto / Clair / Sombre) */}
        <ThemeSwitcher variant="popover" />

        {/* Call-to-Action to download Mobile App */}
        <button
          onClick={() => setIsAppModalOpen(true)}
          className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F1F3F5] hover:bg-[#E5E7EB] dark:bg-[#181818] dark:hover:bg-[#222222] border border-[#E5E7EB] dark:border-[#2D2D2D] hover:border-[#FFBF00] dark:hover:border-[#FFBF00]/40 text-[#0B0B0B] dark:text-[#D4D4D4] dark:hover:text-white text-xs font-semibold transition-all shadow-sm"
          title="Installer l'application mobile"
        >
          <Smartphone className="w-3.5 h-3.5 text-[#0B0B0B] dark:text-[#FFBF00]" />
          <span>App Mobile</span>
        </button>

        {/* "+ Publier" Button: ONLY shown if creator is authenticated */}
        {mounted && isCreator && (
          <Link
            href="/studio"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFBF00] text-[#0B0B0B] hover:bg-[#E5AB00] dark:bg-[#1C1A14] dark:border dark:border-[#FFBF00]/40 dark:text-[#FFBF00] dark:hover:bg-[#FFBF00] dark:hover:text-[#0B0B0B] text-xs font-bold transition-all shadow-sm"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Publier</span>
          </Link>
        )}

        {mounted && canAccessConsole && (
          <Link
            href="/admin/dashboard"
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFBF00] text-[#0B0B0B] hover:bg-[#E5AB00] text-xs font-bold transition-all shadow-sm"
          >
            <ShieldCheck className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Administration</span>
          </Link>
        )}

        <NotificationBell />

        <UserDropdown />
      </div>
      </div>

      {/* Voile sombre + Panneau de recherche instantanée façon Netflix */}
      {isSearchOpen && (
        <>
          <div
            onClick={() => setIsSearchOpen(false)}
            aria-hidden="true"
            className="fixed inset-0 top-[57px] z-30 bg-black/65 backdrop-blur-[2px]"
          />
          <div className="absolute top-full left-3 right-3 md:left-8 md:right-8 mt-2 z-50 max-w-5xl mx-auto">
            <NetflixSearchPanel
              query={searchQuery}
              language={activeLang}
              isOpen={isSearchOpen}
              onClose={() => setIsSearchOpen(false)}
              onSelectQuery={handleSelectSuggestion}
            />
          </div>
        </>
      )}

      <AppDownloadModal isOpen={isAppModalOpen} onClose={() => setIsAppModalOpen(false)} />
    </header>
  );
};
