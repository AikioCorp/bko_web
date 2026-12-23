"use client";

import { Headphone, Video } from "iconsax-react";
import type { PlayerMediaSource } from "@/store/playerStore";

type Mode = "AUDIO" | "VIDEO";

export function PlaybackModeSwitch({ mode, sources, onChange, compact = false }: {
  mode: Mode;
  sources: Pick<PlayerMediaSource, "type">[];
  onChange: (mode: Mode) => void;
  compact?: boolean;
}) {
  return (
    <div role="group" aria-label="Mode de lecture"
      className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
      {(["AUDIO", "VIDEO"] as const).map(value => {
        const label = value === "AUDIO" ? "Audio" : "Vidéo";
        const Icon = value === "AUDIO" ? Headphone : Video;
        const available = sources.some(s => s.type === value);
        const active = available && mode === value;
        return (
          <span key={value} title={available ? label : label + " indisponible"}>
            <button type="button" aria-pressed={active} aria-label={available ? label : label + " indisponible"}
              disabled={!available} onClick={event => { event.stopPropagation(); if (!active) onChange(value); }}
              className={`flex min-h-9 min-w-9 items-center justify-center gap-1.5 rounded-full text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bamako-gold motion-safe:transition-colors ${compact ? "px-2" : "px-4"} ${active ? "bg-bamako-gold text-bamako-black" : "text-[var(--text-secondary)] enabled:hover:bg-[var(--bg-surface-hover)] disabled:cursor-not-allowed disabled:line-through"}`}>
              <Icon size={18} color="currentColor" aria-hidden="true" />
              <span className={compact ? "hidden lg:inline" : ""}>{label}</span>
            </button>
          </span>
        );
      })}
    </div>
  );
}
