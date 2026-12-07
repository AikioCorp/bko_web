import { create } from "zustand";
import { sanitizeRedirect } from "@/lib/auth-navigation";

const KEY = "bko_pending_action";
export type PendingAction = {
  scope: string;
  action: string;
  args: any[];
  message: string;
  returnUrl: string;
  scrollTop: number;
  createdAt: number;
};

export function readPendingAction(): PendingAction | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(KEY) || "null");
    if (!value || typeof value.scope !== "string" || typeof value.action !== "string" ||
      !Array.isArray(value.args) || typeof value.message !== "string" ||
      !sanitizeRedirect(value.returnUrl) || !Number.isFinite(value.scrollTop) ||
      !Number.isFinite(value.createdAt) || Date.now() - value.createdAt > 30 * 60 * 1000) return null;
    return value;
  } catch { return null; }
}

export const useAuthPromptStore = create<{
  pending: PendingAction | null;
  open: boolean;
  error: string;
  hydrate: () => void;
  request: (scope: string, action: string, args: any[], message: string) => void;
  dismiss: () => void;
  consume: () => PendingAction | null;
  fail: () => void;
}>((set, get) => ({
  pending: null, open: false, error: "",
  hydrate: () => set({ pending: readPendingAction() }),
  request: (scope, action, args, message) => {
    const pending: PendingAction = {
      scope, action, args, message,
      returnUrl: window.location.pathname + window.location.search + window.location.hash,
      scrollTop: document.querySelector("[data-app-scroll]")?.scrollTop ?? window.scrollY,
      createdAt: Date.now(),
    };
    try { sessionStorage.setItem(KEY, JSON.stringify(pending)); } catch { /* In-memory flow still works. */ }
    set({ pending, open: true, error: "" });
  },
  dismiss: () => {
    try { sessionStorage.removeItem(KEY); } catch {}
    set({ pending: null, open: false, error: "" });
  },
  consume: () => {
    const pending = get().pending;
    try { sessionStorage.removeItem(KEY); } catch {}
    set({ pending: null, open: false });
    return pending;
  },
  fail: () => set({ error: "Votre action n’a pas abouti. Réessayez depuis son bouton." }),
}));
