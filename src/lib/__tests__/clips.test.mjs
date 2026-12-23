import test from "node:test";
import assert from "node:assert/strict";
import {
  buildYoutubeClipEmbedUrl,
  extractYoutubeVideoId,
  formatClipDuration,
  formatCompactCount,
  getClipDestinationHref,
  normalizeClipsListResponse,
  resolveClipThumbnail,
} from "../clips-helpers.ts";

test("extractYoutubeVideoId gère shorts, watch, youtu.be et ID brut", () => {
  assert.equal(extractYoutubeVideoId("https://www.youtube.com/shorts/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(extractYoutubeVideoId("https://youtube.com/shorts/dQw4w9WgXcQ?feature=share"), "dQw4w9WgXcQ");
  assert.equal(extractYoutubeVideoId("https://youtu.be/dQw4w9WgXcQ?t=10"), "dQw4w9WgXcQ");
  assert.equal(extractYoutubeVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(extractYoutubeVideoId("dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(extractYoutubeVideoId("https://example.com/not-youtube"), null);
  assert.equal(extractYoutubeVideoId(""), null);
});

test("buildYoutubeClipEmbedUrl construit une URL d'intégration valide", () => {
  assert.equal(
    buildYoutubeClipEmbedUrl("abcDEF12345", true),
    "https://www.youtube.com/embed/abcDEF12345?autoplay=1&mute=1&playsinline=1&loop=1&playlist=abcDEF12345&rel=0&modestbranding=1"
  );
  assert.equal(
    buildYoutubeClipEmbedUrl("abcDEF12345", false),
    "https://www.youtube.com/embed/abcDEF12345?autoplay=1&mute=0&playsinline=1&loop=1&playlist=abcDEF12345&rel=0&modestbranding=1"
  );
});

test("resolveClipThumbnail suit la priorité miniature -> YouTube -> épisode -> émission", () => {
  assert.equal(
    resolveClipThumbnail({ thumbnailUrl: "https://cdn.example/thumb.jpg", youtubeVideoId: "abcDEF12345" }),
    "https://cdn.example/thumb.jpg"
  );
  assert.equal(
    resolveClipThumbnail({ sourceType: "YOUTUBE_SHORT", youtubeVideoId: "abcDEF12345" }),
    "https://i.ytimg.com/vi/abcDEF12345/hqdefault.jpg"
  );
  assert.equal(
    resolveClipThumbnail({
      sourceType: "UPLOADED_VIDEO",
      episode: { id: "e1", slug: "ep-1", title: "Ep 1", cover: "https://cdn.example/ep.jpg" },
      podcast: { id: "p1", slug: "pod-1", name: "Pod 1", cover: "https://cdn.example/pod.jpg" },
    }),
    "https://cdn.example/ep.jpg"
  );
  assert.equal(
    resolveClipThumbnail({
      sourceType: "UPLOADED_VIDEO",
      podcast: { id: "p1", slug: "pod-1", name: "Pod 1", cover: "https://cdn.example/pod.jpg" },
    }),
    "https://cdn.example/pod.jpg"
  );
});

test("formatClipDuration et formatCompactCount formatent proprement", () => {
  assert.equal(formatClipDuration(45), "0:45");
  assert.equal(formatClipDuration(95), "1:35");
  assert.equal(formatClipDuration(0), "");
  assert.equal(formatClipDuration(null), "");

  assert.equal(formatCompactCount(0), "0");
  assert.equal(formatCompactCount(840), "840");
  assert.equal(formatCompactCount(1250), "1,3 k");
  assert.equal(formatCompactCount(14500), "15 k");
  assert.equal(formatCompactCount(2_300_000), "2,3 M");
});

test("getClipDestinationHref et normalizeClipsListResponse gèrent tous les cas", () => {
  assert.equal(
    getClipDestinationHref({
      podcast: { id: "p1", slug: "mon-show", name: "Mon Show" },
      episode: { id: "e1", slug: "ep-1", title: "Ep 1" },
    }),
    "/podcasts/mon-show/episodes/ep-1"
  );
  assert.equal(
    getClipDestinationHref({
      podcast: { id: "p1", slug: "mon-show", name: "Mon Show" },
      episode: null,
    }),
    "/podcasts/mon-show"
  );
  assert.equal(getClipDestinationHref({ podcast: null, episode: null }), null);

  const wrapped = normalizeClipsListResponse({
    success: true,
    data: { items: [{ id: "c1" }], nextCursor: "cur_2", total: 12 },
  });
  assert.equal(wrapped.items.length, 1);
  assert.equal(wrapped.nextCursor, "cur_2");
  assert.equal(wrapped.total, 12);

  const empty = normalizeClipsListResponse(null);
  assert.deepEqual(empty, { items: [], nextCursor: null, total: 0 });
});
