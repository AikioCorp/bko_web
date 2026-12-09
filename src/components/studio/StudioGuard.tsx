"use client";

import React, { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import useSWR from "swr";
import { Loader2, AlertCircle } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { fetchApi } from "@/lib/api";

export function StudioGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, isLoading, user } = useAuthStore();
  const onboarding = pathname === "/studio/onboarding";
  const { data, error, mutate } = useSWR(
    isAuthenticated && !onboarding ? ["/me/studio-access", user?.id] : null,
    ([url]) => fetchApi<{ canAccess: boolean }>(url).then((res) => res.data),
    { revalidateOnFocus: true, shouldRetryOnError: false }
  );

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace(`/login?redirect=${encodeURIComponent(pathname || "/studio")}`);
    } else if (!onboarding && data && !data.canAccess) {
      router.replace("/studio/onboarding");
    }
  }, [isLoading, isAuthenticated, onboarding, data, pathname, router]);

  if (error) {
    return (
      <div
        role="alert"
        className="min-h-screen bg-[#F8F9FA] dark:bg-[#09090B] flex items-center justify-center p-6"
      >
        <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#111113] border border-[#27272A] p-6 text-center space-y-4">
          <div className="w-11 h-11 rounded-xl bg-red-500/10 border border-red-500/25 flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5 text-red-400" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-white">
              Impossible de vérifier votre accès au Studio
            </p>
            <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">
              Vérifiez votre connexion puis réessayez.
            </p>
          </div>
          <button
            type="button"
            onClick={() => mutate()}
            className="px-4 py-2 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] text-xs font-bold transition-colors"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  if (isLoading || !isAuthenticated || (!onboarding && !data?.canAccess)) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#09090B] flex flex-col items-center justify-center gap-3 text-xs text-[#6B7280] dark:text-[#A1A1AA]">
        <Loader2 className="w-6 h-6 text-[#FFBF00] animate-spin" />
        <span>Vérification des accès Studio…</span>
      </div>
    );
  }

  return <>{children}</>;
}
