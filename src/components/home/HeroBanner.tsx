"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Play, Pause, Share2, ChevronLeft, ChevronRight, Check, ArrowUpRight } from "lucide-react";
import { formatDuration, shareOrCopy } from "@/lib/playback";
import { decodeHtmlEntities, formatDisplayTitle } from "@/lib/utils";

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1611162617474-5b21e879e113?q=80&w=1200&auto=format&fit=crop";

function cleanText(input?: string | null, max = 180) {
  if (!input) return "";
  let t = formatDisplayTitle(
    input
      .replace(/<[^>]+>/g, " ")
      .replace(/https?:\/\/\S+/g, "")
      .replace(/[-_=]{4,}/g, " ")
  );
  if (t.length > max) {
    t = t.slice(0, max).replace(/\s+\S*$/, "") + "…";
  }
  return t;
}

/**
 * Score éditorial pour privilégier un épisode phare avec titre lisible et visuel propre
 * dans le Hero (évite de mettre un "Lesson 42" en vedette si d'autres contenus phares existent).
 */
function heroSlidePriority(slide: HeroSlideData): number {
  if (slide.kind === "resume") return 100;
  const ep = slide.episode;
  const rawTitle = formatDisplayTitle(ep?.title || "");
  let score = 50;

  // Pénaliser les séries de cours/leçons numérotées en tête du Hero
  if (/\b(lesson|leçon|lecon|cours|part|partie|chapitre|dars)\s*#?\d+/i.test(rawTitle)) {
    score -= 30;
  }
  // Pénaliser les titres surchargés de séparateurs "|"
  const pipeCount = (rawTitle.match(/\|/g) || []).length;
  if (pipeCount >= 2) score -= 12;
  else if (pipeCount === 1) score -= 4;

  // Bonus pour une pochette réelle et une description lisible
  if (ep?.effectiveCover || ep?.cover || ep?.podcast?.cover) score += 10;
  if (rawTitle.length >= 12 && rawTitle.length <= 90) score += 6;
  if (typeof ep?.description === "string" && ep.description.trim().length > 30) score += 4;

  return score;
}

export type HeroSlideData = {
  kind: string;
  label: string;
  reason?: string;
  episode: any;
};

