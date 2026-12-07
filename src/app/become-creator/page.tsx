import type { Metadata } from "next";
import { BecomeCreatorExperience } from "./BecomeCreatorExperience";

export const metadata: Metadata = {
  title: "Devenir créateur | Bamako Podcast",
  description:
    "Importez gratuitement votre flux RSS ou votre chaîne YouTube, diffusez en audio et vidéo sur le web et l’application Bamako Podcast, et découvrez notre studio d’enregistrement.",
};

export default function BecomeCreatorPage() {
  return <BecomeCreatorExperience />;
}
