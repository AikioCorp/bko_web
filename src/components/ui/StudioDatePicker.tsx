"use client";

import React, { useMemo, useState } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { getBamakoTodayIso, getMinBookableIsoDate } from "@/lib/studioBooking";

const MONTHS_FR = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
];

const WEEKDAYS_FR = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

function isWeekendDate(date: Date): boolean {
  const day = date.getDay();
  return day === 0 || day === 6;
}

export function isWeekendIsoDate(isoDate?: string): boolean {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
  const [y, m, d] = isoDate.split("-").map(Number);
  return isWeekendDate(new Date(y, m - 1, d));
}

function getNextBusinessDay(from: Date): Date {
  const next = new Date(from);
  do {
    next.setDate(next.getDate() + 1);
  } while (isWeekendDate(next));
  return next;
}

function getNextMonday(from: Date): Date {
  const next = new Date(from);
  const day = next.getDay();
  const diffToMon = (1 - day + 7) % 7 || 7;
  next.setDate(next.getDate() + diffToMon);
  return next;
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatDateFr(isoDate?: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

interface StudioDatePickerProps {
  value: string;
  onChange: (isoDate: string) => void;
  minDate?: string;
}

export function StudioDatePicker({ value, onChange, minDate }: StudioDatePickerProps) {
  const todayIso = useMemo(() => getBamakoTodayIso(), []);
  const defaultMinIso = useMemo(() => getMinBookableIsoDate(), []);
  const minIso = useMemo(() => {
    if (minDate && /^\d{4}-\d{2}-\d{2}$/.test(minDate) && minDate > defaultMinIso) {
      return minDate;
    }
    return defaultMinIso;
  }, [minDate, defaultMinIso]);

  const today = useMemo(() => {
    const [y, m, d] = todayIso.split("-").map(Number);
    return new Date(y, m - 1, d);
  }, [todayIso]);

  const initialMonth = useMemo(() => {
    if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [y, m] = value.split("-").map(Number);
      return new Date(y, m - 1, 1);
    }
    const [y, m] = minIso.split("-").map(Number);
    return new Date(y, m - 1, 1);
  }, [value, minIso]);

  const [viewMonth, setViewMonth] = useState<Date>(initialMonth);
  const [isOpen, setIsOpen] = useState(false);

  const quickDates = useMemo(() => {
    const items: Array<{ label: string; iso: string }> = [];

    const nextOpen = getNextBusinessDay(today);
    const nextOpenIso = toIsoDate(nextOpen);
    const effectiveFirstIso = nextOpenIso >= minIso ? nextOpenIso : minIso;
    const [fy, fm, fd] = effectiveFirstIso.split("-").map(Number);
    const firstDate = new Date(fy, fm - 1, fd);
    const diffDays = Math.round(
      (firstDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );
    items.push({
      label: diffDays === 1 ? "Demain" : "Prochain jour ouvré",
      iso: effectiveFirstIso,
    });

    const secondOpen = getNextBusinessDay(firstDate);
    const secondOpenIso = toIsoDate(secondOpen);
    if (!items.some((item) => item.iso === secondOpenIso)) {
      items.push({
        label: secondOpen.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }),
        iso: secondOpenIso,
      });
    }

    const nextMon = getNextMonday(today);
    const nextMonIso = toIsoDate(nextMon);
    if (nextMonIso >= minIso && !items.some((item) => item.iso === nextMonIso)) {
      items.push({ label: "Lundi prochain", iso: nextMonIso });
    }

    return items;
  }, [today, minIso]);

  const calendarDays = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    // Convert Sunday=0..Saturday=6 to Monday=0..Sunday=6
    const startOffset = (firstDay.getDay() + 6) % 7;
    const cells: Array<{
      iso: string;
      day: number;
      inMonth: boolean;
      disabled: boolean;
      isWeekend: boolean;
      isToday: boolean;
    }> = [];

    for (let i = 0; i < startOffset; i++) {
      cells.push({
        iso: `empty-start-${i}`,
        day: 0,
        inMonth: false,
        disabled: true,
        isWeekend: false,
        isToday: false,
      });
    }
    for (let d = 1; d <= lastDay.getDate(); d++) {
      const dt = new Date(year, month, d);
      const iso = toIsoDate(dt);
      const weekend = isWeekendDate(dt);
      cells.push({
        iso,
        day: d,
        inMonth: true,
        // Règle stricte : jamais le même jour (iso < minIso) et week-ends désactivés
        disabled: iso < minIso || weekend,
        isWeekend: weekend,
        isToday: iso === todayIso,
      });
    }
    return cells;
  }, [viewMonth, minIso, todayIso]);

  const canGoPrevMonth = useMemo(() => {
    const prevLast = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 0);
    return toIsoDate(prevLast) >= minIso;
  }, [viewMonth, minIso]);

  const selectedIsWeekend = isWeekendIsoDate(value);
  const selectedTooEarly = Boolean(value && value < minIso);

  return (
    <div className="space-y-2">
      {/* Trigger button */}
      <button
        type="button"
        onClick={() => setIsOpen((o) => !o)}
        className={`w-full bg-[#181818] border rounded-xl px-3.5 py-2.5 text-left text-xs flex items-center justify-between transition-colors ${
          isOpen || value
            ? "border-[#FFBF00]/70 text-white"
            : "border-[#2E2E2E] text-[#8E8E8E] hover:border-[#444]"
        }`}
      >
        <span className="flex items-center gap-2 truncate">
          <CalendarIcon className="w-4 h-4 text-[#FFBF00] shrink-0" />
          <span className={value ? "text-white font-semibold capitalize" : "text-[#777]"}>
            {value ? formatDateFr(value) : "Choisir une date sur le calendrier"}
          </span>
        </span>
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#F3F4F6] dark:bg-[#222222] text-[#FFBF00] shrink-0">
          {isOpen ? "Fermer" : "Calendrier"}
        </span>
      </button>

      {(selectedIsWeekend || selectedTooEarly) && (
        <div className="px-3 py-2 rounded-xl bg-red-950/35 border border-red-500/35 text-[11px] text-red-200">
          {selectedIsWeekend
            ? "Le studio est fermé le samedi et le dimanche. Merci de choisir un jour ouvré (lundi–vendredi)."
            : "Réservation impossible le même jour ou dans le passé. Choisissez au plus tôt le prochain jour ouvré (min. 7h d'avance)."}
        </div>
      )}

      {/* Quick chips */}
      <div className="flex flex-wrap gap-1.5">
        {quickDates.map((q) => {
          const active = value === q.iso;
          return (
            <button
              key={q.iso}
              type="button"
              onClick={() => {
                onChange(q.iso);
                setIsOpen(false);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors border ${
                active
                  ? "bg-[#FFBF00] text-black border-[#FFBF00]"
                  : "bg-[#161616] text-[#A0A0A0] border-[#262626] hover:border-[#444] hover:text-white"
              }`}
            >
              {q.label}
            </button>
          );
        })}
      </div>

      {/* Inline Calendar Grid */}
      {isOpen && (
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#161616] border border-[#E5E7EB] dark:border-[#2C2C2C] space-y-3 shadow-xl">
          <div className="flex items-center justify-between">
            <button
              type="button"
              disabled={!canGoPrevMonth}
              onClick={() =>
                setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))
              }
              className="p-1.5 rounded-lg bg-[#202020] text-[#CCC] hover:text-white disabled:opacity-30"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold text-white">
              {MONTHS_FR[viewMonth.getMonth()]} {viewMonth.getFullYear()}
            </span>
            <button
              type="button"
              onClick={() =>
                setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))
              }
              className="p-1.5 rounded-lg bg-[#202020] text-[#CCC] hover:text-white"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS_FR.map((wd) => (
              <div key={wd} className="text-[10px] font-bold text-[#666] py-1">
                {wd}
              </div>
            ))}
            {calendarDays.map((cell) => {
              if (!cell.inMonth) {
                return <div key={cell.iso} className="h-8" />;
              }
              const isSelected = value === cell.iso && !cell.disabled;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={cell.disabled}
                  onClick={() => {
                    onChange(cell.iso);
                    setIsOpen(false);
                  }}
                  title={
                    cell.isWeekend
                      ? "Fermé le week-end (lundi–vendredi uniquement)"
                      : cell.isToday
                      ? "Réservation impossible le même jour"
                      : cell.disabled
                      ? "Date non réservable"
                      : undefined
                  }
                  className={`h-8 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center ${
                    cell.disabled
                      ? cell.isToday
                        ? "text-[#666666] bg-[#1C1C1C] border border-[#2A2A2A] cursor-not-allowed line-through"
                        : "text-[#3D3D3D] cursor-not-allowed"
                      : isSelected
                      ? "bg-[#FFBF00] text-black font-black"
                      : "text-[#D4D4D4] hover:bg-[#242424] hover:text-white cursor-pointer"
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <p className="text-[10px] text-[#6B7280] dark:text-[#8E8E8E] text-center pt-1 border-t border-[#E5E7EB] dark:border-[#242424]">
            Ouvert du lundi au vendredi • 09h00 à 18h00 (fin max 18h00) · Jamais le même jour (min. 7h d&apos;avance).
          </p>
        </div>
      )}
    </div>
  );
}
