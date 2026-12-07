"use client";

import React from "react";
import { UnifiedProfileView } from "@/components/profile/UnifiedProfileView";

export default function StudioProfilePage() {
  return (
    <div className="w-full pb-12">
      <UnifiedProfileView portalContext="studio" />
    </div>
  );
}
