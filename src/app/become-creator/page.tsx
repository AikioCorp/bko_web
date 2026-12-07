import type { Metadata } from "next";
import { buildPageMetadata, STUDIO_OG_IMAGE } from "@/lib/seo";
import { BecomeCreatorExperience } from "./BecomeCreatorExperience";

export const metadata: Metadata = buildPageMetadata({
  title: "Devenir créateur",
  description:
    "Importez gratuitement votre flux RSS ou votre chaîne YouTube, diffusez en audio et vidéo sur le web et l’application Bamako Podcast, et découvrez notre studio d’enregistrement.",
  path: "/become-creator",
  image: STUDIO_OG_IMAGE,
  imageAlt: "Devenir créateur sur Bamako Podcast",
  keywords: ["devenir podcasteur Mali", "importer flux RSS", "créer un podcast Bamako"],
});

export default function BecomeCreatorPage() {
  return <BecomeCreatorExperience />;
}
