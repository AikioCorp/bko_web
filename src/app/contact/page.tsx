import type { Metadata } from "next";
import { buildPageMetadata, STUDIO_OG_IMAGE } from "@/lib/seo";
import { ContactExperience } from "./ContactExperience";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact",
  description:
    "Un podcast, une session studio, un partenariat ? Parlons de votre projet. Contactez Bamako Podcast par WhatsApp, téléphone (+223 90 75 90 90) ou formulaire, sans compte.",
  path: "/contact",
  image: STUDIO_OG_IMAGE,
  imageAlt: "Contacter le Studio Bamako Podcast",
  keywords: ["contact Bamako Podcast", "studio Faladié Sema", "téléphone Bamako Podcast"],
});

export default function ContactPage() {
  return <ContactExperience />;
}
