"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ChevronLeft, FileText, Youtube, ExternalLink, Trash2, CheckCircle2 } from "lucide-react";
import { studioApi, formatBytes } from "@/lib/studioApi";
import {
  Badge,
  Btn,
  Card,
  ErrorBanner,
  Loading,
  ReasonDialog,
} from "@/components/admin/ui";
import {
  Field,
  inputCls,
  ReviewNotice,
  StatusBadge,
} from "@/components/studio/bits";
import { MediaDropzone } from "@/components/media/MediaDropzone";
import { LanguageMultiSelect } from "@/components/ui/LanguageMultiSelect";
import { buildLanguagePayload, extractLanguageCodes } from "@/lib/languages";

type Source = {
  id: string;
  type: "AUDIO" | "VIDEO";
  sourceType: string;
  provider?: string | null;
  playbackMode: string;
  externalId?: string | null;
  externalUrl?: string | null;
  status?: string | null;
  lastError?: string | null;
  isPrimaryAudio: boolean;
  isPrimaryVideo: boolean;
  durationSeconds?: number | null;
  mediaAsset?: { status: string; sizeBytes: number } | null;
};
type Episode = {
  id: string;
  podcastId: string;
  title: string;
  description: string;
  cover?: string | null;
  seasonId?: string | null;
  episodeNumber?: number | null;
  languageCode?: string | null;
  languages?: Array<string | { code?: string; languageCode?: string }>;
  languageIds?: string[];
  secondaryLanguageCodes?: string[];
  durationSeconds: number;
  status: string;
  publishedAt?: string | null;
  reviewNote?: string | null;
  podcast: { id: string; name: string; slug: string; primaryLanguageCode?: string | null };
  mediaSources: Source[];
  _count: { transcripts: number; chapters: number };
};
type Season = { id: string; number: number; title?: string | null };
type Preview = {
  provider: string;
  type: "AUDIO" | "VIDEO";
  meta: { title?: string };
};

