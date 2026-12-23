import { create } from "zustand";
import { useVisitorPreferencesStore } from "./visitorPreferencesStore";

export interface PlayerMediaSource {
  id: string;
  type: "AUDIO" | "VIDEO";
  sourceType: "UPLOAD" | "EXTERNAL" | "RSS_FEED";
  provider?: string | null;
  playbackMode: "NATIVE" | "EMBED" | "EXTERNAL_REDIRECT";
  externalUrl?: string | null;
  embedUrl?: string | null;
  durationSeconds?: number | null;
  isPrimaryAudio?: boolean;
  isPrimaryVideo?: boolean;
}

export interface PlayerEpisode {
  id: string;
  slug: string;
  title: string;
  cover?: string | null;
  durationSeconds: number;
  podcast: {
    id?: string;
    slug: string;
    name: string;
    cover: string;
    categories?: any[];
    topics?: { topic: { id?: string; slug?: string; name?: string } }[];
  };
  topics?: { topic: { id?: string; slug?: string; name?: string } }[];
  categories?: any[];
  mediaSources: PlayerMediaSource[];
}

const AUTOPLAY_STORAGE_KEY = "bko-player-autoplay-v1";

interface PlayerState {
  currentEpisode: PlayerEpisode | null;
  activeSource: PlayerMediaSource | null;
  mode: "AUDIO" | "VIDEO";
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  volume: number;
  isExpanded: boolean;
  ecoDataMode: boolean;
  showRightPanel: boolean;
  /** Enchaînement automatique via /recommendations/up-next à la fin d'un épisode. */
  autoPlayUpNext: boolean;
  /** Position de reprise appliquée au chargement du média (secondes). */
  startAt: number;
  /** Demande de déplacement explicite (barre de progression, chapitres, transcription). */
  seekRequest: { time: number; n: number } | null;

  queue: PlayerEpisode[];
  playEpisode: (episode: PlayerEpisode, mode?: "AUDIO" | "VIDEO", startAt?: number) => void;
  addToQueue: (episode: PlayerEpisode) => void;
  removeFromQueue: (index: number) => void;
  clearQueue: () => void;
  playNext: () => void;
  
  togglePlay: () => void;
  pause: () => void;
  seek: (time: number) => void;
  setProgress: (time: number, duration?: number) => void;
  setMode: (mode: "AUDIO" | "VIDEO") => void;
  setPlaybackRate: (rate: number) => void;
  setVolume: (vol: number) => void;
  toggleExpanded: () => void;
  toggleEcoDataMode: () => void;
  toggleRightPanel: () => void;
  hydratePlayerPrefs: () => void;
  toggleAutoPlayUpNext: () => void;
  setAutoPlayUpNext: (enabled: boolean) => void;
}

const MODE_KEY = "bko.playback.mode";

export function preferredMode(fallback?: "AUDIO" | "VIDEO") {
  try {
    const value = localStorage.getItem(MODE_KEY);
    if (value === "AUDIO" || value === "VIDEO") return value;
  } catch { /* Le stockage peut être désactivé. */ }
  return fallback;
}

export function rememberMode(mode: "AUDIO" | "VIDEO") {
  try { localStorage.setItem(MODE_KEY, mode); } catch { /* Navigation privée. */ }
}

