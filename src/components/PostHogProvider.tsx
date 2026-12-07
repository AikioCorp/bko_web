"use client";

import { Suspense, useEffect, useRef, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { PostHogProvider as ReactPostHogProvider } from "posthog-js/react";
import posthog from "posthog-js";
import { getPostHog } from "@/lib/posthog";
import { useAuthStore } from "@/store/authStore";

function syncIdentity() {
  const client = getPostHog();
  if (!client) return;
  const { user, isAuthenticated } = useAuthStore.getState();
  const userId = isAuthenticated ? user?.id : undefined;
  if (userId) {
    if (client.get_distinct_id() !== userId) {
      if (client.get_property("$user_id")) client.reset();
      client.identify(userId);
    }
  } else if (client.get_property("$user_id")) {
    client.reset();
  }
}

function PageViews() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const previousUrl = useRef<string | null>(null);
  useEffect(() => {
    if (!pathname) return;
    const url = window.location.href;
    if (previousUrl.current === url) return;
    try {
      syncIdentity();
      getPostHog()?.capture("$pageview", { $current_url: url });
      previousUrl.current = url;
    } catch {
      // Analytics must not affect navigation.
    }
  }, [pathname, searchParams]);
  return null;
}

export function PostHogProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const sync = () => {
      try { syncIdentity(); } catch { /* Keep authentication independent of analytics. */ }
    };
    sync();
    return useAuthStore.subscribe(sync);
  }, []);

  return (
    <ReactPostHogProvider client={posthog}>
      <Suspense fallback={null}><PageViews /></Suspense>
      {children}
    </ReactPostHogProvider>
  );
}