export function HeroBanner({
  slides: rawSlides,
  onPlay,
  currentId,
  isPlaying,
}: {
  slides: HeroSlideData[];
  onPlay: (ep: any) => void;
  currentId?: string;
  isPlaying?: boolean;
}) {
  const slides = useMemo(() => {
    const valid = (rawSlides || []).filter((s) => s && s.episode);
    // Trier pour privilégier les contenus phares propres, tout en gardant un ordre stable
    const ranked = valid
      .map((s, idx) => ({ s, idx, score: heroSlidePriority(s) }))
      .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.idx - b.idx))
      .map((entry) => entry.s);
    return ranked.slice(0, 6);
  }, [rawSlides]);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion || slides.length < 2) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % slides.length), 8500);
    return () => clearInterval(t);
  }, [paused, reducedMotion, slides.length]);

  if (slides.length === 0) return null;
  const slide = slides[index] || slides[0];
  const ep = slide.episode;
  const cover = ep.effectiveCover || ep.cover || ep.podcast?.cover || FALLBACK_IMG;
  const category = decodeHtmlEntities(ep.podcast?.categories?.[0]?.category?.name || ep.category?.name);
  const lang = decodeHtmlEntities(ep.podcast?.primaryLanguage?.name);
  const podcastName = decodeHtmlEntities(ep.podcast?.name || ep.podcast?.title || "");
  const durationLabel =
    typeof ep.durationSeconds === "number" && ep.durationSeconds > 0
      ? formatDuration(ep.durationSeconds)
      : "";
  const desc = cleanText(ep.description, 165);
  const title = cleanText(ep.title, 100);
  const active = currentId === ep.id && isPlaying;

  const podcastSlug = ep.podcast?.slug || "";
  const episodeHref =
    podcastSlug && ep.slug
      ? `/podcasts/${encodeURIComponent(podcastSlug)}/episodes/${encodeURIComponent(ep.slug)}`
      : podcastSlug
      ? `/podcasts/${encodeURIComponent(podcastSlug)}`
      : "#";
  const podcastHref = podcastSlug ? `/podcasts/${encodeURIComponent(podcastSlug)}` : null;

  const go = (dir: number) => setIndex((i) => (i + dir + slides.length) % slides.length);

  const handleShare = async () => {
    const result = await shareOrCopy(title, episodeHref !== "#" ? episodeHref : "/");
    if (result === "copied" || result === "shared") {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <section
      aria-label="À la une"
      className="px-4 md:px-10 pt-5"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="relative overflow-hidden rounded-2xl border border-[#E5E7EB] dark:border-[#222222] bg-white dark:bg-[#111111] shadow-[0_8px_30px_rgba(15,23,42,0.06)] dark:shadow-none lg:h-[288px]">
        {/* Fond éditorial discret basé sur la pochette */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={`bg-${ep.id}`}
          src={cover}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full scale-125 object-cover opacity-15 dark:opacity-20 blur-3xl pointer-events-none"
        />
        <div className="absolute inset-0 bg-white/85 dark:bg-[#0D0D0D]/75 pointer-events-none" />

        <div
          key={`c-${ep.id}`}
          className="relative z-10 h-full grid lg:grid-cols-[1fr_auto] gap-6 items-center px-5 sm:px-8 lg:px-10 py-6 lg:py-7 animate-fade-in"
        >
          {/* Colonne éditoriale */}
          <div className="min-w-0 space-y-3">
            {/* Métadonnées compactes */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center rounded-full bg-[#FFBF00] px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#0B0B0B]">
                {decodeHtmlEntities(slide.label)}
              </span>
              {category && (
                <span className="rounded-full border border-[#E5E7EB] dark:border-[#2B2B2B] bg-[#F3F4F6] dark:bg-[#1A1A1A] px-2.5 py-0.5 text-[11px] font-medium text-[#374151] dark:text-[#D4D4D4]">
                  {category}
                </span>
              )}
              {lang && (
                <span className="text-[11px] font-medium text-[#6B7280] dark:text-[#9A9A9A]">{lang}</span>
              )}
              {durationLabel && (
                <span className="text-[11px] font-semibold text-[#6B7280] dark:text-[#9A9A9A] tabular-nums">
                  • {durationLabel}
                </span>
              )}
            </div>

            {/* Nom de l'émission + Titre */}
            <div className="space-y-1">
              {podcastHref && podcastName && podcastName.toUpperCase() !== "BAMAKO PODCAST" && (
                <Link
                  href={podcastHref}
                  className="inline-block text-xs font-bold uppercase tracking-wider text-[#E5A800] dark:text-[#FFBF00] hover:underline truncate max-w-full"
                >
                  {podcastName}
                </Link>
              )}
              <h1 className="text-xl sm:text-2xl lg:text-[28px] font-black leading-tight tracking-tight text-[#0B0B0B] dark:text-white line-clamp-2 font-headline">
                <Link
                  href={episodeHref}
                  className="hover:text-[#E5A800] dark:hover:text-[#FFBF00] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00] rounded-sm"
                >
                  {title}
                </Link>
              </h1>
            </div>

            {/* Description courte */}
            <p className="max-w-2xl text-sm leading-relaxed text-[#4B5563] dark:text-[#B8B8B8] line-clamp-2">
              {desc || "Écoute cet épisode en intégralité sur Bamako Podcast."}
            </p>

            {/* Actions compactes + pagination */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onPlay(ep)}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#FFBF00] px-5 py-2.5 text-sm font-extrabold text-[#0B0B0B] transition-colors hover:bg-[#E5AB00] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                >
                  {active ? (
                    <Pause className="h-4 w-4 fill-current stroke-none" />
                  ) : (
                    <Play className="h-4 w-4 fill-current stroke-none" />
                  )}
                  <span>
                    {active ? "En lecture" : slide.kind === "resume" ? "Reprendre" : "Écouter"}
                  </span>
                </button>

                {podcastHref && (
                  <Link
                    href={podcastHref}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#E5E7EB] dark:border-[#2E2E2E] bg-white dark:bg-[#181818] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0B0B0B] dark:text-white transition-colors hover:border-[#D1D5DB] dark:hover:border-[#444444] hover:bg-[#F3F4F6] dark:hover:bg-[#222222]"
                  >
                    <span>Voir l&apos;émission</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#6B7280] dark:text-[#9A9A9A]" />
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Partager cet épisode"
                  title="Partager"
                  className="flex h-[42px] w-[42px] items-center justify-center rounded-full border border-[#E5E7EB] dark:border-[#2E2E2E] bg-white dark:bg-[#181818] text-[#4B5563] dark:text-[#C8C8C8] transition-colors hover:border-[#D1D5DB] dark:hover:border-[#444444] hover:bg-[#F3F4F6] dark:hover:bg-[#222222] hover:text-[#0B0B0B] dark:hover:text-white"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-[#FFBF00]" />
                  ) : (
                    <Share2 className="h-4 w-4" />
                  )}
                </button>
              </div>

              {/* Navigation discrète du carrousel */}
              {slides.length > 1 && (
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5 mr-1">
                    {slides.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setIndex(i)}
                        aria-label={`Afficher la mise en avant ${i + 1}`}
                        aria-current={i === index ? "true" : undefined}
                        className={`h-1.5 rounded-full transition-all ${
                          i === index ? "w-6 bg-[#FFBF00]" : "w-1.5 bg-[#D1D5DB] dark:bg-[#444444] hover:bg-[#9CA3AF] dark:hover:bg-[#777777]"
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => go(-1)}
                    aria-label="Mise en avant précédente"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB] dark:border-[#2B2B2B] bg-white dark:bg-[#161616] text-[#4B5563] dark:text-[#C8C8C8] transition-colors hover:border-[#FFBF00] hover:text-[#0B0B0B] dark:hover:text-white"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => go(1)}
                    aria-label="Mise en avant suivante"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB] dark:border-[#2B2B2B] bg-white dark:bg-[#161616] text-[#4B5563] dark:text-[#C8C8C8] transition-colors hover:border-[#FFBF00] hover:text-[#0B0B0B] dark:hover:text-white"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Pochette carrée compacte sur grand écran */}
          <div className="hidden lg:block shrink-0">
            <button
              type="button"
              onClick={() => onPlay(ep)}
              aria-label={active ? "Mettre en pause" : `Écouter ${title}`}
              className="group/art relative h-[220px] w-[220px] overflow-hidden rounded-2xl border border-black/5 dark:border-white/10 bg-[#F3F4F6] dark:bg-[#161616] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={`fg-${ep.id}`}
                src={cover}
                alt={title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover/art:scale-105"
              />
              <span className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition-opacity group-hover/art:opacity-100">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FFBF00] text-[#0B0B0B]">
                  {active ? (
                    <Pause className="h-5 w-5 fill-current stroke-none" />
                  ) : (
                    <Play className="h-5 w-5 fill-current stroke-none ml-0.5" />
                  )}
                </span>
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
