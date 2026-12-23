"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Heart,
  Loader2,
  LogIn,
  MessageCircle,
  Send,
  Trash2,
  X,
} from "lucide-react";
import {
  createClipComment,
  deleteClipComment,
  fetchClipComments,
  formatCompactCount,
  formatRelativeCommentTime,
  insertClipComment,
  QUICK_COMMENT_EMOJIS,
  removeClipComment,
  toggleClipCommentLike,
  updateClipCommentLike,
  type ClipCommentDTO,
  type ClipDTO,
} from "@/lib/clips";
import { useAuthStore } from "@/store/authStore";

interface ClipCommentsDrawerProps {
  clip: ClipDTO | null;
  open: boolean;
  onClose: () => void;
  onCommentsCountChange: (clipId: string, nextCount: number) => void;
  onRequireAuth: (reason: string) => void;
  onShowToast: (message: string) => void;
}

function AuthorAvatar({
  name,
  avatar,
  size = "md",
}: {
  name: string;
  avatar?: string | null;
  size?: "sm" | "md";
}) {
  const dim = size === "sm" ? "h-7 w-7 text-[11px]" : "h-9 w-9 text-xs";
  const initial = (name || "A").trim().charAt(0).toUpperCase();

  if (avatar) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={avatar}
        alt={name}
        className={`${dim} rounded-full object-cover border border-[#E5E7EB] dark:border-[#2B2B2B] shrink-0`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${dim} flex items-center justify-center rounded-full bg-[#FFFBEB] dark:bg-[#231D0B] border border-[#FFBF00]/40 font-extrabold text-[#B78103] dark:text-[#FFBF00] shrink-0`}
    >
      {initial}
    </span>
  );
}

export function ClipCommentsDrawer({
  clip,
  open,
  onClose,
  onCommentsCountChange,
  onRequireAuth,
  onShowToast,
}: ClipCommentsDrawerProps) {
  const { isAuthenticated } = useAuthStore();

  const [comments, setComments] = useState<ClipCommentDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());
  const [expandedReplyIds, setExpandedReplyIds] = useState<Set<string>>(new Set());
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<{ parentId: string; authorName: string } | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const clipId = clip?.id ?? null;

  // Ferme avec Échap
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  // Charge les commentaires à l'ouverture ou lors d'un changement de clip
  useEffect(() => {
    if (!open || !clipId) return;
    let cancelled = false;

    setIsLoading(true);
    setComments([]);
    setNextCursor(null);
    setReplyTo(null);
    setExpandedReplyIds(new Set());
    setTotal(clip?.commentsCount ?? 0);

    fetchClipComments(clipId, { limit: 20 }).then((res) => {
      if (cancelled) return;
      setComments(res.items);
      setNextCursor(res.nextCursor);
      setTotal(res.total);
      onCommentsCountChange(clipId, res.total);
      setIsLoading(false);
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, clipId]);

  const handleLoadMore = useCallback(async () => {
    if (!clipId || !nextCursor || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const res = await fetchClipComments(clipId, { limit: 20, cursor: nextCursor });
      setComments((prev) => {
        const seen = new Set(prev.map((c) => c.id));
        const added = res.items.filter((c) => !seen.has(c.id));
        return [...prev, ...added];
      });
      setNextCursor(res.nextCursor);
      if (res.total > 0) {
        setTotal(res.total);
      }
    } finally {
      setIsLoadingMore(false);
    }
  }, [clipId, nextCursor, isLoadingMore]);

  const handleToggleLike = useCallback(
    async (comment: ClipCommentDTO) => {
      if (!clipId) return;
      if (!isAuthenticated) {
        onRequireAuth("aimer ce commentaire");
        return;
      }

      const prevLiked = comment.liked;
      const prevCount = comment.likesCount;
      const optimisticLiked = !prevLiked;
      const optimisticCount = Math.max(0, prevCount + (optimisticLiked ? 1 : -1));

      setComments((prev) =>
        updateClipCommentLike(prev, comment.id, optimisticLiked, optimisticCount)
      );

      try {
        const res = await toggleClipCommentLike(clipId, comment.id);
        setComments((prev) => updateClipCommentLike(prev, comment.id, res.liked, res.likesCount));
      } catch {
        setComments((prev) => updateClipCommentLike(prev, comment.id, prevLiked, prevCount));
        onShowToast("Impossible de mettre à jour ton J'aime");
      }
    },
    [clipId, isAuthenticated, onRequireAuth, onShowToast]
  );

  const handleDelete = useCallback(
    async (commentId: string) => {
      if (!clipId || deletingIds.has(commentId)) return;
      setDeletingIds((prev) => new Set(prev).add(commentId));
      try {
        const res = await deleteClipComment(clipId, commentId);
        setComments((prev) => removeClipComment(prev, commentId));
        setTotal(res.commentsCount);
        onCommentsCountChange(clipId, res.commentsCount);
        onShowToast("Commentaire supprimé");
      } catch {
        onShowToast("Impossible de supprimer ce commentaire");
      } finally {
        setDeletingIds((prev) => {
          const next = new Set(prev);
          next.delete(commentId);
          return next;
        });
      }
    },
    [clipId, deletingIds, onCommentsCountChange, onShowToast]
  );

  const handleStartReply = useCallback(
    (parentId: string, authorName: string) => {
      if (!isAuthenticated) {
        onRequireAuth("répondre à ce commentaire");
        return;
      }
      setReplyTo({ parentId, authorName });
      requestAnimationFrame(() => inputRef.current?.focus());
    },
    [isAuthenticated, onRequireAuth]
  );

  const handleQuickEmoji = useCallback(
    (emoji: string) => {
      if (!isAuthenticated) {
        onRequireAuth("commenter ce clip");
        return;
      }
      setDraft((prev) => `${prev}${prev && !prev.endsWith(" ") ? " " : ""}${emoji} `);
      requestAnimationFrame(() => inputRef.current?.focus());
    },
    [isAuthenticated, onRequireAuth]
  );

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!clipId || isSubmitting) return;
      if (!isAuthenticated) {
        onRequireAuth("commenter ce clip");
        return;
      }
      const trimmed = draft.trim();
      if (!trimmed) return;

      setIsSubmitting(true);
      try {
        const res = await createClipComment(clipId, {
          content: trimmed,
          parentId: replyTo?.parentId ?? null,
        });
        setComments((prev) => insertClipComment(prev, res.comment));
        if (replyTo?.parentId) {
          setExpandedReplyIds((prev) => new Set(prev).add(replyTo.parentId));
        }
        const nextCount = res.commentsCount > 0 ? res.commentsCount : total + 1;
        setTotal(nextCount);
        onCommentsCountChange(clipId, nextCount);
        setDraft("");
        setReplyTo(null);
      } catch {
        onShowToast("Impossible de publier ton commentaire");
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      clipId,
      draft,
      isAuthenticated,
      isSubmitting,
      onCommentsCountChange,
      onRequireAuth,
      onShowToast,
      replyTo,
      total,
    ]
  );

  const toggleRepliesExpanded = useCallback((commentId: string) => {
    setExpandedReplyIds((prev) => {
      const next = new Set(prev);
      if (next.has(commentId)) next.delete(commentId);
      else next.add(commentId);
      return next;
    });
  }, []);

  if (!open || !clip) return null;

  const displayCount = Math.max(total, comments.length);

  return (
    <>
      {/* Fond sombre mobile uniquement */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px] lg:hidden animate-fade-in"
      />

      {/* Panneau : tiroir depuis le bas sur mobile, panneau latéral à droite sur desktop */}
      <aside
        role="dialog"
        aria-label="Commentaires du clip"
        className="fixed inset-x-0 bottom-0 z-50 flex h-[74vh] max-h-[640px] flex-col rounded-t-3xl border-t border-[#E5E7EB] dark:border-[#262626] bg-white dark:bg-[#121212] text-[#0B0B0B] dark:text-white shadow-2xl animate-bko-sheet-up lg:static lg:z-30 lg:h-full lg:max-h-none lg:w-[400px] xl:w-[430px] lg:shrink-0 lg:rounded-none lg:border-t-0 lg:border-l lg:shadow-none lg:animate-bko-panel-in"
      >
        {/* Poignée mobile */}
        <div className="flex justify-center pt-2.5 pb-1 lg:hidden">
          <span className="h-1 w-10 rounded-full bg-[#D1D5DB] dark:bg-[#333333]" />
        </div>

        {/* En-tête */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#E5E7EB] dark:border-[#242424]">
          <div className="flex items-center gap-2 min-w-0">
            <MessageCircle className="h-4 w-4 text-[#E5A800] dark:text-[#FFBF00] shrink-0" />
            <h2 className="text-sm font-extrabold tracking-tight truncate">
              {displayCount > 0
                ? `${formatCompactCount(displayCount)} commentaire${displayCount > 1 ? "s" : ""}`
                : "Commentaires"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer les commentaires"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#6B7280] dark:text-[#9A9A9A] hover:bg-[#F3F4F6] dark:hover:bg-[#222222] hover:text-[#0B0B0B] dark:hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Liste des commentaires */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
          {isLoading ? (
            <div className="flex h-40 flex-col items-center justify-center gap-2 text-[#6B7280] dark:text-[#9A9A9A]">
              <Loader2 className="h-6 w-6 animate-spin text-[#FFBF00]" />
              <span className="text-xs font-medium">Chargement des commentaires…</span>
            </div>
          ) : comments.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center text-center px-6 space-y-2">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFFBEB] dark:bg-[#1C180B] border border-[#FFBF00]/30 text-[#E5A800] dark:text-[#FFBF00]">
                <MessageCircle className="h-5 w-5" />
              </div>
              <p className="text-sm font-bold">Aucun commentaire pour l&apos;instant</p>
              <p className="text-xs text-[#6B7280] dark:text-[#9A9A9A]">
                Sois le premier à réagir à ce clip.
              </p>
            </div>
          ) : (
            <>
              {comments.map((comment) => {
                const replyCount = Math.max(comment.repliesCount, comment.replies.length);
                const isExpanded = expandedReplyIds.has(comment.id);
                const isDeleting = deletingIds.has(comment.id);

                return (
                  <div key={comment.id} className="space-y-2.5">
                    {/* Commentaire racine */}
                    <div className="flex items-start gap-2.5">
                      <AuthorAvatar name={comment.author.name} avatar={comment.author.avatar} />

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold truncate max-w-[180px]">
                            {comment.author.name}
                          </span>
                          <span className="text-[11px] text-[#6B7280] dark:text-[#8E8E8E]">
                            {formatRelativeCommentTime(comment.createdAt)}
                          </span>
                        </div>

                        <p className="text-xs sm:text-[13px] leading-relaxed text-[#1F2937] dark:text-[#E5E5E5] whitespace-pre-wrap break-words">
                          {comment.content}
                        </p>

                        <div className="flex items-center gap-3.5 pt-0.5">
                          <button
                            type="button"
                            onClick={() => handleStartReply(comment.id, comment.author.name)}
                            className="text-[11px] font-bold text-[#6B7280] dark:text-[#9A9A9A] hover:text-[#0B0B0B] dark:hover:text-white transition-colors"
                          >
                            Répondre
                          </button>

                          {comment.canDelete && (
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => handleDelete(comment.id)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#DC2626] dark:text-[#F87171] hover:underline disabled:opacity-50"
                            >
                              {isDeleting ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Trash2 className="h-3 w-3" />
                              )}
                              <span>Supprimer</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* J'aime par commentaire */}
                      <button
                        type="button"
                        onClick={() => handleToggleLike(comment)}
                        aria-label={comment.liked ? "Retirer le J'aime" : "Aimer ce commentaire"}
                        aria-pressed={comment.liked}
                        className="flex flex-col items-center gap-0.5 pt-0.5 pl-1 shrink-0 text-[#6B7280] dark:text-[#9A9A9A] hover:text-[#EF4444] transition-colors"
                      >
                        <Heart
                          className={`h-4 w-4 ${
                            comment.liked ? "fill-[#EF4444] text-[#EF4444]" : ""
                          }`}
                        />
                        {comment.likesCount > 0 && (
                          <span className="text-[10px] font-bold tabular-nums">
                            {formatCompactCount(comment.likesCount)}
                          </span>
                        )}
                      </button>
                    </div>

                    {/* Fil de réponses repliable / dépliable */}
                    {replyCount > 0 && comment.replies.length > 0 && (
                      <div className="pl-11 space-y-2.5">
                        <button
                          type="button"
                          onClick={() => toggleRepliesExpanded(comment.id)}
                          className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#6B7280] dark:text-[#9A9A9A] hover:text-[#0B0B0B] dark:hover:text-white transition-colors"
                        >
                          <span className="h-px w-5 bg-[#D1D5DB] dark:bg-[#333333]" />
                          <span>
                            {isExpanded
                              ? "Masquer les réponses"
                              : `Voir ${replyCount} réponse${replyCount > 1 ? "s" : ""}`}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </button>

                        {isExpanded && (
                          <div className="space-y-3 pt-0.5">
                            {comment.replies.map((reply) => {
                              const isDeletingReply = deletingIds.has(reply.id);
                              return (
                                <div key={reply.id} className="flex items-start gap-2">
                                  <AuthorAvatar
                                    name={reply.author.name}
                                    avatar={reply.author.avatar}
                                    size="sm"
                                  />
                                  <div className="flex-1 min-w-0 space-y-0.5">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="text-xs font-bold truncate max-w-[150px]">
                                        {reply.author.name}
                                      </span>
                                      <span className="text-[10px] text-[#6B7280] dark:text-[#8E8E8E]">
                                        {formatRelativeCommentTime(reply.createdAt)}
                                      </span>
                                    </div>
                                    <p className="text-xs leading-relaxed text-[#1F2937] dark:text-[#E5E5E5] whitespace-pre-wrap break-words">
                                      {reply.content}
                                    </p>
                                    {reply.canDelete && (
                                      <button
                                        type="button"
                                        disabled={isDeletingReply}
                                        onClick={() => handleDelete(reply.id)}
                                        className="inline-flex items-center gap-1 pt-0.5 text-[11px] font-semibold text-[#DC2626] dark:text-[#F87171] hover:underline disabled:opacity-50"
                                      >
                                        {isDeletingReply ? (
                                          <Loader2 className="h-3 w-3 animate-spin" />
                                        ) : (
                                          <Trash2 className="h-3 w-3" />
                                        )}
                                        <span>Supprimer</span>
                                      </button>
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleLike(reply)}
                                    aria-label={
                                      reply.liked ? "Retirer le J'aime" : "Aimer cette réponse"
                                    }
                                    aria-pressed={reply.liked}
                                    className="flex flex-col items-center gap-0.5 pt-0.5 pl-1 shrink-0 text-[#6B7280] dark:text-[#9A9A9A] hover:text-[#EF4444] transition-colors"
                                  >
                                    <Heart
                                      className={`h-3.5 w-3.5 ${
                                        reply.liked ? "fill-[#EF4444] text-[#EF4444]" : ""
                                      }`}
                                    />
                                    {reply.likesCount > 0 && (
                                      <span className="text-[10px] font-bold tabular-nums">
                                        {formatCompactCount(reply.likesCount)}
                                      </span>
                                    )}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {nextCursor && (
                <div className="pt-1 flex justify-center">
                  <button
                    type="button"
                    disabled={isLoadingMore}
                    onClick={handleLoadMore}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] dark:border-[#2A2A2A] px-4 py-1.5 text-xs font-bold text-[#4B5563] dark:text-[#B8B8B8] hover:border-[#FFBF00] hover:text-[#0B0B0B] dark:hover:text-white transition-colors disabled:opacity-50"
                  >
                    {isLoadingMore && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FFBF00]" />}
                    <span>Charger plus de commentaires</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Barre fixe en bas : émojis rapides + indicateur réponse + champ saisie */}
        <div className="border-t border-[#E5E7EB] dark:border-[#242424] bg-white dark:bg-[#121212] px-3.5 pt-2.5 pb-3.5 space-y-2">
          {/* Raccourcis émojis rapides */}
          <div className="flex items-center justify-between gap-1">
            {QUICK_COMMENT_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => handleQuickEmoji(emoji)}
                aria-label={`Ajouter l'émoji ${emoji}`}
                className="flex-1 flex items-center justify-center rounded-xl py-1 text-lg hover:bg-[#F3F4F6] dark:hover:bg-[#222222] active:scale-95 transition-all"
              >
                {emoji}
              </button>
            ))}
          </div>

          {/* Indicateur « Réponse à [Nom] × » */}
          {replyTo && (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F3F4F6] dark:bg-[#1C1C1C] px-3 py-1.5 text-xs">
              <span className="truncate text-[#4B5563] dark:text-[#B8B8B8]">
                Réponse à <strong className="text-[#0B0B0B] dark:text-white">{replyTo.authorName}</strong>
              </span>
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                aria-label="Annuler la réponse"
                className="flex h-5 w-5 items-center justify-center rounded-full text-[#6B7280] hover:text-[#0B0B0B] dark:hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Formulaire ou invite de connexion */}
          {isAuthenticated ? (
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={
                  replyTo
                    ? `Répondre à ${replyTo.authorName}…`
                    : "Ajouter un commentaire…"
                }
                maxLength={500}
                className="flex-1 rounded-full border border-[#E5E7EB] dark:border-[#2B2B2B] bg-[#F8F9FA] dark:bg-[#1A1A1A] px-4 py-2.5 text-xs sm:text-sm text-[#0B0B0B] dark:text-white placeholder:text-[#6B7280] dark:placeholder:text-[#8A8A8A] focus:outline-none focus:border-[#FFBF00] transition-colors"
              />
              <button
                type="submit"
                disabled={isSubmitting || !draft.trim()}
                aria-label="Envoyer le commentaire"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] shadow-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </form>
          ) : (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] dark:border-[#262626] bg-[#F8F9FA] dark:bg-[#181818] px-3.5 py-2.5">
              <span className="text-xs font-medium text-[#4B5563] dark:text-[#B8B8B8]">
                Connecte-toi pour participer à la discussion
              </span>
              <button
                type="button"
                onClick={() => onRequireAuth("commenter ce clip")}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-extrabold text-xs px-3.5 py-1.5 transition-colors"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Se connecter</span>
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
