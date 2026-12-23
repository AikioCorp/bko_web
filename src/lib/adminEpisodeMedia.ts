import { adminApi } from "@/lib/api";

/**
 * Envoi des médias d'un épisode depuis l'administration.
 *
 * Le studio créateur passe par /creator/uploads, qui exige d'être membre du podcast.
 * L'administration a ses propres routes (/admin/episodes/:id/audio/uploads), qui acceptent
 * l'audio et la vidéo mais demandent un épisode déjà créé.
 */

export type MediaKind = "AUDIO" | "VIDEO";

const MAX_BYTES: Record<MediaKind, number> = {
  AUDIO: 250 * 1024 * 1024,
  VIDEO: 2000 * 1024 * 1024,
};

// Types acceptés par l'API pour chaque extension proposée à l'écran.
const MIME_BY_EXT: Record<MediaKind, Record<string, string>> = {
  AUDIO: { mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav" },
  VIDEO: { mp4: "video/mp4", mov: "video/quicktime" },
};

export const ACCEPT_BY_KIND: Record<MediaKind, string> = {
  AUDIO: ".mp3,.m4a,.wav",
  VIDEO: ".mp4,.mov",
};

/**
 * Type MIME à déclarer à l'API, ou null si le format n'est pas accepté.
 * L'extension fait foi : selon le système, le navigateur annonce « audio/mp3 », « audio/m4a » ou rien.
 */
export function resolveMimeType(kind: MediaKind, filename: string): string | null {
  const ext = filename.split(".").pop()?.toLowerCase() || "";
  return MIME_BY_EXT[kind][ext] ?? null;
}

/** Message d'erreur si le fichier ne peut pas être envoyé, sinon null. */
export function validateMediaFile(kind: MediaKind, file: { name: string; size: number }): string | null {
  if (!resolveMimeType(kind, file.name)) {
    return `Format non pris en charge. Utilisez ${kind === "AUDIO" ? "MP3, M4A ou WAV" : "MP4 ou MOV"}.`;
  }
  if (file.size <= 0) return "Le fichier sélectionné est vide.";
  if (file.size > MAX_BYTES[kind]) {
    return `Le fichier dépasse la limite autorisée de ${kind === "AUDIO" ? "250 Mo" : "2 Go"}.`;
  }
  return null;
}

/**
 * Lit la durée réelle d'un média (en secondes) avec le lecteur du navigateur.
 * Rejette si le navigateur ne sait pas lire le média ; renvoie null si la durée n'est pas connue.
 */
export function readMediaDuration(kind: MediaKind, url: string, timeoutMs = 15000): Promise<number | null> {
  return new Promise((resolve, reject) => {
    const el = document.createElement(kind === "AUDIO" ? "audio" : "video");
    const finish = (action: () => void) => {
      clearTimeout(timer);
      el.onloadedmetadata = null;
      el.onerror = null;
      el.removeAttribute("src");
      el.load();
      action();
    };
    const timer = setTimeout(() => finish(() => reject(new Error("Le média met trop de temps à répondre."))), timeoutMs);
    el.preload = "metadata";
    el.onloadedmetadata = () => {
      const seconds = Number.isFinite(el.duration) && el.duration > 0 ? Math.round(el.duration) : null;
      finish(() => resolve(seconds));
    };
    el.onerror = () => finish(() => reject(new Error("Le navigateur ne parvient pas à lire ce média.")));
    el.src = url;
  });
}

function putWithProgress(url: string, file: File, mimeType: string, onProgress: (percent: number) => void, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(new Error("Envoi annulé."));
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    xhr.open("PUT", url, true);
    xhr.setRequestHeader("Content-Type", mimeType);
    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable) onProgress(Math.round((evt.loaded / evt.total) * 100));
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new Error(`Le stockage a refusé le fichier (HTTP ${xhr.status}).`));
    xhr.onerror = () => reject(new Error("Erreur réseau pendant l'envoi du fichier."));
    xhr.onabort = () => reject(new Error("Envoi annulé."));
    xhr.onloadend = () => signal?.removeEventListener("abort", abort);
    signal?.addEventListener("abort", abort);
    xhr.send(file);
  });
}

/** Envoie le fichier vers le stockage puis confirme l'envoi. Renvoie l'identifiant de l'envoi. */
export async function uploadEpisodeFile(
  episodeId: string,
  kind: MediaKind,
  file: File,
  onProgress: (percent: number) => void,
  signal?: AbortSignal
): Promise<string> {
  const invalid = validateMediaFile(kind, file);
  if (invalid) throw new Error(invalid);
  const mimeType = resolveMimeType(kind, file.name)!;

  const session = await adminApi(`/admin/episodes/${episodeId}/audio/uploads`, {
    method: "POST",
    body: JSON.stringify({ filename: file.name, mimeType, sizeBytes: file.size, mediaType: kind }),
  });
  const { uploadId, uploadUrl } = session.data;
  await putWithProgress(uploadUrl, file, mimeType, onProgress, signal);
  await adminApi(`/admin/episodes/${episodeId}/audio/uploads/${uploadId}/complete`, { method: "POST" });
  return uploadId;
}

/**
 * Attend que le serveur ait analysé le fichier et l'ait rattaché à l'épisode.
 * Renvoie false si le traitement est toujours en cours à la fin du délai ; rejette s'il a échoué.
 */
export async function waitForEpisodeMedia(
  episodeId: string,
  uploadId: string,
  { attempts = 60, intervalMs = 2000 }: { attempts?: number; intervalMs?: number } = {}
): Promise<boolean> {
  for (let i = 0; i < attempts; i++) {
    if (i > 0) await new Promise((r) => setTimeout(r, intervalMs));
    // Une coupure passagère ne remet pas en cause le fichier déjà reçu : on réessaie.
    const asset = await adminApi(`/creator/uploads/${uploadId}`).then((r) => r.data?.mediaAsset, () => null);
    if (asset?.status === "FAILED") {
      throw new MediaProcessingError("Le serveur n'a pas pu lire ce fichier (illisible ou corrompu). Choisissez-en un autre.");
    }
    if (asset?.status === "READY") {
      // Le fichier est marqué prêt juste avant d'être rattaché à l'épisode.
      const episode = await adminApi(`/admin/episodes/${episodeId}`).then((r) => r.data, () => null);
      if (episode?.mediaSources?.some((s: any) => s.mediaAssetId === asset.id)) return true;
    }
  }
  return false;
}

/** Le fichier a bien été reçu mais il est inutilisable : le renvoyer tel quel ne sert à rien. */
export class MediaProcessingError extends Error {}
