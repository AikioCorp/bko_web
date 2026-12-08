import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/studio-booking"],
        disallow: [
          "/admin",
          "/admin/",
          "/studio$",
          "/studio/",
          "/api",
          "/api/",
          "/profile",
          "/settings",
          "/library",
          "/notifications",
          "/onboarding",
          "/login",
          "/register",
          "/forgot-password",
          "/reset-password",
          "/verify-otp",
          "/suspended",
          "/invitations",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
