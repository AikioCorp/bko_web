export function normalizeLanguage(value: unknown): string {
  if (typeof value !== "string") return "ALL";
  const code = value.trim().toLowerCase();
  if (!code || ["all", "tout", "tous"].includes(code)) return "ALL";
  if (["fr", "fra", "fre", "français", "francais", "french"].includes(code) || code.startsWith("fr-")) return "fr";
  if (["en", "eng", "english", "anglais"].includes(code) || code.startsWith("en-")) return "en";
  if (["bm", "bam", "bambara", "bamanakan", "bamanankan"].includes(code)) return "bm";
  return code;
}

function languageCode(value: any): string {
  return normalizeLanguage(typeof value === "object" && value ? value.code || value.name : value);
}

export function matchesLanguage(item: any, language: string): boolean {
  const expected = normalizeLanguage(language);
  if (expected === "ALL") return true;
  const own = item?.languageCode || item?.language || item?.primaryLanguageCode || item?.primaryLanguage;
  // An episode's explicit language takes precedence over its show's language.
  if (item?.podcast && own) return languageCode(own) === expected;
  const podcast = item?.podcast || item;
  return [own, podcast?.primaryLanguageCode, podcast?.primaryLanguage, podcast?.language,
    ...(podcast?.secondaryLanguages || []).map((entry: any) => entry.languageCode || entry.language)]
    .some(value => value && languageCode(value) === expected);
}

export function matchesCategory(item: any, category: string): boolean {
  if (!category || category === "all") return true;
  return (item?.categories || item?.podcast?.categories || []).some((entry: any) => {
    const value = entry.category || entry;
    return value.slug === category || value.id === category;
  });
}
