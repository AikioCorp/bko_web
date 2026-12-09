"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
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
} from "lucide-react";
import { studioApi, timeAgo } from "@/lib/studioApi";
import { useAuthStore } from "@/store/authStore";
import {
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
  const cls = "w-4 h-4";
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

type ReadFilter = "ALL" | "UNREAD";
type CategoryFilter = "ALL" | NotificationCategory;

const CATEGORY_FILTER_OPTIONS: Array<{ key: CategoryFilter; label: string }> = [
  { key: "ALL", label: "Toutes catégories" },
  { key: "STUDIO", label: "Studio" },
  { key: "PODCAST", label: "Podcasts" },
  { key: "PAYMENT", label: "Paiements" },
  { key: "TEAM", label: "Équipe" },
  { key: "INFO", label: "Infos" },
];

export default function NotificationsPage() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const authLoading = useAuthStore((s) => s.isLoading);

  const [items, setItems] = useState<WebNotification[] | null>(null);
  const [unread, setUnread] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [readFilter, setReadFilter] = useState<ReadFilter>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("ALL");

  // Évite les requêtes concurrentes de pagination
  const inFlightRef = useRef(false);

  // Nettoyage complet au changement de compte ou à la déconnexion
  useEffect(() => {
    if (!isAuthenticated || !user) {
      setItems(null);
      setUnread(0);
      setHasMore(false);
      setError(null);
      setActionNotice(null);
    }
  }, [isAuthenticated, user?.id]);

  const load = useCallback(
    async (before?: string) => {
      if (!isAuthenticated || inFlightRef.current) return;
      inFlightRef.current = true;

      if (before) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setError(null);
      }

      try {
        const query = before
          ? `?limit=30&before=${encodeURIComponent(before)}`
          : "?limit=30";
        const r = await studioApi<{ items: WebNotification[]; unread: number }>(
          `/me/notifications${query}`
        );
        const fetched = Array.isArray(r?.items) ? r.items : [];

        setItems((cur) => {
          if (!before || !cur) return fetched;
          const existingIds = new Set(cur.map((i) => i.id));
          const fresh = fetched.filter((i) => !existingIds.has(i.id));
          return [...cur, ...fresh];
        });

        const nextUnread = Math.max(0, Number(r?.unread) || 0);
        setUnread(nextUnread);
        dispatchNotificationsUpdated(nextUnread);
        setHasMore(fetched.length === 30);
        setError(null);
      } catch (e: any) {
        setError(e.message || "Impossible de charger les notifications.");
      } finally {
        inFlightRef.current = false;
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [isAuthenticated]
  );

  useEffect(() => {
    if (isAuthenticated) {
      load();
    }
  }, [isAuthenticated, load]);

  const filteredItems = useMemo(() => {
    if (!items) return [];
    return items.filter((n) => {
      if (readFilter === "UNREAD" && isNotificationRead(n)) return false;
      if (categoryFilter !== "ALL" && resolveNotificationCategory(n) !== categoryFilter) {
        return false;
      }
      return true;
    });
  }, [items, readFilter, categoryFilter]);

  const markAll = async () => {
    const previousItems = items;
    const previousUnread = unread;
    const nowIso = new Date().toISOString();

    setItems(
      (l) => l?.map((n) => ({ ...n, readAt: n.readAt ?? nowIso, isRead: true })) ?? null
    );
    setUnread(0);
    dispatchNotificationsUpdated(0);

    try {
      await studioApi("/me/notifications/read", { method: "POST", body: {} });
      setActionNotice("Toutes les notifications ont été marquées comme lues.");
      setTimeout(() => setActionNotice(null), 3000);
    } catch {
      setItems(previousItems);
      setUnread(previousUnread);
      dispatchNotificationsUpdated(previousUnread);
      setActionNotice("Échec du marquage global. Veuillez réessayer.");
      setTimeout(() => setActionNotice(null), 4000);
    }
  };

  const markOne = async (id: string) => {
    const target = items?.find((n) => n.id === id);
    if (!target || isNotificationRead(target)) return;

    const previousItems = items;
    const previousUnread = unread;
    const nextUnread = Math.max(0, unread - 1);
    const nowIso = new Date().toISOString();

    setItems(
      (l) =>
        l?.map((n) =>
          n.id === id ? { ...n, readAt: n.readAt ?? nowIso, isRead: true } : n
        ) ?? null
    );
    setUnread(nextUnread);
    dispatchNotificationsUpdated(nextUnread);

    try {
      await studioApi("/me/notifications/read", { method: "POST", body: { ids: [id] } });
    } catch {
      setItems(previousItems);
      setUnread(previousUnread);
      dispatchNotificationsUpdated(previousUnread);
    }
  };

  const deleteOne = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    e.preventDefault();
    const previousItems = items;
    const previousUnread = unread;
    const notif = items?.find((n) => n.id === id);
    const wasUnread = notif && !isNotificationRead(notif);
    const nextUnread = wasUnread ? Math.max(0, unread - 1) : unread;

    setItems((l) => l?.filter((n) => n.id !== id) ?? null);
    if (wasUnread) {
      setUnread(nextUnread);
      dispatchNotificationsUpdated(nextUnread);
    }

    try {
      await studioApi(`/me/notifications/${id}`, { method: "DELETE" });
      setActionNotice("Notification supprimée.");
      setTimeout(() => setActionNotice(null), 3000);
    } catch {
      setItems(previousItems);
      setUnread(previousUnread);
      if (wasUnread) dispatchNotificationsUpdated(previousUnread);
      setActionNotice("Échec de la suppression.");
      setTimeout(() => setActionNotice(null), 3000);
    }
  };

  const clearAll = async () => {
    if (!items || items.length === 0) return;
    if (!window.confirm("Voulez-vous vraiment effacer toutes vos notifications ?")) return;

    const previousItems = items;
    const previousUnread = unread;

    setItems([]);
    setUnread(0);
    dispatchNotificationsUpdated(0);

    try {
      await studioApi("/me/notifications", { method: "DELETE" });
      setActionNotice("Toutes les notifications ont été effacées.");
      setTimeout(() => setActionNotice(null), 3000);
    } catch {
      setItems(previousItems);
      setUnread(previousUnread);
      dispatchNotificationsUpdated(previousUnread);
      setActionNotice("Échec de l'effacement des notifications.");
      setTimeout(() => setActionNotice(null), 3000);
    }
  };

  if (authLoading) {
    return (
      <div className="p-20 text-center text-sm text-gray-500">
        Chargement de votre session…
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-white dark:bg-[#161616] border border-[#E5E7EB] dark:border-[#262626] flex items-center justify-center mx-auto text-[#FFBF00]">
          <Bell className="w-6 h-6" />
        </div>
        <p className="text-sm text-[#6B7280] dark:text-gray-400">
          Connectez-vous pour consulter votre centre de notifications.
        </p>
        <Link
          href="/login?redirect=/notifications"
          className="inline-block bg-[#FFBF00] text-[#0B0B0B] text-sm font-bold px-5 py-2.5 rounded-xl hover:bg-[#E5AC00] transition"
        >
          Se connecter
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-5">
      {/* En-tête */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-2xl bg-[#FFBF00]/15 border border-[#FFBF00]/35 text-[#FFBF00] flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                Notifications
              </h1>
              {unread > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-[#FFBF00] text-[#0B0B0B] text-[11px] font-black">
                  {unread} non lue{unread > 1 ? "s" : ""}
                </span>
              )}
            </div>
            <p className="text-xs text-[#6B7280] dark:text-[#8E8E8E]">
              Réservations studio, nouveaux épisodes, équipe et alertes importantes.
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <button
            type="button"
            onClick={() => load()}
            disabled={loading}
            className="text-xs bg-[#F3F4F6] dark:bg-[#181818] hover:bg-[#222222] text-[#374151] dark:text-[#D4D4D4] hover:text-white border border-[#E5E7EB] dark:border-[#2B2B2B] font-bold px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-[#FFBF00]" : ""}`} />
            <span>Actualiser</span>
          </button>
          {items && items.length > 0 && unread > 0 && (
            <button
              type="button"
              onClick={markAll}
              className="text-xs bg-[#FFBF00]/10 hover:bg-[#FFBF00]/20 text-[#FFBF00] border border-[#FFBF00]/35 font-bold px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Tout marquer comme lu</span>
            </button>
          )}
          {items && items.length > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="text-xs bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 font-bold px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Tout effacer</span>
            </button>
          )}
        </div>
      </div>

      {/* Barre de filtres : Toutes / Non lues + Catégories */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-[#131313] border border-[#E5E7EB] dark:border-[#242424] rounded-2xl p-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F8F9FA] dark:bg-[#0D0D0D] border border-[#E5E7EB] dark:border-[#222222] shrink-0">
          <button
            type="button"
            onClick={() => setReadFilter("ALL")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              readFilter === "ALL"
                ? "bg-[#242424] text-white"
                : "text-[#888888] hover:text-white"
            }`}
          >
            Toutes {items ? `(${items.length})` : ""}
          </button>
          <button
            type="button"
            onClick={() => setReadFilter("UNREAD")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              readFilter === "UNREAD"
                ? "bg-[#FFBF00] text-[#0B0B0B]"
                : "text-[#888888] hover:text-white"
            }`}
          >
            Non lues ({unread})
          </button>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {CATEGORY_FILTER_OPTIONS.map((opt) => {
            const active = categoryFilter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setCategoryFilter(opt.key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#FFBF00]/15 border-[#FFBF00]/50 text-[#FFBF00]"
                    : "bg-[#191919] border-[#282828] text-[#9A9A9A] hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {actionNotice && (
        <div className="p-3 bg-[#F3F4F6] dark:bg-[#1A1A1A] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl text-xs text-white">
          {actionNotice}
        </div>
      )}

      {error && (
        <div className="p-4 bg-[#1E1212] border border-[#3E1B1B] rounded-xl text-xs text-red-300 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => load()}
            className="px-3 py-1.5 bg-[#3E1B1B] hover:bg-[#5E2B2B] text-white rounded-lg font-bold shrink-0 cursor-pointer"
          >
            Réessayer
          </button>
        </div>
      )}

      {!items && loading && (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-20 bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#242424] rounded-2xl animate-pulse"
            />
          ))}
        </div>
      )}

      {items && filteredItems.length === 0 && !error && (
        <div className="bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#262626] rounded-2xl p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F3F4F6] dark:bg-[#1C1C1C] border border-[#E5E7EB] dark:border-[#2B2B2B] flex items-center justify-center mx-auto">
            {readFilter === "UNREAD" ? (
              <CheckCheck className="w-6 h-6 text-emerald-400" />
            ) : (
              <BellOff className="w-6 h-6 text-[#777777]" />
            )}
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-white">
              {readFilter === "UNREAD"
                ? "Vous êtes à jour !"
                : categoryFilter !== "ALL"
                ? "Aucune notification dans cette catégorie"
                : "Aucune notification pour le moment"}
            </p>
            <p className="text-xs text-[#6B7280] dark:text-[#8E8E8E] max-w-md mx-auto">
              {readFilter === "UNREAD"
                ? "Toutes vos notifications ont déjà été consultées."
                : "Vous recevrez ici les confirmations de réservations studio, les nouveaux épisodes et les actualités importantes."}
            </p>
          </div>
          {(readFilter !== "ALL" || categoryFilter !== "ALL") && (
            <button
              type="button"
              onClick={() => {
                setReadFilter("ALL");
                setCategoryFilter("ALL");
              }}
              className="inline-flex items-center px-4 py-2 rounded-xl bg-[#F3F4F6] dark:bg-[#222222] hover:bg-[#2C2C2C] text-xs font-bold text-[#FFBF00] transition-colors cursor-pointer"
            >
              Réinitialiser les filtres
            </button>
          )}
        </div>
      )}

      {items && filteredItems.length > 0 && (
        <ul className="border border-[#E5E7EB] dark:border-[#262626] rounded-2xl overflow-hidden divide-y divide-[#1D1D1D] bg-white dark:bg-[#121212]">
          {filteredItems.map((n) => {
            const read = isNotificationRead(n);
            const category = resolveNotificationCategory(n);
            const meta = NOTIFICATION_CATEGORY_META[category];
            const targetUrl = getNotificationActionUrl(n);
            const actionLabel = getNotificationActionLabel(n, category);

            const inner = (
              <div
                className={`px-4 py-4 flex items-start justify-between gap-3 group transition-colors ${
                  read ? "bg-[#121212]" : "bg-[#FFBF00]/[0.05]"
                }`}
              >
                <div className="flex gap-3.5 min-w-0 flex-1 items-start">
                  <div className="relative shrink-0 mt-0.5">
                    <span
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center ${meta.iconBgClass} ${meta.iconTextClass}`}
                    >
                      <CategoryIcon category={category} />
                    </span>
                    {!read && (
                      <span
                        className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#FFBF00] ring-2 ring-[#121212]"
                        aria-label="Non lue"
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded border text-[10px] font-bold uppercase tracking-wide ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-[11px] text-[#7A7A7A] shrink-0">
                        {timeAgo(n.createdAt)}
                      </span>
                    </div>

                    <p
                      className={`text-sm leading-snug ${
                        read ? "font-semibold text-[#E0E0E0]" : "font-bold text-white"
                      }`}
                    >
                      {n.title}
                    </p>

                    {n.body && (
                      <p className="text-xs text-[#A8A8A8] leading-relaxed line-clamp-3">
                        {n.body}
                      </p>
                    )}

                    {targetUrl && (
                      <div className="pt-1">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#FFBF00]/15 text-[#FFBF00] border border-[#FFBF00]/30 group-hover:bg-[#FFBF00] group-hover:text-[#0B0B0B] transition-colors">
                          <span>{actionLabel}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {!read && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        void markOne(n.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-[#888] hover:text-emerald-400 p-1.5 rounded-lg hover:bg-emerald-500/10 transition cursor-pointer"
                      title="Marquer comme lue"
                      aria-label="Marquer comme lue"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => deleteOne(e, n.id)}
                    className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-[#888] hover:text-red-400 p-1.5 rounded-lg hover:bg-red-500/10 transition cursor-pointer"
                    title="Supprimer cette notification"
                    aria-label="Supprimer cette notification"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );

            return (
              <li key={n.id}>
                {targetUrl ? (
                  <Link
                    href={targetUrl}
                    onClick={() => !read && markOne(n.id)}
                    className="block hover:bg-[#191919] transition"
                  >
                    {inner}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => !read && markOne(n.id)}
                    className="block w-full text-left hover:bg-[#191919] transition cursor-pointer"
                  >
                    {inner}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {hasMore && items && (
        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={() => items.length > 0 && load(items[items.length - 1].createdAt)}
            disabled={loadingMore}
            className="bg-[#242424] hover:bg-[#303030] text-white text-xs font-bold px-5 py-2.5 rounded-xl transition disabled:opacity-50 cursor-pointer"
          >
            {loadingMore ? "Chargement des suivantes…" : "Voir plus de notifications"}
          </button>
        </div>
      )}
    </div>
  );
}
