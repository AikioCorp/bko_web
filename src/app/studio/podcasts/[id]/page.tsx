"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ChevronLeft,
  Plus,
  Rss,
  Video,
  ExternalLink,
  Image as ImageIcon,
  ArrowRightLeft,
  X,
  Camera,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { CoverImageUploader, uploadImageFile } from "@/components/media/CoverImageUploader";
import { studioApi, timeAgo } from "@/lib/studioApi";
import {
  Badge,
  Btn,
  Card,
  Empty,
  ErrorBanner,
  Loading,
  StatCard,
} from "@/components/admin/ui";
import {
  Field,
  inputCls,
  LANGUAGES,
  ReviewNotice,
  ROLE_LABELS,
  StatusBadge,
  Tabs,
} from "@/components/studio/bits";
import { LanguageMultiSelect } from "@/components/ui/LanguageMultiSelect";
import { buildLanguagePayload, extractLanguageCodes } from "@/lib/languages";

type Podcast = {
  id: string;
  slug: string;
  name: string;
  description: string;
  shortDescription?: string | null;
  cover: string;
  website?: string | null;
  primaryLanguageCode: string;
  secondaryLanguageCodes?: string[];
  secondaryLanguages?: Array<{ languageCode?: string; language?: { code?: string; name?: string } }>;
  languages?: Array<string | { code?: string; languageCode?: string; name?: string }>;
  languageIds?: string[];
  status: string;
  reviewNote?: string | null;
  userRole: string;
  _count: { episodes: number; followers: number };
};
type Episode = {
  id: string;
  title: string;
  status: string;
  publishedAt?: string | null;
  updatedAt: string;
  episodeNumber?: number | null;
  season?: { number: number } | null;
  mediaSources: { type: string; provider?: string | null }[];
};
type Season = {
  id: string;
  number: number;
  title?: string | null;
  _count: { episodes: number };
};
type Member = {
  userId: string;
  role: string;
  user: { id: string; fullName: string; email: string };
};
type Invitation = { id: string; email: string; role: string; expiresAt: string };
type Analytics = {
  totals: {
    plays: number;
    qualifiedPlays: number;
    completedPlays: number;
    listeningMinutes: number;
    followers: number;
    newFollowers: number;
  };
  series: { date: string; plays: number }[];
  topEpisodes: { episodeId: string; title: string; plays: number }[];
};

const TABS = [
  { key: "episodes", label: "Épisodes" },
  { key: "seasons", label: "Saisons" },
  { key: "team", label: "Équipe" },
  { key: "stats", label: "Statistiques" },
  { key: "settings", label: "Paramètres" },
];

