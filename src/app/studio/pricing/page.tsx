import Link from "next/link";
import { Mic2, Clapperboard, Crown, ArrowUpRight } from "lucide-react";

const CARDS = [
  {
    icon: Mic2,
    tag: "Inclus",
    title: "Accès Studio en ligne",
    text: "L'activation du Studio est gratuite. Elle vous permet de préparer vos émissions, importer vos flux RSS ou YouTube et gérer vos épisodes selon les droits de votre compte.",
    href: "/studio",
    cta: "Retour à la vue d'ensemble",
  },
  {
    icon: Clapperboard,
    tag: "Studio physique",
    title: "Enregistrement & production",
    text: "Réservez notre studio à Faladié Sema pour vos tournages audio/vidéo 4K, packs mensuels ou visites gratuites de 15 à 30 minutes.",
    href: "/studio-booking",
    cta: "Voir les créneaux & tarifs",
  },
  {
    icon: Crown,
    tag: "Écoute",
    title: "Abonnement auditeur",
    text: "Votre abonnement d'écoute concerne l'expérience auditeur sur Bamako Podcast. Il est indépendant de votre espace créateur et ne certifie pas votre profil.",
    href: "/settings/subscription",
    cta: "Gérer mon abonnement",
  },
];

export default function StudioPricingPage() {
  return (
    <div className="space-y-8 w-full pb-14">
      <div className="border-b border-[#E5E7EB] dark:border-[#1F1F23] pb-6 flex flex-col gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FFBF00]">
          Offres & Accès
        </span>
        <h1 className="text-2xl sm:text-3xl font-headline font-bold tracking-tight text-white">
          Ce qui est inclus dans votre Studio
        </h1>
        <p className="text-sm text-[#6B7280] dark:text-[#A1A1AA] max-w-2xl">
          Distinguez en un coup d&apos;œil votre espace créateur en ligne, la réservation du studio physique et votre abonnement auditeur.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] hover:border-[#2E2E34] rounded-2xl p-6 flex flex-col justify-between gap-6 transition-colors"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] flex items-center justify-center">
                    <Icon className="w-5 h-5 text-[#FFBF00]" />
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#71717A] px-2.5 py-1 rounded-lg bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#1F1F23]">
                    {card.tag}
                  </span>
                </div>

                <div className="space-y-2">
                  <h2 className="text-base font-headline font-bold text-white">
                    {card.title}
                  </h2>
                  <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] leading-relaxed">
                    {card.text}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E5E7EB] dark:border-[#1F1F23]">
                <Link
                  href={card.href}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FFBF00] hover:text-[#FFD24D] transition-colors"
                >
                  <span>{card.cta}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
