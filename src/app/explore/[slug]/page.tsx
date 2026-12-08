"use client";

import React from "react";
import { useParams } from "next/navigation";
import { ExploreTaxonomyHub } from "@/components/explore/ExploreTaxonomyHub";

export default function ExploreCategoryPage() {
  const params = useParams();
  const slug = decodeURIComponent(String(params?.slug || ""));

  return <ExploreTaxonomyHub mode="category" identifier={slug} />;
}
