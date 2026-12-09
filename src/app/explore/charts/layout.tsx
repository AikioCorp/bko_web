import React from "react";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Classements podcasts",
  description:
    "Découvrez le Top Émissions, les Top Épisodes et les tendances du moment sur Bamako Podcast.",
  path: "/explore/charts",
  keywords: [
    "classement podcasts Mali",
    "top podcasts Bamako",
    "tendances podcasts",
    "émissions les plus écoutées",
  ],
});

export default function ExploreChartsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
