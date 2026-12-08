import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { StudioBookingPageView } from "@/components/studio/StudioBookingPageView";
import { buildPageMetadata, buildStudioBookingJsonLd, STUDIO_OG_IMAGE } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Réserver le Studio Bamako Podcast — Tarifs & Créneaux",
  description:
    "Studio Bamako Podcast à Faladié Sema (lun–ven 09h–18h) : audio Shure SM7B, vidéo 4K, Formule Express, Packs et visite gratuite dès 20 000 FCFA/h.",
  path: "/tarifs",
  image: STUDIO_OG_IMAGE,
  imageAlt: "Studio Bamako Podcast — Enregistrement audio et vidéo 4K à Faladié Sema, Bamako",
  keywords: [
    "réserver studio podcast Bamako",
    "tarifs studio podcast Bamako",
    "studio enregistrement Mali",
    "studio Faladié Sema",
    "studio vidéo 4K Bamako",
    "Bamako Podcast Studio",
  ],
});

export default function StudioBookingPage() {
  return (
    <>
      <JsonLd data={buildStudioBookingJsonLd()} />
      <StudioBookingPageView />
    </>
  );
}
