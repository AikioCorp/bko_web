import { matchesLanguage, normalizeLanguage } from "./catalog-filters";
import { decodeHtmlEntities } from "./utils";

export interface SearchPodcastItem {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  shortDescription?: string | null;
  cover?: string | null;
  language?: string | null;
  primaryLanguageCode?: string | null;
  primaryLanguage?: { code?: string; name?: string; nativeName?: string } | null;
  secondaryLanguages?: Array<{ languageCode?: string; language?: string }>;
  author?: any;
  publisher?: string | null;
  organization?: { name?: string | null } | null;
  categories?: Array<{ category?: { id?: string; slug?: string; name?: string }; id?: string; slug?: string; name?: string }>;
  _count?: { episodes?: number; followers?: number };
  episodesCount?: number;
}

export interface SearchEpisodeItem {
  id: string;
  slug: string;
  title: string;
  description?: string | null;
  cover?: string | null;
  durationSeconds?: number | null;
  publishedAt?: string | null;
  videoAvailable?: boolean;
  audioAvailable?: boolean;
  languageCode?: string | null;
  language?: { code?: string; name?: string } | string | null;
  mediaSources?: any[];
  podcast?: {
    id?: string;
    slug?: string;
    name?: string;
    cover?: string | null;
    primaryLanguageCode?: string | null;
    primaryLanguage?: { code?: string; name?: string } | null;
    categories?: Array<{ category?: { id?: string; slug?: string; name?: string }; id?: string; slug?: string; name?: string }>;
  } | null;
}

export interface SearchTopicItem {
  id: string;
  slug: string;
  name: string;
  kind: "category" | "topic";
  description?: string | null;
  aliases?: Array<{ alias?: string } | string>;
  count?: number;
}

export interface SearchCatalogData {
  podcasts: SearchPodcastItem[];
  episodes: SearchEpisodeItem[];
  topics: SearchTopicItem[];
}

export interface GroupedSearchResults {
  podcasts: SearchPodcastItem[];
  episodes: SearchEpisodeItem[];
  topics: SearchTopicItem[];
  suggestedCorrection: string | null;
}

export const POPULAR_SEARCH_TERMS = [
  "Business",
  "Économie",
  "Bamako",
  "Culture",
  "Religion",
  "Tech",
  "Actualité",
  "Entrepreneuriat",
];

const RECENT_SEARCHES_KEY = "bko_recent_searches";

/**
 * Normalise une chaîne pour la recherche :
 * - décode les entités HTML (&apos;, etc.)
 * - supprime les accents/diacritiques
 * - passe en minuscules
 * - remplace la ponctuation par des espaces
 */
