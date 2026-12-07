import React from "react";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Bamako Podcast Premium",
  description:
    "Écoute hors-ligne, épisodes exclusifs et soutien direct aux créateurs maliens et africains : inscrivez-vous à l'accès anticipé Bamako Podcast Premium.",
  path: "/premium",
  keywords: ["Bamako Podcast Premium", "écoute hors-ligne podcast Mali"],
});

export default function PremiumLayout({ children }: { children: React.ReactNode }) {
  return children;
}
