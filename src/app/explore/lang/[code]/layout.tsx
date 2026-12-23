import React from "react";
import type { Metadata } from "next";
import { buildPageMetadata, fetchPublicApiJson } from "@/lib/seo";
import { getLanguageLabel } from "@/lib/languages";

interface LanguageSeo {
  code?: string;
  name?: string;
  nativeName?: string | null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code: rawCode } = await params;
  const code = decodeURIComponent(rawCode || "");
  const { data: language } = await fetchPublicApiJson<LanguageSeo>(
    `/languages/${encodeURIComponent(code)}`,
    { timeoutMs: 3000, revalidate: 600 }
  );

  const label = language?.name || getLanguageLabel(code);
  const path = `/explore/lang/${encodeURIComponent(code)}`;

  return buildPageMetadata({
    title: `Podcasts en ${label}`,
    description: `Découvrez les émissions, classements et épisodes en ${label} sur Bamako Podcast.`,
    path,
    keywords: [label, `podcast ${label}`, "Bamako Podcast"],
  });
}

export default function ExploreLanguageLayout({ children }: { children: React.ReactNode }) {
  return children;
}
