"use client";

import React, { useState, useRef } from "react";
import useSWR from "swr";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  UploadCloud,
  Save,
  Radio,
  Loader2,
  Music,
  CheckCircle,
  FileAudio,
  AlertCircle,
  Sparkles,
  CheckCircle2,
  Video,
} from "lucide-react";

import { fetchApi } from "@/lib/api";
import { Field, inputCls } from "@/components/studio/bits";
import { LanguageMultiSelect } from "@/components/ui/LanguageMultiSelect";
import { buildLanguagePayload, extractLanguageCodes } from "@/lib/languages";

const fetcher = (url: string) =>
  fetchApi(url).then((res) => {
    if (!res.success) throw new Error(res.message);
    return res.data;
  });

export default function NewEpisodePage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatusText, setUploadStatusText] = useState("");
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [createdEpisodeId, setCreatedEpisodeId] = useState<string | null>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);

  const [podcastId, setPodcastId] = useState<string>("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [seasonNumber, setSeasonNumber] = useState<string>("");
  const [episodeNumber, setEpisodeNumber] = useState<string>("");
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(["fr"]);
  const [mediaType, setMediaType] = useState<"AUDIO" | "VIDEO">("AUDIO");
  const [file, setFile] = useState<File | null>(null);

  const { data: podcastsData, isLoading: isLoadingPodcasts } = useSWR(
    "/creator/podcasts",
    fetcher
  );
  const podcasts = Array.isArray(podcastsData)
    ? podcastsData
    : podcastsData?.items || [];

  React.useEffect(() => {
    if (podcasts.length === 1 && !podcastId) {
      setPodcastId(podcasts[0].id);
    }
  }, [podcasts, podcastId]);

  React.useEffect(() => {
    if (!podcastId) return;
    const found = podcasts.find((p: any) => p.id === podcastId);
    if (found) {
      setSelectedLanguages(extractLanguageCodes(found, "fr"));
    }
  }, [podcastId, podcasts]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg("");
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      const isVideo =
        selected.type.startsWith("video/") ||
        /\.(mp4|mov|webm)$/i.test(selected.name);
      const detectedType = isVideo ? "VIDEO" : "AUDIO";
      const maxSize =
        detectedType === "VIDEO" ? 2048 * 1024 * 1024 : 250 * 1024 * 1024;
      if (selected.size <= 0) {
        setErrorMsg("Le fichier sélectionné est vide (0 octet).");
        return;
      }
      if (selected.size > maxSize) {
        setErrorMsg(
          detectedType === "VIDEO"
            ? "Le fichier vidéo dépasse la taille maximale autorisée de 2 Go."
            : "Le fichier audio dépasse la taille maximale autorisée de 250 Mo."
        );
        return;
      }
      setMediaType(detectedType);
      setFile(selected);
    }
  };

  const handleCancelUpload = () => {
    if (xhrRef.current) {
      xhrRef.current.abort();
      xhrRef.current = null;
    }
    setIsSubmitting(false);
    setUploadProgress(0);
    setUploadStatusText("");
    setErrorMsg(
      "Téléversement annulé. Le brouillon est conservé, vous pouvez réessayer."
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg("");

    if (!podcastId || !title.trim() || !description.trim() || !file) {
      setErrorMsg(
        "Veuillez sélectionner une émission, renseigner un titre, une description et choisir un fichier média."
      );
      return;
    }

    const maxSize =
      mediaType === "VIDEO" ? 2048 * 1024 * 1024 : 250 * 1024 * 1024;
    if (file.size > maxSize) {
      setErrorMsg(
        mediaType === "VIDEO"
          ? "Le fichier vidéo dépasse la limite autorisée de 2 Go."
          : "Le fichier audio dépasse la limite autorisée de 250 Mo."
      );
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(0);
    setUploadStatusText(
      createdEpisodeId
        ? "Mise à jour du brouillon existant…"
        : "1/4 Création du brouillon de l'épisode…"
    );
    try {
      let epId = createdEpisodeId;

      if (!epId) {
        const metaRes = await fetchApi(
          `/creator/podcasts/${podcastId}/episodes`,
          {
            method: "POST",
            body: JSON.stringify({
              title: title.trim(),
              description: description.trim(),
              seasonNumber: seasonNumber
                ? parseInt(seasonNumber, 10)
                : undefined,
              episodeNumber: episodeNumber
                ? parseInt(episodeNumber, 10)
                : undefined,
              ...buildLanguagePayload(selectedLanguages, "fr"),
              status: "DRAFT",
            }),
          }
        );
        if (!metaRes.success || !metaRes.data?.id) {
          throw new Error(
            metaRes.message ||
              "Impossible de créer le brouillon de l'épisode."
          );
        }
        epId = metaRes.data.id;
        setCreatedEpisodeId(epId);
      } else {
        const patchRes = await fetchApi(`/creator/episodes/${epId}`, {
          method: "PATCH",
          body: JSON.stringify({
            title: title.trim(),
            description: description.trim(),
            seasonNumber: seasonNumber ? parseInt(seasonNumber, 10) : null,
            episodeNumber: episodeNumber ? parseInt(episodeNumber, 10) : null,
            ...buildLanguagePayload(selectedLanguages, "fr"),
          }),
        });
        if (!patchRes.success) {
          throw new Error(
            patchRes.message || "Impossible de mettre à jour le brouillon."
          );
        }
      }

      const resolvedMime =
        file.type || (mediaType === "VIDEO" ? "video/mp4" : "audio/mpeg");
      setUploadStatusText("2/4 Préparation du téléversement sécurisé…");
      const sessionRes = await fetchApi("/creator/uploads", {
        method: "POST",
        body: JSON.stringify({
          originalFilename: file.name,
          mimeType: resolvedMime,
          sizeBytes: file.size,
          mediaType,
          episodeId: epId,
        }),
      });

      if (!sessionRes.success || !sessionRes.data?.uploadUrl) {
        throw new Error(
          sessionRes.message ||
            "Échec d'initialisation de la session de téléversement."
        );
      }

      const { uploadSessionId, uploadUrl } = sessionRes.data;

      setUploadStatusText("3/4 Téléversement du fichier…");
      const xhr = new XMLHttpRequest();
      xhrRef.current = xhr;
      xhr.open("PUT", uploadUrl, true);
      xhr.setRequestHeader("Content-Type", resolvedMime);
      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable) {
          setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      };

      await new Promise((resolve, reject) => {
        xhr.onload = () => {
          xhrRef.current = null;
          if (xhr.status >= 200 && xhr.status < 300) resolve(true);
          else
            reject(
              new Error(
                `Échec du téléversement vers le stockage (HTTP ${xhr.status}).`
              )
            );
        };
        xhr.onabort = () => {
          xhrRef.current = null;
          reject(new Error("__ABORTED__"));
        };
        xhr.onerror = () => {
          xhrRef.current = null;
          reject(new Error("Erreur de connexion lors du téléversement."));
        };
        xhr.send(file);
      });

      setUploadStatusText("4/4 Finalisation et indexation du média…");
      const completeRes = await fetchApi(
        `/creator/uploads/${uploadSessionId}/complete`,
        {
          method: "POST",
          body: JSON.stringify({}),
        }
      );
      if (!completeRes.success) {
        throw new Error(
          completeRes.message || "Échec de finalisation du téléversement."
        );
      }

      setSuccess(true);
      setTimeout(() => {
        router.push(`/studio/episodes/${epId}/edit?created=1`);
      }, 1500);
    } catch (error: any) {
      if (error?.message === "__ABORTED__") return;
      console.error(error);
      setErrorMsg(
        error.message || "Une erreur est survenue lors de l'enregistrement."
      );
      setIsSubmitting(false);
      setUploadProgress(0);
      setUploadStatusText("");
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-5">
        <div className="w-20 h-20 bg-emerald-500/10 rounded-3xl flex items-center justify-center border border-emerald-500/25">
          <CheckCircle className="w-10 h-10 text-emerald-400" />
        </div>
        <div className="space-y-1.5 max-w-md">
          <h1 className="text-2xl font-headline font-bold text-white">
            Brouillon et média enregistrés !
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#A1A1AA]">
            Votre fichier est en cours de traitement. Redirection vers la fiche de l&apos;épisode…
          </p>
        </div>
      </div>
    );
  }

  const selectedPodcast = podcasts.find((p: any) => p.id === podcastId);
  const checklist = [
    { label: "Émission choisie", done: Boolean(podcastId) },
    { label: "Titre renseigné", done: title.trim().length > 0 },
    { label: "Notes d'épisode ajoutées", done: description.trim().length > 0 },
    { label: "Fichier audio ou vidéo prêt", done: Boolean(file) },
  ];

  return (
    <div className="space-y-6 pb-16 w-full">
      {/* Header */}
      <div className="space-y-1.5 border-b border-[#E5E7EB] dark:border-[#1F1F23] pb-5">
        <Link
          href="/studio/episodes"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] dark:text-[#A1A1AA] hover:text-white transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Retour à mes épisodes</span>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-headline font-bold tracking-tight text-white">
          Ajouter un épisode
        </h1>
        <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#A1A1AA]">
          Renseignez les détails et importez votre fichier audio ou vidéo. Il sera sauvegardé en brouillon avant publication.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-red-500/10 border border-red-500/25 text-xs text-red-300 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-medium">{errorMsg}</p>
            {createdEpisodeId && (
              <p className="text-amber-300">
                Le brouillon de l&apos;épisode a été conservé. Cliquez sur « Réessayer l&apos;envoi » pour relancer le transfert sans doublon.
              </p>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-8 space-y-5">
          {/* Card 1: General Info */}
          <section className="rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5 border-b border-[#E5E7EB] dark:border-[#1C1C20] pb-4">
              <div className="w-8 h-8 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] flex items-center justify-center text-[#FFBF00]">
                <Radio className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">
                  Informations générales
                </h2>
                <p className="text-[11px] text-[#71717A]">
                  Choisissez l&apos;émission et présentez le sujet de l&apos;épisode.
                </p>
              </div>
            </div>

            <Field label="Émission de destination" required htmlFor="ep-podcast">
              {isLoadingPodcasts ? (
                <div className="h-10 bg-[#F3F4F6] dark:bg-[#18181B] rounded-xl animate-pulse border border-[#27272A]" />
              ) : (
                <select
                  id="ep-podcast"
                  className={inputCls}
                  value={podcastId}
                  onChange={(e) => setPodcastId(e.target.value)}
                  disabled={!!createdEpisodeId || isSubmitting}
                  required
                >
                  <option value="" disabled>
                    Sélectionnez une émission…
                  </option>
                  {podcasts.map((p: any) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )}
            </Field>

            <Field label="Titre de l'épisode" required htmlFor="ep-title">
              <input
                id="ep-title"
                type="text"
                placeholder="Ex : Épisode 4 — Les coulisses du studio"
                className={inputCls}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </Field>

            <Field
              label="Notes de l'épisode"
              required
              htmlFor="ep-desc"
              hint="Résumez les temps forts, les invités et les ressources mentionnées."
            >
              <textarea
                id="ep-desc"
                placeholder="Décrivez le contenu de l'épisode, les invités, les liens utiles…"
                className={`${inputCls} min-h-[120px] resize-y`}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Numéro de saison" htmlFor="ep-season">
                <input
                  id="ep-season"
                  type="number"
                  min="1"
                  placeholder="Ex : 1"
                  className={inputCls}
                  value={seasonNumber}
                  onChange={(e) => setSeasonNumber(e.target.value)}
                />
              </Field>
              <Field label="Numéro d'épisode" htmlFor="ep-number">
                <input
                  id="ep-number"
                  type="number"
                  min="1"
                  placeholder="Ex : 4"
                  className={inputCls}
                  value={episodeNumber}
                  onChange={(e) => setEpisodeNumber(e.target.value)}
                />
              </Field>
            </div>

            <Field label="Langues de l'épisode">
              <LanguageMultiSelect
                value={selectedLanguages}
                onChange={setSelectedLanguages}
                disabled={isSubmitting}
              />
            </Field>
          </section>

          {/* Card 2: Media Upload */}
          <section className="rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5 border-b border-[#E5E7EB] dark:border-[#1C1C20] pb-4">
              <div className="w-8 h-8 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] flex items-center justify-center text-[#FFBF00]">
                {mediaType === "VIDEO" ? (
                  <Video className="w-4 h-4" />
                ) : (
                  <Music className="w-4 h-4" />
                )}
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">
                  Fichier média (Audio ou Vidéo)
                </h2>
                <p className="text-[11px] text-[#71717A]">
                  Audio MP3, AAC, M4A, WAV (250 Mo max) · Vidéo MP4, MOV, WebM (2 Go max)
                </p>
              </div>
            </div>

            <div className="relative group">
              <input
                type="file"
                accept=".mp3,.m4a,.aac,.wav,.ogg,.mp4,.mov,.webm,audio/*,video/*"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                disabled={isSubmitting}
                required={!file}
              />
              <div
                className={`border-2 border-dashed rounded-2xl p-10 text-center transition-colors ${
                  file
                    ? "border-[#FFBF00]/60 bg-[#FFBF00]/[0.04]"
                    : "border-[#27272A] bg-[#09090B] group-hover:border-[#3F3F46] group-hover:bg-[#141417]"
                }`}
              >
                {file ? (
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-14 h-14 bg-[#FFBF00]/15 border border-[#FFBF00]/30 rounded-2xl flex items-center justify-center">
                      <FileAudio className="w-7 h-7 text-[#FFBF00]" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white break-all">
                        {file.name}
                      </p>
                      <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] mt-0.5">
                        {mediaType === "VIDEO" ? "Vidéo" : "Audio"} •{" "}
                        {(file.size / (1024 * 1024)).toFixed(2)} Mo
                      </p>
                    </div>
                    <p className="text-[11px] text-[#71717A]">
                      Cliquez ou glissez un autre fichier pour remplacer
                    </p>

                    {isSubmitting && (
                      <div className="w-full max-w-md mt-3 space-y-2 z-20 relative">
                        <div className="flex justify-between text-xs text-[#374151] dark:text-[#D4D4D8]">
                          <span>{uploadStatusText}</span>
                          <span className="font-mono font-bold text-[#FFBF00]">
                            {uploadProgress}%
                          </span>
                        </div>
                        <div className="h-2 w-full bg-[#F3F4F6] dark:bg-[#18181B] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#FFBF00] transition-all duration-200"
                            style={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-14 h-14 bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] rounded-2xl flex items-center justify-center group-hover:border-[#FFBF00]/40 transition-colors">
                      <UploadCloud className="w-7 h-7 text-[#6B7280] dark:text-[#A1A1AA] group-hover:text-[#FFBF00] transition-colors" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">
                        Glissez votre fichier audio ou vidéo ici
                      </p>
                      <p className="text-xs text-[#71717A] mt-0.5">
                        ou cliquez pour parcourir votre ordinateur
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-1">
            {isSubmitting ? (
              <button
                type="button"
                onClick={handleCancelUpload}
                className="px-4 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/15 border border-red-500/25 text-red-400 text-xs font-semibold transition-colors"
              >
                Interrompre le transfert
              </button>
            ) : (
              <button
                type="button"
                onClick={() => router.back()}
                className="px-4 py-2.5 rounded-xl bg-white dark:bg-[#141417] hover:bg-[#18181B] border border-[#27272A] text-[#6B7280] dark:text-[#A1A1AA] hover:text-white text-xs font-semibold transition-colors"
              >
                Annuler
              </button>
            )}
            <button
              type="submit"
              disabled={
                isSubmitting ||
                !podcastId ||
                !file ||
                !title.trim() ||
                !description.trim()
              }
              className="px-6 py-3 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Téléversement ({uploadProgress}%)…</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>
                    {createdEpisodeId
                      ? "Réessayer l'envoi"
                      : "Enregistrer l'épisode"}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Sticky Live Preview */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
          <div className="rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#6B7280] dark:text-[#A1A1AA] uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FFBF00]" />
                Aperçu de l&apos;épisode
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F3F4F6] dark:bg-[#18181B] text-[#6B7280] dark:text-[#A1A1AA] border border-[#27272A]">
                Brouillon
              </span>
            </div>

            <div className="rounded-2xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#222227] p-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] overflow-hidden shrink-0 flex items-center justify-center">
                  {selectedPodcast?.cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedPodcast.cover}
                      alt={selectedPodcast.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Radio className="w-5 h-5 text-[#FFBF00]" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[#FFBF00] truncate">
                    {selectedPodcast?.name || "Sélectionnez une émission"}
                  </p>
                  <p className="text-[11px] text-[#71717A] font-mono">
                    {seasonNumber ? `S${seasonNumber}` : "S—"}
                    {episodeNumber ? ` · E${episodeNumber}` : ""}
                  </p>
                </div>
              </div>

              <h3 className="text-sm font-bold text-white line-clamp-2">
                {title.trim() || "Titre de votre épisode"}
              </h3>

              <p className="text-xs text-[#71717A] line-clamp-3 leading-relaxed">
                {description.trim() ||
                  "Vos notes d'épisode apparaîtront ici pour présenter le contenu aux auditeurs."}
              </p>

              {file && (
                <div className="pt-2 border-t border-[#E5E7EB] dark:border-[#1C1C20] flex items-center justify-between text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">
                  <span className="truncate max-w-[180px]">{file.name}</span>
                  <span className="font-mono text-[#FFBF00]">
                    {(file.size / (1024 * 1024)).toFixed(1)} Mo
                  </span>
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-[#E5E7EB] dark:border-[#1C1C20] space-y-2">
              <p className="text-[11px] font-semibold text-[#6B7280] dark:text-[#A1A1AA]">
                Vérification avant envoi
              </p>
              <ul className="space-y-1.5">
                {checklist.map((c) => (
                  <li key={c.label} className="flex items-center gap-2 text-xs">
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        c.done ? "text-[#FFBF00]" : "text-[#3F3F46]"
                      }`}
                    />
                    <span
                      className={c.done ? "text-[#E4E4E7]" : "text-[#71717A]"}
                    >
                      {c.label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
