import test from "node:test";
import assert from "node:assert/strict";
import {
  buildYoutubeClipEmbedUrl,
  parseYoutubePlayerMessage,
  cleanClipTitle,
  clearLocalSeenClips,
  CLIPS_ONBOARDING_STORAGE_KEY,
  extractYoutubeVideoId,
  formatClipDuration,
  formatClipFeedCounter,
  formatCompactCount,
  formatHomeClipsBadge,
  formatRelativeCommentTime,
  getClipDestinationHref,
  getLocalSeenClipIds,
  hasSeenClipsOnboarding,
  insertClipComment,
  interleaveClipsByPodcast,
  markClipsOnboardingSeen,
  markLocalClipSeen,
  MAX_EXCLUDE_CLIP_IDS,
  MAX_LOCAL_SEEN_CLIPS,
  normalizeClipCommentsResponse,
  normalizeClipsListResponse,
  QUICK_COMMENT_EMOJIS,
  removeClipComment,
  resolveClipThumbnail,
  SEEN_CLIPS_STORAGE_KEY,
  selectExcludeClipIds,
  updateClipCommentLike,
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
    "https://www.youtube.com/embed/abcDEF12345?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1&controls=0&fs=0&iv_load_policy=3&disablekb=1&enablejsapi=1"
  );
  assert.equal(
    buildYoutubeClipEmbedUrl("abcDEF12345", false),
    "https://www.youtube.com/embed/abcDEF12345?autoplay=1&mute=0&playsinline=1&rel=0&modestbranding=1&controls=0&fs=0&iv_load_policy=3&disablekb=1&enablejsapi=1"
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
  assert.equal(wrapped.totalAvailable, 12);
  assert.equal(wrapped.unseenTotal, 12);

  const extended = normalizeClipsListResponse({
    items: [{ id: "c1" }],
    nextCursor: "cur_3",
    total: 42,
    totalAvailable: 134,
    unseenTotal: 42,
  });
  assert.equal(extended.total, 42);
  assert.equal(extended.totalAvailable, 134);
  assert.equal(extended.unseenTotal, 42);

  const empty = normalizeClipsListResponse(null);
  assert.deepEqual(empty, {
    items: [],
    nextCursor: null,
    total: 0,
    totalAvailable: 0,
    unseenTotal: 0,
  });
});

test("helpers localStorage des clips vus (plafond 500, déduplication, vidage)", () => {
  const map = new Map();
  const mockStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };

  assert.deepEqual(getLocalSeenClipIds(mockStorage), []);

  markLocalClipSeen("c1", mockStorage);
  markLocalClipSeen("c2", mockStorage);
  markLocalClipSeen("c1", mockStorage);
  assert.deepEqual(getLocalSeenClipIds(mockStorage), ["c2", "c1"]);
  assert.equal(map.has(SEEN_CLIPS_STORAGE_KEY), true);

  // Vérifie le plafonnement à 500 IDs
  const seed = Array.from({ length: 520 }, (_, i) => `clip-${i}`);
  mockStorage.setItem(SEEN_CLIPS_STORAGE_KEY, JSON.stringify(seed));
  const afterMark = markLocalClipSeen("clip-new", mockStorage);
  assert.equal(afterMark.length, MAX_LOCAL_SEEN_CLIPS);
  assert.equal(afterMark[afterMark.length - 1], "clip-new");
  assert.equal(afterMark[0], "clip-21");

  // Vérifie le plafonnement excludeIds à 150 + conservation du startId
  const excluded = selectExcludeClipIds(afterMark, { keepId: "clip-new" });
  assert.equal(excluded.length, MAX_EXCLUDE_CLIP_IDS);
  assert.equal(excluded.includes("clip-new"), false);

  clearLocalSeenClips(mockStorage);
  assert.deepEqual(getLocalSeenClipIds(mockStorage), []);
});

