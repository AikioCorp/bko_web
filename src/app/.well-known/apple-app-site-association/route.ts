import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const IOS_BUNDLE_ID = "studio.bamakopodcast.app";
const DEFAULT_APPLE_TEAM_ID = "3AJS49XV6J";

const UNIVERSAL_LINK_PATHS = [
  "/podcasts/*",
  "/episodes/*",
  "/explore/*",
  "/categories/*",
  "/clips",
  "/app",
];

export async function GET() {
  const teamId = process.env.APPLE_TEAM_ID?.trim() || DEFAULT_APPLE_TEAM_ID;
  const appId = `${teamId}.${IOS_BUNDLE_ID}`;

  const payload = {
    applinks: {
      apps: [],
      details: [
        {
          appIDs: [appId],
          components: UNIVERSAL_LINK_PATHS.map((path) => ({ "/": path })),
          paths: UNIVERSAL_LINK_PATHS,
        },
      ],
    },
    webcredentials: {
      apps: [appId],
    },
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
