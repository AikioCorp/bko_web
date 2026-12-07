import type { Metadata } from "next";
import { buildPageMetadata, SITE_DEFAULT_DESCRIPTION, SITE_DEFAULT_TITLE } from "@/lib/seo";
import HomeClient from "./HomeClient";

export const metadata: Metadata = buildPageMetadata({
  title: SITE_DEFAULT_TITLE,
  description: SITE_DEFAULT_DESCRIPTION,
  path: "/",
});

export default function HomePage() {
  return <HomeClient />;
}
