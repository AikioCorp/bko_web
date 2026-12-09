"use client";

import React, { useEffect } from "react";
import { Smartphone, Clock, X, Loader2 } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useDownloadQueueStore } from "@/store/downloadQueueStore";
import { useAuthActions } from "@/hooks/useAuthActions";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";

interface RemoteDownloadButtonProps {
  episodeId: string;
  variant?: "pill" | "icon" | "menu-item";
  onFeedback?: (message: string) => void;
  onNoMobileDevice?: () => void;
  className?: string;
}

export function RemoteDownloadButton({
  episodeId,
  variant = "pill",
  onFeedback,
  onNoMobileDevice,
  className = "",
}: RemoteDownloadButtonProps) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const {
    queuedEpisodeIds,
    pendingEpisodeIds,
    isLoaded,
    isLoading,
    loadQueue,
    enqueueEpisode,
    cancelEpisode,
    reset,
  } = useDownloadQueueStore();

  const promptAuth = useAuthActions(
    `remote-download:${episodeId}`,
    {
      enqueue: async () => {
        const res = await enqueueEpisode(episodeId);
        if (res.hasActiveMobile === false) {
          onNoMobileDevice?.();
        }
        if (res.message) onFeedback?.(res.message);
      },
    },
    !isAuthenticated || isLoaded
  );

  useEffect(() => {
    if (isAuthenticated) {
      if (!isLoaded && !isLoading) {
        void loadQueue();
      }
    } else if (isLoaded) {
      reset();
    }
  }, [isAuthenticated, isLoaded, isLoading, loadQueue, reset]);

  if (!episodeId) return null;

  const queued = isAuthenticated && queuedEpisodeIds.has(episodeId);
  const busy = pendingEpisodeIds.has(episodeId);

  const handleClick = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (busy) return;

    if (!isAuthenticated) {
      promptAuth("enqueue", [episodeId], "télécharger cet épisode sur votre téléphone");
      return;
    }

    if (queued) {
      const res = await cancelEpisode(episodeId);
      if (res.message) onFeedback?.(res.message);
      return;
    }

    const res = await enqueueEpisode(episodeId);
    if (res.hasActiveMobile === false) {
      onNoMobileDevice?.();
    }
    if (res.message) onFeedback?.(res.message);
  };

  if (variant === "menu-item") {
    return (
      <DropdownMenuItem
        onClick={(e) => {
          void handleClick(e);
        }}
        disabled={busy}
        className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium hover:bg-[#1F1F1F] focus:bg-[#1F1F1F]"
      >
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin text-[#FFBF00]" />
        ) : queued ? (
          <Clock className="h-4 w-4 text-[#FFBF00]" />
        ) : (
          <Smartphone className="h-4 w-4 text-[#FFBF00]" />
        )}
        <span className={queued ? "text-[#FFBF00] font-semibold" : ""}>
          {queued
            ? "En attente sur ton téléphone (Annuler)"
            : "Télécharger sur mon téléphone"}
        </span>
      </DropdownMenuItem>
    );
  }

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        aria-pressed={queued}
        aria-label={
          queued
            ? "En attente sur ton téléphone — cliquer pour annuler"
            : "Télécharger sur mon téléphone"
        }
        title={
          queued
            ? "En attente sur ton téléphone (cliquer pour annuler)"
            : "Télécharger sur mon téléphone"
        }
        className={`group/dl inline-flex items-center justify-center rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00] disabled:opacity-50 ${
          queued
            ? "h-9 px-2.5 gap-1.5 bg-[#1B170A] border border-[#FFBF00]/45 text-[#FFBF00] hover:bg-[#26200D]"
            : "h-9 w-9 text-[#9A9A9A] hover:bg-[#222222] hover:text-[#FFBF00]"
        } ${className}`}
      >
        {busy ? (
          <Loader2 className="w-4 h-4 animate-spin text-[#FFBF00]" />
        ) : queued ? (
          <>
            <Clock className="w-3.5 h-3.5 shrink-0 group-hover/dl:hidden" />
            <X className="w-3.5 h-3.5 shrink-0 hidden group-hover/dl:block" />
            <span className="hidden sm:inline text-[11px] font-bold whitespace-nowrap">
              En attente
            </span>
          </>
        ) : (
          <Smartphone className="w-4 h-4 shrink-0" />
        )}
      </button>
    );
  }

  // Default: "pill" variant (for Episode Detail page)
  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      aria-pressed={queued}
      title={
        queued
          ? "En attente sur ton téléphone — cliquer pour annuler"
          : "Télécharger sur mon téléphone (écoute hors-ligne sur l'app mobile)"
      }
      className={`group/dl inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-full border transition-colors disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00] ${
        queued
          ? "bg-[#1B170A] border-[#FFBF00]/50 text-[#FFBF00] hover:bg-[#261E0D]"
          : "bg-[#1C1C1C] hover:bg-[#252525] border-[#2E2E2E] text-[#D4D4D4] hover:text-[#FFBF00] hover:border-[#FFBF00]/40"
      } ${className}`}
    >
      {busy ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FFBF00] shrink-0" />
      ) : queued ? (
        <>
          <Clock className="w-3.5 h-3.5 text-[#FFBF00] shrink-0 group-hover/dl:hidden" />
          <X className="w-3.5 h-3.5 text-[#FFBF00] shrink-0 hidden group-hover/dl:block" />
        </>
      ) : (
        <Smartphone className="w-3.5 h-3.5 text-[#FFBF00] shrink-0" />
      )}
      <span>
        {busy
          ? "Synchronisation..."
          : queued
          ? "En attente sur ton téléphone"
          : "Télécharger sur mon téléphone"}
      </span>
      {queued && !busy && (
        <span className="ml-0.5 text-[10px] opacity-75 group-hover/dl:opacity-100">
          · Annuler
        </span>
      )}
    </button>
  );
}
