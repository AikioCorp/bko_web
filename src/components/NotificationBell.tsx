"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  BellOff,
  CalendarClock,
  Check,
  CheckCheck,
  CreditCard,
  Radio,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Users,
  ArrowUpRight,
} from "lucide-react";
import { studioApi, timeAgo } from "@/lib/studioApi";
import { useAuthStore } from "@/store/authStore";
import {
  NOTIFICATIONS_UPDATED_EVENT,
  NOTIFICATION_CATEGORY_META,
  NotificationCategory,
  WebNotification,
  dispatchNotificationsUpdated,
  getNotificationActionLabel,
  getNotificationActionUrl,
  isNotificationRead,
  resolveNotificationCategory,
} from "@/lib/notifications";

function CategoryIcon({ category }: { category: NotificationCategory }) {
  const cls = "w-3.5 h-3.5";
  switch (category) {
    case "STUDIO":
      return <CalendarClock className={cls} />;
    case "PAYMENT":
      return <CreditCard className={cls} />;
    case "PODCAST":
      return <Radio className={cls} />;
    case "TEAM":
      return <Users className={cls} />;
    case "SECURITY":
      return <ShieldAlert className={cls} />;
    default:
      return <Sparkles className={cls} />;
  }
}

type FilterMode = "ALL" | "UNREAD";

/**
 * Cloche de notifications améliorée (site public, studio & admin) :
 * - Compteur non-lu synchronisé (polling doux 60s, focus onglet, événements inter-composants)
 * - Filtres Toutes / Non lues, bouton Tout marquer comme lu, rafraîchissement manuel
 * - Icônes par catégorie, clic direct vers `actionUrl` / `link`, états vides soignés
 */