export default function StudioPodcastPage() {
  const { id } = useParams<{ id: string }>();
  const [podcast, setPodcast] = useState<Podcast | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("episodes");
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverNotice, setCoverNotice] = useState("");
  const [coverError, setCoverError] = useState("");
  const headerCoverRef = useRef<HTMLInputElement | null>(null);

  const load = useCallback(async () => {
    setError("");
    try {
      setPodcast(await studioApi<Podcast>(`/creator/podcasts/${id}`));
    } catch (e: any) {
      setError(e.message);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (error)
    return (
      <div className="w-full py-4">
        <ErrorBanner message={error} onRetry={load} />
      </div>
    );
  if (!podcast) return <Loading />;

  const canWrite = ["OWNER", "ADMIN", "EDITOR"].includes(podcast.userRole);
  const canManage = ["OWNER", "ADMIN"].includes(podcast.userRole);

  const handleHeaderCoverUpload = async (file: File) => {
    if (!canWrite || uploadingCover) return;
    setUploadingCover(true);
    setCoverError("");
    setCoverNotice("");
    try {
      const publicUrl = await uploadImageFile(file, "covers");
      await studioApi(`/creator/podcasts/${podcast.id}`, {
        method: "PATCH",
        body: { cover: publicUrl },
      });
      setCoverNotice("Logo de l'émission mis à jour.");
      setTimeout(() => setCoverNotice(""), 3500);
      await load();
    } catch (err: any) {
      setCoverError(err?.message || "Impossible de mettre à jour le logo.");
    } finally {
      setUploadingCover(false);
      if (headerCoverRef.current) headerCoverRef.current.value = "";
    }
  };

  return (
    <div className="w-full space-y-6 pb-16">
      <Link
        href="/studio/podcasts"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] dark:text-[#A1A1AA] hover:text-white transition-colors"
      >
        <ChevronLeft className="w-3.5 h-3.5" />
        <span>Retour à mes émissions</span>
      </Link>

      {/* Hero Header Card */}
      <div className="rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start gap-4 min-w-0">
          <input
            ref={headerCoverRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            disabled={!canWrite || uploadingCover}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleHeaderCoverUpload(file);
            }}
          />
          {canWrite ? (
            <button
              type="button"
              onClick={() => headerCoverRef.current?.click()}
              disabled={uploadingCover}
              title="Cliquer pour changer le logo de l'émission"
              className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] hover:border-[#FFBF00] flex items-center justify-center shrink-0 group transition-colors cursor-pointer"
            >
              {podcast.cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={podcast.cover}
                  alt={podcast.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <ImageIcon className="w-7 h-7 text-[#52525B]" />
              )}
              {uploadingCover ? (
                <span className="absolute inset-0 bg-black/75 flex items-center justify-center">
                  <Loader2 className="w-5 h-5 text-[#FFBF00] animate-spin" />
                </span>
              ) : (
                <span className="absolute inset-0 bg-black/65 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold text-white">
                  <Camera className="w-4 h-4 text-[#FFBF00]" />
                  <span>Changer</span>
                </span>
              )}
            </button>
          ) : podcast.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={podcast.cover}
              alt={podcast.name}
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] shrink-0"
            />
          ) : (
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] flex items-center justify-center shrink-0">
              <ImageIcon className="w-7 h-7 text-[#52525B]" />
            </div>
          )}

          <div className="min-w-0 space-y-2">
            {coverNotice && (
              <p className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {coverNotice}
              </p>
            )}
            {coverError && (
              <p className="text-xs font-semibold text-red-400">{coverError}</p>
            )}
            <h1 className="text-2xl font-headline font-bold text-white tracking-tight break-words">
              {podcast.name}
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={podcast.status} kind="podcast" />
              <Badge>{ROLE_LABELS[podcast.userRole] ?? podcast.userRole}</Badge>
              <Badge>{podcast._count.episodes} épisode(s)</Badge>
              <Badge>{podcast._count.followers} abonné(s)</Badge>
            </div>
            {podcast.slug && (
              <a
                href={`/podcasts/${podcast.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#FFBF00] transition-colors"
              >
                <span>Voir la page publique</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>

        {canWrite && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href={`/studio/podcasts/${podcast.id}/rss`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#222227] border border-[#27272A] text-xs font-semibold text-white transition-colors"
            >
              <Rss className="w-3.5 h-3.5 text-[#FFBF00]" />
              <span>Flux RSS</span>
            </Link>
            <Link
              href={`/studio/podcasts/${podcast.id}/youtube`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#222227] border border-[#27272A] text-xs font-semibold text-white transition-colors"
            >
              <Video className="w-3.5 h-3.5 text-red-400" />
              <span>YouTube</span>
            </Link>
            <Link
              href={`/studio/podcasts/${podcast.id}/episodes/new`}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] text-xs font-bold transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Ajouter un épisode</span>
            </Link>
          </div>
        )}
      </div>

      <ReviewNotice status={podcast.status} />
      {podcast.status === "DRAFT" && podcast.reviewNote && (
        <div className="bg-red-500/10 border border-red-500/25 text-red-300 text-xs sm:text-sm rounded-2xl p-4">
          Votre podcast a été renvoyé par la modération : {podcast.reviewNote}
        </div>
      )}
      {podcast.status === "SUSPENDED" && (
        <div className="bg-red-500/10 border border-red-500/25 text-red-300 text-xs sm:text-sm rounded-2xl p-4">
          Ce podcast est suspendu par l&apos;équipe Bamako Podcast. Contactez le support pour en savoir plus.
        </div>
      )}

      <Tabs tabs={TABS} active={tab} onChange={setTab} />

      {tab === "episodes" && (
        <EpisodesTab podcastId={podcast.id} canWrite={canWrite} />
      )}
      {tab === "seasons" && (
        <SeasonsTab
          podcastId={podcast.id}
          canWrite={canWrite}
          canManage={canManage}
        />
      )}
      {tab === "team" && (
        <TeamTab
          podcastId={podcast.id}
          podcastName={podcast.name}
          role={podcast.userRole}
          onRoleChanged={load}
        />
      )}
      {tab === "stats" && <StatsTab podcastId={podcast.id} />}
      {tab === "settings" && (
        <SettingsTab
          podcast={podcast}
          canWrite={canWrite}
          canManage={canManage}
          onSaved={load}
        />
      )}
    </div>
  );
}

/* ───────────── Épisodes ───────────── */
function EpisodesTab({
  podcastId,
  canWrite,
}: {
  podcastId: string;
  canWrite: boolean;
}) {
  const [episodes, setEpisodes] = useState<Episode[] | null>(null);
  const [filter, setFilter] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setEpisodes(null);
    studioApi<Episode[]>(
      `/creator/podcasts/${podcastId}/episodes${
        filter ? `?status=${filter}` : ""
      }`
    )
      .then(setEpisodes)
      .catch((e) => setError(e.message));
  }, [podcastId, filter]);

  return (
    <div className="space-y-4">
      <div className="flex gap-1.5 flex-wrap">
        {[
          ["", "Tous"],
          ["DRAFT", "Brouillons"],
          ["PENDING_REVIEW", "En validation"],
          ["SCHEDULED", "Programmés"],
          ["PUBLISHED", "Publiés"],
          ["ARCHIVED", "Archivés"],
        ].map(([v, l]) => (
          <button
            key={v}
            type="button"
            onClick={() => setFilter(v)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
              filter === v
                ? "bg-[#18181B] text-[#FFBF00] ring-1 ring-inset ring-[#FFBF00]/30"
                : "bg-[#111113] text-[#A1A1AA] border border-[#1F1F23] hover:text-white"
            }`}
          >
            {l}
          </button>
        ))}
      </div>
      {error && <ErrorBanner message={error} />}
      {!episodes && !error && <Loading />}
      {episodes && (
        <Card className="bg-white dark:bg-[#111113] border-[#E5E7EB] dark:border-[#1F1F23] divide-y divide-[#1C1C20] overflow-hidden">
          {episodes.length === 0 ? (
            <Empty>
              Aucun épisode ici.{" "}
              {canWrite && (
                <Link
                  href={`/studio/podcasts/${podcastId}/episodes/new`}
                  className="text-[#FFBF00] font-semibold hover:underline"
                >
                  Ajouter un épisode
                </Link>
              )}
            </Empty>
          ) : (
            episodes.map((e) => (
              <Link
                key={e.id}
                href={`/studio/episodes/${e.id}/edit`}
                className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-[#141417] transition-colors"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-white truncate">
                    {e.season ? `S${e.season.number} ` : ""}
                    {e.episodeNumber ? `E${e.episodeNumber} • ` : ""}
                    {e.title}
                  </p>
                  <p className="text-xs text-[#71717A] mt-0.5">
                    {e.mediaSources.length === 0
                      ? "Aucune source média"
                      : e.mediaSources
                          .map((m) =>
                            m.provider && m.provider !== "OTHER"
                              ? m.provider
                              : m.type === "VIDEO"
                              ? "Vidéo"
                              : "Audio"
                          )
                          .join(" + ")}
                    {" • "}
                    {e.status === "SCHEDULED" && e.publishedAt
                      ? `prévu le ${new Date(e.publishedAt).toLocaleString(
                          "fr-FR"
                        )}`
                      : `modifié ${timeAgo(e.updatedAt)}`}
                  </p>
                </div>
                <StatusBadge status={e.status} />
              </Link>
            ))
          )}
        </Card>
      )}
    </div>
  );
}

