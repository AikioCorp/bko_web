export type NotificationCategory =
  | "STUDIO"
  | "PAYMENT"
  | "PODCAST"
  | "TEAM"
  | "SECURITY"
  | "INFO";

export interface WebNotification {
  id: string;
  type?: string | null;
  category?: string | null;
  title: string;
  body?: string | null;
  link?: string | null;
  actionUrl?: string | null;
  actionLabel?: string | null;
  readAt?: string | null;
  isRead?: boolean | null;
  createdAt: string;
}

export const NOTIFICATIONS_UPDATED_EVENT = "bko:notifications-updated";

export function dispatchNotificationsUpdated(unread?: number): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(NOTIFICATIONS_UPDATED_EVENT, {
      detail: typeof unread === "number" ? { unread } : {},
    })
  );
}

export function isNotificationRead(n: WebNotification): boolean {
  return Boolean(n.readAt || n.isRead);
}

/**
 * Retourne un lien interne sécurisé depuis `actionUrl` (prioritaire) ou `link`.
 */
export function getNotificationActionUrl(n: WebNotification): string | null {
  const raw = n.actionUrl || n.link;
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\")) {
    return trimmed;
  }
  return null;
}

/**
 * Résout la catégorie visuelle d'une notification à partir de `category` ou `type`.
 */
export function resolveNotificationCategory(n: WebNotification): NotificationCategory {
  const raw = `${n.category || ""} ${n.type || ""}`.toUpperCase();

  if (
    raw.includes("DEPOSIT") ||
    raw.includes("PAYMENT") ||
    raw.includes("INVOICE") ||
    raw.includes("SUBSCRIPTION") ||
    raw.includes("BILLING")
  ) {
    return "PAYMENT";
  }

  if (raw.includes("STUDIO") || raw.includes("BOOKING") || raw.includes("DELIVERABLE")) {
    return "STUDIO";
  }

  if (
    raw.includes("TEAM") ||
    raw.includes("INVITATION") ||
    raw.includes("MEMBER") ||
    raw.includes("ROLE")
  ) {
    return "TEAM";
  }

  if (
    raw.includes("EPISODE") ||
    raw.includes("PODCAST") ||
    raw.includes("CREATOR") ||
    raw.includes("AUDIO") ||
    raw.includes("COMMENT")
  ) {
    return "PODCAST";
  }

  if (
    raw.includes("REPORT") ||
    raw.includes("SUSPEND") ||
    raw.includes("SECURITY") ||
    raw.includes("MODERATION") ||
    raw.includes("CLAIM")
  ) {
    return "SECURITY";
  }

  return "INFO";
}

export const NOTIFICATION_CATEGORY_META: Record<
  NotificationCategory,
  {
    label: string;
    badgeClass: string;
    iconBgClass: string;
    iconTextClass: string;
  }
> = {
  STUDIO: {
    label: "Studio",
    badgeClass: "bg-[#FFBF00]/15 text-[#FFBF00] border-[#FFBF00]/30",
    iconBgClass: "bg-[#FFBF00]/15 border-[#FFBF00]/35",
    iconTextClass: "text-[#FFBF00]",
  },
  PAYMENT: {
    label: "Paiement",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    iconBgClass: "bg-emerald-500/15 border-emerald-500/35",
    iconTextClass: "text-emerald-400",
  },
  PODCAST: {
    label: "Podcast",
    badgeClass: "bg-purple-500/15 text-purple-300 border-purple-500/30",
    iconBgClass: "bg-purple-500/15 border-purple-500/35",
    iconTextClass: "text-purple-400",
  },
  TEAM: {
    label: "Équipe",
    badgeClass: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    iconBgClass: "bg-sky-500/15 border-sky-500/35",
    iconTextClass: "text-sky-400",
  },
  SECURITY: {
    label: "Modération",
    badgeClass: "bg-orange-500/15 text-orange-300 border-orange-500/30",
    iconBgClass: "bg-orange-500/15 border-orange-500/35",
    iconTextClass: "text-orange-400",
  },
  INFO: {
    label: "Info",
    badgeClass: "bg-neutral-500/15 text-neutral-300 border-neutral-500/30",
    iconBgClass: "bg-[#1F1F1F] border-[#323232]",
    iconTextClass: "text-[#D4D4D4]",
  },
};

export function getNotificationActionLabel(
  n: WebNotification,
  category: NotificationCategory
): string {
  if (n.actionLabel && n.actionLabel.trim()) return n.actionLabel.trim();
  const url = getNotificationActionUrl(n) || "";
  if (n.type === "TEAM_MEMBER_ADDED" || url.includes("/studio/podcasts")) {
    return "Ouvrir l’émission";
  }
  if (category === "STUDIO") return "Voir la réservation";
  if (category === "PAYMENT") return "Voir le détail";
  if (category === "PODCAST") return "Écouter";
  if (category === "TEAM") return "Accéder à l’équipe";
  return "Ouvrir";
}
