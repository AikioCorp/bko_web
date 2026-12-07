import React from "react";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Tous les podcasts & émissions",
  description:
    "Découvrez la collection officielle des émissions, débats, contes et séries audio/vidéo enregistrés à Bamako, au Mali et dans toute l'Afrique.",
  path: "/podcasts",
  keywords: ["liste podcasts Mali", "émissions Bamako", "podcasts africains"],
});

export default function PodcastsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
