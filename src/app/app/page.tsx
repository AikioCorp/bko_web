import React from "react";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import { AppDownloadClient } from "./AppDownloadClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Télécharger Bamako Podcast — iOS & Android",
  description:
    "Téléchargez l'application Bamako Podcast sur iPhone et Android pour écouter les meilleurs podcasts du Mali et d'Afrique partout, ou écoutez directement sur le Web.",
  path: "/app",
  keywords: [
    "télécharger Bamako Podcast",
    "application Bamako Podcast",
    "Bamako Podcast iOS",
    "Bamako Podcast Android",
    "podcast Mali application",
  ],
});

function sanitizeStoreUrl(raw?: string): string {
  const value = (raw || "").trim();
  if (!value) return "";
  try {
    const parsed = new URL(value);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}

const DEFAULT_PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=studio.bamakopodcast.app";

export default function AppDownloadPage() {
  const appStoreUrl = sanitizeStoreUrl(process.env.NEXT_PUBLIC_APP_STORE_URL);
  const playStoreUrl =
    sanitizeStoreUrl(process.env.NEXT_PUBLIC_PLAY_STORE_URL) ||
    DEFAULT_PLAY_STORE_URL;

  return (
    <AppDownloadClient
      appStoreUrl={appStoreUrl}
      playStoreUrl={playStoreUrl}
    />
  );
}
