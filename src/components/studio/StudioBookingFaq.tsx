"use client";

import React, { useMemo, useState } from "react";
import {
  MapPin,
  Phone,
  Clock,
  Plus,
  Minus,
  ArrowUpRight,
  Compass,
  CalendarClock,
  Layers,
  Mic,
  CreditCard,
  ShoppingBag,
} from "lucide-react";

type FaqCategory = "all" | "horaires" | "packs" | "session" | "paiement";

interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, "all">;
  tag: string;
  question: string;
  answer: string;
  highlight?: string;
}

const CATEGORIES: { id: FaqCategory; label: string }[] = [
  { id: "all", label: "Tout voir" },
  { id: "horaires", label: "Horaires & Accès" },
  { id: "packs", label: "Packs & Annulation" },
  { id: "session", label: "Session & Matériel" },
  { id: "paiement", label: "Tarifs & Panier" },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "adresse",
    category: "horaires",
    tag: "Localisation",
    question: "Où se situe le studio et comment y accéder ?",
    answer:
      "Notre studio est situé à Faladié Sema, Rue 826, Porte 272, Bamako, Mali. Le lieu est calme, facile d'accès et dispose d'un stationnement à proximité. Pour toute indication en direct le jour de votre venue, appelez ou écrivez au +223 90 75 90 90.",
    highlight: "Faladié Sema, Rue 826, Porte 272, Bamako, Mali · +223 90 75 90 90",
  },
  {
    id: "horaires-delai",
    category: "horaires",
    tag: "Créneaux",
    question: "Quels sont les horaires d'ouverture et le délai minimum pour réserver ?",
    answer:
      "Le studio est ouvert du lundi au vendredi, de 09h00 à 18h00 (toute session doit se terminer au plus tard à 18h00). Les réservations le jour même ne sont pas ouvertes : il faut réserver au minimum 7 heures à l'avance afin que l'équipe prépare le plateau et l'ingénieur du son.",
    highlight: "Lun–Ven 09h–18h · Fin max 18h · Jamais le même jour · Min. 7h d'avance",
  },
  {
    id: "visite-studio",
    category: "horaires",
    tag: "Découverte",
    question: "Puis-je visiter le studio gratuitement avant de réserver ?",
    answer:
      "Oui. Nous proposons une visite gratuite sur rendez-vous d'une durée de 15 à 30 minutes maximum, du lundi au vendredi entre 09h et 18h. C'est l'idéal pour découvrir le plateau, tester le confort acoustique et échanger sur votre format avant de bloquer votre tournage.",
    highlight: "Visite gratuite · 15 à 30 min max sur rendez-vous",
  },
  {
    id: "packs-conditions",
    category: "packs",
    tag: "Packs Podcast",
    question: "Dans quels espaces les Packs Podcast sont-ils utilisables ?",
    answer:
      "Les Packs Podcast (Lancement, Créateur et Business) sont valables uniquement en Studio Principal (hors tournage extérieur et autres salles). Ils se règlent d'avance et restent valables 30 jours pour le Pack Lancement et 45 jours pour les Packs Créateur et Business.",
    highlight: "Studio Principal uniquement · Validité 30 à 45 jours",
  },
  {
    id: "modif-annulation",
    category: "packs",
    tag: "Flexibilité",
    question: "Comment fonctionnent les modifications et annulations de créneaux ?",
    answer:
      "Vous pouvez modifier votre créneau gratuitement jusqu'à 72 heures ouvrées avant le début de la séance (samedi et dimanche non comptés). En revanche, toute annulation effectuée à moins de 48 heures ouvrées avant la séance (samedi et dimanche exclus) est décomptée.",
    highlight: "Modification gratuite ≥ 72h ouvrées · Annulation < 48h ouvrées décomptée",
  },
  {
    id: "panier-sauvegarde",
    category: "paiement",
    tag: "Panier sauvegardé",
    question: "Ma sélection est-elle conservée si je quitte la page en cours de réservation ?",
    answer:
      "Oui. Votre panier et l'étape en cours sont automatiquement sauvegardés sur votre appareil, et synchronisés avec votre compte si vous êtes connecté. Un bandeau dédié en haut de page vous permet de reprendre exactement là où vous vous êtes arrêté ou de vider votre brouillon en un clic.",
    highlight: "Sauvegarde automatique locale + compte connecté",
  },
  {
    id: "brut-vs-express",
    category: "session",
    tag: "Formules",
    question: "Quelle est la différence entre l'Enregistrement Brut et la Formule Express ?",
    answer:
      "L'Enregistrement Brut inclut la cabine, le matériel et un ingénieur du son dédié : vous repartez immédiatement avec vos fichiers audio WAV et vidéo MP4 bruts pour faire votre propre montage. La Formule Express ajoute la réalisation multi-caméras en direct, l'habillage standard et le mixage temps réel pour repartir avec une vidéo prête à publier (option teaser +10 000 FCFA / h).",
  },
  {
    id: "depassement",
    category: "paiement",
    tag: "Facturation",
    question: "Comment fonctionne la facturation horaire en cas de dépassement ?",
    answer:
      "La facturation s'effectue strictement à l'heure. Une tolérance de 15 minutes est accordée pour clôturer proprement votre enregistrement ; au-delà de 15 minutes de dépassement, une heure supplémentaire est facturée.",
    highlight: "Tolérance 15 min · Dépassement > 15 min = +1h",
  },
  {
    id: "materiel-invites",
    category: "session",
    tag: "Plateau",
    question: "Quel matériel est inclus et puis-je venir avec des invités débutants ?",
    answer:
      "Chaque session inclut des micros broadcast Shure SM7B, une console Rodecaster Pro II, des caméras 4K Sony à optiques cinéma et un éclairage LED doux. Un ingénieur du son accueille vos invités, règle chaque voix et gère la technique pour que tout le monde reste à l'aise.",
  },
  {
    id: "paiement-modes",
    category: "paiement",
    tag: "Règlement",
    question: "Quels moyens de paiement sont acceptés ?",
    answer:
      "Nous acceptons Orange Money, Moov Money, Wave, le virement bancaire et le règlement en espèces sur place. Les Packs Podcast font l'objet d'un paiement d'avance à la validation.",
  },
];

