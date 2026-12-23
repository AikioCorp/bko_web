import React from "react";
import type { Metadata } from "next";
import { buildPageMetadata, cleanText, fetchPublicApiJson } from "@/lib/seo";

interface CategorySeo {
  name?: string;
  slug?: string;
  description?: string | null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { data: category } = await fetchPublicApiJson<CategorySeo>(
    `/categories/${encodeURIComponent(slug)}`,
    { timeoutMs: 3000, revalidate: 600 }
  );

  const path = `/categories/${encodeURIComponent(slug)}`;
  if (!category?.name) {
    return buildPageMetadata({
      title: "Catégorie",
      description: "Découvrez les podcasts de cette thématique sur Bamako Podcast.",
      path,
    });
  }

  return buildPageMetadata({
    title: `Podcasts ${category.name}`,
    description: cleanText(
      category.description,
      `Découvrez tous les podcasts et émissions de la catégorie ${category.name} sur Bamako Podcast.`,
      160
    ),
    path,
    keywords: [category.name, `podcast ${category.name}`, "Bamako Podcast"],
  });
}

export default function CategorySlugLayout({ children }: { children: React.ReactNode }) {
  return children;
}
