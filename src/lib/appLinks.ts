export const APPLE_APP_ID = "6836292011";
export const APP_BUNDLE_ID = "studio.bamakopodcast.app";

export const DEFAULT_APP_STORE_URL =
  "https://apps.apple.com/app/bamako-podcast/id6836292011";
export const DEFAULT_PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=studio.bamakopodcast.app";

export function sanitizeStoreUrl(raw?: string): string {
  const value = (raw || "").trim();
  if (!value) return "";
  try {
    const parsed = new URL(value);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}

export function getAppStoreUrl(): string {
  return (
    sanitizeStoreUrl(process.env.NEXT_PUBLIC_APP_STORE_URL) ||
    DEFAULT_APP_STORE_URL
  );
}

export function getPlayStoreUrl(): string {
  return (
    sanitizeStoreUrl(process.env.NEXT_PUBLIC_PLAY_STORE_URL) ||
    DEFAULT_PLAY_STORE_URL
  );
}
