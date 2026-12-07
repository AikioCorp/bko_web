import React from "react";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Sponsoring & Publicité Audio",
  description:
    "Associez votre marque aux voix influentes du Mali et de la diaspora : réservez des placements audio ciblés (Pre-Roll, Mid-Roll, Host-Read) sur Bamako Podcast.",
  path: "/sponsoring",
  keywords: ["publicité podcast Mali", "sponsoring audio Bamako", "régie pub podcast Afrique"],
});

export default function SponsoringLayout({ children }: { children: React.ReactNode }) {
  return children;
}
