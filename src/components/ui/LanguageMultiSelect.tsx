"use client";

import React, { useMemo } from "react";
import useSWR from "swr";
import { Check, Star } from "lucide-react";
import { fetchApi } from "@/lib/api";
import {
  LanguageOption,
  getLanguageLabel,
  mergeLanguageOptions,
  normalizeLanguageCode,
} from "@/lib/languages";

interface LanguageMultiSelectProps {
  value: string[];
  onChange: (next: string[]) => void;
  options?: LanguageOption[] | null;
  disabled?: boolean;
  minSelected?: number;
  compact?: boolean;
  helperText?: string;
  className?: string;
}

export function LanguageMultiSelect({
  value,
  onChange,
  options,
  disabled = false,
  minSelected = 1,
  compact = false,
  helperText,
  className = "",
}: LanguageMultiSelectProps) {
  const shouldFetch = options === undefined;
  const { data: fetchedLanguages } = useSWR<LanguageOption[]>(
    shouldFetch ? "/languages" : null,
    (url: string) =>
      fetchApi(url)
        .then((res) => (Array.isArray(res?.data) ? res.data : []))
        .catch(() => []),
    { revalidateOnFocus: false }
  );

  const selected = useMemo(() => {
    const out: string[] = [];
    for (const raw of value || []) {
      const code = normalizeLanguageCode(raw);
      if (code && !out.includes(code)) out.push(code);
    }
    return out;
  }, [value]);

  const available = useMemo(
    () => mergeLanguageOptions(options ?? fetchedLanguages, selected),
    [options, fetchedLanguages, selected]
  );

  const handleToggle = (code: string) => {
    if (disabled) return;
    if (selected.includes(code)) {
      if (selected.length <= minSelected) return;
      onChange(selected.filter((c) => c !== code));
    } else {
      onChange([...selected, code]);
    }
  };

  const handlePromotePrimary = (code: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (disabled) return;
    const rest = selected.filter((c) => c !== code);
    onChange([code, ...rest]);
  };

  return (
    <div className={`space-y-2 ${className}`}>
      <div
        role="group"
        aria-label="Sélection des langues"
        className="flex flex-wrap gap-2"
      >
        {available.map((lang) => {
          const isSelected = selected.includes(lang.code);
          const isPrimary = selected[0] === lang.code;
          const isLocked = isSelected && selected.length <= minSelected;

          return (
            <div
              key={lang.code}
              className={`inline-flex items-center rounded-xl border transition-all ${
                isSelected
                  ? "bg-[#FFBF00]/15 border-[#FFBF00] text-[#E5A800] dark:text-[#FFBF00]"
                  : "bg-[#F9FAFB] dark:bg-[#0B0B0B] border-[#E5E7EB] dark:border-[#2A2A2A] text-[#4B5563] dark:text-[#B8B8B8] hover:border-[#D1D5DB] dark:hover:border-[#4A4A4A] hover:text-[#0B0B0B] dark:hover:text-white"
              } ${disabled ? "opacity-50 pointer-events-none" : ""}`}
            >
              <button
                type="button"
                disabled={disabled}
                aria-pressed={isSelected}
                onClick={() => handleToggle(lang.code)}
                title={
                  isLocked
                    ? "Au moins une langue doit rester sélectionnée"
                    : isSelected
                    ? `Retirer ${lang.name}`
                    : `Ajouter ${lang.name}`
                }
                className={`inline-flex items-center gap-2 font-semibold ${
                  compact ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-xs"
                }`}
              >
                <span
                  className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                    isSelected
                      ? "bg-[#FFBF00] border-[#FFBF00] text-[#0B0B0B]"
                      : "border-[#D1D5DB] dark:border-[#3F3F46] bg-white dark:bg-[#141414]"
                  }`}
                >
                  {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                </span>
                <span>{lang.name}</span>
                {isPrimary && selected.length > 1 && (
                  <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-[#FFBF00] text-[#0B0B0B]">
                    Principale
                  </span>
                )}
              </button>

              {isSelected && !isPrimary && !disabled && (
                <button
                  type="button"
                  onClick={(e) => handlePromotePrimary(lang.code, e)}
                  title={`Définir ${lang.name} comme langue principale`}
                  className="pr-2.5 pl-1 py-1.5 text-[#E5A800]/70 dark:text-[#FFBF00]/70 hover:text-[#E5A800] dark:hover:text-[#FFBF00] transition-colors"
                >
                  <Star className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      <p className="text-[11px] text-[#6B7280] dark:text-[#757575]">
        {helperText ??
          (selected.length > 1
            ? `${selected.length} langues sélectionnées · Langue principale : ${getLanguageLabel(selected[0], available)} (cliquez sur ★ pour changer la langue principale).`
            : "Vous pouvez sélectionner plusieurs langues. La première langue sélectionnée est utilisée comme langue principale.")}
      </p>
    </div>
  );
}

export function LanguageBadges({
  codes,
  options,
  emptyLabel = "—",
}: {
  codes: string[];
  options?: LanguageOption[] | null;
  emptyLabel?: string;
}) {
  const unique = Array.from(
    new Set((codes || []).map((c) => normalizeLanguageCode(c)).filter(Boolean))
  );

  if (unique.length === 0) {
    return <span className="text-sm text-[#6B7280] dark:text-[#757575]">{emptyLabel}</span>;
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {unique.map((code, index) => (
        <span
          key={code}
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold border ${
            index === 0
              ? "bg-[#FFBF00]/15 text-[#E5A800] dark:text-[#FFBF00] border-[#FFBF00]/40 dark:border-[#FFBF00]/30"
              : "bg-[#F3F4F6] dark:bg-[#222222] text-[#0B0B0B] dark:text-white border-[#E5E7EB] dark:border-[#333333]"
          }`}
        >
          <span>{getLanguageLabel(code, options)}</span>
          {index === 0 && unique.length > 1 && (
            <span className="text-[9px] uppercase opacity-80">• Principale</span>
          )}
        </span>
      ))}
    </div>
  );
}
