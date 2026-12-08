"use client";

import React, { useMemo } from "react";
import {
  Trophy,
  Video,
  Newspaper,
  Briefcase,
  Sparkles,
  GraduationCap,
  Flame,
  Languages,
  Cpu,
  Music,
  Globe,
  BookOpen,
  Mic,
  HeartPulse,
  Radio,
  Check,
  type LucideIcon,
} from "lucide-react";

type CategoryItem = {
  id?: string;
  slug: string;
  name: string;
};

type TileItem = {
  key: string;
  title: string;
  subtitle: string;
  gradient: string;
  Icon: LucideIcon;
  isActive: boolean;
  onClick: () => void;
};

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function pickCategoryVisual(name: string, index: number): { gradient: string; Icon: LucideIcon } {
  const n = normalizeText(name);
  if (n.includes("actualit") || n.includes("news") || n.includes("info") || n.includes("politique")) {
    return { gradient: "from-[#2563EB] via-[#1D4ED8] to-[#1E3A8A]", Icon: Newspaper };
  }
  if (n.includes("business") || n.includes("econom") || n.includes("entrepre") || n.includes("finance")) {
    return { gradient: "from-[#4F46E5] via-[#4338CA] to-[#312E81]", Icon: Briefcase };
  }
  if (n.includes("culture") || n.includes("societ") || n.includes("art")) {
    return { gradient: "from-[#9333EA] via-[#7E22CE] to-[#581C87]", Icon: Sparkles };
  }
  if (n.includes("educat") || n.includes("savoir") || n.includes("science") || n.includes("apprent")) {
    return { gradient: "from-[#0891B2] via-[#0E7490] to-[#164E63]", Icon: GraduationCap };
  }
  if (n.includes("sport") || n.includes("foot")) {
    return { gradient: "from-[#EA580C] via-[#C2410C] to-[#7C2D12]", Icon: Flame };
  }
  if (n.includes("tech") || n.includes("innov") || n.includes("numerique")) {
    return { gradient: "from-[#0284C7] via-[#0369A1] to-[#0C4A6E]", Icon: Cpu };
  }
  if (n.includes("musiq") || n.includes("son") || n.includes("concert")) {
    return { gradient: "from-[#DB2777] via-[#BE185D] to-[#831843]", Icon: Music };
  }
  if (n.includes("diaspora") || n.includes("afrique") || n.includes("monde")) {
    return { gradient: "from-[#0D9488] via-[#0F766E] to-[#134E4A]", Icon: Globe };
  }
  if (n.includes("histoire") || n.includes("tradition") || n.includes("conte") || n.includes("relig")) {
    return { gradient: "from-[#B45309] via-[#92400E] to-[#78350F]", Icon: BookOpen };
  }
  if (n.includes("sante") || n.includes("bien-etre") || n.includes("vie")) {
    return { gradient: "from-[#16A34A] via-[#15803D] to-[#14532D]", Icon: HeartPulse };
  }
  if (n.includes("humour") || n.includes("comedie") || n.includes("divertis")) {
    return { gradient: "from-[#C026D3] via-[#A21CAF] to-[#701A75]", Icon: Mic };
  }

  const fallbackPalette: { gradient: string; Icon: LucideIcon }[] = [
    { gradient: "from-[#0D9488] via-[#0F766E] to-[#115E59]", Icon: Radio },
    { gradient: "from-[#7C3AED] via-[#6D28D9] to-[#4C1D95]", Icon: Sparkles },
    { gradient: "from-[#E11D48] via-[#BE123C] to-[#881337]", Icon: Mic },
    { gradient: "from-[#2563EB] via-[#1D4ED8] to-[#1E3A8A]", Icon: Globe },
  ];
  return fallbackPalette[index % fallbackPalette.length];
}

