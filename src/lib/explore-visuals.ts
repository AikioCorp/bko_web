import {
  BookOpen,
  Briefcase,
  Cpu,
  Flame,
  Globe,
  GraduationCap,
  HeartPulse,
  Landmark,
  Languages,
  Mic,
  Moon,
  Music,
  Newspaper,
  Radio,
  Smile,
  Sparkles,
  Trophy,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";

export interface ExploreVisual {
  gradient: string;
  accentHex: string;
  Icon: LucideIcon;
  defaultSubtitle: string;
}

export function normalizeExploreText(value: string): string {
  return (value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const FALLBACK_CATEGORY_VISUALS: ExploreVisual[] = [
  {
    gradient: "from-[#0D9488] via-[#0F766E] to-[#115E59]",
    accentHex: "#14B8A6",
    Icon: Radio,
    defaultSubtitle: "Explorer la catégorie",
  },
  {
    gradient: "from-[#7C3AED] via-[#6D28D9] to-[#4C1D95]",
    accentHex: "#A78BFA",
    Icon: Sparkles,
    defaultSubtitle: "Explorer la catégorie",
  },
  {
    gradient: "from-[#E11D48] via-[#BE123C] to-[#881337]",
    accentHex: "#FB7185",
    Icon: Mic,
    defaultSubtitle: "Explorer la catégorie",
  },
  {
    gradient: "from-[#2563EB] via-[#1D4ED8] to-[#1E3A8A]",
    accentHex: "#60A5FA",
    Icon: Globe,
    defaultSubtitle: "Explorer la catégorie",
  },
];

export function pickCategoryVisual(nameOrSlug: string, index = 0): ExploreVisual {
  const n = normalizeExploreText(nameOrSlug);

  if (n.includes("actualit") || n.includes("news") || n.includes("info") || n.includes("politique") || n.includes("media")) {
    return {
      gradient: "from-[#2563EB] via-[#1D4ED8] to-[#1E3A8A]",
      accentHex: "#60A5FA",
      Icon: Newspaper,
      defaultSubtitle: "Débats & infos",
    };
  }
  if (n.includes("business") || n.includes("econom") || n.includes("entrepre") || n.includes("finance")) {
    return {
      gradient: "from-[#4F46E5] via-[#4338CA] to-[#312E81]",
      accentHex: "#818CF8",
      Icon: Briefcase,
      defaultSubtitle: "Entreprendre & finance",
    };
  }
  if (n.includes("culture") || n.includes("societ") || n.includes("art")) {
    return {
      gradient: "from-[#9333EA] via-[#7E22CE] to-[#581C87]",
      accentHex: "#C084FC",
      Icon: Sparkles,
      defaultSubtitle: "Société & arts",
    };
  }
  if (n.includes("educat") || n.includes("savoir") || n.includes("science") || n.includes("apprent")) {
    return {
      gradient: "from-[#0891B2] via-[#0E7490] to-[#164E63]",
      accentHex: "#22D3EE",
      Icon: GraduationCap,
      defaultSubtitle: "Savoir & idées",
    };
  }
  if (n.includes("sport") || n.includes("foot")) {
    return {
      gradient: "from-[#EA580C] via-[#C2410C] to-[#7C2D12]",
      accentHex: "#FB923C",
      Icon: Flame,
      defaultSubtitle: "Matchs & coulisses",
    };
  }
  if (n.includes("relig") || n.includes("spirit") || n.includes("islam") || n.includes("foi")) {
    return {
      gradient: "from-[#0F766E] via-[#115E59] to-[#134E4A]",
      accentHex: "#2DD4BF",
      Icon: Moon,
      defaultSubtitle: "Foi, sermons & spiritualité",
    };
  }
  if (n.includes("tech") || n.includes("innov") || n.includes("numerique")) {
    return {
      gradient: "from-[#0284C7] via-[#0369A1] to-[#0C4A6E]",
      accentHex: "#38BDF8",
      Icon: Cpu,
      defaultSubtitle: "Tech & innovation",
    };
  }
  if (n.includes("musiq") || n.includes("son") || n.includes("concert")) {
    return {
      gradient: "from-[#DB2777] via-[#BE185D] to-[#831843]",
      accentHex: "#F472B6",
      Icon: Music,
      defaultSubtitle: "Sons & artistes",
    };
  }
  if (n.includes("diaspora") || n.includes("afrique") || n.includes("monde")) {
    return {
      gradient: "from-[#0D9488] via-[#0F766E] to-[#134E4A]",
      accentHex: "#2DD4BF",
      Icon: Globe,
      defaultSubtitle: "Voix d'ici & d'ailleurs",
    };
  }
  if (n.includes("histoire") || n.includes("tradition") || n.includes("conte") || n.includes("mande")) {
    return {
      gradient: "from-[#B45309] via-[#92400E] to-[#78350F]",
      accentHex: "#FBBF24",
      Icon: BookOpen,
      defaultSubtitle: "Mémoire & récits",
    };
  }
  if (n.includes("sante") || n.includes("bien-etre") || n.includes("bienetre") || n.includes("vie")) {
    return {
      gradient: "from-[#16A34A] via-[#15803D] to-[#14532D]",
      accentHex: "#4ADE80",
      Icon: HeartPulse,
      defaultSubtitle: "Santé & bien-être",
    };
  }
  if (n.includes("humour") || n.includes("comedie") || n.includes("divertis")) {
    return {
      gradient: "from-[#C026D3] via-[#A21CAF] to-[#701A75]",
      accentHex: "#E879F9",
      Icon: Smile,
      defaultSubtitle: "Humour & détente",
    };
  }
  if (n.includes("jeune") || n.includes("communaut") || n.includes("famille")) {
    return {
      gradient: "from-[#D97706] via-[#B45309] to-[#78350F]",
      accentHex: "#FBBF24",
      Icon: Users,
      defaultSubtitle: "Vie & communauté",
    };
  }
  if (n.includes("droit") || n.includes("justice") || n.includes("citoyen")) {
    return {
      gradient: "from-[#334155] via-[#1E293B] to-[#0F172A]",
      accentHex: "#94A3B8",
      Icon: Landmark,
      defaultSubtitle: "Débat & citoyenneté",
    };
  }

  return FALLBACK_CATEGORY_VISUALS[Math.abs(index) % FALLBACK_CATEGORY_VISUALS.length];
}

export function pickLanguageVisual(codeOrName: string): ExploreVisual {
  const n = normalizeExploreText(codeOrName);

  if (n === "bm" || n.includes("baman") || n.includes("bambara")) {
    return {
      gradient: "from-[#059669] via-[#047857] to-[#064E3B]",
      accentHex: "#34D399",
      Icon: Languages,
      defaultSubtitle: "Voix du Mali",
    };
  }
  if (n === "fr" || n.includes("franc")) {
    return {
      gradient: "from-[#1D4ED8] via-[#1E40AF] to-[#1E3A8A]",
      accentHex: "#60A5FA",
      Icon: Languages,
      defaultSubtitle: "Émissions francophones",
    };
  }
  if (n === "ff" || n.includes("fulful") || n.includes("peul")) {
    return {
      gradient: "from-[#B45309] via-[#92400E] to-[#78350F]",
      accentHex: "#FBBF24",
      Icon: Languages,
      defaultSubtitle: "Culture & voix peules",
    };
  }
  if (n === "snk" || n.includes("sonink")) {
    return {
      gradient: "from-[#7C3AED] via-[#6D28D9] to-[#4C1D95]",
      accentHex: "#A78BFA",
      Icon: Languages,
      defaultSubtitle: "Voix soninké",
    };
  }
  if (n === "ses" || n.includes("songh")) {
    return {
      gradient: "from-[#C2410C] via-[#9A3412] to-[#7C2D12]",
      accentHex: "#FB923C",
      Icon: Languages,
      defaultSubtitle: "Voix songhaï",
    };
  }
  if (n === "tmh" || n.includes("tamash")) {
    return {
      gradient: "from-[#0E7490] via-[#155E75] to-[#164E63]",
      accentHex: "#22D3EE",
      Icon: Languages,
      defaultSubtitle: "Voix tamasheq",
    };
  }
  if (n === "ar" || n.includes("arab")) {
    return {
      gradient: "from-[#0F766E] via-[#115E59] to-[#134E4A]",
      accentHex: "#2DD4BF",
      Icon: Languages,
      defaultSubtitle: "Émissions en arabe",
    };
  }
  if (n === "en" || n.includes("angl") || n.includes("english")) {
    return {
      gradient: "from-[#4338CA] via-[#3730A3] to-[#312E81]",
      accentHex: "#818CF8",
      Icon: Languages,
      defaultSubtitle: "Podcasts en anglais",
    };
  }

  return {
    gradient: "from-[#059669] via-[#047857] to-[#064E3B]",
    accentHex: "#34D399",
    Icon: Languages,
    defaultSubtitle: "Émissions par langue",
  };
}

export const SPECIAL_EXPLORE_VISUALS = {
  charts: {
    gradient: "from-[#D97706] via-[#B45309] to-[#78350F]",
    accentHex: "#FBBF24",
    Icon: Trophy,
    defaultSubtitle: "Les plus écoutés",
  },
  video: {
    gradient: "from-[#E11D48] via-[#BE123C] to-[#881337]",
    accentHex: "#FB7185",
    Icon: Video,
    defaultSubtitle: "Podcasts filmés",
  },
} as const;
