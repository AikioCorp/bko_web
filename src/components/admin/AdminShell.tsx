"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { gsap } from "gsap";
import { 
  LayoutDashboard, Podcast, Mic2, Users, UserCog, 
  Library, Tags, ShieldAlert, BadgeCheck, FileDown, 
  BarChart3, Settings, Database, Activity, Shield, 
  ChevronLeft, ChevronRight, LogOut, ArrowLeft, CreditCard,
  Loader2, Megaphone, Crown, Video, Radio, Clapperboard
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import useSWR from "swr";
import { fetchApi } from "@/lib/api";
import { NotificationBell } from "../NotificationBell";
import { AdminAccessProvider, useAdminAccess } from "./AdminAccess";
import { canVisitAdmin, firstAdminPage, hasPermission } from "@/lib/admin-permissions";
import { UserDropdown } from "../UserDropdown";
import { ThemeSwitcher } from "../ThemeSwitcher";

export function AdminShell({ children }: { children: React.ReactNode }) {
  return <AdminAccessProvider><AdminShellContent>{children}</AdminShellContent></AdminAccessProvider>;
}

function AdminShellContent({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const pathname = usePathname();
  const sidebarRef = useRef<HTMLDivElement>(null);
  const { user, isAuthenticated, isLoading, logout } = useAuthStore();
  const router = useRouter();

  const {access,loading:accessLoading,error:accessError,refresh}=useAdminAccess();
  const canAccessConsole=!!access && (access.isSuperAdmin || access.permissions.length>0);
  const canSupport=hasPermission(access,"support.view");
  const pageAllowed=canVisitAdmin(access,pathname || "/admin");
  const {data:supportCount}=useSWR(canSupport&&user?.id?["support-open-count",user.id]:null,()=>fetchApi<{open:number}>("/admin/support-tickets/count").then(r=>r.data),{refreshInterval:30000,revalidateOnFocus:true});

  // Redirection automatique vers la page de connexion si non authentifié
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace(`/login?tab=login&redirect=${encodeURIComponent(pathname || "/admin/dashboard")}`);
    }
  }, [isLoading, isAuthenticated, pathname, router]);

  useEffect(() => {
    if (sidebarRef.current) {
      gsap.to(sidebarRef.current, {
        width: isSidebarOpen ? 260 : 64,
        duration: 0.3,
        ease: "power2.out"
      });
    }
  }, [isSidebarOpen,accessLoading,canAccessConsole]);

  const navGroups = [
    {
      label: "Gestion",
      items: [
        { name: "Tableau de bord", href: "/admin/dashboard", icon: LayoutDashboard },
        { name: "Émissions", href: "/admin/podcasts", icon: Podcast },
        { name: "Connecter YouTube", href: "/admin/podcasts/import-youtube", icon: Video },
        { name: "Épisodes", href: "/admin/episodes", icon: Mic2 },
        { name: "Clips", href: "/admin/clips", icon: Clapperboard },
        { name: "Créateurs", href: "/admin/creators", icon: UserCog },
        { name: "Utilisateurs", href: "/admin/users", icon: Users },
        { name: "Tarifs Studio", href: "/admin/tarifs", icon: CreditCard },
        { name: "Abonnements & Pass", href: "/admin/subscriptions", icon: Crown },
      ]
    },
    {
      label: "Éditorial",
      items: [
        { name: "Sélections et collections", href: "/admin/editorial", icon: Library },
        { name: "Catégories et langues", href: "/admin/categories", icon: Tags },
        { name: "Régie & Publicités", href: "/admin/ads", icon: Megaphone },
      ]
    },
    {
      label: "Modération",
      items: [
        ...(canSupport ? [{ name: "Assistance", href: "/admin/support", icon: ShieldAlert }] : []),
        { name: "Contenus à valider", href: "/admin/reviews", icon: BadgeCheck },
        { name: "Signalements", href: "/admin/reports", icon: ShieldAlert },
        { name: "Revendications", href: "/admin/claims", icon: BadgeCheck },
        { name: "Suggestions", href: "/admin/suggestions", icon: Radio },
      ]
    },
    {
      label: "Suivi",
      items: [
        { name: "Pays et marchés", href: "/admin/markets", icon: Library },
        { name: "Imports et médias", href: "/admin/media", icon: FileDown },
        { name: "Statistiques", href: "/admin/analytics", icon: BarChart3 },
      ]
    }
  ];

  const superAdminGroup = {
    label: "Administration",
    items: [
      { name: "Administrateurs et rôles", href: "/admin/roles", icon: Shield },
      { name: "Paramètres", href: "/admin/settings", icon: Settings },
      { name: "Journal des actions", href: "/admin/audit", icon: Activity },
      { name: "État du système", href: "/admin/system", icon: Database },
    ]
  };

  // 1. Écran de chargement pendant la vérification du token/session
  if (isLoading || !isAuthenticated || accessLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#F8F9FA] dark:bg-[#0E0E0E] text-[#0B0B0B] dark:text-white">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-[#FFBF00] animate-spin" />
          <span className="text-sm text-[#6B7280] dark:text-[#888888] font-medium">Chargement de la console d&apos;administration...</span>
        </div>
      </div>
    );
  }

  // 2. Compte connecté mais sans droits d'administration
  if (!canAccessConsole) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#F8F9FA] dark:bg-[#0E0E0E] text-[#0B0B0B] dark:text-white p-6">
        <div className="max-w-md w-full bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#262626] rounded-2xl p-8 text-center">
          <div className="w-12 h-12 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800/60 flex items-center justify-center mx-auto mb-4 text-red-600 dark:text-red-400">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-[#0B0B0B] dark:text-white mb-2">Accès Non Autorisé</h2>
          <p className="text-sm text-[#4B5563] dark:text-[#A0A0A0] mb-6 leading-relaxed">
            {accessError ? "Impossible de vérifier vos autorisations. Réessayez pour continuer." : "Votre compte ne dispose d’aucune autorisation d’administration."}
          </p>
          <div className="flex flex-col gap-3">
            {accessError && <button onClick={refresh} className="text-[#E5A800] dark:text-[#FFBF00] font-semibold">Réessayer</button>}
            <Link
              href="/"
              className="w-full py-2.5 rounded-xl bg-[#FFBF00] text-[#0B0B0B] font-bold text-sm hover:bg-[#E5AC00] transition-colors text-center"
            >
              Retour à l’accueil public
            </Link>
            <button
              onClick={async () => {
                await logout();
                router.replace("/login?tab=login");
              }}
              className="w-full py-2.5 rounded-xl bg-[#F3F4F6] dark:bg-[#222222] border border-[#E5E7EB] dark:border-[#333333] text-[#0B0B0B] dark:text-white font-medium text-sm hover:bg-[#E5E7EB] dark:hover:bg-[#2A2A2A] transition-colors"
            >
              Changer de compte
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. Console complète avec Sidebar et contenu
  return (
    <div className="flex h-screen w-full bg-[#F8F9FA] dark:bg-[#0E0E0E] text-[#0B0B0B] dark:text-[#EDEDED] font-sans overflow-hidden selection:bg-[#FFBF00] selection:text-[#0B0B0B]">
      
      {/* Admin Minimalist Sidebar */}
      <div 
        ref={sidebarRef} 
        className="flex flex-col h-full bg-white dark:bg-[#141414] border-r border-[#E5E7EB] dark:border-[#262626] shrink-0 z-20 relative overflow-hidden"
      >
        <div className="flex items-center h-14 px-4 shrink-0 justify-between">
          {isSidebarOpen && (
            <div className="flex items-center gap-3 overflow-hidden whitespace-nowrap">
              <div className="w-7 h-7 rounded-lg bg-red-600 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold tracking-tight text-[#0B0B0B] dark:text-white text-sm">Administration</span>
            </div>
          )}
          <button 
            onClick={() => setSidebarOpen(!isSidebarOpen)}
            className={`flex items-center justify-center w-8 h-8 rounded-md hover:bg-[#F3F4F6] dark:hover:bg-[#1C1C1C] transition-colors text-[#6B7280] dark:text-[#888888] hover:text-[#0B0B0B] dark:hover:text-white shrink-0 ${!isSidebarOpen ? "mx-auto" : ""}`}
            title={isSidebarOpen ? "Réduire le menu" : "Agrandir le menu"}
          >
            {isSidebarOpen ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-4 flex flex-col gap-6 px-3 scrollbar-thin scrollbar-thumb-[#D1D5DB] dark:scrollbar-thumb-[#333] scrollbar-track-transparent">
          {navGroups.map(group=>({...group,items:group.items.filter(item=>canVisitAdmin(access,item.href))})).filter(group=>group.items.length).map((group, i) => (
            <div key={i} className="flex flex-col gap-1">
              {isSidebarOpen && (
                <span className="text-[10px] font-semibold text-[#6B7280] dark:text-[#666666] uppercase tracking-wider px-2 mb-1">
                  {group.label}
                </span>
              )}
              {group.items.map((item) => {
                const isActive = pathname === item.href || (pathname?.startsWith(item.href) && item.href !== "/admin/dashboard");
                const Icon = item.icon;
                
                return (
                  <Link 
                    key={item.name} 
                    href={item.href}
                    title={!isSidebarOpen?item.name:undefined}
                    className={`flex items-center gap-3 px-2 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                      isActive 
                        ? "bg-[#FFBF00] text-[#0B0B0B] font-semibold dark:bg-[#262626] dark:text-white" 
                        : "text-[#4B5563] dark:text-[#A0A0A0] hover:bg-[#F3F4F6] dark:hover:bg-[#1C1C1C] hover:text-[#0B0B0B] dark:hover:text-white"
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-[#0B0B0B] dark:text-[#FFBF00]" : ""}`} />
                    {isSidebarOpen && <span className="text-sm font-medium">{item.name}{item.href==="/admin/support" && !!supportCount?.open && <span className="ml-2 rounded-full bg-[#FFBF00] px-2 text-xs text-black">{supportCount.open}</span>}</span>}
                  </Link>
                );
              })}
            </div>
          ))}

          {/* Super Admin Section */}
          {superAdminGroup.items.some(item=>canVisitAdmin(access,item.href)) && (
            <div className="flex flex-col gap-1 mt-2 pt-4 border-t border-[#E5E7EB] dark:border-[#262626]">
              {isSidebarOpen && (
                <span className="text-[10px] font-semibold text-red-500 uppercase tracking-wider px-2 mb-1">
                  Collaborateurs et configuration
                </span>
              )}
              {superAdminGroup.items.filter(item=>canVisitAdmin(access,item.href)).map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;
                
                return (
                  <Link 
                    key={item.name} 
                    href={item.href}
                    className={`flex items-center gap-3 px-2 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                      isActive 
                        ? "bg-[#FFBF00] text-[#0B0B0B] font-semibold dark:bg-[#262626] dark:text-white" 
                        : "text-[#4B5563] dark:text-[#A0A0A0] hover:bg-[#F3F4F6] dark:hover:bg-[#1C1C1C] hover:text-[#0B0B0B] dark:hover:text-white"
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-[#0B0B0B] dark:text-red-500" : ""}`} />
                    {isSidebarOpen && <span className="text-sm font-medium">{item.name}</span>}
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-3 border-t border-[#E5E7EB] dark:border-[#262626] shrink-0 space-y-2">
          {isSidebarOpen && (
            <div className="pb-1">
              <ThemeSwitcher variant="segmented" />
            </div>
          )}
          <Link 
            href="/"
            className={`flex items-center gap-3 w-full h-9 px-2 rounded-md hover:bg-[#F3F4F6] dark:hover:bg-[#1C1C1C] transition-colors text-[#4B5563] dark:text-[#888888] hover:text-[#0B0B0B] dark:hover:text-white ${isSidebarOpen ? "" : "justify-center"}`}
          >
            <ArrowLeft className="w-5 h-5 shrink-0" />
            {isSidebarOpen && <span className="text-sm font-medium">Retour au site</span>}
          </Link>
          <button 
            onClick={async () => {
              await logout();
              router.push("/login?tab=login");
            }}
            className={`flex items-center gap-3 w-full h-9 px-2 rounded-md hover:bg-[#F3F4F6] dark:hover:bg-[#1C1C1C] transition-colors text-red-600 dark:text-red-500 hover:text-red-700 dark:hover:text-red-400 ${isSidebarOpen ? "" : "justify-center"}`}
          >
            <LogOut className="w-5 h-5 shrink-0" />
            {isSidebarOpen && <span className="text-sm font-medium">Déconnexion</span>}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#F8F9FA] dark:bg-[#0E0E0E] relative">
        <header className="h-14 shrink-0 flex items-center px-6 border-b border-[#E5E7EB] dark:border-[#262626] bg-white/90 dark:bg-[#0E0E0E]/90 backdrop-blur-md z-10 sticky top-0 justify-between">
          <div className="flex items-center gap-2 text-sm text-[#6B7280] dark:text-[#A0A0A0]">
            <span>Admin</span>
            <span>/</span>
            <span className="text-[#0B0B0B] dark:text-white font-medium capitalize">
              {pathname?.split('/').pop() || "Dashboard"}
            </span>
          </div>
          
          <div className="flex items-center gap-4">
            <NotificationBell allHref="/admin/notifications" />
            <UserDropdown />
          </div>
        </header>

        <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-6 no-scrollbar relative">
          <div className="w-full">
            {pageAllowed ? <React.Fragment key={access?.permissions.slice().sort().join(",")}>{children}</React.Fragment> : <div role="alert" className="py-12"><h1 className="text-xl font-semibold text-[#0B0B0B] dark:text-white">Accès non autorisé</h1><p className="mt-3 text-[#4B5563] dark:text-[#A0A0A0]">Vous ne disposez pas des autorisations nécessaires pour cette page.</p><Link href={firstAdminPage(access)} className="inline-block mt-5 text-[#E5A800] dark:text-[#FFBF00] font-semibold">Ouvrir mon espace autorisé</Link></div>}
          </div>
        </div>
      </div>
    </div>
  );
}
