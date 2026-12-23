import React, { Suspense } from "react";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import { ClipsFeedClient } from "@/components/clips/ClipsFeedClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Clips — Bamako Podcast",
  description:
    "Découvre les meilleurs moments des podcasts du Mali et d'Afrique en vidéo courte verticale.",
  path: "/clips",
});

export default function ClipsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-[calc(100vh-110px)] w-full items-center justify-center bg-[#F8F9FA] dark:bg-[#0B0B0B]">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#FFBF00] border-t-transparent" />
        </div>
      }
    >
      <ClipsFeedClient />
    </Suspense>
  );
}
