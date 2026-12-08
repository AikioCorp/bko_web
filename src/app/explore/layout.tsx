import React from "react";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Explorer les podcasts et épisodes",
  description:
    "Explorez tout le catalogue Bamako Podcast : filtrez les émissions et épisodes audio ou vidéo par thématique, langue (français, bamanankan), durée et popularité.",
  path: "/explore",
  keywords: [
    "explorer podcasts",
    "découvrir podcasts Mali",
    "catalogue podcasts Mali",
    "podcasts bambara",
    "épisodes audio vidéo Bamako",
  ],
});

export default function ExploreLayout({ children }: { children: React.ReactNode }) {
  return children;
}