/* ───────────── Saisons ───────────── */
function SeasonsTab({
  podcastId,
  canWrite,
  canManage,
}: {
  podcastId: string;
  canWrite: boolean;
  canManage: boolean;
}) {
  const [seasons, setSeasons] = useState<Season[] | null>(null);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(() => {
    studioApi<Season[]>(`/creator/podcasts/${podcastId}/seasons`)
      .then(setSeasons)
      .catch((e) => setError(e.message));
  }, [podcastId]);
  useEffect(load, [load]);

  const add = async () => {
    setError("");
    try {
      await studioApi(`/creator/podcasts/${podcastId}/seasons`, {
        method: "POST",
        body: { title: title.trim() || undefined },
      });
      setTitle("");
      load();
    } catch (e: any) {
      setError(e.message);
    }
  };
  const remove = async (s: Season) => {
    if (
      !window.confirm(
        `Supprimer la saison ${s.number} ? Ses épisodes sont conservés (sans saison).`
      )
    )
      return;
    try {
      await studioApi(`/creator/seasons/${s.id}`, { method: "DELETE" });
      load();
    } catch (e: any) {
      setError(e.message);
    }
  };

  return (
    <div className="space-y-4">
      {error && <ErrorBanner message={error} />}
      {canWrite && (
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            className={inputCls}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Titre de la nouvelle saison (facultatif)"
            maxLength={200}
          />
          <Btn
            variant="primary"
            className="shrink-0 rounded-xl px-4"
            onClick={add}
          >
            Ajouter une saison
          </Btn>
        </div>
      )}
      {!seasons && !error && <Loading />}
      {seasons && (
        <Card className="bg-white dark:bg-[#111113] border-[#E5E7EB] dark:border-[#1F1F23] divide-y divide-[#1C1C20]">
          {seasons.length === 0 ? (
            <Empty>
              Aucune saison. Les épisodes peuvent aussi exister sans saison.
            </Empty>
          ) : (
            seasons.map((s) => (
              <div
                key={s.id}
                className="p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="font-semibold text-sm text-white">
                    Saison {s.number}
                    {s.title ? ` — ${s.title}` : ""}
                  </p>
                  <p className="text-xs text-[#71717A] mt-0.5">
                    {s._count.episodes} épisode(s)
                  </p>
                </div>
                {canManage && (
                  <Btn variant="danger" onClick={() => remove(s)}>
                    Supprimer
                  </Btn>
                )}
              </div>
            ))
          )}
        </Card>
      )}
    </div>
  );
}

