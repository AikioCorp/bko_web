import React, { Suspense } from "react";
import styles from "./stage.module.css";
import type { Metadata } from "next";
import { API_SERVER_URL, buildPageMetadata } from "@/lib/seo";
import { resolveClipThumbnail, unwrapClipPayload, type ClipDTO } from "@/lib/clips-helpers";
import { ClipsFeedClient } from "@/components/clips/ClipsFeedClient";

const fallback = buildPageMetadata({
  title: "Clips",
  description: "Découvre les moments forts des émissions en vidéo courte.",
  path: "/clips",
});

export async function generateMetadata({ searchParams }: {
  searchParams: Promise<{ start?: string | string[] }>;
}): Promise<Metadata> {
  const { start: id } = await searchParams;
  if (typeof id !== "string" || !/^[\w-]{1,128}$/.test(id)) return fallback;
  try {
    const response = await fetch(`${API_SERVER_URL}/clips/${id}`, {
      next: { revalidate: 300 }, signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) return fallback;
    const data = unwrapClipPayload<ClipDTO | { clip: ClipDTO }>(await response.json());
    const clip = "clip" in data ? data.clip : data;
    if (clip.id !== id || !clip.title || (clip.status && clip.status !== "PUBLISHED")) return fallback;
    return buildPageMetadata({
      title: clip.title,
      description: clip.description || clip.episode?.title || clip.podcast?.name || clip.title,
      path: `/clips?start=${id}`,
      image: resolveClipThumbnail(clip),
      imageAlt: clip.title,
    });
  } catch {
    return fallback;
  }
}

export default function ClipsPage() {
  return (
    <Suspense fallback={
      <div role="status" aria-label="Chargement du clip" className="grid h-[calc(100dvh-110px)] place-items-center bg-bamako-black">
        <div className="aspect-[9/16] h-full max-h-[80dvh] max-w-full rounded-2xl bg-bamako-card motion-safe:animate-pulse" />
      </div>
    }>
      <div className={styles.stage}><ClipsFeedClient /></div>
    </Suspense>
  );
}
