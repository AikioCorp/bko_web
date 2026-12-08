"use client";

import React from "react";
import {
  BookOpen,
  Briefcase,
  Compass,
  Cpu,
  Film,
  Flame,
  Globe,
  GraduationCap,
  Headphones,
  Heart,
  HeartPulse,
  Landmark,
  Leaf,
  Megaphone,
  MessageCircle,
  Mic,
  Moon,
  Music,
  Newspaper,
  Palette,
  Radio,
  Scale,
  Smile,
  Sparkles,
  Star,
  Sun,
  Tag,
  Trophy,
  Tv,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  newspaper: Newspaper,
  news: Newspaper,
  briefcase: Briefcase,
  business: Briefcase,
  users: Users,
  user: Users,
  community: Users,
  graduationcap: GraduationCap,
  education: GraduationCap,
  music: Music,
  trophy: Trophy,
  sport: Trophy,
  sports: Trophy,
  cpu: Cpu,
  tech: Cpu,
  technology: Cpu,
  globe: Globe,
  world: Globe,
  bookopen: BookOpen,
  book: BookOpen,
  mic: Mic,
  microphone: Mic,
  podcast: Mic,
  heartpulse: HeartPulse,
  health: HeartPulse,
  heart: Heart,
  radio: Radio,
  sparkles: Sparkles,
  culture: Sparkles,
  flame: Flame,
  trending: Flame,
  video: Video,
  film: Film,
  tv: Tv,
  smile: Smile,
  laugh: Smile,
  comedy: Smile,
  landmark: Landmark,
  history: Landmark,
  politics: Landmark,
  compass: Compass,
  headphones: Headphones,
  megaphone: Megaphone,
  messagecircle: MessageCircle,
  messagesquare: MessageCircle,
  palette: Palette,
  art: Palette,
  moon: Moon,
  sun: Sun,
  star: Star,
  scale: Scale,
  leaf: Leaf,
  tag: Tag,
};

function normalizeKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[-_\s]+/g, "");
}

function inferIconFromName(name?: string | null): LucideIcon | null {
  if (!name) return null;
  const n = normalizeKey(name);
  if (n.includes("actualit") || n.includes("media") || n.includes("info") || n.includes("politique")) {
    return Newspaper;
  }
  if (n.includes("business") || n.includes("entrepre") || n.includes("econom") || n.includes("finance")) {
    return Briefcase;
  }
  if (n.includes("culture") || n.includes("societ")) return Users;
  if (n.includes("educat") || n.includes("savoir") || n.includes("science")) return GraduationCap;
  if (n.includes("sport") || n.includes("foot")) return Trophy;
  if (n.includes("tech") || n.includes("innov") || n.includes("numerique")) return Cpu;
  if (n.includes("musiq") || n.includes("concert")) return Music;
  if (n.includes("diaspora") || n.includes("afrique") || n.includes("monde")) return Globe;
  if (n.includes("histoire") || n.includes("tradition") || n.includes("conte")) return BookOpen;
  if (n.includes("relig") || n.includes("spirit")) return Moon;
  if (n.includes("sante") || n.includes("bienetre")) return HeartPulse;
  if (n.includes("humour") || n.includes("comedie") || n.includes("divertis")) return Smile;
  return null;
}

/**
 * Affiche proprement l'icône d'une catégorie :
 * - Convertit les noms d'icônes Lucide stockés en base (ex. "Newspaper", "Briefcase", "Users") en vraie icône.
 * - Affiche les vrais emojis si présents.
 * - N'affiche jamais un identifiant ASCII brut (ex. "Newspaper") en texte.
 */
export function CategoryIcon({
  icon,
  name,
  className = "w-3.5 h-3.5 shrink-0",
}: {
  icon?: string | null;
  name?: string | null;
  className?: string;
}) {
  const trimmed = (icon || "").trim();

  if (trimmed) {
    const mapped = ICON_MAP[normalizeKey(trimmed)];
    if (mapped) {
      const IconComponent = mapped;
      return <IconComponent className={className} aria-hidden="true" />;
    }

    // Si c'est un vrai emoji (contient des caractères hors ASCII)
    const isAsciiIdentifier = /^[A-Za-z0-9_\-\s]+$/.test(trimmed);
    if (!isAsciiIdentifier) {
      return (
        <span className="leading-none shrink-0" aria-hidden="true">
          {trimmed}
        </span>
      );
    }
  }

  const inferred = inferIconFromName(name);
  if (inferred) {
    const IconComponent = inferred;
    return <IconComponent className={className} aria-hidden="true" />;
  }

  return null;
}