test("formatClipFeedCounter et formatHomeClipsBadge calculent les vrais compteurs", () => {
  assert.equal(formatClipFeedCounter(0, 134, 15), "1 / 134");
  assert.equal(formatClipFeedCounter(14, 134, 15), "15 / 134");
  assert.equal(formatClipFeedCounter(0, 10, 15), "1 / 15");
  assert.equal(formatClipFeedCounter(0, 0, 0), "");

  assert.equal(
    formatHomeClipsBadge({ total: 134, totalAvailable: 134, unseenTotal: 134 }),
    "134 clips"
  );
  assert.equal(
    formatHomeClipsBadge({ total: 12, totalAvailable: 134, unseenTotal: 12 }),
    "12 nouveaux"
  );
  assert.equal(
    formatHomeClipsBadge({ total: 1, totalAvailable: 134, unseenTotal: 1 }),
    "1 nouveau"
  );
  assert.equal(
    formatHomeClipsBadge({ total: 134, totalAvailable: 134, unseenTotal: 0 }),
    "134 clips"
  );
  assert.equal(formatHomeClipsBadge({ total: 0, totalAvailable: 0, unseenTotal: 0 }), null);
});

test("helpers tuto 1ère visite /clips (localStorage)", () => {
  const map = new Map();
  const mockStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };

  assert.equal(hasSeenClipsOnboarding(mockStorage), false);
  markClipsOnboardingSeen(mockStorage);
  assert.equal(hasSeenClipsOnboarding(mockStorage), true);
  assert.equal(map.get(CLIPS_ONBOARDING_STORAGE_KEY), "1");
});

test("formatRelativeCommentTime formate les dates relatives en français", () => {
  const now = Date.parse("2026-12-23T12:00:00.000Z");
  assert.equal(formatRelativeCommentTime("2026-12-23T11:59:40.000Z", now), "À l'instant");
  assert.equal(formatRelativeCommentTime("2026-12-23T11:55:00.000Z", now), "il y a 5 min");
  assert.equal(formatRelativeCommentTime("2026-12-23T10:00:00.000Z", now), "il y a 2 h");
  assert.equal(formatRelativeCommentTime("2026-12-20T12:00:00.000Z", now), "il y a 3 j");
  assert.equal(formatRelativeCommentTime("2026-12-09T12:00:00.000Z", now), "il y a 2 sem");
  assert.equal(formatRelativeCommentTime("2026-09-20T12:00:00.000Z", now), "il y a 3 mois");
  assert.equal(formatRelativeCommentTime("2024-12-20T12:00:00.000Z", now), "il y a 2 ans");
  assert.equal(formatRelativeCommentTime("", now), "");
  assert.equal(QUICK_COMMENT_EMOJIS.length, 5);
});

test("normalizeClipCommentsResponse et mutations immuables (ajout, réponse, like, suppression)", () => {
  const normalized = normalizeClipCommentsResponse({
    success: true,
    data: {
      items: [
        {
          id: "cm-1",
          clipId: "clip-1",
          parentId: null,
          content: "Super extrait !",
          likesCount: 3,
          liked: false,
          repliesCount: 1,
          canDelete: true,
          createdAt: "2026-12-23T11:50:00.000Z",
          author: { id: "u1", name: "Aminata", avatar: null },
          replies: [
            {
              id: "cm-2",
              clipId: "clip-1",
              parentId: "cm-1",
              content: "Tellement vrai 🔥",
              likesCount: 1,
              liked: true,
              repliesCount: 0,
              replies: [],
              canDelete: false,
              createdAt: "2026-12-23T11:52:00.000Z",
              author: { id: "u2", name: "Moussa", avatar: "https://cdn.example/m.jpg" },
            },
          ],
        },
      ],
      nextCursor: "cur_next",
      total: 2,
    },
  });

  assert.equal(normalized.items.length, 1);
  assert.equal(normalized.nextCursor, "cur_next");
  assert.equal(normalized.total, 2);
  assert.equal(normalized.items[0].replies.length, 1);

  // Ajout d'un commentaire racine
  const afterRoot = insertClipComment(normalized.items, {
    id: "cm-3",
    clipId: "clip-1",
    parentId: null,
    content: "Nouveau commentaire",
    likesCount: 0,
    liked: false,
    repliesCount: 0,
    replies: [],
    canDelete: true,
    createdAt: "2026-12-23T11:58:00.000Z",
    author: { id: "u3", name: "Salika", avatar: null },
  });
  assert.equal(afterRoot.length, 2);
  assert.equal(afterRoot[0].id, "cm-3");

  // Ajout d'une réponse
  const afterReply = insertClipComment(afterRoot, {
    id: "cm-4",
    clipId: "clip-1",
    parentId: "cm-1",
    content: "Merci !",
    likesCount: 0,
    liked: false,
    repliesCount: 0,
    replies: [],
    canDelete: true,
    createdAt: "2026-12-23T11:59:00.000Z",
    author: { id: "u3", name: "Salika", avatar: null },
  });
  const parent = afterReply.find((c) => c.id === "cm-1");
  assert.equal(parent?.replies.length, 2);
  assert.equal(parent?.repliesCount, 2);

  // Toggle like sur une réponse
  const afterLike = updateClipCommentLike(afterReply, "cm-4", true, 1);
  const likedReply = afterLike.find((c) => c.id === "cm-1")?.replies.find((r) => r.id === "cm-4");
  assert.equal(likedReply?.liked, true);
  assert.equal(likedReply?.likesCount, 1);

  // Suppression d'une réponse puis d'un commentaire racine
  const afterDeleteReply = removeClipComment(afterLike, "cm-4");
  assert.equal(afterDeleteReply.find((c) => c.id === "cm-1")?.replies.length, 1);
  assert.equal(afterDeleteReply.find((c) => c.id === "cm-1")?.repliesCount, 1);

  const afterDeleteRoot = removeClipComment(afterDeleteReply, "cm-3");
  assert.equal(afterDeleteRoot.length, 1);
  assert.equal(afterDeleteRoot[0].id, "cm-1");
});

