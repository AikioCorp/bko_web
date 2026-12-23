import { redirect } from "next/navigation";
import { buildExploreSearchUrl } from "@/lib/search-utils";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { q, lang, view } = await searchParams;
  const rawQ = Array.isArray(q) ? q[0] : q || "";
  const rawLang = Array.isArray(lang) ? lang[0] : lang;
  const rawView = Array.isArray(view) ? view[0] : view;

  redirect(
    buildExploreSearchUrl({
      query: rawQ,
      lang: rawLang,
      view: rawView === "podcasts" ? "podcasts" : undefined,
    })
  );
}
