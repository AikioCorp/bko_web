import React from "react";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Découvrir les podcasts et épisodes",
  description:
    "Découvrez le catalogue Bamako Podcast : filtrez émissions et épisodes audio ou vidéo du Mali et d'Afrique par thème, langue (français, bamanankan) et durée.",
  path: "/explore",
  keywords: [
    "découvrir podcasts Mali",
    "explorer podcasts",
    "catalogue podcasts Mali",
    "podcasts bambara",
    "épisodes audio vidéo Bamako",
  ],
});

export default function DiscoverLayout({ children }: { children: React.ReactNode }) {
  return children;
}