export function NotificationBell({
  align = "right",
  allHref = "/notifications",
  minimal = false,
}: {
  align?: "right" | "left";
  allHref?: string;
  minimal?: boolean;
}) {
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);

  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<FilterMode>("ALL");
  const [items, setItems] = useState<WebNotification[] | null>(null);
  const [loadingList, setLoadingList] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const box = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Nettoyage complet au changement de compte ou à la déconnexion
  useEffect(() => {
    if (!isAuthenticated || !user) {
      setItems(null);
      setUnread(0);
      setOpen(false);
      setError(null);
      setFilter("ALL");
    }
  }, [isAuthenticated, user?.id]);

  const refreshCount = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await studioApi<{ unread: number }>("/me/notifications/unread-count");
      if (useAuthStore.getState().user?.id !== user?.id) return;
      setUnread(Math.max(0, Number(res?.unread) || 0));
    } catch {
      // Silencieux en arrière-plan
    }
  }, [isAuthenticated, user?.id]);

  const fetchNotifications = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!isAuthenticated) return;
      if (opts?.silent) {
        setRefreshing(true);
      } else {
        setLoadingList(true);
      }
      setError(null);

      try {
        const res = await studioApi<{ items: WebNotification[]; unread: number }>(
          "/me/notifications?limit=30"
        );
        if (useAuthStore.getState().user?.id !== user?.id) return;
        const list = Array.isArray(res?.items) ? res.items : [];
        const serverUnread =
          typeof res?.unread === "number"
            ? Math.max(0, res.unread)
            : list.filter((n) => !isNotificationRead(n)).length;
        setItems(list);
        setUnread(serverUnread);
      } catch (e: any) {
        setError(e?.message || "Impossible de charger les notifications.");
        setItems((prev) => prev ?? []);
      } finally {
        setLoadingList(false);
        setRefreshing(false);
      }
    },
    [isAuthenticated, user?.id]
  );

  // Polling 60s + refresh au retour sur l'onglet + synchronisation inter-composants
  useEffect(() => {
    if (!isAuthenticated) return;
    refreshCount();

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        refreshCount();
      }
    }, 60000);

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        refreshCount();
      }
    };

    const onExternalUpdate = (e: Event) => {
      const custom = e as CustomEvent<{ unread?: number }>;
      if (typeof custom.detail?.unread === "number") {
        setUnread(Math.max(0, custom.detail.unread));
      } else {
        refreshCount();
      }
      if (open) {
        fetchNotifications({ silent: true });
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, onExternalUpdate);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, onExternalUpdate);
    };
  }, [isAuthenticated, refreshCount, fetchNotifications, open]);

  // Fermeture sur clic extérieur ou touche Échap
  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const filteredItems = useMemo(() => {
    if (!items) return [];
    if (filter === "UNREAD") {
      return items.filter((n) => !isNotificationRead(n));
    }
    return items;
  }, [items, filter]);

  const unreadInLoaded = useMemo(() => {
    if (!items) return unread;
    return Math.max(unread, items.filter((n) => !isNotificationRead(n)).length);
  }, [items, unread]);

  if (!mounted || !isAuthenticated) return null;

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      fetchNotifications({ silent: items !== null });
    }
  };

  const markAll = async () => {
    if (markingAll || unread === 0) return;
    setMarkingAll(true);
    const previousItems = items;
    const previousUnread = unread;
    const nowIso = new Date().toISOString();

    setItems(
      (list) =>
        list?.map((n) => ({ ...n, readAt: n.readAt ?? nowIso, isRead: true })) ?? null
    );
    setUnread(0);
    dispatchNotificationsUpdated(0);

    try {
      await studioApi("/me/notifications/read", { method: "POST", body: {} });
    } catch {
      setItems(previousItems);
      setUnread(previousUnread);
      dispatchNotificationsUpdated(previousUnread);
    } finally {
      setMarkingAll(false);
    }
  };

  const markOneAsRead = async (n: WebNotification) => {
    if (isNotificationRead(n)) return;
    const previousItems = items;
    const previousUnread = unread;
    const nextUnread = Math.max(0, unread - 1);
    const nowIso = new Date().toISOString();

    setItems(
      (list) =>
        list?.map((it) =>
          it.id === n.id ? { ...it, readAt: it.readAt ?? nowIso, isRead: true } : it
        ) ?? null
    );
    setUnread(nextUnread);
    dispatchNotificationsUpdated(nextUnread);

    try {
      await studioApi("/me/notifications/read", {
        method: "POST",
        body: { ids: [n.id] },
      });
    } catch {
      setItems(previousItems);
      setUnread(previousUnread);
      dispatchNotificationsUpdated(previousUnread);
    }
  };

  const openItem = async (n: WebNotification) => {
    setOpen(false);
    if (!isNotificationRead(n)) {
      void markOneAsRead(n);
    }
    const targetUrl = getNotificationActionUrl(n);
    if (targetUrl) {
      router.push(targetUrl);
    }
  };

  const deleteOne = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const previousItems = items;
    const previousUnread = unread;
    const target = items?.find((it) => it.id === id);
    if (!target) return;

    const wasUnread = !isNotificationRead(target);
    const nextUnread = wasUnread ? Math.max(0, unread - 1) : unread;

    setItems((list) => list?.filter((it) => it.id !== id) ?? null);
    if (wasUnread) {
      setUnread(nextUnread);
      dispatchNotificationsUpdated(nextUnread);
    }

    try {
      await studioApi(`/me/notifications/${id}`, { method: "DELETE" });
    } catch {
      setItems(previousItems);
      setUnread(previousUnread);
      if (wasUnread) dispatchNotificationsUpdated(previousUnread);
    }
  };

  return (
    <div className="relative" ref={box}>
      <button
        type="button"
        onClick={toggle}
        aria-label={unread ? `${unread} notification(s) non lue(s)` : "Notifications"}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={
          minimal
            ? `relative w-10 h-11 flex items-center justify-center transition-colors cursor-pointer ${
                open ? "text-[#FFBF00]" : "text-white hover:text-[#FFBF00]"
              }`
            : `relative w-9 h-9 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                open
                  ? "bg-[#1E1A0F] border-[#FFBF00] text-[#FFBF00]"
                  : "bg-[#161616] border-[#2A2A2A] text-[#B8B8B8] hover:text-white hover:border-[#FFBF00]/50"
              }`
        }
      >
        <Bell className={minimal ? "w-[18px] h-[18px]" : "w-4 h-4"} />
        {unread > 0 && (
          <span
            className={
              minimal
                ? "absolute top-2 right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#FFBF00] text-[#0B0B0B] text-[9px] font-black flex items-center justify-center ring-2 ring-[#0B0B0B]"
                : "absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FFBF00] text-[#0B0B0B] text-[10px] font-black flex items-center justify-center shadow-sm ring-2 ring-[#0B0B0B]"
            }
          >
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Centre de notifications"
          className={`absolute ${
            align === "right" ? "right-0" : "left-0"
          } top-full mt-2.5 w-[355px] sm:w-[395px] max-w-[92vw] bg-[#131313] border border-[#2A2A2A] rounded-2xl shadow-2xl z-[70] overflow-hidden`}
        >
          {/* En-tête */}
          <div className="px-4 pt-3.5 pb-3 border-b border-[#E5E7EB] dark:border-[#222222] space-y-3 bg-white dark:bg-[#151515]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <p className="text-sm font-black text-white tracking-tight">Notifications</p>
                {unread > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#FFBF00]/15 border border-[#FFBF00]/40 text-[#FFBF00] text-[10px] font-black">
                    {unread} non lue{unread > 1 ? "s" : ""}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => fetchNotifications({ silent: true })}
                  disabled={refreshing || loadingList}
                  title="Actualiser les notifications"
                  aria-label="Actualiser les notifications"
                  className="p-1.5 rounded-lg text-[#6B7280] dark:text-[#9A9A9A] hover:text-white hover:bg-[#222222] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${refreshing || loadingList ? "animate-spin text-[#FFBF00]" : ""}`}
                  />
                </button>
                {unread > 0 && (
                  <button
                    type="button"
                    onClick={markAll}
                    disabled={markingAll}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFBF00]/10 hover:bg-[#FFBF00]/20 border border-[#FFBF00]/30 text-[11px] text-[#FFBF00] font-bold transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Tout marquer comme lu</span>
                  </button>
                )}
              </div>
            </div>

            {/* Filtres Toutes / Non lues */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F8F9FA] dark:bg-[#0F0F0F] border border-[#E5E7EB] dark:border-[#222222]">
              <button
                type="button"
                onClick={() => setFilter("ALL")}
                className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  filter === "ALL"
                    ? "bg-[#222222] text-white shadow-sm"
                    : "text-[#888888] hover:text-white"
                }`}
              >
                <span>Toutes</span>
                {items && (
                  <span className="text-[10px] font-mono opacity-75">({items.length})</span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setFilter("UNREAD")}
                className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  filter === "UNREAD"
                    ? "bg-[#FFBF00] text-[#0B0B0B] shadow-sm"
                    : "text-[#888888] hover:text-white"
                }`}
              >
                <span>Non lues</span>
                <span
                  className={`text-[10px] font-mono px-1.5 rounded-full ${
                    filter === "UNREAD"
                      ? "bg-black/15 text-black"
                      : unreadInLoaded > 0
                      ? "bg-[#FFBF00]/15 text-[#FFBF00]"
                      : "opacity-60"
                  }`}
                >
                  {unreadInLoaded}
                </span>
              </button>
            </div>
          </div>

          {/* Contenu de la liste */}
          <div className="max-h-[380px] overflow-y-auto custom-scrollbar">
            {error && (
              <div className="m-3 p-3 rounded-xl bg-red-950/35 border border-red-800/50 text-[11px] text-red-200 flex items-center justify-between gap-2">
                <span>{error}</span>
                <button
                  type="button"
                  onClick={() => fetchNotifications()}
                  className="px-2.5 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-white font-bold shrink-0 cursor-pointer"
                >
                  Réessayer
                </button>
              </div>
            )}

            {loadingList && !items ? (
              <div className="p-3 space-y-2.5">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-[#F3F4F6] dark:bg-[#181818] border border-[#E5E7EB] dark:border-[#222222] flex items-start gap-3 animate-pulse"
                  >
                    <div className="w-8 h-8 rounded-xl bg-[#242424] shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-2/3 bg-[#242424] rounded" />
                      <div className="h-2.5 w-full bg-[#F3F4F6] dark:bg-[#1F1F1F] rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="px-6 py-10 text-center space-y-2.5">
                <div className="w-11 h-11 rounded-2xl bg-[#F3F4F6] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#2A2A2A] flex items-center justify-center mx-auto text-[#888888]">
                  {filter === "UNREAD" ? (
                    <CheckCheck className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <BellOff className="w-5 h-5 text-[#777777]" />
                  )}
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-bold text-white">
                    {filter === "UNREAD"
                      ? "Vous êtes à jour !"
                      : "Aucune notification pour le moment"}
                  </p>
                  <p className="text-[11px] text-[#888888] leading-relaxed">
                    {filter === "UNREAD"
                      ? "Toutes vos notifications ont déjà été lues."
                      : "Vos réservations studio, nouveaux épisodes et alertes d'équipe apparaîtront ici."}
                  </p>
                </div>
                {filter === "UNREAD" && items && items.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setFilter("ALL")}
                    className="mt-1 inline-flex items-center px-3 py-1.5 rounded-lg bg-[#F3F4F6] dark:bg-[#1F1F1F] hover:bg-[#2A2A2A] text-[11px] font-bold text-[#FFBF00] transition-colors cursor-pointer"
                  >
                    Voir toutes les notifications ({items.length})
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-[#1D1D1D]">
                {filteredItems.map((n) => {
                  const read = isNotificationRead(n);
                  const category = resolveNotificationCategory(n);
                  const meta = NOTIFICATION_CATEGORY_META[category];
                  const targetUrl = getNotificationActionUrl(n);
                  const actionLabel = getNotificationActionLabel(n, category);

                  return (
                    <div
                      key={n.id}
                      className={`group relative px-4 py-3 hover:bg-[#1A1A1A] transition-colors flex items-start gap-3 ${
                        read ? "" : "bg-[#FFBF00]/[0.045]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => openItem(n)}
                        className="flex-1 min-w-0 flex items-start gap-3 text-left focus:outline-none cursor-pointer"
                      >
                        {/* Icône catégorie + pastille non-lue */}
                        <div className="relative shrink-0 mt-0.5">
                          <span
                            className={`w-8 h-8 rounded-xl border flex items-center justify-center ${meta.iconBgClass} ${meta.iconTextClass}`}
                          >
                            <CategoryIcon category={category} />
                          </span>
                          {!read && (
                            <span
                              className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#FFBF00] ring-2 ring-[#131313]"
                              aria-label="Non lue"
                            />
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase tracking-wide ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                            <span className="text-[10px] text-[#7A7A7A] shrink-0">
                              {timeAgo(n.createdAt)}
                            </span>
                          </div>

                          <p
                            className={`text-xs leading-snug line-clamp-2 ${
                              read ? "font-semibold text-[#DCDCDC]" : "font-bold text-white"
                            }`}
                          >
                            {n.title}
                          </p>

                          {n.body && (
                            <p className="text-[11px] text-[#6B7280] dark:text-[#A0A0A0] line-clamp-2 leading-relaxed">
                              {n.body}
                            </p>
                          )}

                          {targetUrl && (
                            <span className="inline-flex items-center gap-1 pt-0.5 text-[10px] font-bold text-[#FFBF00] group-hover:underline">
                              <span>{actionLabel}</span>
                              <ArrowUpRight className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                      </button>

                      {/* Actions rapides au survol */}
                      <div className="flex flex-col gap-1 shrink-0 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                        {!read && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void markOneAsRead(n);
                            }}
                            title="Marquer comme lue"
                            aria-label="Marquer comme lue"
                            className="p-1.5 rounded-lg text-[#6B7280] dark:text-[#8E8E8E] hover:text-emerald-400 hover:bg-emerald-500/10 transition-colors cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => deleteOne(e, n.id)}
                          title="Supprimer la notification"
                          aria-label="Supprimer la notification"
                          className="p-1.5 rounded-lg text-[#6B7280] dark:text-[#8E8E8E] hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Pied du panneau */}
          <Link
            href={allHref}
            onClick={() => setOpen(false)}
            className="flex items-center justify-center gap-1.5 text-center text-xs font-bold text-[#FFBF00] py-3 border-t border-[#E5E7EB] dark:border-[#222222] bg-white dark:bg-[#151515] hover:bg-[#1C1C1C] transition-colors"
          >
            <span>Voir toutes les notifications</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}
