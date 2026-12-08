import { create } from "zustand";
import { captureEvent } from "@/lib/posthog";

export type Topic = { id?: string; slug?: string; name?: string };
export type PreferenceContent = {
  id?: string;
  slug?: string;
  category?: Topic;
  categories?: (Topic | { category: Topic })[];
  topics?: { topic: Topic }[];
  podcast?: PreferenceContent;
};

export type GuestListenEntry = {
  episodeId: string;
  podcastId?: string;
  podcastName?: string;
  topics: string[];
  listenedAt: string;
};

type Preferences = {
  selectedTopics: string[];
  topicHistory: string[];
  podcastHistory: string[];
  episodeHistory: string[];
  hiddenEpisodes: string[];
  hiddenPodcasts: string[];
  guestListens: GuestListenEntry[];
  dismissed: boolean;
};

const KEY = "bko-visitor-preferences-v1";
const empty: Preferences = {
  selectedTopics: [], topicHistory: [], podcastHistory: [], episodeHistory: [],
  hiddenEpisodes: [], hiddenPodcasts: [], guestListens: [], dismissed: false,
};
const recent = (previous: string[], values: string[]) =>
  Array.from(new Set([...values, ...previous])).slice(0, 200);
export const topicKey = (topic: Topic) => topic.slug || topic.id || topic.name || "";
export function contentTopics(content: PreferenceContent): string[] {
  return [...(content.categories || []), ...(content.podcast?.categories || []),
    ...(content.topics || []).map((entry) => entry.topic),
    ...(content.podcast?.topics || []).map((entry) => entry.topic), content.category]
    .flatMap((entry) => {
      if (!entry) return [];
      const topic = "category" in entry ? entry.category : entry;
      return [topic.slug, topic.id, topic.name].filter((value): value is string => !!value);
    });
}
const contentKeys = (content?: PreferenceContent) =>
  [content?.id, content?.slug].filter((value): value is string => !!value);

interface VisitorPreferencesState extends Preferences {
  hydrated: boolean;
  hydrate: () => void;
  toggleTopic: (topic: Topic) => void;
  dismiss: (dismissed: boolean) => void;
  remember: (content: PreferenceContent, kind: "EPISODE" | "PODCAST") => void;
  hide: (kind: "EPISODE" | "PODCAST", id: string) => void;
}

export const useVisitorPreferencesStore = create<VisitorPreferencesState>((set, get) => {
  const update = (patch: Partial<Preferences>) => {
    get().hydrate();
    set(patch);
    const state = get();
    const saved = Object.fromEntries(Object.keys(empty).map((key) => [key, state[key as keyof Preferences]]));
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* Keep working when storage is unavailable. */ }
  };
  return {
    ...empty,
    hydrated: false,
    hydrate: () => {
      if (get().hydrated || typeof window === "undefined") return;
      let saved: Partial<Preferences> = {};
      try {
        const raw = JSON.parse(localStorage.getItem(KEY) || "{}");
        if (raw && typeof raw === "object") {
          for (const key of Object.keys(empty) as (keyof Preferences)[]) {
            if (key === "dismissed") saved.dismissed = raw.dismissed === true;
            else if (key === "guestListens" && Array.isArray(raw.guestListens)) {
              saved.guestListens = raw.guestListens
                .filter((entry: unknown): entry is GuestListenEntry =>
                  Boolean(entry && typeof entry === "object" && typeof (entry as GuestListenEntry).episodeId === "string")
                )
                .slice(0, 30);
            } else if (Array.isArray(raw[key])) {
              (saved as Record<string, unknown>)[key] = raw[key].filter((v: unknown) => typeof v === "string").slice(0, 200);
            }
          }
        }
      } catch { /* Invalid or blocked storage starts with empty preferences. */ }
      set({ ...saved, hydrated: true });
    },
    toggleTopic: (topic) => {
      get().hydrate();
      const key = topicKey(topic);
      if (!key) return;
      const selected = get().selectedTopics;
      if (!selected.includes(key)) captureEvent("topic_selected", { topic: key });
      update({ selectedTopics: selected.includes(key) ? selected.filter((t) => t !== key) : [...selected, key] });
    },
    dismiss: (dismissed) => update({ dismissed }),
    remember: (content, kind) => {
      get().hydrate();
      const state = get();
      const extractedTopics = contentTopics(content);
      const nextGuestListens =
        kind === "EPISODE" && content.id
          ? [
              {
                episodeId: content.id,
                podcastId: content.podcast?.id,
                podcastName: (content.podcast as { name?: string } | undefined)?.name,
                topics: Array.from(new Set(extractedTopics)).slice(0, 10),
                listenedAt: new Date().toISOString(),
              },
              ...state.guestListens.filter((item) => item.episodeId !== content.id),
            ].slice(0, 30)
          : state.guestListens;
      update({
        topicHistory: recent(state.topicHistory, extractedTopics),
        podcastHistory: recent(state.podcastHistory, contentKeys(kind === "PODCAST" ? content : content.podcast)),
        episodeHistory: kind === "EPISODE" ? recent(state.episodeHistory, contentKeys(content)) : state.episodeHistory,
        guestListens: nextGuestListens,
      });
    },
    hide: (kind, id) => {
      get().hydrate();
      const key = kind === "EPISODE" ? "hiddenEpisodes" : "hiddenPodcasts";
      update({ [key]: recent(get()[key], [id]) });
    },
  };
});

export function isLocallyHidden(content: PreferenceContent, kind: "EPISODE" | "PODCAST", preferences: Preferences) {
  const podcast = kind === "PODCAST" ? content : content.podcast;
  return contentKeys(podcast).some((id) => preferences.hiddenPodcasts.includes(id)) ||
    (kind === "EPISODE" && contentKeys(content).some((id) => preferences.hiddenEpisodes.includes(id)));
}

export function preferenceScore(content: PreferenceContent, preferences: Preferences) {
  const topics = contentTopics(content);
  return topics.filter((t) => preferences.selectedTopics.includes(t)).length * 20 +
    topics.filter((t) => preferences.topicHistory.includes(t)).length * 2 +
    (contentKeys(content.podcast).some((id) => preferences.podcastHistory.includes(id)) ? 5 : 0);
}