export function normalizeSearchText(value?: string | null): string {
  if (!value || typeof value !== "string") return "";
  return decodeHtmlEntities(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’`".,;:!?()[\]{}\/\\|_–—-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenizeSearchQuery(query: string): string[] {
  const normalized = normalizeSearchText(query);
  if (!normalized) return [];
  return normalized.split(" ").filter(Boolean);
}

/**
 * Distance de Damerau-Levenshtein bornée (gère fautes de frappe, lettres oubliées,
 * lettres en trop, substitutions et inversions adjacentes comme "busienss").
 */
export function damerauLevenshtein(a: string, b: string, maxDist = 2): number {
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > maxDist) return maxDist + 1;
  if (a === b) return 0;
  if (lenA === 0) return lenB;
  if (lenB === 0) return lenA;

  const dp: number[][] = Array.from({ length: lenA + 1 }, () => new Array(lenB + 1).fill(0));
  for (let i = 0; i <= lenA; i++) dp[i][0] = i;
  for (let j = 0; j <= lenB; j++) dp[0][j] = j;

  for (let i = 1; i <= lenA; i++) {
    let rowMin = maxDist + 1;
    for (let j = 1; j <= lenB; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,      // suppression
        dp[i][j - 1] + 1,      // insertion
        dp[i - 1][j - 1] + cost // substitution
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1); // transposition adjacente
      }
      dp[i][j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
  }

  return dp[lenA][lenB];
}

function maxAllowedEdits(tokenLength: number): number {
  if (tokenLength <= 3) return 0;
  if (tokenLength <= 6) return 1;
  return 2;
}

/**
 * Calcule un score de correspondance entre un token normalisé et un champ normalisé.
 * Retourne 0 si aucune correspondance.
 */
function scoreTokenAgainstText(token: string, normalizedText: string, words: string[]): number {
  if (!token || !normalizedText) return 0;

  if (normalizedText === token) return 120;
  if (normalizedText.startsWith(token)) return 100;

  let best = 0;
  const maxEdits = maxAllowedEdits(token.length);

  for (const word of words) {
    if (word === token) {
      best = Math.max(best, 95);
      continue;
    }
    if (word.startsWith(token)) {
      best = Math.max(best, 85);
      continue;
    }
    if (token.length >= 3 && word.includes(token)) {
      best = Math.max(best, 65);
      continue;
    }

    if (maxEdits > 0 && word.length >= 3) {
      // 1. Comparaison complète mot à mot (ex: "busines" -> "business", "bamko" -> "bamako")
      const dist = damerauLevenshtein(token, word, maxEdits);
      if (dist <= maxEdits) {
        best = Math.max(best, dist === 1 ? 58 : 44);
        continue;
      }

      // 2. Tolérance sur préfixe d'un mot plus long (ex: "econmie" -> préfixe de "economie")
      if (word.length > token.length + 1) {
        const prefixSlice = word.slice(0, Math.min(word.length, token.length + 1));
        const prefixDist = damerauLevenshtein(token, prefixSlice, 1);
        if (prefixDist <= 1) {
          best = Math.max(best, 48);
        }
      }
    }
  }

  if (best === 0 && token.length >= 3 && normalizedText.includes(token)) {
    best = 55;
  }

  return best;
}

export interface WeightedField {
  text?: string | null;
  weight: number;
}

/**
 * Score un candidat multi-champs pour une requête (accents, casse et fautes tolérés).
 */
export function scoreCandidate(query: string, fields: WeightedField[]): number {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return 0;

  const tokens = normalizedQuery.split(" ").filter(Boolean);
  if (tokens.length === 0) return 0;

  const prepared = fields
    .map((f) => {
      const text = normalizeSearchText(f.text);
      return {
        text,
        words: text ? text.split(" ") : [],
        weight: f.weight,
      };
    })
    .filter((f) => f.text.length > 0);

  if (prepared.length === 0) return 0;

  let totalScore = 0;
  let matchedTokens = 0;

  for (const token of tokens) {
    let bestTokenScore = 0;
    for (const field of prepared) {
      const rawScore = scoreTokenAgainstText(token, field.text, field.words);
      if (rawScore > 0) {
        bestTokenScore = Math.max(bestTokenScore, rawScore * field.weight);
      }
    }
    if (bestTokenScore > 0) {
      matchedTokens += 1;
      totalScore += bestTokenScore;
    }
  }

  // Tous les mots doivent matcher pour les requêtes courtes (1-2 mots),
  // ou au moins 75% pour les requêtes longues afin de rester tolérant sans bruit.
  const requiredMatches = tokens.length <= 2 ? tokens.length : Math.ceil(tokens.length * 0.75);
  if (matchedTokens < requiredMatches) return 0;

  // Bonus si la phrase complète est présente d'un bloc
  for (const field of prepared) {
    if (field.text === normalizedQuery) {
      totalScore += 180 * field.weight;
      break;
    }
    if (field.text.startsWith(normalizedQuery)) {
      totalScore += 110 * field.weight;
      break;
    }
    if (tokens.length > 1 && field.text.includes(normalizedQuery)) {
      totalScore += 75 * field.weight;
      break;
    }
  }

  return totalScore;
}

function extractCategoryNames(item: { categories?: any[] } | null | undefined): string {
  if (!item?.categories || !Array.isArray(item.categories)) return "";
  return item.categories
    .map((entry: any) => entry?.category?.name || entry?.name || "")
    .filter(Boolean)
    .join(" ");
}

/**
 * Fusionne les résultats locaux (cache catalogue) et les résultats backend,
 * filtre selon la langue active (sauf ALL/Tout/Tous), score avec tolérance accents/fautes,
 * et renvoie des groupes propres façon Netflix.
 */
export function buildGroupedSearchResults(
  query: string,
  sources: {
    localCatalog: SearchCatalogData;
    remoteResults?: Partial<SearchCatalogData> | null;
    language?: string | null;
    limits?: { podcasts?: number; episodes?: number; topics?: number };
  }
): GroupedSearchResults {
  const trimmed = query.trim();
  const normalizedLang = normalizeLanguage(sources.language);
  const maxPodcasts = sources.limits?.podcasts ?? 6;
  const maxEpisodes = sources.limits?.episodes ?? 6;
  const maxTopics = sources.limits?.topics ?? 6;

  if (!trimmed) {
    return { podcasts: [], episodes: [], topics: [], suggestedCorrection: null };
  }

  // 1. Dédupliquer les émissions (remote + local)
  const podcastMap = new Map<string, { item: SearchPodcastItem; fromRemote: boolean }>();
  for (const p of sources.localCatalog.podcasts) {
    if (p?.id) podcastMap.set(p.id, { item: p, fromRemote: false });
  }
  for (const p of sources.remoteResults?.podcasts || []) {
    if (p?.id) {
      const existing = podcastMap.get(p.id);
      podcastMap.set(p.id, { item: { ...existing?.item, ...p }, fromRemote: true });
    }
  }

  const scoredPodcasts: Array<{ item: SearchPodcastItem; score: number }> = [];
  podcastMap.forEach(({ item, fromRemote }) => {
    if (normalizedLang !== "ALL" && !matchesLanguage(item, normalizedLang)) return;
    const authorName =
      (typeof item.author === "string" ? item.author : item.author?.fullName || item.author?.name) ||
      item.publisher ||
      item.organization?.name ||
      "";
    const fuzzyScore = scoreCandidate(trimmed, [
      { text: item.name, weight: 3.0 },
      { text: extractCategoryNames(item), weight: 1.8 },
      { text: authorName, weight: 1.5 },
      { text: item.shortDescription || item.description, weight: 0.9 },
    ]);
    const finalScore = fuzzyScore > 0 ? fuzzyScore + (fromRemote ? 25 : 0) : fromRemote ? 35 : 0;
    if (finalScore > 0) {
      scoredPodcasts.push({ item, score: finalScore });
    }
  });
  scoredPodcasts.sort((a, b) => b.score - a.score);

  // 2. Dédupliquer les épisodes (remote + local)
  const episodeMap = new Map<string, { item: SearchEpisodeItem; fromRemote: boolean }>();
  for (const ep of sources.localCatalog.episodes) {
    if (ep?.id) episodeMap.set(ep.id, { item: ep, fromRemote: false });
  }
  for (const ep of sources.remoteResults?.episodes || []) {
    if (ep?.id) {
      const existing = episodeMap.get(ep.id);
      episodeMap.set(ep.id, { item: { ...existing?.item, ...ep }, fromRemote: true });
    }
  }

  const scoredEpisodes: Array<{ item: SearchEpisodeItem; score: number }> = [];
  episodeMap.forEach(({ item, fromRemote }) => {
    if (normalizedLang !== "ALL" && !matchesLanguage(item, normalizedLang)) return;
    const fuzzyScore = scoreCandidate(trimmed, [
      { text: item.title, weight: 3.0 },
      { text: item.podcast?.name, weight: 2.2 },
      { text: extractCategoryNames(item.podcast), weight: 1.4 },
      { text: item.description, weight: 0.8 },
    ]);
    const finalScore = fuzzyScore > 0 ? fuzzyScore + (fromRemote ? 25 : 0) : fromRemote ? 35 : 0;
    if (finalScore > 0) {
      scoredEpisodes.push({ item, score: finalScore });
    }
  });
  scoredEpisodes.sort((a, b) => b.score - a.score);

  // 3. Dédupliquer les thèmes & catégories (remote + local)
  const topicMap = new Map<string, { item: SearchTopicItem; fromRemote: boolean }>();
  for (const t of sources.localCatalog.topics) {
    const key = `${t.kind}:${t.slug || t.id}`;
    topicMap.set(key, { item: t, fromRemote: false });
  }
  for (const t of sources.remoteResults?.topics || []) {
    const key = `${t.kind}:${t.slug || t.id}`;
    const existing = topicMap.get(key);
    topicMap.set(key, { item: { ...existing?.item, ...t }, fromRemote: true });
  }

  const scoredTopics: Array<{ item: SearchTopicItem; score: number }> = [];
  topicMap.forEach(({ item, fromRemote }) => {
    const aliasText = Array.isArray(item.aliases)
      ? item.aliases.map((a) => (typeof a === "string" ? a : a?.alias || "")).join(" ")
      : "";
    const fuzzyScore = scoreCandidate(trimmed, [
      { text: item.name, weight: 3.0 },
      { text: aliasText, weight: 2.0 },
      { text: item.description, weight: 0.9 },
    ]);
    const finalScore = fuzzyScore > 0 ? fuzzyScore + (fromRemote ? 20 : 0) : fromRemote ? 30 : 0;
    if (finalScore > 0) {
      scoredTopics.push({ item, score: finalScore });
    }
  });
  scoredTopics.sort((a, b) => b.score - a.score);

  // Déterminer une suggestion de correction si la requête contenait une faute de frappe
  const suggestedCorrection = findClosestCorrection(trimmed, [
    ...scoredTopics.slice(0, 3).map((x) => decodeHtmlEntities(x.item.name)),
    ...scoredPodcasts.slice(0, 3).map((x) => decodeHtmlEntities(x.item.name)),
    ...POPULAR_SEARCH_TERMS,
  ]);

  return {
    podcasts: scoredPodcasts.slice(0, maxPodcasts).map((x) => x.item),
    episodes: scoredEpisodes.slice(0, maxEpisodes).map((x) => x.item),
    topics: scoredTopics.slice(0, maxTopics).map((x) => x.item),
    suggestedCorrection,
  };
}

/**
 * Si la requête ne correspond pas exactement à un terme connu mais est proche
 * (faute de frappe ou accent manquant), retourne la forme canonique la plus proche.
 */
export function findClosestCorrection(query: string, candidates: string[]): string | null {
  const normQ = normalizeSearchText(query);
  if (!normQ || normQ.length < 3) return null;

  let bestLabel: string | null = null;
  let bestDist = Infinity;

  for (const raw of candidates) {
    if (!raw) continue;
    const clean = decodeHtmlEntities(raw).trim();
    const normCand = normalizeSearchText(clean);
    if (!normCand) continue;
    // Si la requête est déjà exactement égale ou préfixe exact sans faute, pas besoin de correction
    if (normCand === normQ || normCand.startsWith(normQ)) return null;

    const words = normCand.split(" ");
    for (const w of words) {
      if (w === normQ || w.startsWith(normQ)) return null;
      const limit = maxAllowedEdits(normQ.length);
      if (limit > 0) {
        const d = damerauLevenshtein(normQ, w, limit);
        if (d > 0 && d <= limit && d < bestDist) {
          bestDist = d;
          bestLabel = clean;
        }
      }
    }
  }

  return bestLabel;
}

/**
 * Construit proprement une URL `/explore` en nettoyant systématiquement `lang=ALL` / `Tout` / `Tous`.
 */
export function buildExploreSearchUrl(options: {
  query?: string;
  lang?: string | null;
  view?: "episodes" | "podcasts";
  category?: string;
  baseParams?: URLSearchParams | string;
}): string {
  const params = new URLSearchParams(
    typeof options.baseParams === "string"
      ? options.baseParams
      : options.baseParams?.toString() || ""
  );

  if (options.query !== undefined) {
    const trimmed = options.query.trim();
    if (trimmed) params.set("q", trimmed);
    else params.delete("q");
  }

  if (options.lang !== undefined) {
    const normLang = normalizeLanguage(options.lang);
    if (normLang !== "ALL") params.set("lang", normLang);
    else params.delete("lang");
  } else if (params.has("lang") && normalizeLanguage(params.get("lang")) === "ALL") {
    params.delete("lang");
  }

  if (options.view !== undefined) {
    if (options.view === "podcasts") params.set("view", "podcasts");
    else params.delete("view");
  }

  if (options.category !== undefined) {
    if (options.category) params.set("category", options.category);
    else params.delete("category");
  }

  params.delete("offset");
  params.delete("page");

  const qs = params.toString();
  return `/explore${qs ? `?${qs}` : ""}`;
}

export function formatSearchDuration(seconds?: number | null): string {
  if (!seconds || seconds <= 0) return "";
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hours}h ${rem} min` : `${hours}h`;
}

export function readRecentSearches(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((v): v is string => typeof v === "string" && v.trim().length > 0).slice(0, 6);
  } catch {
    return [];
  }
}

export function saveRecentSearch(term: string): string[] {
  const clean = term.trim();
  if (typeof window === "undefined" || !clean) return readRecentSearches();
  const normClean = normalizeSearchText(clean);
  const current = readRecentSearches().filter((s) => normalizeSearchText(s) !== normClean);
  const updated = [clean, ...current].slice(0, 6);
  try {
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  } catch {}
  return updated;
}

export function removeRecentSearch(term: string): string[] {
  if (typeof window === "undefined") return [];
  const norm = normalizeSearchText(term);
  const updated = readRecentSearches().filter((s) => normalizeSearchText(s) !== norm);
  try {
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  } catch {}
  return updated;
}

export function clearRecentSearches(): string[] {
  if (typeof window === "undefined") return [];
  try {
    window.localStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {}
  return [];
}
