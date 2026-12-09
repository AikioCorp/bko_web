"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ChevronLeft, Link2, UploadCloud } from "lucide-react";
import { studioApi } from "@/lib/studioApi";
import { Badge, Btn, Card, ErrorBanner, Loading } from "@/components/admin/ui";
import {
  Field,
  inputCls,
  LANGUAGES,
  uploadImage,
} from "@/components/studio/bits";
import { MediaDropzone } from "@/components/media/MediaDropzone";
import { LanguageMultiSelect } from "@/components/ui/LanguageMultiSelect";
import { buildLanguagePayload } from "@/lib/languages";

type Season = { id: string; number: number; title?: string | null };
type Preview = {
  provider: string;
  type: "AUDIO" | "VIDEO";
  playbackMode: string;
  externalUrl: string;
  meta: { title?: string; author?: string; thumbnail?: string };
};
type EpisodeState = {
  status: string;
  mediaSources: {
    id: string;
    mediaAsset?: { status: string; errorReason?: string | null } | null;
  }[];
};

const STEPS = ["Source", "Informations", "Publication"];
const PROVIDER_LABEL: Record<string, string> = {
  YOUTUBE: "YouTube",
  SPOTIFY: "Spotify",
  VIMEO: "Vimeo",
  SOUNDCLOUD: "SoundCloud",
  APPLE_PODCASTS: "Apple Podcasts",
  OTHER: "Lien externe / fichier distant",
};