function pickSource(episode: PlayerEpisode, mode: "AUDIO" | "VIDEO"): PlayerMediaSource | null {
  if (mode === "AUDIO") {
    return episode.mediaSources.find((s) => s.isPrimaryAudio) || episode.mediaSources.find((s) => s.type === "AUDIO") || null;
  }
  return episode.mediaSources.find((s) => s.isPrimaryVideo) || episode.mediaSources.find((s) => s.type === "VIDEO") || null;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  // Aucun épisode au départ : le lecteur n'apparaît qu'après un premier choix de l'utilisateur.
  currentEpisode: null,
  activeSource: null,
  mode: "AUDIO",
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  playbackRate: 1.0,
  volume: 0.8,
  isExpanded: false,
  ecoDataMode: false,
  showRightPanel: false,
  autoPlayUpNext: true,
  startAt: 0,
  seekRequest: null,
  queue: [],

  playEpisode: (episode, requestedMode, startAt = 0) => {
    useVisitorPreferencesStore.getState().remember(episode, "EPISODE");
    const hasAudio = episode.mediaSources.some((s) => s.type === "AUDIO");
    const hasVideo = episode.mediaSources.some((s) => s.type === "VIDEO");
    const targetMode = requestedMode || preferredMode() || (hasAudio ? "AUDIO" : hasVideo ? "VIDEO" : "AUDIO");
    let selectedSource = pickSource(episode, targetMode);
    let finalMode = targetMode;

    if (!selectedSource) {
      if (targetMode === "AUDIO" && hasVideo) {
        selectedSource = pickSource(episode, "VIDEO");
        finalMode = "VIDEO";
      } else if (targetMode === "VIDEO" && hasAudio) {
        selectedSource = pickSource(episode, "AUDIO");
        finalMode = "AUDIO";
      }
    }

    set({
      currentEpisode: episode,
      activeSource: selectedSource || null,
      mode: finalMode,
      isPlaying: !!selectedSource,
      currentTime: startAt,
      startAt,
      seekRequest: null,
      duration: episode.durationSeconds || selectedSource?.durationSeconds || 0,
    });
  },

  addToQueue: (episode) => {
    const state = get();
    // If no episode is currently loaded or playing, start playing this episode immediately
    if (!state.currentEpisode) {
      state.playEpisode(episode);
    } else {
      set((s) => ({ queue: [...s.queue, episode] }));
    }
  },
  
  removeFromQueue: (index) => set((state) => ({ 
    queue: state.queue.filter((_, i) => i !== index) 
  })),

  clearQueue: () => set({ queue: [] }),

  playNext: () => {
    const state = get();
    if (state.queue.length > 0) {
      const nextEp = state.queue[0];
      state.removeFromQueue(0);
      state.playEpisode(nextEp);
    } else {
      set({ isPlaying: false, currentTime: 0 });
    }
  },

  togglePlay: () => set((state) => ({ isPlaying: !state.isPlaying })),
  pause: () => set({ isPlaying: false }),

  seek: (time) => set((state) => ({ currentTime: time, seekRequest: { time, n: (state.seekRequest?.n ?? 0) + 1 } })),

  setProgress: (time, duration) => set((state) => ({ currentTime: time, duration: duration && duration > 0 ? duration : state.duration })),

  setMode: (mode) => {
    const { currentEpisode, currentTime, isPlaying } = get();
    if (!currentEpisode) return;
    const selectedSource = pickSource(currentEpisode, mode);
    if (!selectedSource) return;
    rememberMode(mode);
    set((state) => ({
      mode,
      activeSource: selectedSource,
      startAt: currentTime,
      seekRequest: { time: currentTime, n: (state.seekRequest?.n ?? 0) + 1 },
      isPlaying,
    }));
  },

  setPlaybackRate: (rate) => set({ playbackRate: rate }),
  setVolume: (vol) => set({ volume: vol }),
  toggleExpanded: () => set((state) => ({ isExpanded: !state.isExpanded })),
  toggleEcoDataMode: () => set((state) => ({ ecoDataMode: !state.ecoDataMode })),
  toggleRightPanel: () => set((state) => ({ showRightPanel: !state.showRightPanel })),
  hydratePlayerPrefs: () => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(AUTOPLAY_STORAGE_KEY);
      if (raw === "false") set({ autoPlayUpNext: false });
      else if (raw === "true") set({ autoPlayUpNext: true });
    } catch {
      /* Ignore storage errors. */
    }
  },
  toggleAutoPlayUpNext: () => {
    const next = !get().autoPlayUpNext;
    set({ autoPlayUpNext: next });
    try {
      localStorage.setItem(AUTOPLAY_STORAGE_KEY, String(next));
    } catch {
      /* Ignore storage errors. */
    }
  },
  setAutoPlayUpNext: (enabled: boolean) => {
    set({ autoPlayUpNext: enabled });
    try {
      localStorage.setItem(AUTOPLAY_STORAGE_KEY, String(enabled));
    } catch {
      /* Ignore storage errors. */
    }
  },
}));
