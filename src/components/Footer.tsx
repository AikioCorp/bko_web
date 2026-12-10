import React from "react";
import Link from "next/link";
import { BkoLogo } from "./ui/BkoLogo";
import { ShieldCheck, Youtube, ArrowUpRight, MapPin, Phone } from "lucide-react";

const DISCOVER_LINKS = [
  { label: "À propos", href: "/about" },
  { label: "Tous les épisodes", href: "/explore?view=episodes" },
  { label: "Toutes les émissions", href: "/explore?view=podcasts" },
  { label: "Studio Bamako Podcast", href: "/studio-booking" },
  { label: "Centre d'aide & Support", href: "/support" },
];

const CREATOR_LINKS = [
  { label: "Devenir créateur", href: "/become-creator" },
  { label: "Espace Studio", href: "/studio" },
  { label: "Connecter YouTube", href: "/studio/import-youtube" },
  { label: "Importer un flux RSS", href: "/studio/import-rss" },
];

const LEGAL_LINKS = [
  { label: "Confidentialité", href: "/privacy", highlight: true },
  { label: "Conditions (CGU)", href: "/terms" },
  { label: "Mentions légales", href: "/legal" },
  { label: "Gestion des cookies", href: "/cookies" },
  { label: "Suppression de compte", href: "/data-deletion" },
  { label: "Règles & Droit d'auteur", href: "/community-guidelines" },
];