/* ───────────── Équipe ───────────── */
function TeamTab({
  podcastId,
  podcastName,
  role,
  onRoleChanged,
}: {
  podcastId: string;
  podcastName: string;
  role: string;
  onRoleChanged: () => void;
}) {
  const router = useRouter();
  const canManage = ["OWNER", "ADMIN"].includes(role);
  const isOwner = role === "OWNER";
  const [members, setMembers] = useState<Member[] | null>(null);
  const [invites, setInvites] = useState<Invitation[]>([]);

  const [addMode, setAddMode] = useState<"DIRECT" | "INVITE">("DIRECT");

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [directRole, setDirectRole] = useState("EDITOR");
  const [directSuccess, setDirectSuccess] = useState<string | null>(null);
  const [directLoading, setDirectLoading] = useState(false);

  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferQuery, setTransferQuery] = useState("");
  const [transferResults, setTransferResults] = useState<any[]>([]);
  const [transferSearching, setTransferSearching] = useState(false);
  const [transferTarget, setTransferTarget] = useState<any | null>(null);
  const [previousOwnerRole, setPreviousOwnerRole] = useState<
    "ADMIN" | "EDITOR" | "ANALYST" | "REMOVE"
  >("ADMIN");
  const [transferLoading, setTransferLoading] = useState(false);
  const [transferError, setTransferError] = useState("");

  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("EDITOR");
  const [link, setLink] = useState("");
  const [sent, setSent] = useState<boolean | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setMembers(
        await studioApi<Member[]>(`/creator/podcasts/${podcastId}/members`)
      );
      if (canManage)
        setInvites(
          await studioApi<Invitation[]>(
            `/creator/podcasts/${podcastId}/invitations`
          )
        );
    } catch (e: any) {
      setError(e.message);
    }
  }, [podcastId, canManage]);
  useEffect(() => {
    load();
  }, [load]);

  const act = async (fn: () => Promise<unknown>) => {
    setError("");
    try {
      await fn();
      await load();
    } catch (e: any) {
      setError(e.message);
    }
  };

  const handleSearchUsers = async (q: string) => {
    setSearchQuery(q);
    if (!q || q.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const users = await studioApi<any[]>(
        `/creator/users/search?q=${encodeURIComponent(q.trim())}`
      );
      setSearchResults(users || []);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleDirectAdd = async () => {
    if (!selectedUser) return;
    setDirectLoading(true);
    setError("");
    setDirectSuccess(null);
    try {
      const existing = (members || []).find((m) => m.userId === selectedUser.id);
      if (existing) {
        if (existing.role === directRole) {
          setError("Cet utilisateur fait déjà partie de l'équipe avec ce rôle.");
          return;
        }
        await studioApi(`/creator/podcasts/${podcastId}/members/${selectedUser.id}`, {
          method: "PATCH",
          body: { role: directRole },
        });
        setDirectSuccess(
          `Le rôle de ${selectedUser.fullName || selectedUser.email} a été mis à jour.`
        );
      } else {
        await studioApi(`/creator/podcasts/${podcastId}/members`, {
          method: "POST",
          body: { userId: selectedUser.id, role: directRole },
        });
        setDirectSuccess(
          `Utilisateur ${
            selectedUser.fullName || selectedUser.email
          } ajouté avec succès. Ses droits sont immédiatement actifs.`
        );
      }
      setSelectedUser(null);
      setSearchQuery("");
      setSearchResults([]);
      await load();
      setTimeout(() => setDirectSuccess(null), 3000);
    } catch (e: any) {
      setError(e.message || "Erreur lors de l'ajout du membre.");
    } finally {
      setDirectLoading(false);
    }
  };

  const openTransferModal = () => {
    setShowTransferModal(true);
    setTransferQuery("");
    setTransferResults([]);
    setTransferTarget(null);
    setPreviousOwnerRole("ADMIN");
    setTransferError("");
  };

  const handleSearchTransferUsers = async (q: string) => {
    setTransferQuery(q);
    if (transferTarget) setTransferTarget(null);
    if (!q || q.trim().length < 2) {
      setTransferResults([]);
      return;
    }
    setTransferSearching(true);
    try {
      const users = await studioApi<any[]>(
        `/creator/users/search?q=${encodeURIComponent(q.trim())}`
      );
      setTransferResults(users || []);
    } catch {
      setTransferResults([]);
    } finally {
      setTransferSearching(false);
    }
  };

  const handleTransferOwnership = async () => {
    if (!transferTarget) return;
    setTransferLoading(true);
    setTransferError("");
    try {
      await studioApi(`/creator/podcasts/${podcastId}/transfer-ownership`, {
        method: "POST",
        body: {
          newOwnerUserId: transferTarget.id,
          previousOwnerRole,
        },
      });
      setShowTransferModal(false);
      if (previousOwnerRole === "REMOVE") {
        router.push("/studio/podcasts");
        return;
      }
      setDirectSuccess(
        `Propriété transférée à ${transferTarget.fullName || transferTarget.email}.`
      );
      await load();
      onRoleChanged();
    } catch (e: any) {
      setTransferError(e.message || "Impossible de transférer la propriété.");
    } finally {
      setTransferLoading(false);
    }
  };

  const invite = () =>
    act(async () => {
      const r = await studioApi<{
        invitationToken: string;
        emailSent: boolean;
      }>(`/creator/podcasts/${podcastId}/invitations`, {
        method: "POST",
        body: { email, role: inviteRole },
      });
      setSent(r.emailSent);
      setLink(
        `${window.location.origin}/invitations/accept?token=${r.invitationToken}`
      );
      setEmail("");
    });

  const roleOptions = isOwner
    ? ["OWNER", "ADMIN", "EDITOR", "ANALYST"]
    : ["EDITOR", "ANALYST"];

  return (
    <div className="space-y-6">
      {error && <ErrorBanner message={error} />}
      {directSuccess && (
        <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/25 rounded-2xl text-xs text-emerald-300 font-medium">
          {directSuccess}
        </div>
      )}

      {isOwner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] p-4">
          <div>
            <p className="text-sm font-bold text-white">Propriété de l&apos;émission</p>
            <p className="text-xs text-[#71717A] mt-0.5">
              Vous pouvez ajouter un co-propriétaire ci-dessous ou transférer directement la propriété à un autre compte.
            </p>
          </div>
          <button
            type="button"
            onClick={openTransferModal}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-[#222227] border border-[#FFBF00]/35 text-xs font-bold text-[#FFBF00] transition-colors shrink-0"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            Transférer la propriété
          </button>
        </div>
      )}

      <Card className="bg-white dark:bg-[#111113] border-[#E5E7EB] dark:border-[#1F1F23] divide-y divide-[#1C1C20]">
        {!members ? (
          <Loading />
        ) : (
          members.map((m) => {
            const ownerCount = members.filter((x) => x.role === "OWNER").length;
            const isLastOwner = m.role === "OWNER" && ownerCount <= 1;

            return (
              <div
                key={m.userId}
                className="p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-sm text-white">
                      {m.user.fullName || "Utilisateur"}
                    </p>
                    {m.role === "OWNER" && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFBF00]/15 text-[#FFBF00] border border-[#FFBF00]/25">
                        PROPRIÉTAIRE
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#71717A]">{m.user.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  {canManage &&
                  !(m.role === "OWNER" && !isOwner) &&
                  !(m.role === "ADMIN" && !isOwner) ? (
                    <select
                      value={m.role}
                      onChange={(e) => {
                        const newRole = e.target.value;
                        if (isLastOwner && newRole !== "OWNER") {
                          alert(
                            "Le dernier propriétaire ne peut pas changer de rôle. Désignez d'abord un autre propriétaire."
                          );
                          return;
                        }
                        act(() =>
                          studioApi(
                            `/creator/podcasts/${podcastId}/members/${m.userId}`,
                            { method: "PATCH", body: { role: newRole } }
                          )
                        );
                      }}
                      className="bg-[#F8F9FA] dark:bg-[#09090B] border border-[#27272A] rounded-xl px-2.5 py-1.5 text-xs text-white"
                      aria-label={`Rôle de ${m.user.fullName}`}
                    >
                      {roleOptions
                        .concat(roleOptions.includes(m.role) ? [] : [m.role])
                        .map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABELS[r]}
                          </option>
                        ))}
                    </select>
                  ) : (
                    <Badge>{ROLE_LABELS[m.role]}</Badge>
                  )}
                  {canManage &&
                    !(m.role !== "EDITOR" && m.role !== "ANALYST" && !isOwner) && (
                      <Btn
                        variant="danger"
                        disabled={isLastOwner}
                        title={
                          isLastOwner
                            ? "Le dernier propriétaire ne peut pas être retiré"
                            : undefined
                        }
                        onClick={() => {
                          if (
                            window.confirm(
                              `Retirer ${m.user.fullName} de l'équipe ? Ses accès au Studio seront révoqués.`
                            )
                          )
                            act(() =>
                              studioApi(
                                `/creator/podcasts/${podcastId}/members/${m.userId}`,
                                { method: "DELETE" }
                              )
                            );
                        }}
                      >
                        Retirer
                      </Btn>
                    )}
                </div>
              </div>
            );
          })
        )}
      </Card>

      {canManage && (
        <div className="space-y-4">
          <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23]">
            <button
              type="button"
              onClick={() => setAddMode("DIRECT")}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                addMode === "DIRECT"
                  ? "bg-[#18181B] text-[#FFBF00] ring-1 ring-inset ring-[#FFBF00]/25"
                  : "text-[#A1A1AA] hover:text-white"
              }`}
            >
              Ajouter un compte existant
            </button>
            <button
              type="button"
              onClick={() => setAddMode("INVITE")}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                addMode === "INVITE"
                  ? "bg-[#18181B] text-[#FFBF00] ring-1 ring-inset ring-[#FFBF00]/25"
                  : "text-[#A1A1AA] hover:text-white"
              }`}
            >
              Inviter par email
            </button>
          </div>

          {addMode === "DIRECT" && (
            <Card className="bg-white dark:bg-[#111113] border-[#E5E7EB] dark:border-[#1F1F23] p-5 space-y-4">
              <div>
                <h3 className="font-bold text-white text-sm">
                  Ajouter un utilisateur existant
                </h3>
                <p className="text-xs text-[#71717A] mt-0.5">
                  L&apos;accès est activé immédiatement dès l&apos;ajout et une notification lui est envoyée.
                </p>
              </div>

              <div className="space-y-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearchUsers(e.target.value)}
                  placeholder="Rechercher par nom, email ou téléphone…"
                  className={inputCls}
                />
                {searching && (
                  <p className="text-xs text-[#FFBF00]">Recherche en cours…</p>
                )}

                {searchResults.length > 0 && !selectedUser && (
                  <div className="bg-[#F8F9FA] dark:bg-[#09090B] border border-[#27272A] rounded-xl max-h-44 overflow-y-auto divide-y divide-[#1C1C20]">
                    {searchResults.map((u: any) => {
                      const existing = (members || []).find((m) => m.userId === u.id);
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            setSelectedUser(u);
                            setSearchResults([]);
                          }}
                          className="w-full text-left p-3 hover:bg-[#141417] flex items-center justify-between text-xs transition-colors"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-white">
                                {u.fullName || "Utilisateur"}
                              </p>
                              {existing && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#F3F4F6] dark:bg-[#18181B] text-[#6B7280] dark:text-[#A1A1AA] border border-[#27272A]">
                                  Déjà {ROLE_LABELS[existing.role] || existing.role}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#71717A]">
                              {u.email}
                            </p>
                          </div>
                          <span className="text-[#FFBF00] font-semibold">
                            Sélectionner →
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {selectedUser && (
                  <div className="p-3 bg-[#F3F4F6] dark:bg-[#18181B] border border-[#FFBF00]/35 rounded-xl flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-semibold text-white">
                        {selectedUser.fullName || "Utilisateur sélectionné"}
                      </p>
                      <p className="text-[#6B7280] dark:text-[#A1A1AA] text-[11px]">
                        {selectedUser.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedUser(null)}
                      className="text-[#FFBF00] hover:underline font-semibold"
                    >
                      Changer
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <select
                  value={directRole}
                  onChange={(e) => setDirectRole(e.target.value)}
                  className="bg-[#F8F9FA] dark:bg-[#09090B] border border-[#27272A] rounded-xl px-3 py-2 text-xs text-white"
                  aria-label="Rôle"
                >
                  {roleOptions.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>

                <Btn
                  variant="primary"
                  className="rounded-xl px-4"
                  disabled={!selectedUser || directLoading}
                  onClick={handleDirectAdd}
                >
                  {directLoading
                    ? "Ajout en cours…"
                    : "Ajouter immédiatement à l'équipe"}
                </Btn>
              </div>
            </Card>
          )}

          {addMode === "INVITE" && (
            <Card className="bg-white dark:bg-[#111113] border-[#E5E7EB] dark:border-[#1F1F23] p-5 space-y-3">
              <h3 className="font-bold text-white text-sm">
                Inviter une personne sans compte
              </h3>
              <p className="text-xs text-[#71717A]">
                Elle recevra un lien d&apos;invitation par email pour rejoindre l&apos;équipe après inscription.
              </p>
              <div className="flex flex-wrap gap-2">
                <input
                  type="email"
                  className={`${inputCls} flex-1 min-w-[220px]`}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@exemple.com"
                />
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="bg-[#F8F9FA] dark:bg-[#09090B] border border-[#27272A] rounded-xl px-3 text-xs text-white"
                  aria-label="Rôle"
                >
                  {roleOptions.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
                <Btn
                  variant="primary"
                  className="rounded-xl px-4"
                  disabled={!email.includes("@")}
                  onClick={invite}
                >
                  Envoyer l&apos;invitation
                </Btn>
              </div>
              {sent === true && (
                <p className="text-xs text-emerald-400">
                  Email d&apos;invitation envoyé.
                </p>
              )}
              {sent === false && (
                <p className="text-xs text-[#FFBF00]">
                  L&apos;email n&apos;a pas pu être envoyé : transmettez-lui le lien ci-dessous.
                </p>
              )}
              {link && (
                <div className="bg-[#F8F9FA] dark:bg-[#09090B] border border-[#27272A] rounded-xl p-3 text-xs break-all flex items-center justify-between gap-3">
                  <span className="text-[#374151] dark:text-[#D4D4D8]">{link}</span>
                  <Btn onClick={() => navigator.clipboard?.writeText(link)}>
                    Copier
                  </Btn>
                </div>
              )}
            </Card>
          )}

          {invites.length > 0 && (
            <Card className="bg-white dark:bg-[#111113] border-[#E5E7EB] dark:border-[#1F1F23] divide-y divide-[#1C1C20]">
              <p className="p-4 text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
                Invitations en attente
              </p>
              {invites.map((i) => (
                <div
                  key={i.id}
                  className="p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{i.email}</p>
                    <p className="text-xs text-[#71717A]">
                      {ROLE_LABELS[i.role]} • expire le{" "}
                      {new Date(i.expiresAt).toLocaleDateString("fr-FR")}
                    </p>
                  </div>
                  <Btn
                    onClick={() =>
                      act(() =>
                        studioApi(
                          `/creator/podcasts/${podcastId}/invitations/${i.id}`,
                          { method: "DELETE" }
                        )
                      )
                    }
                  >
                    Révoquer
                  </Btn>
                </div>
              ))}
            </Card>
          )}
        </div>
      )}

      {/* Modal Transfert de propriété */}
      {showTransferModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !transferLoading && setShowTransferModal(false)}
        >
          <div
            className="bg-white dark:bg-[#111113] border border-[#27272A] rounded-2xl max-w-lg w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] dark:border-[#1F1F23] pb-3">
              <div className="flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-[#FFBF00]" />
                <h3 className="text-base font-bold text-white">
                  Transférer la propriété
                </h3>
              </div>
              <button
                type="button"
                disabled={transferLoading}
                onClick={() => setShowTransferModal(false)}
                className="p-1 rounded-lg text-[#71717A] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] leading-relaxed">
              Transférez la propriété de <strong className="text-white">{podcastName}</strong> à un membre de l&apos;équipe ou à un autre utilisateur Bamako Podcast.
            </p>

            {(members || []).filter((m) => m.role !== "OWNER").length > 0 &&
              !transferTarget && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
                    Choisir un membre actuel
                  </p>
                  <div className="bg-[#F8F9FA] dark:bg-[#09090B] border border-[#27272A] rounded-xl divide-y divide-[#1C1C20] max-h-40 overflow-y-auto">
                    {(members || [])
                      .filter((m) => m.role !== "OWNER")
                      .map((m) => (
                        <button
                          key={m.userId}
                          type="button"
                          onClick={() =>
                            setTransferTarget({
                              id: m.userId,
                              fullName: m.user.fullName,
                              email: m.user.email,
                            })
                          }
                          className="w-full text-left p-3 hover:bg-[#141417] flex items-center justify-between text-xs transition-colors"
                        >
                          <div>
                            <p className="font-semibold text-white">
                              {m.user.fullName || "Utilisateur"}
                            </p>
                            <p className="text-[11px] text-[#71717A]">{m.user.email}</p>
                          </div>
                          <span className="text-[#FFBF00] font-semibold">
                            Sélectionner →
                          </span>
                        </button>
                      ))}
                  </div>
                </div>
              )}

            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
                {(members || []).filter((m) => m.role !== "OWNER").length > 0
                  ? "Ou rechercher un autre compte"
                  : "Rechercher le nouveau propriétaire"}
              </p>
              {!transferTarget ? (
                <>
                  <input
                    type="text"
                    value={transferQuery}
                    onChange={(e) => handleSearchTransferUsers(e.target.value)}
                    placeholder="Nom, email ou téléphone…"
                    className={inputCls}
                  />
                  {transferSearching && (
                    <p className="text-xs text-[#FFBF00]">Recherche en cours…</p>
                  )}
                  {transferResults.length > 0 && (
                    <div className="bg-[#F8F9FA] dark:bg-[#09090B] border border-[#27272A] rounded-xl max-h-44 overflow-y-auto divide-y divide-[#1C1C20]">
                      {transferResults.map((u: any) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            setTransferTarget(u);
                            setTransferResults([]);
                          }}
                          className="w-full text-left p-3 hover:bg-[#141417] flex items-center justify-between text-xs transition-colors"
                        >
                          <div>
                            <p className="font-semibold text-white">
                              {u.fullName || "Utilisateur"}
                            </p>
                            <p className="text-[11px] text-[#71717A]">{u.email}</p>
                          </div>
                          <span className="text-[#FFBF00] font-semibold">
                            Choisir →
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="p-3 bg-[#F3F4F6] dark:bg-[#18181B] border border-[#FFBF00]/35 rounded-xl flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-white">
                      {transferTarget.fullName || "Utilisateur sélectionné"}
                    </p>
                    <p className="text-[#6B7280] dark:text-[#A1A1AA] text-[11px]">{transferTarget.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTransferTarget(null)}
                    className="text-[#FFBF00] hover:underline font-semibold"
                  >
                    Changer
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA] block">
                Votre rôle après le transfert
              </label>
              <select
                value={previousOwnerRole}
                onChange={(e) => setPreviousOwnerRole(e.target.value as any)}
                className="w-full bg-[#F8F9FA] dark:bg-[#09090B] border border-[#27272A] rounded-xl px-3 py-2.5 text-xs text-white"
              >
                <option value="ADMIN">Administrateur (recommandé)</option>
                <option value="EDITOR">Éditeur</option>
                <option value="ANALYST">Analyste</option>
                <option value="REMOVE">Quitter l&apos;équipe</option>
              </select>
            </div>

            {transferTarget && (
              <div className="p-3.5 bg-[#FFBF00]/10 border border-[#FFBF00]/25 rounded-xl text-xs text-[#E4E4E7]">
                <strong className="text-[#FFBF00]">Confirmation :</strong>{" "}
                {transferTarget.fullName || transferTarget.email} deviendra propriétaire de cette émission.{" "}
                {previousOwnerRole === "REMOVE"
                  ? "Vous serez retiré de l'équipe."
                  : `Votre rôle passera à ${ROLE_LABELS[previousOwnerRole] || previousOwnerRole}.`}
              </div>
            )}

            {transferError && <ErrorBanner message={transferError} />}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5E7EB] dark:border-[#1F1F23]">
              <Btn
                disabled={transferLoading}
                onClick={() => setShowTransferModal(false)}
              >
                Annuler
              </Btn>
              <Btn
                variant="primary"
                className="rounded-xl px-4"
                disabled={!transferTarget || transferLoading}
                onClick={handleTransferOwnership}
              >
                {transferLoading ? "Transfert en cours…" : "Confirmer le transfert"}
              </Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────────── Statistiques ───────────── */
function StatsTab({ podcastId }: { podcastId: string }) {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Analytics | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setData(null);
    studioApi<Analytics>(
      `/creator/podcasts/${podcastId}/analytics?days=${days}`
    )
      .then(setData)
      .catch((e) => setError(e.message));
  }, [podcastId, days]);

  if (error) return <ErrorBanner message={error} />;
  if (!data) return <Loading />;
  const max = Math.max(1, ...data.series.map((d) => d.plays));

  return (
    <div className="space-y-6">
      <div className="inline-flex gap-1 p-1 rounded-xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23]">
        {[7, 30, 90].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDays(d)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              days === d
                ? "bg-[#18181B] text-[#FFBF00] ring-1 ring-inset ring-[#FFBF00]/25"
                : "text-[#A1A1AA] hover:text-white"
            }`}
          >
            {d} jours
          </button>
        ))}
      </div>
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Écoutes"
          value={data.totals.plays.toLocaleString("fr-FR")}
        />
        <StatCard
          label="Écoutes qualifiées"
          value={data.totals.qualifiedPlays.toLocaleString("fr-FR")}
          hint="30 secondes ou plus"
        />
        <StatCard
          label="Temps d'écoute"
          value={`${data.totals.listeningMinutes.toLocaleString("fr-FR")} min`}
        />
        <StatCard
          label="Abonnés"
          value={data.totals.followers.toLocaleString("fr-FR")}
          hint={`+${data.totals.newFollowers} sur la période`}
        />
      </section>
      <Card className="bg-white dark:bg-[#111113] border-[#E5E7EB] dark:border-[#1F1F23] p-5 space-y-3">
        <h3 className="font-bold text-sm text-white">Écoutes par jour</h3>
        {data.series.length === 0 ? (
          <p className="text-xs text-[#71717A]">
            Pas encore d&apos;écoutes sur cette période.
          </p>
        ) : (
          <div
            className="flex items-end gap-1 h-36"
            role="img"
            aria-label="Histogramme des écoutes par jour"
          >
            {data.series.map((d) => (
              <div
                key={d.date}
                className="flex-1 bg-[#FFBF00] rounded-t min-h-[2px] opacity-90 hover:opacity-100 transition-opacity"
                style={{ height: `${(d.plays / max) * 100}%` }}
                title={`${d.date} : ${d.plays} écoute(s)`}
              />
            ))}
          </div>
        )}
      </Card>
      <Card className="bg-white dark:bg-[#111113] border-[#E5E7EB] dark:border-[#1F1F23] divide-y divide-[#1C1C20]">
        <p className="p-4 text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
          Épisodes les plus écoutés
        </p>
        {data.topEpisodes.length === 0 ? (
          <Empty>Aucune donnée.</Empty>
        ) : (
          data.topEpisodes.map((e) => (
            <div
              key={e.episodeId}
              className="p-4 flex items-center justify-between gap-3 text-sm"
            >
              <span className="truncate text-[#E4E4E7]">{e.title}</span>
              <span className="font-mono font-bold text-white">
                {e.plays.toLocaleString("fr-FR")}
              </span>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}

/* ───────────── Paramètres ───────────── */
function SettingsTab({
  podcast,
  canWrite,
  canManage,
  onSaved,
}: {
  podcast: Podcast;
  canWrite: boolean;
  canManage: boolean;
  onSaved: () => Promise<void> | void;
}) {
  const [form, setForm] = useState({
    name: podcast.name,
    description: podcast.description,
    shortDescription: podcast.shortDescription ?? "",
    cover: podcast.cover,
    website: podcast.website ?? "",
    languages: extractLanguageCodes(podcast, "fr"),
  });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  useEffect(() => {
    setForm({
      name: podcast.name,
      description: podcast.description,
      shortDescription: podcast.shortDescription ?? "",
      cover: podcast.cover,
      website: podcast.website ?? "",
      languages: extractLanguageCodes(podcast, "fr"),
    });
  }, [podcast]);

  const save = async (patch?: object) => {
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const { languages: selectedLangs, ...restForm } = form;
      await studioApi(`/creator/podcasts/${podcast.id}`, {
        method: "PATCH",
        body:
          patch ?? {
            ...restForm,
            ...buildLanguagePayload(selectedLangs, "fr"),
            shortDescription: form.shortDescription || undefined,
            website: form.website || undefined,
          },
      });
      setMsg("Modifications enregistrées.");
      await onSaved();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const archive = async () => {
    if (
      !window.confirm(
        "Archiver ce podcast ? Il disparaîtra du catalogue public."
      )
    )
      return;
    setBusy(true);
    try {
      await studioApi(`/creator/podcasts/${podcast.id}`, { method: "DELETE" });
      onSaved();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const set =
    (k: keyof typeof form) => (e: React.ChangeEvent<any>) =>
      setForm({ ...form, [k]: e.target.value });

  return (
    <div className="space-y-6 max-w-2xl">
      {error && <ErrorBanner message={error} />}
      {msg && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-semibold text-emerald-400">
          {msg}
        </div>
      )}
      <Card className="bg-white dark:bg-[#111113] border-[#E5E7EB] dark:border-[#1F1F23] p-5 sm:p-6 space-y-4">
        <Field label="Nom du podcast">
          <input
            className={inputCls}
            value={form.name}
            onChange={set("name")}
            disabled={!canWrite}
            maxLength={200}
          />
        </Field>
        <Field
          label="Description courte"
          hint="Affichée dans les listes (160 caractères conseillés)"
        >
          <input
            className={inputCls}
            value={form.shortDescription}
            onChange={set("shortDescription")}
            disabled={!canWrite}
            maxLength={300}
          />
        </Field>
        <Field label="Description">
          <textarea
            className={inputCls}
            rows={5}
            value={form.description}
            onChange={set("description")}
            disabled={!canWrite}
          />
        </Field>
        <CoverImageUploader
          label="Logo / Image de couverture"
          value={form.cover}
          onChange={(url) => setForm((prev) => ({ ...prev, cover: url }))}
          folder="covers"
          disabled={!canWrite || busy}
          onUploadingChange={setUploadingCover}
        />
        <div className="space-y-4">
          <Field label="Langues de l'émission">
            <LanguageMultiSelect
              value={form.languages}
              onChange={(next) => setForm((prev) => ({ ...prev, languages: next }))}
              disabled={!canWrite}
            />
          </Field>
          <Field label="Site web">
            <input
              className={inputCls}
              value={form.website}
              onChange={set("website")}
              disabled={!canWrite}
              placeholder="https://"
            />
          </Field>
        </div>
        {canWrite && (
          <Btn
            variant="primary"
            className="rounded-xl px-5 py-2.5"
            disabled={busy || uploadingCover || !form.name.trim() || !form.description.trim()}
            onClick={() => save()}
          >
            Enregistrer
          </Btn>
        )}
      </Card>

      {canWrite && podcast.status !== "SUSPENDED" && (
        <Card className="bg-white dark:bg-[#111113] border-[#E5E7EB] dark:border-[#1F1F23] p-5 space-y-3">
          <h3 className="font-bold text-sm text-white">Visibilité</h3>
          <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">
            {podcast.status === "PUBLISHED" &&
              "Votre podcast est visible dans le catalogue."}
            {podcast.status === "UNLISTED" &&
              "Votre podcast n'apparaît pas dans le catalogue, mais reste accessible par son lien."}
            {podcast.status === "DRAFT" &&
              "Votre podcast n'est pas encore visible."}
            {podcast.status === "ARCHIVED" && "Votre podcast est archivé."}
            {podcast.status === "PENDING_REVIEW" &&
              "En attente de validation par l'équipe."}
          </p>
          <div className="flex flex-wrap gap-2">
            {podcast.status !== "PUBLISHED" &&
              podcast.status !== "PENDING_REVIEW" && (
                <Btn
                  variant="primary"
                  className="rounded-xl"
                  disabled={busy}
                  onClick={() => save({ status: "PUBLISHED" })}
                >
                  Publier le podcast
                </Btn>
              )}
            {podcast.status === "PUBLISHED" && (
              <Btn
                className="rounded-xl"
                disabled={busy}
                onClick={() => save({ status: "UNLISTED" })}
              >
                Retirer du catalogue (lien privé)
              </Btn>
            )}
            {podcast.status !== "DRAFT" &&
              podcast.status !== "PENDING_REVIEW" && (
                <Btn
                  className="rounded-xl"
                  disabled={busy}
                  onClick={() => save({ status: "DRAFT" })}
                >
                  Repasser en brouillon
                </Btn>
              )}
          </div>
        </Card>
      )}

      {podcast.userRole === "OWNER" && podcast.status !== "ARCHIVED" && (
        <Card className="bg-white dark:bg-[#111113] p-5 space-y-3 border-red-500/25">
          <h3 className="font-bold text-sm text-red-400">Zone sensible</h3>
          <Btn
            variant="danger"
            className="rounded-xl"
            disabled={busy}
            onClick={archive}
          >
            Archiver ce podcast
          </Btn>
        </Card>
      )}
      {!canManage && (
        <p className="text-xs text-[#71717A]">
          Votre rôle ne permet pas de gérer l&apos;équipe de ce podcast.
        </p>
      )}
    </div>
  );
}
