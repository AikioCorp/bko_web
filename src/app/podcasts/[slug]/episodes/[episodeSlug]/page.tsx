import { cache } from "react";
import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  buildPageMetadata,
  buildPodcastEpisodeJsonLd,
  cleanText,
  fetchPublicApiJson,
  type SeoEpisodeData,
} from "@/lib/seo";
import EpisodeDetailClient from "./EpisodeDetailClient";

const getEpisodeForSeo = cache(
  async (slug: string, episodeSlug: string): Promise<SeoEpisodeData | null> => {
    const { data } = await fetchPublicApiJson<SeoEpisodeData>(
      `/podcasts/${encodeURIComponent(slug)}/episodes/${encodeURIComponent(episodeSlug)}`,
      { timeoutMs: 3500, revalidate: 300 }
    );
    return data;
  }
);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; episodeSlug: string }>;
}): Promise<Metadata> {
  const { slug, episodeSlug } = await params;
  const episode = await getEpisodeForSeo(slug, episodeSlug);
  const path = `/podcasts/${encodeURIComponent(slug)}/episodes/${encodeURIComponent(episodeSlug)}`;

  if (!episode) {
    return buildPageMetadata({
      title: "Épisode",
      description:
        "Écoutez et regardez cet épisode sur Bamako Podcast, la plateforme sonore du Mali et d'Afrique.",
      path,
      type: "article",
    });
  }

  const showName = episode.podcast?.name;
  const pageTitle = showName ? `${episode.title} — ${showName}` : episode.title;
  const topicNames = (episode.topics || [])
    .map((t) => t.topic?.name)
    .filter((v): v is string => Boolean(v));

  return buildPageMetadata({
    title: pageTitle,
    description: cleanText(
      episode.description,
      `Écoutez « ${episode.title} »${showName ? ` dans ${showName}` : ""} sur Bamako Podcast.`,
      160
    ),
    path,
    image: episode.effectiveCover || episode.cover || episode.podcast?.cover,
    imageAlt: episode.title,
    type: "article",
    publishedTime: episode.publishedAt,
    keywords: [episode.title, ...(showName ? [showName] : []), ...topicNames, "Bamako Podcast"],
  });
}

export default async function EpisodePage({
  params,
}: {
  params: Promise<{ slug: string; episodeSlug: string }>;
}) {
  const { slug, episodeSlug } = await params;
  const episode = await getEpisodeForSeo(slug, episodeSlug);

  return (
    <>
      {episode ? (
        <JsonLd data={buildPodcastEpisodeJsonLd(episode, slug)} />
      ) : null}
      <EpisodeDetailClient />
    </>
  );
}
