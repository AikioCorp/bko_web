import React from "react";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import { getAppStoreUrl, getPlayStoreUrl } from "@/lib/appLinks";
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

export default function AppDownloadPage() {
  const appStoreUrl = getAppStoreUrl();
  const playStoreUrl = getPlayStoreUrl();

  return (
    <AppDownloadClient
      appStoreUrl={appStoreUrl}
      playStoreUrl={playStoreUrl}
    />
  );
}
