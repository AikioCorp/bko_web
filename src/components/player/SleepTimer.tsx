"use client";

import React, { useEffect, useRef, useState } from "react";
import { Moon, Check } from "lucide-react";
import { usePlayerStore } from "@/store/playerStore";

const OPTIONS = [5, 15, 30, 45, 60];

/** Minuteur de sommeil : met le lecteur en pause après N minutes. */
export function SleepTimer() {
  const pause = usePlayerStore((s) => s.pause);
  const [open, setOpen] = useState(false);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [left, setLeft] = useState(0);
  const timeout = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!endsAt) return;
    timeout.current = setInterval(() => {
      const remaining = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
      setLeft(remaining);
      if (remaining <= 0) {
        pause();
        setEndsAt(null);
      }
    }, 1000);
    return () => {
      if (timeout.current) clearInterval(timeout.current);
    };
  }, [endsAt, pause]);

  const start = (min: number | null) => {
    setOpen(false);
    if (min === null) return setEndsAt(null);
    setLeft(min * 60);
    setEndsAt(Date.now() + min * 60000);
  };

  const label = endsAt ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : null;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        aria-label="Minuteur de sommeil"
        title="Minuteur de sommeil"
        className={`px-3 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1 transition-colors active:scale-95 ${
          endsAt ? "bg-[#FFBF00] text-[#0B0B0B] border-[#FFBF00]" : "bg-[#161616] border-[#262626] text-white hover:text-[#FFBF00]"
        }`}
      >
        <Moon className="w-3.5 h-3.5" />
        {label && <span>{label}</span>}
      </button>
      {open && (
        <div className="absolute bottom-full right-0 mb-3 bg-[#181818] rounded-2xl shadow-2xl border border-[#2A2A2A] py-1.5 w-40 overflow-hidden z-50">
          {OPTIONS.map((m) => (
            <button key={m} onClick={() => start(m)} className="w-full text-left px-3.5 py-2 hover:bg-[#242424] text-xs font-medium text-white">
              {m} minutes
            </button>
          ))}
          <button onClick={() => start(null)} className="w-full text-left px-3.5 py-2 hover:bg-[#242424] text-xs font-medium text-white flex items-center justify-between">
            <span>Désactiver</span>
            {!endsAt && <Check className="w-3.5 h-3.5 text-[#FFBF00]" />}
          </button>
        </div>
      )}
    </div>
  );
}