interface StudioBookingFaqProps {
  onOpenVisit?: () => void;
}

export function StudioBookingFaq({ onOpenVisit }: StudioBookingFaqProps) {
  const [activeCategory, setActiveCategory] = useState<FaqCategory>("all");
  const [openId, setOpenId] = useState<string | null>("adresse");

  const visibleItems = useMemo(() => {
    if (activeCategory === "all") return FAQ_ITEMS;
    return FAQ_ITEMS.filter((item) => item.category === activeCategory);
  }, [activeCategory]);

  const activeCategoryCount = visibleItems.length;

  return (
    <section
      id="faq"
      className="border-t border-[#E5E7EB] dark:border-[#1F1F23] bg-[#F8F9FA] dark:bg-[#09090B] py-20 sm:py-24 px-4 sm:px-6 md:px-10"
    >
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
        {/* Colonne gauche : Repères studio sticky & carte pratique */}
        <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
          <div className="space-y-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FFBF00]">
              Informations pratiques
            </span>
            <h2 className="text-2xl sm:text-3xl font-headline font-bold text-white tracking-tight leading-tight">
              Tout savoir avant d&apos;entrer en cabine.
            </h2>
            <p className="text-sm text-[#6B7280] dark:text-[#A1A1AA] leading-relaxed">
              Horaires, règles de modification, accès à Faladié Sema et fonctionnement du panier sauvegardé.
            </p>
          </div>

          {/* Fiche studio sobre */}
          <div className="rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] divide-y divide-[#1F1F23] overflow-hidden">
            <div className="p-4 flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#FFBF00] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#71717A]">
                  Adresse officielle
                </p>
                <p className="text-xs font-medium text-white leading-relaxed">
                  Faladié Sema, Rue 826, Porte 272
                  <br />
                  Bamako, Mali
                </p>
              </div>
            </div>

            <div className="p-4 flex items-start gap-3">
              <Clock className="w-4 h-4 text-[#FFBF00] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#71717A]">
                  Horaires & délai
                </p>
                <p className="text-xs font-medium text-white">
                  Lundi – Vendredi · 09h00 – 18h00
                </p>
                <p className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">
                  Fin max 18h · Min. 7h d&apos;avance · Pas de résa le jour même
                </p>
              </div>
            </div>

            <div className="p-4 flex items-start gap-3">
              <Phone className="w-4 h-4 text-[#FFBF00] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#71717A]">
                  Ligne directe studio
                </p>
                <a
                  href="tel:+22390759090"
                  className="text-xs font-mono font-semibold text-white hover:text-[#FFBF00] transition-colors block"
                >
                  +223 90 75 90 90
                </a>
                <a
                  href="https://wa.me/22390759090?text=Bonjour%20Bamako%20Podcast,%20j'ai%20une%20question%20sur%20la%20r%C3%A9servation%20du%20studio."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FFBF00] hover:text-[#FFD24D] transition-colors pt-0.5"
                >
                  <span>Écrire sur WhatsApp</span>
                  <ArrowUpRight className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>

          {/* Mémo rapide des règles */}
          <div className="grid grid-cols-2 gap-2.5 text-[11px]">
            <div className="rounded-xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] p-3 space-y-1">
              <CalendarClock className="w-3.5 h-3.5 text-[#FFBF00]" />
              <p className="font-semibold text-white">72h ouvrées</p>
              <p className="text-[#71717A] leading-snug">Modif gratuite (sam./dim. exclus)</p>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] p-3 space-y-1">
              <Layers className="w-3.5 h-3.5 text-[#FFBF00]" />
              <p className="font-semibold text-white">Studio Principal</p>
              <p className="text-[#71717A] leading-snug">Pour tous les Packs Podcast</p>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] p-3 space-y-1">
              <Compass className="w-3.5 h-3.5 text-[#FFBF00]" />
              <p className="font-semibold text-white">15–30 min max</p>
              <p className="text-[#71717A] leading-snug">Visite découverte gratuite</p>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] p-3 space-y-1">
              <ShoppingBag className="w-3.5 h-3.5 text-[#FFBF00]" />
              <p className="font-semibold text-white">Panier sauvé</p>
              <p className="text-[#71717A] leading-snug">Reprise à tout moment</p>
            </div>
          </div>

          {onOpenVisit && (
            <button
              type="button"
              onClick={onOpenVisit}
              className="w-full py-3 px-4 rounded-xl bg-white dark:bg-[#141417] hover:bg-[#18181B] border border-[#27272A] hover:border-[#FFBF00]/45 text-white text-xs font-semibold transition-colors flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#FFBF00]" />
                <span>Planifier une visite gratuite (15–30 min)</span>
              </span>
              <ArrowUpRight className="w-4 h-4 text-[#6B7280] dark:text-[#A1A1AA]" />
            </button>
          )}
        </div>

        {/* Colonne droite : Filtres + Accordéon éditorial numéroté */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] dark:border-[#1F1F23] pb-4">
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Thèmes FAQ">
              {CATEGORIES.map((cat) => {
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setActiveCategory(cat.id);
                      const first =
                        cat.id === "all"
                          ? FAQ_ITEMS[0]
                          : FAQ_ITEMS.find((i) => i.category === cat.id);
                      setOpenId(first?.id ?? null);
                    }}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? "bg-[#18181B] text-[#FFBF00] ring-1 ring-inset ring-[#FFBF00]/25"
                        : "text-[#A1A1AA] hover:text-white hover:bg-[#141417]"
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
            <span className="text-[11px] font-mono text-[#71717A] tabular-nums">
              {activeCategoryCount} {activeCategoryCount > 1 ? "réponses" : "réponse"}
            </span>
          </div>

          <div className="divide-y divide-[#1F1F23] border-y border-[#E5E7EB] dark:border-[#1F1F23]">
            {visibleItems.map((item, idx) => {
              const isOpen = openId === item.id;
              const num = String(idx + 1).padStart(2, "0");

              return (
                <div key={item.id} className="group">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenId(isOpen ? null : item.id)}
                    className="w-full py-5 text-left flex items-start gap-4 sm:gap-5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBF00]/60 rounded-lg"
                  >
                    <span
                      className={`text-xs font-mono pt-0.5 tabular-nums transition-colors ${
                        isOpen ? "text-[#FFBF00]" : "text-[#52525B] group-hover:text-[#A1A1AA]"
                      }`}
                    >
                      {num}
                    </span>

                    <div className="flex-1 min-w-0 space-y-1">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#71717A] block">
                        {item.tag}
                      </span>
                      <span className="text-sm sm:text-[15px] font-headline font-semibold text-white group-hover:text-[#FFBF00] transition-colors block leading-snug">
                        {item.question}
                      </span>
                    </div>

                    <span
                      className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        isOpen
                          ? "bg-[#FFBF00] border-[#FFBF00] text-[#09090B]"
                          : "bg-[#111113] border-[#27272A] text-[#A1A1AA] group-hover:border-[#3F3F46] group-hover:text-white"
                      }`}
                    >
                      {isOpen ? (
                        <Minus className="w-3.5 h-3.5" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="pb-6 pl-9 sm:pl-10 pr-2 sm:pr-10 space-y-3">
                      <p className="text-xs sm:text-[13px] text-[#6B7280] dark:text-[#A1A1AA] leading-relaxed">
                        {item.answer}
                      </p>
                      {item.highlight && (
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-[#111113] border border-[#27272A] text-[11px] font-medium text-[#E4E4E7]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#FFBF00] shrink-0" />
                          <span>{item.highlight}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
