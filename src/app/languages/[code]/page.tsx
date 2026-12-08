"use client";

import React from "react";
import { useParams } from "next/navigation";
import { ExploreTaxonomyHub } from "@/components/explore/ExploreTaxonomyHub";

export default function LanguageDetailPage() {
  const params = useParams();
  const code = decodeURIComponent(String(params?.code || ""));

  return <ExploreTaxonomyHub mode="language" identifier={code} />;
}
