import React from "react";
import type { Metadata } from "next";
import { buildPageMetadata, STUDIO_OG_IMAGE } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Tarifs & Réservation du Studio",
  description:
    "Réservez votre session au Studio Bamako Podcast à Faladié Sema : enregistrement audio Shure SM7B, tournage multi-caméras 4K, montage et packs créateurs à Bamako.",
  path: "/tarifs",
  image: STUDIO_OG_IMAGE,
  imageAlt: "Studio Bamako Podcast — Enregistrement audio et vidéo 4K à Bamako",
  keywords: [
    "tarifs studio podcast Bamako",
    "réserver studio enregistrement Mali",
    "studio vidéo 4K Bamako",
    "Bamako Podcast Studio",
  ],
});

export default function TarifsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