export default function NewEpisodePage() {
  const { id: podcastId } = useParams<{ id: string }>();
  const router = useRouter();

  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<"LINK" | "FILE">("LINK");
  const [fileType, setFileType] = useState<"AUDIO" | "VIDEO">("AUDIO");
  const [url, setUrl] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [analysing, setAnalysing] = useState(false);

  const [form, setForm] = useState({
    title: "",
    description: "",
    cover: "",
    seasonId: "",
    episodeNumber: "",
    languages: ["fr"] as string[],
  });
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [uploadingCover, setUploadingCover] = useState(false);

  const [episodeId, setEpisodeId] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState(false);
  const [state, setState] = useState<EpisodeState | null>(null);

  const [publishMode, setPublishMode] = useState<"DRAFT" | "NOW" | "SCHEDULE">(
    "DRAFT"
  );
  const [when, setWhen] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const creating = useRef(false);

  useEffect(() => {
    studioApi<Season[]>(`/creator/podcasts/${podcastId}/seasons`)
      .then(setSeasons)
      .catch(() => {});
  }, [podcastId]);

  const analyse = async () => {
    setError("");
    setAnalysing(true);
    setPreview(null);
    try {
      const p = await studioApi<Preview>("/creator/media/preview", {
        method: "POST",
        body: { url: url.trim() },
      });
      setPreview(p);
      setForm((f) => ({
        ...f,
        title: f.title || p.meta.title || "",
        cover: f.cover || p.meta.thumbnail || "",
      }));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setAnalysing(false);
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploadingCover(true);
    try {
      const publicUrl = await uploadImage(file, "covers");
      setForm((f) => ({ ...f, cover: publicUrl }));
    } catch (err: any) {
      setError(err.message || "Impossible d'envoyer l'image de couverture.");
    } finally {
      setUploadingCover(false);
    }
  };

  const [sourceAttached, setSourceAttached] = useState(false);

  const saveDraftAndProceed = async () => {
    if (creating.current || busy) return;
    creating.current = true;
    setBusy(true);
    setError("");
    try {
      let currentEpId = episodeId;

      if (!currentEpId) {
        const ep = await studioApi<{ id: string }>(
          `/creator/podcasts/${podcastId}/episodes`,
          {
            method: "POST",
            body: {
              title: form.title.trim(),
              description: form.description.trim(),
              cover: form.cover.trim() || undefined,
              seasonId: form.seasonId || undefined,
              episodeNumber: form.episodeNumber
                ? Number(form.episodeNumber)
                : undefined,
              ...buildLanguagePayload(form.languages, "fr"),
            },
          }
        );
        currentEpId = ep.id;
        setEpisodeId(ep.id);
      } else {
        await studioApi(`/creator/episodes/${currentEpId}`, {
          method: "PATCH",
          body: {
            title: form.title.trim(),
            description: form.description.trim(),
            cover: form.cover.trim() || undefined,
            seasonId: form.seasonId || null,
            episodeNumber: form.episodeNumber
              ? Number(form.episodeNumber)
              : null,
            ...buildLanguagePayload(form.languages, "fr"),
          },
        });
      }

      if (mode === "LINK" && !sourceAttached) {
        await studioApi(`/creator/episodes/${currentEpId}/media-sources`, {
          method: "POST",
          body: {
            rawUrl: url.trim(),
            mediaTypePreference: preview?.type,
            isPrimaryAudio: preview?.type !== "VIDEO",
            isPrimaryVideo: preview?.type === "VIDEO",
          },
        });
        setSourceAttached(true);
      }

      setStep(2);
    } catch (e: any) {
      setError(e.message || "Erreur lors de l'enregistrement");
    } finally {
      creating.current = false;
      setBusy(false);
    }
  };

  const refreshState = useCallback(async () => {
    if (!episodeId) return;
    try {
      setState(await studioApi<EpisodeState>(`/creator/episodes/${episodeId}`));
    } catch {}
  }, [episodeId]);

  useEffect(() => {
    if (step !== 2 || !episodeId) return;
    refreshState();
    const t = setInterval(refreshState, 3000);
    return () => clearInterval(t);
  }, [step, episodeId, refreshState]);

  const mediaFailed =
    !!state &&
    state.mediaSources.some((m) => m.mediaAsset?.status === "FAILED");
  const mediaReady =
    !!state &&
    state.mediaSources.length > 0 &&
    state.mediaSources.every(
      (m) => !m.mediaAsset || m.mediaAsset.status === "READY"
    );
  const fileProcessing =
    mode === "FILE" && uploaded && !mediaReady && !mediaFailed;

  const finish = async () => {
    if (!episodeId) return;
    setBusy(true);
    setError("");
    try {
      if (publishMode === "NOW") {
        await studioApi(`/creator/episodes/${episodeId}/publish`, {
          method: "POST",
        });
      } else if (publishMode === "SCHEDULE") {
        await studioApi(`/creator/episodes/${episodeId}/schedule`, {
          method: "POST",
          body: { publishAt: new Date(when).toISOString() },
        });
      }
      router.push(`/studio/episodes/${episodeId}/edit?created=1`);
    } catch (e: any) {
      setError(e.message);
      setBusy(false);
    }
  };

  const step0Ok = mode === "LINK" ? !!preview : true;
  const step1Ok =
    form.title.trim().length > 0 && form.description.trim().length > 0;
  const noSource = mode === "FILE" ? !uploaded || mediaFailed : false;
  const needsMediaForPublish =
    publishMode !== "DRAFT" && (noSource || fileProcessing);
  const scheduleOk =
    publishMode !== "SCHEDULE" || (when && new Date(when) > new Date());

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 pb-16">
      <div className="space-y-1.5 border-b border-[#E5E7EB] dark:border-[#1F1F23] pb-5">
        <Link
          href={`/studio/podcasts/${podcastId}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] dark:text-[#A1A1AA] hover:text-white transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Retour à l&apos;émission</span>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-headline font-bold text-white tracking-tight">
          Nouvel épisode
        </h1>
      </div>

      <ol className="grid grid-cols-3 gap-2" aria-label="Étapes">
        {STEPS.map((s, i) => (
          <li
            key={s}
            className={`text-center text-xs font-semibold py-2.5 px-3 rounded-xl border transition-colors ${
              i === step
                ? "bg-[#18181B] border-[#FFBF00]/40 text-[#FFBF00]"
                : i < step
                ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-400"
                : "bg-[#111113] border-[#1F1F23] text-[#71717A]"
            }`}
          >
            {i + 1}. {s}
          </li>
        ))}
      </ol>

      {error && <ErrorBanner message={error} />}

      {step === 0 && (
        <Card className="bg-white dark:bg-[#111113] border-[#E5E7EB] dark:border-[#1F1F23] p-6 space-y-5">
          <h2 className="font-bold text-base text-white">
            D&apos;où vient votre épisode ?
          </h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {[
              [
                "LINK",
                "J'ai un lien",
                "YouTube, Spotify, Vimeo, SoundCloud, Apple Podcasts ou un fichier audio/vidéo hébergé ailleurs.",
                Link2,
              ],
              [
                "FILE",
                "J'ai un fichier",
                "Envoyez un fichier audio (MP3, M4A, WAV) ou vidéo (MP4, MOV) hébergé par Bamako Podcast.",
                UploadCloud,
              ],
            ].map(([k, t, d, Icon]: any) => {
              const active = mode === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setMode(k as "LINK" | "FILE")}
                  className={`text-left p-4 rounded-2xl border transition-colors ${
                    active
                      ? "border-[#FFBF00]/50 bg-[#18181B] ring-1 ring-inset ring-[#FFBF00]/20"
                      : "border-[#222227] bg-[#09090B] hover:border-[#3F3F46]"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 mb-2 ${
                      active ? "text-[#FFBF00]" : "text-[#71717A]"
                    }`}
                  />
                  <p className="font-bold text-sm text-white">{t}</p>
                  <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] mt-1 leading-relaxed">
                    {d}
                  </p>
                </button>
              );
            })}
          </div>

          {mode === "LINK" ? (
            <div className="space-y-3">
              <Field label="Lien de l'épisode">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    className={inputCls}
                    value={url}
                    onChange={(e) => {
                      setUrl(e.target.value);
                      setPreview(null);
                      setSourceAttached(false);
                    }}
                    placeholder="https://www.youtube.com/watch?v=…"
                  />
                  <Btn
                    variant="primary"
                    className="rounded-xl px-5 shrink-0"
                    disabled={analysing || url.trim().length < 8}
                    onClick={analyse}
                  >
                    {analysing ? "Analyse…" : "Analyser"}
                  </Btn>
                </div>
              </Field>
              {preview && (
                <div className="flex gap-3 bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#222227] rounded-2xl p-3.5">
                  {preview.meta.thumbnail && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={preview.meta.thumbnail}
                      alt=""
                      className="w-24 h-16 rounded-xl object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone="green">
                        {PROVIDER_LABEL[preview.provider] ?? preview.provider}
                      </Badge>
                      <Badge>
                        {preview.type === "VIDEO" ? "Vidéo" : "Audio"}
                      </Badge>
                      <Badge>
                        {preview.playbackMode === "EMBED"
                          ? "Lecture intégrée"
                          : preview.playbackMode === "NATIVE"
                          ? "Lecture directe"
                          : "Lien externe"}
                      </Badge>
                    </div>
                    <p className="text-sm font-bold text-white truncate">
                      {preview.meta.title ?? "Titre non disponible"}
                    </p>
                    {preview.meta.author && (
                      <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">
                        {preview.meta.author}
                      </p>
                    )}
                  </div>
                </div>
              )}
              <p className="text-[11px] text-[#71717A]">
                Les vidéos YouTube sont lues dans le lecteur officiel intégré ; le titre et l&apos;image sont repris automatiquement quand c&apos;est possible.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <Field label="Type de fichier">
                <div className="flex flex-wrap gap-2">
                  {(["AUDIO", "VIDEO"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setFileType(t)}
                      className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                        fileType === t
                          ? "bg-[#18181B] text-[#FFBF00] ring-1 ring-inset ring-[#FFBF00]/30"
                          : "bg-[#09090B] border border-[#27272A] text-[#A1A1AA] hover:text-white"
                      }`}
                    >
                      {t === "AUDIO"
                        ? "Audio (250 Mo max)"
                        : "Vidéo (2 Go max)"}
                    </button>
                  ))}
                </div>
              </Field>
              <p className="text-[11px] text-[#71717A]">
                Vous enverrez le fichier à l&apos;étape suivante, une fois les informations de l&apos;épisode enregistrées.
              </p>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <Btn
              variant="primary"
              className="rounded-xl px-5 py-2.5"
              disabled={!step0Ok}
              onClick={() => setStep(1)}
            >
              Continuer
            </Btn>
          </div>
        </Card>
      )}

      {step === 1 && (
        <Card className="bg-white dark:bg-[#111113] border-[#E5E7EB] dark:border-[#1F1F23] p-6 space-y-4">
          <Field label="Titre" required>
            <input
              className={inputCls}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              maxLength={200}
            />
          </Field>
          <Field
            label="Description"
            required
            hint="Décrivez l'épisode : sujet, invités, liens utiles."
          >
            <textarea
              className={inputCls}
              rows={6}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </Field>
          <Field label="Langues de l'épisode">
            <LanguageMultiSelect
              value={form.languages}
              onChange={(next) => setForm((prev) => ({ ...prev, languages: next }))}
            />
          </Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Saison">
              <select
                className={inputCls}
                value={form.seasonId}
                onChange={(e) => setForm({ ...form, seasonId: e.target.value })}
              >
                <option value="">Aucune</option>
                {seasons.map((s) => (
                  <option key={s.id} value={s.id}>
                    Saison {s.number}
                    {s.title ? ` — ${s.title}` : ""}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="N° d'épisode">
              <input
                className={inputCls}
                type="number"
                min={0}
                value={form.episodeNumber}
                onChange={(e) =>
                  setForm({ ...form, episodeNumber: e.target.value })
                }
              />
            </Field>
          </div>
          <Field
            label="Image de l'épisode"
            hint="Facultatif : téléversez une image ou indiquez une URL (par défaut, la couverture du podcast est utilisée)."
          >
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                className={inputCls}
                value={form.cover}
                onChange={(e) => setForm({ ...form, cover: e.target.value })}
                placeholder="https://"
              />
              <label className="px-4 py-2.5 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#222227] border border-[#27272A] text-xs font-semibold text-white cursor-pointer shrink-0 flex items-center justify-center">
                {uploadingCover ? "Envoi…" : "Choisir une image"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleCoverUpload}
                  disabled={uploadingCover}
                  className="hidden"
                />
              </label>
            </div>
          </Field>
          <div className="flex justify-between pt-2">
            <Btn
              className="rounded-xl"
              onClick={() => setStep(0)}
              disabled={busy}
            >
              Retour
            </Btn>
            <Btn
              variant="primary"
              className="rounded-xl px-5 py-2.5"
              disabled={!step1Ok || busy || uploadingCover}
              onClick={saveDraftAndProceed}
            >
              {busy ? "Enregistrement…" : "Enregistrer et continuer"}
            </Btn>
          </div>
        </Card>
      )}

      {step === 2 && episodeId && (
        <Card className="bg-white dark:bg-[#111113] border-[#E5E7EB] dark:border-[#1F1F23] p-6 space-y-5">
          {mode === "FILE" && (
            <div className="space-y-3">
              <h2 className="font-bold text-base text-white">
                Envoi du fichier
              </h2>
              {!uploaded || mediaFailed ? (
                <>
                  {mediaFailed && (
                    <div className="text-xs rounded-xl p-3 border border-red-500/25 bg-red-500/10 text-red-300">
                      Le traitement du fichier précédent a échoué. Veuillez sélectionner un fichier valide et réessayer.
                    </div>
                  )}
                  <MediaDropzone
                    mediaType={fileType}
                    episodeId={episodeId}
                    onUploadSuccess={() => {
                      setUploaded(true);
                      refreshState();
                    }}
                  />
                </>
              ) : (
                <div className="space-y-2">
                  <div
                    className={`text-xs rounded-xl p-3.5 border ${
                      mediaReady
                        ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
                        : "border-[#FFBF00]/25 bg-[#FFBF00]/10 text-[#FFBF00]"
                    }`}
                  >
                    {mediaReady
                      ? "Fichier prêt."
                      : "Fichier reçu — traitement en cours. Cela peut prendre quelques minutes ; vous pouvez enregistrer en brouillon sans attendre."}
                  </div>
                  <button
                    type="button"
                    onClick={() => setUploaded(false)}
                    className="text-xs text-[#6B7280] dark:text-[#A1A1AA] hover:text-white underline"
                  >
                    Remplacer le fichier
                  </button>
                </div>
              )}
            </div>
          )}
          {mode === "LINK" && (
            <div className="text-xs rounded-xl p-3.5 border border-emerald-500/25 bg-emerald-500/10 text-emerald-300">
              Lien enregistré comme source de l&apos;épisode.
            </div>
          )}

          <div className="space-y-3">
            <h2 className="font-bold text-base text-white">Publication</h2>
            {[
              [
                "DRAFT",
                "Enregistrer en brouillon",
                "Rien n'est visible ; vous pourrez publier plus tard.",
              ],
              [
                "NOW",
                "Publier maintenant",
                "L'épisode devient visible immédiatement (ou part en validation selon votre statut).",
              ],
              [
                "SCHEDULE",
                "Programmer",
                "Choisissez la date et l'heure de mise en ligne.",
              ],
            ].map(([k, t, d]) => (
              <label
                key={k}
                className={`flex gap-3 p-3.5 rounded-2xl border cursor-pointer transition-colors ${
                  publishMode === k
                    ? "border-[#FFBF00]/50 bg-[#18181B]"
                    : "border-[#222227] bg-[#09090B]"
                }`}
              >
                <input
                  type="radio"
                  name="pm"
                  checked={publishMode === k}
                  onChange={() => setPublishMode(k as any)}
                  className="mt-1 accent-[#FFBF00]"
                />
                <span>
                  <span className="block text-sm font-bold text-white">
                    {t}
                  </span>
                  <span className="block text-xs text-[#6B7280] dark:text-[#A1A1AA]">{d}</span>
                </span>
              </label>
            ))}
            {publishMode === "SCHEDULE" && (
              <input
                type="datetime-local"
                className={inputCls}
                value={when}
                onChange={(e) => setWhen(e.target.value)}
                aria-label="Date de publication"
              />
            )}
            {needsMediaForPublish && (
              <p className="text-xs text-[#FFBF00]">
                {noSource
                  ? "Envoyez d'abord le fichier pour pouvoir publier."
                  : "Attendez la fin du traitement du fichier pour publier, ou enregistrez en brouillon."}
              </p>
            )}
          </div>

          <div className="flex justify-end">
            <Btn
              variant="primary"
              className="rounded-xl px-5 py-2.5"
              disabled={busy || needsMediaForPublish || !scheduleOk}
              onClick={finish}
            >
              {busy
                ? "…"
                : publishMode === "DRAFT"
                ? "Enregistrer le brouillon"
                : publishMode === "NOW"
                ? "Publier"
                : "Programmer"}
            </Btn>
          </div>
        </Card>
      )}
      {step === 2 && !episodeId && <Loading />}
    </div>
  );
}