test("cleanClipTitle retire les tags #shorts / #short en fin de titre", () => {
  assert.equal(
    cleanClipTitle("Sankara et Compaoré : amis ou rivaux dès 1983 ? #shorts"),
    "Sankara et Compaoré : amis ou rivaux dès 1983 ?"
  );
  assert.equal(cleanClipTitle("Extrait exclusif - #Shorts #short"), "Extrait exclusif");
  assert.equal(cleanClipTitle("Titre normal sans tag"), "Titre normal sans tag");
  assert.equal(cleanClipTitle("  #shorts  "), "#shorts");
  assert.equal(cleanClipTitle(""), "");
  assert.equal(cleanClipTitle(null), "");
});

test("interleaveClipsByPodcast alterne les émissions en round-robin sans perte", () => {
  const input = [
    { id: "a1", podcast: { id: "pod-a" } },
    { id: "a2", podcast: { id: "pod-a" } },
    { id: "a3", podcast: { id: "pod-a" } },
    { id: "b1", podcast: { id: "pod-b" } },
    { id: "b2", podcast: { id: "pod-b" } },
    { id: "c1", podcast: { id: "pod-c" } },
  ];

  const result = interleaveClipsByPodcast(input);
  assert.deepEqual(
    result.map((c) => c.id),
    ["a1", "b1", "c1", "a2", "b2", "a3"]
  );

  // Vérifie qu'aucun couple consécutif ne partage la même émission tant que d'autres existent
  for (let i = 1; i < result.length; i++) {
    assert.notEqual(result[i].podcast?.id, result[i - 1].podcast?.id);
  }

  // Respect de previousPodcastId à la frontière de pagination
  const nextPage = interleaveClipsByPodcast(
    [
      { id: "a4", podcast: { id: "pod-a" } },
      { id: "b3", podcast: { id: "pod-b" } },
    ],
    { previousPodcastId: "pod-a" }
  );
  assert.deepEqual(
    nextPage.map((c) => c.id),
    ["b3", "a4"]
  );

  // Respect de pinnedFirstId (?start=<id>)
  const withPinned = interleaveClipsByPodcast(input, { pinnedFirstId: "b2" });
  assert.equal(withPinned[0].id, "b2");
  assert.equal(withPinned.length, input.length);
  assert.notEqual(withPinned[1].podcast?.id, "pod-b");

  // Cas d'une seule émission : ordre conservé sans crash
  const singleShow = [
    { id: "x1", podcast: { id: "pod-x" } },
    { id: "x2", podcast: { id: "pod-x" } },
  ];
  assert.deepEqual(
    interleaveClipsByPodcast(singleShow).map((c) => c.id),
    ["x1", "x2"]
  );
});

test("parseYoutubePlayerMessage lit les états du lecteur", () => {
  assert.deepEqual(parseYoutubePlayerMessage('{"event":"onStateChange","info":1}'), { state: 1 });
  assert.deepEqual(
    parseYoutubePlayerMessage({ event: "infoDelivery", info: { playerState: 0, currentTime: 12.5, duration: 13 } }),
    { state: 0, currentTime: 12.5, duration: 13 }
  );
  assert.equal(parseYoutubePlayerMessage("pas du json"), null);
  assert.equal(parseYoutubePlayerMessage('{"event":"onReady"}'), null);
});
