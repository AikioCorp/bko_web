"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useAuthPromptStore } from "@/store/authPromptStore";

type Handlers = Record<string, (...args: any[]) => unknown>;

/** Store serializable intent; execute the current handler after auth and page data are ready. */
export function useAuthActions(scope: string, handlers: Handlers, ready = true) {
  const pathname = usePathname();
  const authenticated = useAuthStore(s => s.isAuthenticated);
  const loading = useAuthStore(s => s.isLoading);
  const suspended = useAuthStore(s => s.user?.isSuspended);
  const pending = useAuthPromptStore(s => s.pending);
  const open = useAuthPromptStore(s => s.open);
  const current = useRef(handlers);
  current.current = handlers;

  useEffect(() => {
    if (!ready || !authenticated || loading || suspended || open || !pending || pending.scope !== scope) return;
    const [targetPath, ...query] = pending.returnUrl.split("#")[0].split("?");
    const currentSearch = typeof window !== "undefined" ? new URLSearchParams(window.location.search).toString() : "";
    if (targetPath !== pathname || new URLSearchParams(query.join("?")).toString() !== currentSearch || !current.current[pending.action]) return;
    // Claim synchronously so StrictMode and repeated renders cannot repeat a mutation.
    const claimed = useAuthPromptStore.getState().consume();
    if (!claimed) return;
    // Layout can still grow while cached data and images arrive after navigation.
    const container = document.querySelector<HTMLElement>("[data-app-scroll]");
    const restore = () => {
      if (window.location.pathname !== pathname) return;
      if (container) container.scrollTop = claimed.scrollTop;
      else window.scrollTo(0, claimed.scrollTop);
    };
    requestAnimationFrame(restore);
    if (container?.firstElementChild) {
      const observer = new ResizeObserver(restore);
      observer.observe(container.firstElementChild);
      const stop = () => observer.disconnect();
      container.addEventListener("wheel", stop, { once: true, passive: true });
      container.addEventListener("touchstart", stop, { once: true, passive: true });
      setTimeout(() => {
        stop(); container.removeEventListener("wheel", stop); container.removeEventListener("touchstart", stop);
      }, 5000);
    }
    Promise.resolve().then(() => current.current[claimed.action](...claimed.args))
      .catch(() => useAuthPromptStore.getState().fail());
  }, [authenticated, loading, suspended, pending, open, ready, scope, pathname]);

  return (action: string, args: any[] = [], message = "continuer") => {
    useAuthPromptStore.getState().request(scope, action, args, message);
  };
}
