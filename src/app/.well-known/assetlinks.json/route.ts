import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const ANDROID_PACKAGE_NAME = "studio.bamakopodcast.app";

const DEFAULT_ANDROID_SHA256_FINGERPRINTS = [
  "A6:A5:C1:C0:C6:6F:1B:C1:2D:41:64:01:DB:E5:16:E1:6F:73:42:A7:ED:EA:D9:E9:8D:56:FD:03:BA:2A:5D:5D",
  "C5:A9:6B:71:7F:AB:AE:95:2D:5F:29:68:47:D4:1A:9E:D6:9D:BC:82:3A:EB:AB:6F:A0:20:C8:4D:47:5D:26:9F",
  "8D:33:A2:A2:AD:29:2D:18:F1:6F:A7:95:FE:A1:50:FA:A7:3A:C7:86:0B:BB:D9:A3:07:5E:FF:A9:18:E7:49:77",
];

function parseFingerprints(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[\s,;]+/)
    .map((entry) => entry.trim().toUpperCase())
    .filter(Boolean);
}

export async function GET() {
  const envFingerprints = parseFingerprints(
    process.env.ANDROID_SHA256_CERT_FINGERPRINTS
  );
  const fingerprints =
    envFingerprints.length > 0
      ? envFingerprints
      : DEFAULT_ANDROID_SHA256_FINGERPRINTS;

  const payload = [
    {
      relation: [
        "delegate_permission/common.handle_all_urls",
        "delegate_permission/common.get_login_creds",
      ],
      target: {
        namespace: "android_app",
        package_name: ANDROID_PACKAGE_NAME,
        sha256_cert_fingerprints: fingerprints,
      },
    },
  ];

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