export function ExploreCategoryTiles({
  categories,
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
  selectedCategory: string;
  selectedLang: string;
  formatFilter: "ALL" | "AUDIO" | "VIDEO";
  sortOrder: "recent" | "oldest" | "popular";
  onSelectCategory: (slug: string) => void;
  onSelectLang: (lang: string) => void;
  onSelectFormat: (format: "ALL" | "AUDIO" | "VIDEO") => void;
  onSelectSort: (sort: "recent" | "oldest" | "popular") => void;
  onSelectView: (view: "episodes" | "podcasts") => void;
}) {
  const tiles = useMemo<TileItem[]>(() => {
    const list: TileItem[] = [];
    const usedSlugs = new Set<string>();

    // 1. Tuiles formats & repères éditoriaux (façon Spotify / Apple Podcasts)
    list.push({
      key: "special-charts",
      title: "Classements",
      subtitle: "Les plus écoutés",
      gradient: "from-[#D97706] via-[#B45309] to-[#78350F]",
      Icon: Trophy,
      isActive: sortOrder === "popular" && !selectedCategory && formatFilter === "ALL" && !selectedLang,
      onClick: () => {
        onSelectSort(sortOrder === "popular" ? "recent" : "popular");
      },
    });

    list.push({
      key: "special-video",
      title: "Vidéo",
      subtitle: "Podcasts filmés",
      gradient: "from-[#E11D48] via-[#BE123C] to-[#881337]",
      Icon: Video,
      isActive: formatFilter === "VIDEO",
      onClick: () => {
        onSelectView("episodes");
        onSelectFormat(formatFilter === "VIDEO" ? "ALL" : "VIDEO");
      },
    });

    list.push({
      key: "special-bamanakan",
      title: "Bamanakan",
      subtitle: "Voix du Mali",
      gradient: "from-[#059669] via-[#047857] to-[#064E3B]",
      Icon: Languages,
      isActive: selectedLang.toLowerCase() === "bm",
      onClick: () => {
        onSelectLang(selectedLang.toLowerCase() === "bm" ? "" : "bm");
      },
    });

    // 2. Catégories clés mises en avant (associées aux slugs réels de l'API si présents)
    const featuredPresets: {
      key: string;
      title: string;
      subtitle: string;
      matchTerms: string[];
      fallbackSlug: string;
      gradient: string;
      Icon: LucideIcon;
    }[] = [
      {
        key: "cat-actualite",
        title: "Actualité",
        subtitle: "Débats & infos",
        matchTerms: ["actualit", "news", "info"],
        fallbackSlug: "actualite",
        gradient: "from-[#2563EB] via-[#1D4ED8] to-[#1E3A8A]",
        Icon: Newspaper,
      },
      {
        key: "cat-business",
        title: "Business",
        subtitle: "Entreprendre & finance",
        matchTerms: ["business", "econom", "entrepre"],
        fallbackSlug: "business",
        gradient: "from-[#4F46E5] via-[#4338CA] to-[#312E81]",
        Icon: Briefcase,
      },
      {
        key: "cat-culture",
        title: "Culture",
        subtitle: "Société & arts",
        matchTerms: ["culture", "societ"],
        fallbackSlug: "culture",
        gradient: "from-[#9333EA] via-[#7E22CE] to-[#581C87]",
        Icon: Sparkles,
      },
      {
        key: "cat-education",
        title: "Éducation",
        subtitle: "Savoir & idées",
        matchTerms: ["educat", "savoir", "science"],
        fallbackSlug: "education",
        gradient: "from-[#0891B2] via-[#0E7490] to-[#164E63]",
        Icon: GraduationCap,
      },
      {
        key: "cat-sport",
        title: "Sport",
        subtitle: "Matchs & coulisses",
        matchTerms: ["sport", "foot"],
        fallbackSlug: "sport",
        gradient: "from-[#EA580C] via-[#C2410C] to-[#7C2D12]",
        Icon: Flame,
      },
    ];

    for (const preset of featuredPresets) {
      const matched = categories.find((cat) => {
        const normName = normalizeText(cat.name);
        const normSlug = normalizeText(cat.slug);
        return preset.matchTerms.some((term) => normName.includes(term) || normSlug.includes(term));
      });
      const targetSlug = matched?.slug || preset.fallbackSlug;
      usedSlugs.add(targetSlug);

      list.push({
        key: preset.key,
        title: matched?.name || preset.title,
        subtitle: preset.subtitle,
        gradient: preset.gradient,
        Icon: preset.Icon,
        isActive: selectedCategory === targetSlug,
        onClick: () => onSelectCategory(selectedCategory === targetSlug ? "" : targetSlug),
      });
    }

    // 3. Compléter avec les autres catégories réelles renvoyées par l'API (jusqu'à 12 tuiles max)
    categories.forEach((cat, idx) => {
      if (list.length >= 12) return;
      if (!cat?.slug || usedSlugs.has(cat.slug)) return;
      usedSlugs.add(cat.slug);
      const { gradient, Icon } = pickCategoryVisual(cat.name, idx);
      list.push({
        key: `cat-${cat.slug}`,
        title: cat.name,
        subtitle: "Explorer la catégorie",
        gradient,
        Icon,
        isActive: selectedCategory === cat.slug,
        onClick: () => onSelectCategory(selectedCategory === cat.slug ? "" : cat.slug),
      });
    });

    return list;
  }, [
    categories,
    selectedCategory,
    selectedLang,
    formatFilter,
    sortOrder,
    onSelectCategory,
    onSelectLang,
    onSelectFormat,
    onSelectSort,
    onSelectView,
  ]);

  return (
    <section aria-label="Explorer par catégorie et format" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-black uppercase tracking-wider text-[#9A9A9A]">
          Parcourir par catégorie et format
        </h2>
        <span className="text-[11px] font-medium text-[#6E6E6E]">
          Cliquez sur une tuile pour filtrer
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-3.5">
        {tiles.map((tile) => {
          const IconComponent = tile.Icon;
          return (
            <button
              key={tile.key}
              type="button"
              onClick={tile.onClick}
              aria-pressed={tile.isActive}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br ${tile.gradient} p-4 sm:p-5 h-[104px] sm:h-[118px] text-left transition-all duration-200 hover:scale-[1.02] hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00] ${
                tile.isActive
                  ? "ring-2 ring-[#FFBF00] ring-offset-2 ring-offset-[#0B0B0B] shadow-lg shadow-black/40"
                  : "border border-white/10"
              }`}
            >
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
                {tile.isActive && (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FFBF00] text-[#0B0B0B] shadow">
                    <Check className="h-3 w-3 stroke-[3]" />
                  </span>
                )}
              </div>

              <span className="relative z-10 text-[11px] font-semibold text-white/80 truncate max-w-[78%]">
                {tile.subtitle}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
