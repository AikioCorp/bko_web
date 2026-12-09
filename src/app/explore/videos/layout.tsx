import React from "react";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Podcasts Vidéo",
  description:
    "Regardez les meilleures émissions filmées, épisodes vidéo populaires et nouveautés vidéo sur Bamako Podcast.",
  path: "/explore/videos",
  keywords: [
    "podcasts vidéo Mali",
    "podcasts filmés Bamako",
    "émissions vidéo",
    "Bamako Podcast vidéo",
  ],
});

export default function ExploreVideosLayout({ children }: { children: React.ReactNode }) {
  return children;
}
