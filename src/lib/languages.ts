import { normalizeLanguage } from "./catalog-filters";

export interface LanguageOption {
  code: string;
  name: string;
  nativeName?: string | null;
  isActive?: boolean;
}

export const DEFAULT_LANGUAGES: LanguageOption[] = [
  { code: "fr", name: "Français", nativeName: "Français" },
  { code: "bm", name: "Bamanankan", nativeName: "Bamanankan (Bambara)" },
  { code: "en", name: "Anglais", nativeName: "English" },
  { code: "ff", name: "Fulfulde", nativeName: "Fulfulde (Peul)" },
  { code: "snk", name: "Soninké", nativeName: "Sooninkanxanne" },
  { code: "ses", name: "Songhaï", nativeName: "Koyraboro Senni" },
  { code: "tmh", name: "Tamasheq", nativeName: "Tamasheq" },
  { code: "ar", name: "Arabe", nativeName: "العربية" },
  { code: "wo", name: "Wolof", nativeName: "Wolof" },
  { code: "ha", name: "Haoussa", nativeName: "Hausa" },
  { code: "yo", name: "Yoruba", nativeName: "Yorùbá" },
  { code: "ig", name: "Igbo", nativeName: "Igbo" },
  { code: "tw", name: "Twi", nativeName: "Twi" },
  { code: "pcm", name: "Pidgin nigérian", nativeName: "Naijá" },
];

export function normalizeLanguageCode(value: unknown): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  const normalized = normalizeLanguage(trimmed);
  if (normalized === "ALL") return "";
  return normalized;
}

function readCode(entry: unknown): string {
  if (!entry) return "";
  if (typeof entry === "string") return normalizeLanguageCode(entry);
  if (typeof entry === "object") {
    const obj = entry as Record<string, unknown>;
    if (typeof obj.languageCode === "string") return normalizeLanguageCode(obj.languageCode);
    if (typeof obj.code === "string") return normalizeLanguageCode(obj.code);
    if (obj.language) return readCode(obj.language);
    if (typeof obj.name === "string") return normalizeLanguageCode(obj.name);
  }
  return "";
}

/**
 * Extrait la liste ordonnée et dédupliquée des codes de langue depuis n'importe quelle
 * forme renvoyée par l'API (primaryLanguageCode, languageCode, language, languages,
 * languageIds, secondaryLanguageCodes, secondaryLanguages).
 * La langue principale est toujours placée en première position.
 */
export function extractLanguageCodes(source: any, fallback = "fr"): string[] {
  const ordered: string[] = [];
  const push = (raw: unknown) => {
    const code = readCode(raw);
    if (code && !ordered.includes(code)) {
      ordered.push(code);
    }
  };

  if (source && typeof source === "object") {
    push(source.primaryLanguageCode);
    push(source.primaryLanguage);
    push(source.languageCode);
    push(source.language);

    if (Array.isArray(source.languages)) {
      for (const item of source.languages) push(item);
    }
    if (Array.isArray(source.languageIds)) {
      for (const item of source.languageIds) push(item);
    }
    if (Array.isArray(source.secondaryLanguageCodes)) {
      for (const item of source.secondaryLanguageCodes) push(item);
    }
    if (Array.isArray(source.secondaryLanguages)) {
      for (const item of source.secondaryLanguages) push(item);
    }
  } else if (typeof source === "string") {
    push(source);
  }

  if (ordered.length === 0 && fallback) {
    const fb = normalizeLanguageCode(fallback);
    if (fb) ordered.push(fb);
  }

  return ordered;
}

/**
 * Construit le payload compatible multi-langues (`languages`, `languageIds`,
 * `secondaryLanguageCodes`) tout en préservant la rétrocompatibilité stricte
 * (`primaryLanguageCode`, `languageCode`, `language` = première langue).
 */
export function buildLanguagePayload(selectedCodes: string[], fallback = "fr") {
  const cleaned: string[] = [];
  for (const raw of selectedCodes || []) {
    const code = normalizeLanguageCode(raw);
    if (code && !cleaned.includes(code)) cleaned.push(code);
  }
  if (cleaned.length === 0 && fallback) {
    const fb = normalizeLanguageCode(fallback);
    if (fb) cleaned.push(fb);
  }

  const primary = cleaned[0] || fallback || "fr";
  const secondary = cleaned.slice(1);

  return {
    primaryLanguageCode: primary,
    secondaryLanguageCodes: secondary,
    languageCode: primary,
    language: primary,
    languages: cleaned,
    languageIds: cleaned,
  };
}

export function mergeLanguageOptions(
  apiLanguages?: Array<{ code: string; name?: string; nativeName?: string | null; isActive?: boolean }> | null,
  selectedCodes?: string[]
): LanguageOption[] {
  const map = new Map<string, LanguageOption>();

  const list =
    Array.isArray(apiLanguages) && apiLanguages.length > 0
      ? apiLanguages.filter((l) => l && l.code && l.isActive !== false)
      : DEFAULT_LANGUAGES;

  for (const item of list) {
    const code = normalizeLanguageCode(item.code) || item.code.toLowerCase();
    if (!code) continue;
    if (!map.has(code)) {
      const def = DEFAULT_LANGUAGES.find((d) => d.code === code);
      map.set(code, {
        code,
        name: item.name || def?.name || code.toUpperCase(),
        nativeName: item.nativeName ?? def?.nativeName ?? null,
      });
    }
  }

  // Garantir au minimum FR / BM / EN dans la liste
  for (const core of DEFAULT_LANGUAGES.slice(0, 4)) {
    if (!map.has(core.code)) {
      map.set(core.code, core);
    }
  }

  // Conserver les langues déjà sélectionnées même si absentes du référentiel
  for (const raw of selectedCodes || []) {
    const code = normalizeLanguageCode(raw);
    if (code && !map.has(code)) {
      const def = DEFAULT_LANGUAGES.find((d) => d.code === code);
      map.set(code, {
        code,
        name: def?.name || code.toUpperCase(),
        nativeName: def?.nativeName ?? null,
      });
    }
  }

  return Array.from(map.values());
}

export function getLanguageLabel(
  code: string,
  options?: LanguageOption[] | null
): string {
  const normalized = normalizeLanguageCode(code) || code.toLowerCase();
  const list = options && options.length > 0 ? options : DEFAULT_LANGUAGES;
  const found =
    list.find((l) => l.code.toLowerCase() === normalized) ||
    DEFAULT_LANGUAGES.find((l) => l.code === normalized);
  return found?.name || normalized.toUpperCase();
}
