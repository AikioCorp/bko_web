export function normalizeLanguage(value: unknown): string {
  if (typeof value !== "string") return "ALL";
  const code = value.trim().toLowerCase();
  if (!code || ["all", "tout", "tous"].includes(code)) return "ALL";
  if (["fr", "fra", "fre", "français", "francais", "french"].includes(code) || code.startsWith("fr-")) return "fr";
  if (["en", "eng", "english", "anglais"].includes(code) || code.startsWith("en-")) return "en";
  if (["bm", "bam", "bambara", "bamanakan", "bamanankan"].includes(code)) return "bm";
  if (["ff", "pl", "ful", "fula", "fulfulde", "peul", "peulh", "pulaar"].includes(code)) return "ff";
  if (["snk", "soninke", "soninké", "sooninkanxanne"].includes(code)) return "snk";
  return code;
}

function languageCode(value: any): string {
  if (!value) return "ALL";
  if (typeof value === "object") {
    return normalizeLanguage(
      value.languageCode ||
        value.code ||
        value.language?.code ||
        value.language?.name ||
        value.name
    );
  }
  return normalizeLanguage(value);
}

function collectCodes(target: any): string[] {
  if (!target || typeof target !== "object") return [];
  const rawList: any[] = [
    target.languageCode,
    target.language,
    target.primaryLanguageCode,
    target.primaryLanguage,
    ...(Array.isArray(target.languages) ? target.languages : []),
    ...(Array.isArray(target.languageIds) ? target.languageIds : []),
    ...(Array.isArray(target.secondaryLanguageCodes) ? target.secondaryLanguageCodes : []),
    ...(Array.isArray(target.secondaryLanguages) ? target.secondaryLanguages : []),
  ];
  return rawList
    .map((entry) => languageCode(entry))
    .filter((code) => code && code !== "ALL");
}

export function matchesLanguage(item: any, language: string): boolean {
  const expected = normalizeLanguage(language);
  if (expected === "ALL") return true;

  const ownCodes = collectCodes(item);
  // Si l'épisode possède ses propres langues (une ou plusieurs), elles priment sur l'émission.
  if (item?.podcast && ownCodes.length > 0) {
    return ownCodes.includes(expected);
  }

  const podcastCodes = item?.podcast ? collectCodes(item.podcast) : [];
  return [...ownCodes, ...podcastCodes].includes(expected);
}

export function matchesCategory(item: any, category: string): boolean {
  if (!category || category === "all") return true;
  return (item?.categories || item?.podcast?.categories || []).some((entry: any) => {
    const value = entry.category || entry;
    return value.slug === category || value.id === category;
  });
}
