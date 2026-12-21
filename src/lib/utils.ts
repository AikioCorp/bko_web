import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatBytes(bytes: number, decimals = 2) {
  if (!+bytes) return '0 Bytes'

  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB']

  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`
}

/**
 * Construit un sous-titre dynamique intelligent pour un podcast :
 * 1. Auteur ou organisation réelle (en excluant formellement "Bamako Podcast", "Bko Podcast", etc.).
 * 2. Langue principale (ex. Bambara, Français).
 * 3. Si aucun auteur ni langue, nombre d'épisodes (ex. 12 épisodes).
 * 4. Si aucune métadonnée n'est présente, retourne null (aucun texte parasite).
 */
export function formatPodcastSubtitle(podcast: any): string | null {
  if (!podcast) return null;

  const rawAuthor =
    (typeof podcast.author === "string"
      ? podcast.author
      : podcast.author?.fullName || podcast.author?.name) ||
    podcast.publisher ||
    podcast.organization?.name;

  let authorStr: string | null = null;
  if (rawAuthor && typeof rawAuthor === "string") {
    const trimmed = rawAuthor.trim();
    const lower = trimmed.toLowerCase();
    const isExcluded =
      lower === "bamako podcast" ||
      lower === "bko podcast" ||
      lower === "bamako-podcast" ||
      lower === "bamakopodcast" ||
      lower === "indépendant" ||
      lower === "independant";
    if (!isExcluded && trimmed.length > 0) {
      authorStr = trimmed;
    }
  }

  const lang =
    podcast.primaryLanguage?.name ||
    (typeof podcast.language === "string" && podcast.language.trim().length > 0
      ? podcast.language.trim()
      : null);

  const rawCount =
    podcast._count?.episodes ??
    podcast.episodesCount ??
    (Array.isArray(podcast.episodes) ? podcast.episodes.length : null);
  const countStr =
    typeof rawCount === "number" && rawCount > 0
      ? `${rawCount} ${rawCount === 1 ? "épisode" : "épisodes"}`
      : null;

  const parts: string[] = [];
  if (authorStr) parts.push(decodeHtmlEntities(authorStr));
  if (lang) parts.push(decodeHtmlEntities(lang));
  if (!authorStr && !lang && countStr) parts.push(countStr);

  return parts.length > 0 ? parts.slice(0, 2).join(" • ") : null;
}

const NAMED_HTML_ENTITIES: Record<string, string> = {
  apos: "'",
  quot: '"',
  amp: "&",
  lt: "<",
  gt: ">",
  nbsp: " ",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  eacute: "é",
  egrave: "è",
  ecirc: "ê",
  agrave: "à",
  acirc: "â",
  ccedil: "ç",
  ocirc: "ô",
  ugrave: "ù",
  ucirc: "û",
  icirc: "î",
  iuml: "ï",
  oelig: "œ",
  Eacute: "É",
  Egrave: "È",
  Agrave: "À",
  Ccedil: "Ç",
};

/**
 * Décode les entités HTML courantes (&apos;, &quot;, &amp;, &#39;, &#x27;, etc.)
 * pour un affichage propre des titres, noms d'émissions et badges.
 */
export function decodeHtmlEntities(text?: string | null): string {
  if (!text || typeof text !== "string") return text || "";

  const decodeOnce = (input: string) =>
    input
      .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
        const code = parseInt(hex, 16);
        return Number.isFinite(code) ? String.fromCodePoint(code) : _;
      })
      .replace(/&#(\d+);/g, (_, dec) => {
        const code = parseInt(dec, 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : _;
      })
      .replace(/&([a-zA-Z]+);/g, (match, name) => NAMED_HTML_ENTITIES[name] ?? match);

  // Deux passes pour gérer les cas double-encodés (ex. &amp;apos;)
  const first = decodeOnce(text);
  return first.includes("&") ? decodeOnce(first) : first;
}

/**
 * Nettoie un titre pour l'affichage : décode les entités HTML et aère les
 * séparateurs "|" collés (ex. "Lesson 42|Sheikh" -> "Lesson 42 | Sheikh").
 */
export function formatDisplayTitle(text?: string | null): string {
  const decoded = decodeHtmlEntities(text);
  if (!decoded) return "";
  return decoded
    .replace(/\s*\|\s*/g, " | ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Harmonise le ton en tutoiement sur les libellés éditoriaux de l'accueil
 * si une donnée distante utilise encore le vouvoiement.
 */
export function normalizeHomeCopy(text?: string | null): string {
  const decoded = decodeHtmlEntities(text);
  if (!decoded) return "";
  return decoded
    .replace(/Du nouveau dans vos émissions/gi, "Du nouveau dans tes émissions")
    .replace(/Les derniers épisodes des podcasts que vous suivez/gi, "Les derniers épisodes des podcasts que tu suis")
    .replace(/Reprenez exactement là où vous vous êtes arrêté(?:e)?/gi, "Reprends exactement là où tu t'es arrêté")
    .replace(/Parce que vous avez écouté/gi, "Parce que tu as écouté")
    .replace(/\bPour vous\b/g, "Pour toi")
    .replace(/\bvos émissions\b/gi, "tes émissions")
    .replace(/\bque vous suivez\b/gi, "que tu suis");
}