export const Footer: React.FC = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="w-full bg-white dark:bg-[#09090B] border-t border-[#E5E7EB] dark:border-[#1F1F23] text-[#4B5563] dark:text-[#A1A1AA] text-xs mt-12 print:hidden overflow-x-hidden">
      <div className="bko-container py-12 sm:py-14 lg:py-16">
        {/* Grille principale responsive : empilée sur mobile/tablette, 12 colonnes sur desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 pb-10 sm:pb-12 border-b border-[#E5E7EB] dark:border-[#1F1F23]">
          {/* Bloc Marque & Studio */}
          <div className="lg:col-span-4 space-y-5 min-w-0">
            <div className="space-y-3">
              <BkoLogo size="md" />
              <p className="text-[#4B5563] dark:text-[#A1A1AA] leading-relaxed max-w-sm">
                Plateforme d&apos;écoute, de publication et studio d&apos;enregistrement professionnel pour les créateurs de podcasts.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-[#F3F4F6] dark:bg-[#111113] text-[#0B0B0B] dark:text-[#D4D4D8] border border-[#E5E7EB] dark:border-[#1F1F23]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#E5A800] dark:text-[#FFBF00] shrink-0" />
                <span>Conforme APDP &amp; RGPD</span>
              </span>
            </div>

            <div className="space-y-1.5 text-[11px] text-[#6B7280] dark:text-[#71717A] pt-1">
              <p className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#E5A800] dark:text-[#FFBF00] shrink-0 mt-0.5" />
                <span>Faladié Sema, Rue 826, Porte 272, Bamako, Mali</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#E5A800] dark:text-[#FFBF00] shrink-0" />
                <a
                  href="tel:+22390759090"
                  className="hover:text-[#0B0B0B] dark:hover:text-white transition-colors font-mono"
                >
                  +223 90 75 90 90
                </a>
              </p>
            </div>
          </div>

          {/* 4 colonnes de liens : 2x2 sur mobile (360px+), 4 colonnes dès tablette (md) */}
          <div className="lg:col-span-8 grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-8 min-w-0">
            {/* Colonne 1 : Découvrir */}
            <div className="space-y-3.5 min-w-0">
              <h4 className="font-headline font-semibold text-[#0B0B0B] dark:text-white uppercase tracking-[0.12em] text-[11px]">
                Découvrir
              </h4>
              <ul className="space-y-2.5">
                {DISCOVER_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-[#4B5563] dark:text-[#A1A1AA] hover:text-[#E5A800] dark:hover:text-[#FFBF00] transition-colors inline-block leading-snug"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Colonne 2 : Créateurs & Studio */}
            <div className="space-y-3.5 min-w-0">
              <h4 className="font-headline font-semibold text-[#0B0B0B] dark:text-white uppercase tracking-[0.12em] text-[11px]">
                Créateurs
              </h4>
              <ul className="space-y-2.5">
                {CREATOR_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-[#4B5563] dark:text-[#A1A1AA] hover:text-[#E5A800] dark:hover:text-[#FFBF00] transition-colors inline-block leading-snug"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
                <li className="pt-1">
                  <Link
                    href="/studio-booking"
                    className="inline-flex items-center gap-1 text-[#E5A800] dark:text-[#FFBF00] hover:underline font-semibold transition-colors leading-snug"
                  >
                    <span>Réserver le Studio</span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                  </Link>
                </li>
              </ul>
            </div>

            {/* Colonne 3 : Légal & Vie Privée */}
            <div className="space-y-3.5 min-w-0">
              <h4 className="font-headline font-semibold text-[#0B0B0B] dark:text-white uppercase tracking-[0.12em] text-[11px]">
                Légal
              </h4>
              <ul className="space-y-2.5">
                {LEGAL_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`${
                        item.highlight ? "text-[#0B0B0B] dark:text-white font-medium" : "text-[#4B5563] dark:text-[#A1A1AA]"
                      } hover:text-[#E5A800] dark:hover:text-[#FFBF00] transition-colors inline-block leading-snug`}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Colonne 4 : Conformité & Contact DPO */}
            <div className="space-y-3.5 min-w-0">
              <h4 className="font-headline font-semibold text-[#0B0B0B] dark:text-white uppercase tracking-[0.12em] text-[11px]">
                Conformité
              </h4>
              <div className="space-y-3 text-[11px] text-[#6B7280] dark:text-[#71717A] leading-relaxed">
                <div className="space-y-1.5">
                  <p className="flex items-center gap-1.5 text-[#0B0B0B] dark:text-[#D4D4D8] font-medium">
                    <Youtube className="w-3.5 h-3.5 text-[#E5A800] dark:text-[#FFBF00] shrink-0" />
                    <span>YouTube API</span>
                  </p>
                  <p>
                    Vidéos lues sous les{" "}
                    <a
                      href="https://www.youtube.com/t/terms"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#4B5563] dark:text-[#A1A1AA] hover:text-[#E5A800] dark:hover:text-[#FFBF00] underline underline-offset-2"
                    >
                      CGU YouTube
                    </a>{" "}
                    et la{" "}
                    <a
                      href="https://policies.google.com/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#4B5563] dark:text-[#A1A1AA] hover:text-[#E5A800] dark:hover:text-[#FFBF00] underline underline-offset-2"
                    >
                      politique Google
                    </a>
                    .
                  </p>
                </div>

                <div className="pt-2.5 border-t border-[#E5E7EB] dark:border-[#1F1F23] space-y-1">
                  <p className="text-[#0B0B0B] dark:text-white font-semibold">Contact DPO</p>
                  <a
                    href="mailto:privacy@bamakopodcast.studio"
                    className="text-[#E5A800] dark:text-[#FFBF00] hover:underline break-all inline-block"
                  >
                    privacy@bamakopodcast.studio
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Barre légale inférieure : propre sur 360px comme sur desktop */}
        <div className="pt-6 flex flex-col md:flex-row md:items-center justify-between gap-4 text-[11px] text-[#6B7280] dark:text-[#71717A]">
          <div className="space-y-1">
            <p className="text-[#4B5563] dark:text-[#A1A1AA]">
              © {year} Bamako Podcast — Édité par{" "}
              <a
                href="https://aikio.co"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0B0B0B] dark:text-white hover:text-[#E5A800] dark:hover:text-[#FFBF00] font-medium transition-colors"
              >
                Aikio Corp. S.A.S
              </a>
              . Tous droits réservés.
            </p>
            <p className="font-mono text-[10px] text-[#6B7280] dark:text-[#52525B]">
              RCCM MA.BKO.2017.B.8613 · NIF 084130402C · Faladié Sema, Bamako, Mali
            </p>
          </div>

          <nav
            aria-label="Liens légaux rapides"
            className="flex flex-wrap items-center gap-x-4 gap-y-2"
          >
            <Link href="/privacy" className="hover:text-[#0B0B0B] dark:hover:text-white transition-colors">
              Confidentialité
            </Link>
            <Link href="/terms" className="hover:text-[#0B0B0B] dark:hover:text-white transition-colors">
              CGU
            </Link>
            <Link href="/legal" className="hover:text-[#0B0B0B] dark:hover:text-white transition-colors">
              Mentions légales
            </Link>
            <Link href="/cookies" className="hover:text-[#0B0B0B] dark:hover:text-white transition-colors">
              Cookies
            </Link>
            <Link href="/data-deletion" className="hover:text-[#0B0B0B] dark:hover:text-white transition-colors">
              Données
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
};