export default function EditEpisodePage() {
  const { id } = useParams<{ id: string }>();
  const created = useSearchParams()?.get("created");

  const [ep, setEp] = useState<Episode | null>(null);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [form, setForm] = useState({
    title: "",
    description: "",
    cover: "",
    seasonId: "",
    episodeNumber: "",
    languages: ["fr"] as string[],
  });
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkPreview, setLinkPreview] = useState<Preview | null>(null);
  const [uploadType, setUploadType] = useState<"AUDIO" | "VIDEO">("AUDIO");
  const [showUpload, setShowUpload] = useState(false);

  const [when, setWhen] = useState("");
  const [dialog, setDialog] = useState<null | "schedule" | "archive">(null);

  const load = useCallback(async () => {
    try {
      const e = await studioApi<Episode>(`/creator/episodes/${id}`);
      setEp(e);
      setForm({
        title: e.title,
        description: e.description,
        cover: e.cover ?? "",
        seasonId: e.seasonId ?? "",
        episodeNumber: e.episodeNumber?.toString() ?? "",
        languages: extractLanguageCodes(e, e.podcast?.primaryLanguageCode ?? "fr"),
      });
      const existingYt = e.mediaSources.find(
        (m) => m.type === "VIDEO" && m.provider === "YOUTUBE"
      );
      setYoutubeUrl(existingYt?.externalUrl ?? "");
      studioApi<Season[]>(`/creator/podcasts/${e.podcastId}/seasons`)
        .then(setSeasons)
        .catch(() => {});
    } catch (err: any) {
      setError(err.message);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const processing = ep?.mediaSources.some(
    (m) =>
      m.mediaAsset &&
      m.mediaAsset.status !== "READY" &&
      m.mediaAsset.status !== "FAILED"
  );
  useEffect(() => {
    if (!processing) return;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [processing, load]);

  const act = async (fn: () => Promise<unknown>, done?: string) => {
    setBusy(true);
    setError("");
    setMsg("");
    try {
      await fn();
      if (done) setMsg(done);
      await load();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const save = () =>
    act(
      () =>
        studioApi(`/creator/episodes/${id}`, {
          method: "PATCH",
          body: {
            title: form.title.trim(),
            description: form.description.trim(),
            cover: form.cover.trim() || null,
            seasonId: form.seasonId || null,
            episodeNumber: form.episodeNumber
              ? Number(form.episodeNumber)
              : null,
            ...buildLanguagePayload(form.languages, "fr"),
          },
        }),
      "Modifications enregistrées."
    );

  const saveYoutubeLink = () => {
    const trimmed = youtubeUrl.trim();
    if (!trimmed) return;
    return act(async () => {
      await studioApi(`/creator/episodes/${id}/youtube`, {
        method: "POST",
        body: { url: trimmed },
      });
    }, "Lien YouTube associé à l'épisode (sans modifier l'audio).");
  };

  const removeYoutubeLink = () => {
    if (!window.confirm("Retirer la vidéo YouTube de cet épisode ? La version audio sera conservée.")) {
      return;
    }
    return act(async () => {
      await studioApi(`/creator/episodes/${id}/youtube`, {
        method: "DELETE",
      });
      setYoutubeUrl("");
    }, "Vidéo YouTube retirée de l'épisode.");
  };

  const analyse = () =>
    act(async () => {
      setLinkPreview(
        await studioApi<Preview>("/creator/media/preview", {
          method: "POST",
          body: { url: linkUrl.trim() },
        })
      );
    });

  const addLink = () =>
    act(async () => {
      await studioApi(`/creator/episodes/${id}/media-sources`, {
        method: "POST",
        body: {
          rawUrl: linkUrl.trim(),
          mediaTypePreference: linkPreview?.type,
          isPrimaryAudio: linkPreview?.type !== "VIDEO",
          isPrimaryVideo: linkPreview?.type === "VIDEO",
        },
      });
      setLinkUrl("");
      setLinkPreview(null);
    }, "Source ajoutée.");

  if (error && !ep)
    return (
      <div className="w-full py-4">
        <ErrorBanner message={error} onRetry={load} />
      </div>
    );
  if (!ep) return <Loading />;

  const status = ep.status;
  const readOnly = status === "ARCHIVED";

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 pb-16">
      <div className="space-y-1.5 border-b border-[#E5E7EB] dark:border-[#1F1F23] pb-5">
        <Link
          href={`/studio/podcasts/${ep.podcastId}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] dark:text-[#A1A1AA] hover:text-white transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>{ep.podcast.name}</span>
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl sm:text-3xl font-headline font-bold text-white flex-1 min-w-[200px] tracking-tight">
            {ep.title}
          </h1>
          <StatusBadge status={status} />
        </div>
      </div>

      {created && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-semibold text-emerald-400">
          Épisode créé.
        </div>
      )}
      {error && <ErrorBanner message={error} />}
      {msg && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-semibold text-emerald-400">
          {msg}
        </div>
      )}
      <ReviewNotice status={status} />
      {status === "DRAFT" && ep.reviewNote && (
        <div className="bg-red-500/10 border border-red-500/25 text-red-300 text-xs sm:text-sm rounded-2xl p-4 space-y-1">
          <p className="font-bold">Renvoyé par la modération</p>
          <p>{ep.reviewNote}</p>
          <p className="text-xs text-red-400">
            Corrigez puis publiez à nouveau.
          </p>
        </div>
      )}

      {/* Publication */}
      <Card className="bg-white dark:bg-[#111113] border-[#E5E7EB] dark:border-[#1F1F23] p-5 sm:p-6 space-y-3">
        <h2 className="font-bold text-base text-white">Publication</h2>
        <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">
          {status === "DRAFT" &&
            "Cet épisode n'est pas visible. Publiez-le maintenant ou programmez sa mise en ligne."}
          {status === "SCHEDULED" &&
            `Mise en ligne programmée le ${
              ep.publishedAt
                ? new Date(ep.publishedAt).toLocaleString("fr-FR")
                : "—"
            }.`}
          {status === "PENDING_REVIEW" &&
            "En attente de validation. Vous pouvez le retirer de la file pour le modifier."}
          {status === "PUBLISHED" &&
            `Publié${
              ep.publishedAt
                ? ` le ${new Date(ep.publishedAt).toLocaleString("fr-FR")}`
                : ""
            }.`}
          {status === "ARCHIVED" &&
            "Archivé : l'épisode n'est plus visible."}
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          {status === "DRAFT" && (
            <>
              <Btn
                variant="primary"
                className="rounded-xl px-4"
                disabled={busy}
                onClick={() =>
                  act(
                    () =>
                      studioApi(`/creator/episodes/${id}/publish`, {
                        method: "POST",
                      }),
                    "Action effectuée."
                  )
                }
              >
                Publier maintenant
              </Btn>
              <Btn
                className="rounded-xl px-4"
                disabled={busy}
                onClick={() => setDialog("schedule")}
              >
                Programmer…
              </Btn>
            </>
          )}
          {status === "SCHEDULED" && (
            <Btn
              className="rounded-xl px-4"
              disabled={busy}
              onClick={() =>
                act(
                  () =>
                    studioApi(`/creator/episodes/${id}/unschedule`, {
                      method: "POST",
                    }),
                  "Programmation annulée."
                )
              }
            >
              Annuler la programmation
            </Btn>
          )}
          {(status === "PUBLISHED" ||
            status === "PENDING_REVIEW" ||
            status === "UNLISTED") && (
            <Btn
              className="rounded-xl px-4"
              disabled={busy}
              onClick={() =>
                act(
                  () =>
                    studioApi(`/creator/episodes/${id}/unpublish`, {
                      method: "POST",
                    }),
                  "Épisode repassé en brouillon."
                )
              }
            >
              {status === "PENDING_REVIEW"
                ? "Retirer de la validation"
                : "Dépublier"}
            </Btn>
          )}
          {status === "ARCHIVED" && (
            <Btn
              variant="primary"
              className="rounded-xl px-4"
              disabled={busy}
              onClick={() =>
                act(
                  () =>
                    studioApi(`/creator/episodes/${id}/restore`, {
                      method: "POST",
                    }),
                  "Épisode restauré en brouillon."
                )
              }
            >
              Restaurer
            </Btn>
          )}
          {!readOnly && (
            <Btn
              variant="danger"
              className="rounded-xl px-4"
              disabled={busy}
              onClick={() => setDialog("archive")}
            >
              Archiver
            </Btn>
          )}
        </div>
      </Card>

      {/* Informations */}
      <Card className="bg-white dark:bg-[#111113] border-[#E5E7EB] dark:border-[#1F1F23] p-5 sm:p-6 space-y-4">
        <h2 className="font-bold text-base text-white">Informations</h2>
        <Field label="Titre">
          <input
            className={inputCls}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            disabled={readOnly}
            maxLength={200}
          />
        </Field>
        <Field label="Description">
          <textarea
            className={inputCls}
            rows={6}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            disabled={readOnly}
          />
        </Field>
        <Field label="Langues de l'épisode">
          <LanguageMultiSelect
            value={form.languages}
            onChange={(next) => setForm((prev) => ({ ...prev, languages: next }))}
            disabled={readOnly}
          />
        </Field>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Saison">
            <select
              className={inputCls}
              value={form.seasonId}
              onChange={(e) => setForm({ ...form, seasonId: e.target.value })}
              disabled={readOnly}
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
              disabled={readOnly}
            />
          </Field>
        </div>
        <Field label="Image (URL)">
          <input
            className={inputCls}
            value={form.cover}
            onChange={(e) => setForm({ ...form, cover: e.target.value })}
            disabled={readOnly}
            placeholder="https://"
          />
        </Field>
        {!readOnly && (
          <Btn
            variant="primary"
            className="rounded-xl px-5 py-2.5"
            disabled={busy || !form.title.trim() || !form.description.trim()}
            onClick={save}
          >
            Enregistrer les modifications
          </Btn>
        )}
      </Card>

      {/* Lien YouTube dédié (fusion Vidéo + Audio) */}
      {(() => {
        const youtubeSource = ep.mediaSources.find(
          (m) => m.type === "VIDEO" && m.provider === "YOUTUBE"
        );
        return (
          <Card className="bg-white dark:bg-[#111113] border-[#E5E7EB] dark:border-[#1F1F23] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-red-500/10 border border-red-500/25 flex items-center justify-center text-red-400 shrink-0">
                  <Youtube className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-bold text-base text-white">
                    Lien YouTube <span className="text-xs font-normal text-[#71717A]">(version vidéo)</span>
                  </h2>
                  <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">
                    Associez ou remplacez la vidéo YouTube officielle de cet épisode sans toucher à la source audio.
                  </p>
                </div>
              </div>
              {youtubeSource && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Vidéo liée
                </span>
              )}
            </div>

            {youtubeSource && (
              <div className="rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#222227] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {youtubeSource.externalId && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`https://i.ytimg.com/vi/${youtubeSource.externalId}/mqdefault.jpg`}
                      alt="Miniature YouTube"
                      className="w-20 h-12 rounded-lg object-cover bg-black border border-[#27272A] shrink-0"
                    />
                  )}
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-semibold text-white truncate">
                      {youtubeSource.externalUrl || `Vidéo YouTube (${youtubeSource.externalId})`}
                    </p>
                    {youtubeSource.status === "EMBED_BLOCKED" ? (
                      <p className="text-[11px] text-amber-400">
                        {youtubeSource.lastError || "Intégration YouTube restreinte par le propriétaire."}
                      </p>
                    ) : (
                      <p className="text-[11px] text-[#71717A]">
                        Lecteur officiel YouTube actif en parallèle de l&apos;audio.
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {youtubeSource.externalUrl && (
                    <a
                      href={youtubeSource.externalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#222227] border border-[#27272A] text-xs font-semibold text-white transition-colors"
                    >
                      <span>Ouvrir</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {!readOnly && (
                    <Btn
                      variant="danger"
                      className="rounded-xl"
                      disabled={busy}
                      onClick={removeYoutubeLink}
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-1 inline" />
                      Retirer
                    </Btn>
                  )}
                </div>
              </div>
            )}

            {!readOnly && (
              <Field
                label={youtubeSource ? "Remplacer le lien YouTube" : "Lien YouTube"}
                hint="Ex : https://www.youtube.com/watch?v=... ou https://youtu.be/..."
              >
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    className={inputCls}
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                  />
                  <Btn
                    variant="primary"
                    className="rounded-xl shrink-0 px-4"
                    disabled={busy || youtubeUrl.trim().length < 8}
                    onClick={saveYoutubeLink}
                  >
                    {youtubeSource ? "Mettre à jour la vidéo" : "Associer la vidéo"}
                  </Btn>
                </div>
              </Field>
            )}
          </Card>
        );
      })()}

      {/* Sources média */}
      <Card className="bg-white dark:bg-[#111113] border-[#E5E7EB] dark:border-[#1F1F23] p-5 sm:p-6 space-y-4">
        <h2 className="font-bold text-base text-white">
          Sources audio / vidéo
        </h2>
        {ep.mediaSources.length === 0 ? (
          <p className="text-xs text-[#71717A]">
            Aucune source. Ajoutez un lien ou envoyez un fichier pour pouvoir publier.
          </p>
        ) : (
          <div className="divide-y divide-[#1C1C20]">
            {ep.mediaSources.map((m) => {
              const primary =
                m.type === "AUDIO" ? m.isPrimaryAudio : m.isPrimaryVideo;
              const st = m.mediaAsset?.status;
              return (
                <div
                  key={m.id}
                  className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone="blue">
                        {m.sourceType === "UPLOAD"
                          ? "Fichier hébergé"
                          : m.provider && m.provider !== "OTHER"
                          ? m.provider
                          : "Lien"}
                      </Badge>
                      <Badge>{m.type === "VIDEO" ? "Vidéo" : "Audio"}</Badge>
                      {primary && <Badge tone="green">Principale</Badge>}
                      {st === "PROCESSING" && (
                        <Badge tone="amber">Traitement…</Badge>
                      )}
                      {st === "FAILED" && (
                        <Badge tone="red">Échec du traitement</Badge>
                      )}
                    </div>
                    <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] truncate">
                      {m.externalUrl && m.sourceType !== "UPLOAD"
                        ? m.externalUrl
                        : m.mediaAsset
                        ? formatBytes(m.mediaAsset.sizeBytes)
                        : ""}
                      {m.durationSeconds
                        ? ` • ${Math.round(m.durationSeconds / 60)} min`
                        : ""}
                    </p>
                  </div>
                  {!readOnly && (
                    <div className="flex gap-2">
                      {!primary && st !== "FAILED" && (
                        <Btn
                          className="rounded-xl"
                          disabled={busy}
                          onClick={() =>
                            act(() =>
                              studioApi(
                                `/creator/episodes/${id}/media-sources/${m.id}/primary`,
                                { method: "POST" }
                              )
                            )
                          }
                        >
                          Définir comme principale
                        </Btn>
                      )}
                      <Btn
                        variant="danger"
                        className="rounded-xl"
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm("Retirer cette source ?"))
                            act(() =>
                              studioApi(
                                `/creator/episodes/${id}/media-sources/${m.id}`,
                                { method: "DELETE" }
                              )
                            );
                        }}
                      >
                        Retirer
                      </Btn>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {!readOnly && (
          <div className="space-y-4 border-t border-[#E5E7EB] dark:border-[#1C1C20] pt-4">
            <Field label="Ajouter un lien">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  className={inputCls}
                  value={linkUrl}
                  onChange={(e) => {
                    setLinkUrl(e.target.value);
                    setLinkPreview(null);
                  }}
                  placeholder="https://…"
                />
                <Btn
                  className="rounded-xl shrink-0"
                  disabled={busy || linkUrl.trim().length < 8}
                  onClick={analyse}
                >
                  Analyser
                </Btn>
                <Btn
                  variant="primary"
                  className="rounded-xl shrink-0"
                  disabled={busy || !linkPreview}
                  onClick={addLink}
                >
                  Ajouter
                </Btn>
              </div>
            </Field>
            {linkPreview && (
              <p className="text-xs text-emerald-400">
                Détecté : {linkPreview.provider} (
                {linkPreview.type === "VIDEO" ? "vidéo" : "audio"})
                {linkPreview.meta.title ? ` — ${linkPreview.meta.title}` : ""}
              </p>
            )}

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#374151] dark:text-[#D4D4D8]">
                Ou envoyer un fichier
              </p>
              {!showUpload ? (
                <div className="flex gap-2">
                  <Btn
                    className="rounded-xl"
                    onClick={() => {
                      setUploadType("AUDIO");
                      setShowUpload(true);
                    }}
                  >
                    Fichier audio
                  </Btn>
                  <Btn
                    className="rounded-xl"
                    onClick={() => {
                      setUploadType("VIDEO");
                      setShowUpload(true);
                    }}
                  >
                    Fichier vidéo
                  </Btn>
                </div>
              ) : (
                <MediaDropzone
                  mediaType={uploadType}
                  episodeId={id}
                  onUploadSuccess={() => {
                    setShowUpload(false);
                    load();
                  }}
                />
              )}
            </div>
          </div>
        )}
      </Card>

      {/* Transcription */}
      <Card className="bg-white dark:bg-[#111113] border-[#E5E7EB] dark:border-[#1F1F23] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] flex items-center justify-center text-[#FFBF00]">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-bold text-sm text-white">
              Transcription & chapitres
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">
              {ep._count.transcripts} transcription(s) • {ep._count.chapters}{" "}
              chapitre(s)
            </p>
          </div>
        </div>
        <Link href={`/studio/episodes/${id}/transcript`}>
          <Btn className="rounded-xl px-4">Gérer la transcription</Btn>
        </Link>
      </Card>

      {dialog === "schedule" && (
        <div
          className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <Card className="bg-white dark:bg-[#111113] border-[#27272A] w-full max-w-sm p-6 space-y-4">
            <h2 className="text-base font-bold text-white">
              Programmer la publication
            </h2>
            <input
              type="datetime-local"
              className={inputCls}
              value={when}
              onChange={(e) => setWhen(e.target.value)}
              aria-label="Date de publication"
            />
            <div className="flex justify-end gap-2">
              <Btn className="rounded-xl" onClick={() => setDialog(null)}>
                Annuler
              </Btn>
              <Btn
                variant="primary"
                className="rounded-xl"
                disabled={!when || new Date(when) <= new Date() || busy}
                onClick={async () => {
                  setDialog(null);
                  await act(
                    () =>
                      studioApi(`/creator/episodes/${id}/schedule`, {
                        method: "POST",
                        body: { publishAt: new Date(when).toISOString() },
                      }),
                    "Action effectuée."
                  );
                }}
              >
                Programmer
              </Btn>
            </div>
          </Card>
        </div>
      )}
      {dialog === "archive" && (
        <ReasonDialog
          title="Archiver cet épisode ?"
          description="Il ne sera plus visible. Vous pourrez le restaurer en brouillon."
          confirmLabel="Archiver"
          danger
          required={false}
          onConfirm={async () => {
            await studioApi(`/creator/episodes/${id}/archive`, {
              method: "POST",
            });
            setDialog(null);
            await load();
          }}
          onCancel={() => setDialog(null)}
        />
      )}
    </div>
  );
}
