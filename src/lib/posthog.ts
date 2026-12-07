import posthog from "posthog-js";

let initialized = false;

/** Analytics stays disabled when no project key is configured (including SSR). */
export function getPostHog() {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (typeof window === "undefined" || !key) return null;
  if (!initialized) {
    posthog.init(key, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
      capture_pageview: false,
      capture_pageleave: true,
      autocapture: false,
      person_profiles: "identified_only",
      disable_session_recording: false,
      session_recording: { maskAllInputs: true },
      loaded: (client) => client.startSessionRecording(),
    });
    initialized = true;
  }
  return posthog;
}

type AnalyticsEvents = {
  episode_played: { episodeId: string; podcastId: string | null; title: string };
  topic_selected: { topic: string };
  podcast_followed: { podcastId: string };
  studio_booking_submitted: undefined;
};

export function captureEvent<E extends keyof AnalyticsEvents>(
  event: E,
  ...args: AnalyticsEvents[E] extends undefined ? [] : [properties: AnalyticsEvents[E]]
) {
  // Analytics must never interrupt playback or a successful user action.
  try {
    getPostHog()?.capture(event, args[0]);
  } catch {
    // Ignore analytics failures (blocked scripts, storage, network, etc.).
  }
}
