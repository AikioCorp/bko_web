import React from "react";
import type { Metadata } from "next";
import { buildPageMetadata, STUDIO_OG_IMAGE } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Tarifs & Réservation du Studio",
  description:
    "Studio Bamako Podcast à Faladié Sema (lun–ven 09h–18h) : audio Shure SM7B, vidéo 4K, Formule Express, Packs et visite gratuite dès 20 000 FCFA/h.",
  path: "/tarifs",
  image: STUDIO_OG_IMAGE,
  imageAlt: "Studio Bamako Podcast — Enregistrement audio et vidéo 4K à Faladié Sema, Bamako",
  keywords: [
    "tarifs studio podcast Bamako",
    "réserver studio enregistrement Mali",
    "studio Faladié Sema Bamako",
    "studio vidéo 4K Bamako",
    "Bamako Podcast Studio",
  ],
});

export default function TarifsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
