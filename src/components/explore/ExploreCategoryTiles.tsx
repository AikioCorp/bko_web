"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { Check, ArrowUpRight, type LucideIcon } from "lucide-react";
import {
  normalizeExploreText,
  pickCategoryVisual,
  pickLanguageVisual,
  SPECIAL_EXPLORE_VISUALS,
} from "@/lib/explore-visuals";
import { normalizeLanguageCode } from "@/lib/languages";

type CategoryItem = {
  id?: string;
  slug: string;
  name: string;
  _count?: { podcasts?: number };
};

type LanguageItem = {
  code: string;
  name: string;
  nativeName?: string | null;
  _count?: {
    primaryPodcasts?: number;
    secondaryPodcasts?: number;
    episodes?: number;
    secondaryEpisodes?: number;
  };
};

type TileItem = {
  key: string;
  title: string;
  subtitle: string;
  gradient: string;
  Icon: LucideIcon;
  href?: string;
  isActive?: boolean;
  onClick?: () => void;
};

const PRIORITY_CATEGORY_TERMS = [
  ["actualit", "news", "info"],
  ["business", "econom", "entrepre"],
  ["culture", "societ"],
  ["educat", "savoir", "science"],
  ["sport", "foot"],
  ["relig", "spirit"],
];

export function ExploreCategoryTiles({
  categories,
  languages = [],
  selectedCategory,
  selectedLang,
  formatFilter,
  sortOrder,
  onSelectCategory,
  onSelectLang,
  onSelectFormat,
  onSelectSort,
  onSelectView,
}: {
  categories: CategoryItem[];
  languages?: LanguageItem[];
  selectedCategory: string;
  selectedLang: string;
  formatFilter: "ALL" | "AUDIO" | "VIDEO";
  sortOrder: "recent" | "oldest" | "popular";
  onSelectCategory?: (slug: string) => void;
  onSelectLang?: (lang: string) => void;
  onSelectFormat: (format: "ALL" | "AUDIO" | "VIDEO") => void;
  onSelectSort: (sort: "recent" | "oldest" | "popular") => void;
  onSelectView: (view: "episodes" | "podcasts") => void;
}) {
  // Suppress unused prop warnings while keeping backwards-compatible signature
  void onSelectCategory;
  void onSelectLang;

  const tiles = useMemo<TileItem[]>(() => {
    const list: TileItem[] = [];
    const usedSlugs = new Set<string>();

    // 1. Tuiles formats & repères rapides (restent des filtres sur /explore)
    list.push({
      key: "special-charts",
      title: "Classements",
      subtitle: "Les plus écoutés",
      gradient: SPECIAL_EXPLORE_VISUALS.charts.gradient,
      Icon: SPECIAL_EXPLORE_VISUALS.charts.Icon,
      isActive: sortOrder === "popular" && !selectedCategory && formatFilter === "ALL" && !selectedLang,
      onClick: () => {
        onSelectSort(sortOrder === "popular" ? "recent" : "popular");
      },
    });

    list.push({
      key: "special-video",
      title: "Vidéo",
      subtitle: "Podcasts filmés",
      gradient: SPECIAL_EXPLORE_VISUALS.video.gradient,
      Icon: SPECIAL_EXPLORE_VISUALS.video.Icon,
      isActive: formatFilter === "VIDEO",
      onClick: () => {
        onSelectView("episodes");
        onSelectFormat(formatFilter === "VIDEO" ? "ALL" : "VIDEO");
      },
    });

    // 2. Tuile langue phare (Bamanakan -> vraie page dédiée /explore/lang/bm)
    const bmVisual = pickLanguageVisual("bm");
    list.push({
      key: "lang-bm",
      title: "Bamanakan",
      subtitle: bmVisual.defaultSubtitle,
      gradient: bmVisual.gradient,
      Icon: bmVisual.Icon,
      href: "/explore/lang/bm",
      isActive: selectedLang.toLowerCase() === "bm",
    });

    // 3. Catégories réelles de la plateforme (-> vraies pages dédiées /categories/[slug])
    const sortedCategories = [...categories].sort((a, b) => {
      const normA = normalizeExploreText(`${a.name} ${a.slug}`);
      const normB = normalizeExploreText(`${b.name} ${b.slug}`);
      const prioA = PRIORITY_CATEGORY_TERMS.findIndex((terms) =>
        terms.some((t) => normA.includes(t))
      );
      const prioB = PRIORITY_CATEGORY_TERMS.findIndex((terms) =>
        terms.some((t) => normB.includes(t))
      );
      if (prioA !== -1 && prioB !== -1) return prioA - prioB;
      if (prioA !== -1) return -1;
      if (prioB !== -1) return 1;
      return (b._count?.podcasts || 0) - (a._count?.podcasts || 0);
    });

    sortedCategories.forEach((cat, idx) => {
      if (!cat?.slug || usedSlugs.has(cat.slug)) return;
      usedSlugs.add(cat.slug);
      const visual = pickCategoryVisual(cat.name || cat.slug, idx);
      const count = cat._count?.podcasts || 0;
      list.push({
        key: `cat-${cat.slug}`,
        title: cat.name,
        subtitle: count > 0 ? `${count} émission${count > 1 ? "s" : ""}` : visual.defaultSubtitle,
        gradient: visual.gradient,
        Icon: visual.Icon,
        href: `/categories/${encodeURIComponent(cat.slug)}`,
        isActive: selectedCategory === cat.slug,
      });
    });

    return list;
  }, [
    categories,
    selectedCategory,
    selectedLang,
    formatFilter,
    sortOrder,
    onSelectFormat,
    onSelectSort,
    onSelectView,
  ]);

  // Autres langues actives (en plus de Bamanakan) avec du vrai contenu
  const activeLanguageChips = useMemo(() => {
    return languages
      .filter((lang) => {
        const code = normalizeLanguageCode(lang?.code);
        if (!code || code === "bm") return false;
        const count =
          (lang._count?.primaryPodcasts || 0) +
          (lang._count?.secondaryPodcasts || 0) +
          (lang._count?.episodes || 0) +
          (lang._count?.secondaryEpisodes || 0);
        return count > 0;
      })
      .sort((a, b) => {
        const countB = (b._count?.primaryPodcasts || 0) + (b._count?.episodes || 0);
        const countA = (a._count?.primaryPodcasts || 0) + (a._count?.episodes || 0);
        return countB - countA;
      });
  }, [languages]);

  return (
    <section aria-label="Explorer par catégorie et langue" className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-black uppercase tracking-wider text-[#9A9A9A]">
          Parcourir par catégorie et langue
        </h2>
        <span className="text-[11px] font-medium text-[#6E6E6E]">
          Ouvrez une catégorie ou une langue
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-3.5">
        {tiles.map((tile) => {
          const IconComponent = tile.Icon;
          const cardClasses = `group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br ${tile.gradient} p-4 sm:p-5 h-[104px] sm:h-[118px] text-left transition-all duration-200 hover:scale-[1.02] hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00] ${
            tile.isActive
              ? "ring-2 ring-[#FFBF00] ring-offset-2 ring-offset-[#0B0B0B] shadow-lg shadow-black/40"
              : "border border-white/10"
          }`;

          const content = (
            <>
              {/* Effet lumière douce en haut à gauche */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -left-8 -top-8 h-24 w-24 rounded-full bg-white/15 blur-2xl"
              />

              {/* Icône stylisée en filigrane en bas à droite */}
              <IconComponent
                aria-hidden="true"
                strokeWidth={1.75}
                className="pointer-events-none absolute -bottom-3 -right-3 h-20 w-20 sm:h-24 sm:w-24 -rotate-12 text-white/25 transition-all duration-300 group-hover:scale-110 group-hover:-rotate-6 group-hover:text-white/35"
              />

              {/* Texte en premier plan */}
              <div className="relative z-10 flex items-start justify-between gap-2">
                <span className="text-base sm:text-lg font-black tracking-tight text-white leading-tight drop-shadow-sm line-clamp-2">
                  {tile.title}
                </span>
                {tile.isActive ? (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FFBF00] text-[#0B0B0B] shadow">
                    <Check className="h-3 w-3 stroke-[3]" />
                  </span>
                ) : tile.href ? (
                  <ArrowUpRight
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-white/60 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                  />
                ) : null}
              </div>

              <span className="relative z-10 text-[11px] font-semibold text-white/80 truncate max-w-[78%]">
                {tile.subtitle}
              </span>
            </>
          );

          if (tile.href) {
            return (
              <Link key={tile.key} href={tile.href} className={cardClasses}>
                {content}
              </Link>
            );
          }

          return (
            <button
              key={tile.key}
              type="button"
              onClick={tile.onClick}
              aria-pressed={tile.isActive}
              className={cardClasses}
            >
              {content}
            </button>
          );
        })}
      </div>

      {/* Accès direct aux autres langues actives */}
      {activeLanguageChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A7A7A] mr-1">
            Langues :
          </span>
          {activeLanguageChips.map((lang) => {
            const code = normalizeLanguageCode(lang.code) || lang.code.toLowerCase();
            return (
              <Link
                key={code}
                href={`/explore/lang/${encodeURIComponent(code)}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#141414] border border-[#242424] hover:border-[#FFBF00]/60 px-3 py-1.5 text-xs font-semibold text-[#D4D4D4] hover:text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00]"
              >
                <span>{lang.name}</span>
                <ArrowUpRight className="h-3 w-3 text-[#FFBF00]" aria-hidden="true" />
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
