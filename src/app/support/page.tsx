import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import { SupportWorkspace } from "@/components/SupportWorkspace";

export const metadata: Metadata = buildPageMetadata({
  title: "Centre d'aide & Support",
  description:
    "Besoin d'aide sur Bamako Podcast ? Contactez notre support, suivez vos demandes et retrouvez nos réponses pour auditeurs et créateurs.",
  path: "/support",
});

export default function SupportPage() {
  return <SupportWorkspace />;
}
