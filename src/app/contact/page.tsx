import type { Metadata } from "next";
import { ContactExperience } from "./ContactExperience";

export const metadata: Metadata = {
  title: "Contact | Bamako Podcast",
  description: "Un podcast, une session studio, un partenariat ? Parlons de votre projet. Contactez Bamako Podcast par WhatsApp, téléphone ou formulaire, sans compte.",
};

export default function ContactPage() {
  return <ContactExperience />;
}
