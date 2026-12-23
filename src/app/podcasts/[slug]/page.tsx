import { cache } from "react";
import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  buildPageMetadata,
  buildPodcastSeriesJsonLd,
  cleanText,
  fetchPublicApiJson,
  type SeoPodcastData,
} from "@/lib/seo";
import PodcastDetailClient from "./PodcastDetailClient";

const getPodcastForSeo = cache(async (slug: string): Promise<SeoPodcastData | null> => {
  const { data } = await fetchPublicApiJson<SeoPodcastData>(
    `/podcasts/${encodeURIComponent(slug)}?episodeLimit=10`,
    { timeoutMs: 3500, revalidate: 300 }
  );
  return data;
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const podcast = await getPodcastForSeo(slug);
  const path = `/podcasts/${encodeURIComponent(slug)}`;

  if (!podcast) {
    return buildPageMetadata({
      title: "Émission",
      description:
        "Découvrez cette émission et tous ses épisodes audio et vidéo sur Bamako Podcast.",
      path,
    });
  }

  const categoryNames = (podcast.categories || [])
    .map((c) => c.category?.name)
    .filter((v): v is string => Boolean(v));

  return buildPageMetadata({
    title: podcast.name,
    description: cleanText(
      podcast.shortDescription || podcast.description,
      `Écoutez les épisodes de ${podcast.name} sur Bamako Podcast.`,
      160
    ),
    path,
    image: podcast.cover,
    imageAlt: podcast.name,
    keywords: [podcast.name, ...categoryNames, "podcast Bamako", "Bamako Podcast"],
  });
}

export default async function PodcastPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const podcast = await getPodcastForSeo(slug);

  return (
    <>
      {podcast ? <JsonLd data={buildPodcastSeriesJsonLd(podcast)} /> : null}
      <PodcastDetailClient />
    </>
  );
}
