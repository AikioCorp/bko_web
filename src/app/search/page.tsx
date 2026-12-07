import { redirect } from "next/navigation";
import { buildExploreSearchUrl } from "@/lib/search-utils";

export default function SearchPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined };
}) {
  const rawQ = Array.isArray(searchParams.q) ? searchParams.q[0] : searchParams.q || "";
  const rawLang = Array.isArray(searchParams.lang) ? searchParams.lang[0] : searchParams.lang;
  const rawView = Array.isArray(searchParams.view) ? searchParams.view[0] : searchParams.view;

  redirect(
    buildExploreSearchUrl({
      query: rawQ,
      lang: rawLang,
      view: rawView === "podcasts" ? "podcasts" : undefined,
    })
  );
}
