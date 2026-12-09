"use client";

import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  FileText,
  Upload,
  Sparkles,
  Check,
  Edit2,
  Clock,
  User,
  ChevronLeft,
  Loader2,
  X,
  Volume2,
} from "lucide-react";
import { getAccessToken } from "@/lib/token";
import { API_BASE_URL } from "@/lib/api";
import { inputCls } from "@/components/studio/bits";

export default function EpisodeTranscriptEditorPage() {
  const params = useParams();
  const episodeId = params.id as string;

  const [transcript, setTranscript] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeSegmentId, setActiveSegmentId] = useState<string | null>(null);
  const [editingSegmentId, setEditingSegmentId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [editSpeaker, setEditSpeaker] = useState("");
  const [srtContent, setSrtContent] = useState("");
  const [showImportModal, setShowImportModal] = useState(false);
  const [message, setMessage] = useState("");

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioUrl, setAudioUrl] = useState<string>("");
  const [currentTimeMs, setCurrentTimeMs] = useState(0);

  const fetchTranscript = () => {
    const token = getAccessToken();
    if (!token) {
      setLoading(false);
      return;
    }

    fetch(`${API_BASE_URL}/episodes/${episodeId}/transcript`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setTranscript(json.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchTranscript();
    const token = getAccessToken();
    if (token) {
      fetch(`${API_BASE_URL}/creator/episodes/${episodeId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => res.json())
        .then((json) => {
          const ep = json?.data;
          if (ep?.mediaSources) {
            const audioSource =
              ep.mediaSources.find(
                (s: any) => s.type === "AUDIO" && s.isPrimaryAudio
              ) ||
              ep.mediaSources.find((s: any) => s.type === "AUDIO") ||
              ep.mediaSources[0];
            if (audioSource?.externalUrl) {
              setAudioUrl(audioSource.externalUrl);
            }
          }
        })
        .catch(() => {});
    }
  }, [episodeId]);

  const handleTimeUpdate = () => {
    if (!audioRef.current) return;
    const ms = Math.round(audioRef.current.currentTime * 1000);
    setCurrentTimeMs(ms);

    if (transcript?.segments) {
      const currentSeg = transcript.segments.find(
        (s: any) => ms >= s.startTimeMs && ms <= s.endTimeMs
      );
      if (currentSeg && currentSeg.id !== activeSegmentId) {
        setActiveSegmentId(currentSeg.id);
      }
    }
  };

  const handleSeek = (startTimeMs: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = startTimeMs / 1000;
      audioRef.current.play();
    }
  };

  const handleImportSrt = async () => {
    const token = getAccessToken();
    if (!token || !srtContent) return;

    try {
      const res = await fetch(
        `${API_BASE_URL}/creator/episodes/${episodeId}/transcripts/import`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ fileContent: srtContent, languageCode: "fr" }),
        }
      );
      const json = await res.json();
      if (json.success) {
        setShowImportModal(false);
        setSrtContent("");
        setMessage("Transcription importée avec succès.");
        fetchTranscript();
      } else {
        setMessage(json.message || "Impossible d'importer ce fichier.");
      }
    } catch {
      setMessage("Erreur lors de l'importation du fichier.");
    }
  };

  const handleGenerate = async () => {
    const token = getAccessToken();
    if (!token) return;

    try {
      const res = await fetch(
        `${API_BASE_URL}/creator/episodes/${episodeId}/transcripts/generate`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ languageCode: "fr" }),
        }
      );
      const json = await res.json();
      if (json.success) {
        setMessage("Génération automatique lancée en arrière-plan…");
        setTimeout(() => fetchTranscript(), 3000);
      }
    } catch {}
  };

  const handleSaveSegment = async (segmentId: string) => {
    const token = getAccessToken();
    if (!token) return;

    try {
      await fetch(
        `${API_BASE_URL}/creator/transcripts/segments/${segmentId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ text: editText, speakerLabel: editSpeaker }),
        }
      );
      setEditingSegmentId(null);
      fetchTranscript();
    } catch {}
  };

  const formatTime = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  if (loading) {
    return (
      <div className="flex h-[55vh] flex-col items-center justify-center gap-3 text-xs text-[#6B7280] dark:text-[#A1A1AA]">
        <Loader2 className="w-7 h-7 text-[#FFBF00] animate-spin" />
        <span>Chargement de l&apos;éditeur de transcription…</span>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#1F1F23] pb-5">
        <div className="space-y-1.5">
          <Link
            href={`/studio/episodes/${episodeId}/edit`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] dark:text-[#A1A1AA] hover:text-white transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Retour à l&apos;épisode</span>
          </Link>
          <div className="flex items-center gap-2 text-[#FFBF00]">
            <FileText className="w-5 h-5" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Transcription & Sous-titres
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-headline font-bold tracking-tight text-white">
            Éditeur de transcription synchronisé
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#A1A1AA] max-w-2xl">
            Corrigez le texte, identifiez les intervenants et vérifiez la synchronisation temporelle pour améliorer l&apos;accessibilité de votre épisode.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowImportModal(true)}
            className="px-4 py-2.5 rounded-xl bg-white dark:bg-[#141417] hover:bg-[#18181B] border border-[#27272A] text-white text-xs font-semibold flex items-center gap-2 transition-colors"
          >
            <Upload className="w-4 h-4 text-[#FFBF00]" />
            <span>Importer SRT / VTT</span>
          </button>

          <button
            type="button"
            onClick={handleGenerate}
            className="px-4 py-2.5 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] text-xs font-bold flex items-center gap-2 transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>Générer automatiquement</span>
          </button>
        </div>
      </div>

      {message && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#FFBF00]/10 border border-[#FFBF00]/25 px-4 py-3 text-xs font-semibold text-[#FFBF00]">
          <span>{message}</span>
          <button
            type="button"
            onClick={() => setMessage("")}
            className="p-1 hover:text-white"
            aria-label="Fermer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sticky Audio Player */}
        <div className="lg:col-span-4 lg:sticky lg:top-24">
          <div className="rounded-2xl bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-[#FFBF00]" />
                <span>Lecteur synchronisé</span>
              </h2>
              <span className="text-xs font-mono text-[#FFBF00] bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] px-2.5 py-0.5 rounded-lg">
                {formatTime(currentTimeMs)}
              </span>
            </div>

            <audio
              ref={audioRef}
              src={audioUrl || undefined}
              onTimeUpdate={handleTimeUpdate}
              controls
              className="w-full"
            />

            <p className="text-[11px] text-[#71717A] leading-relaxed">
              Cliquez sur un horodatage dans la colonne de droite pour sauter instantanément au passage correspondant.
            </p>
          </div>
        </div>

        {/* Segments List */}
        <div className="lg:col-span-8 space-y-3">
          {!transcript ||
          !transcript.segments ||
          transcript.segments.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#111113] border border-dashed border-[#27272A] p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] flex items-center justify-center mx-auto">
                <FileText className="w-5 h-5 text-[#71717A]" />
              </div>
              <p className="text-sm font-semibold text-white">
                Aucune transcription disponible
              </p>
              <p className="text-xs text-[#71717A] max-w-md mx-auto">
                Importez un fichier SRT/VTT existant ou lancez la génération automatique pour créer les segments synchronisés.
              </p>
            </div>
          ) : (
            transcript.segments.map((seg: any) => {
              const isActive = activeSegmentId === seg.id;
              const isEditing = editingSegmentId === seg.id;

              return (
                <div
                  key={seg.id}
                  className={`rounded-2xl border p-4 space-y-2.5 transition-colors ${
                    isActive
                      ? "bg-[#18181B] border-[#FFBF00]/50"
                      : "bg-[#111113] border-[#1F1F23] hover:border-[#2E2E35]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => handleSeek(seg.startTimeMs)}
                      className="inline-flex items-center gap-1.5 text-[#FFBF00] font-mono font-semibold hover:underline"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>
                        {formatTime(seg.startTimeMs)} –{" "}
                        {formatTime(seg.endTimeMs)}
                      </span>
                    </button>

                    <div className="flex items-center gap-2">
                      {seg.speakerLabel && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F3F4F6] dark:bg-[#18181B] border border-[#27272A] text-[11px] font-medium text-[#374151] dark:text-[#D4D4D8]">
                          <User className="w-3 h-3 text-[#FFBF00]" />
                          <span>{seg.speakerLabel}</span>
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setEditingSegmentId(seg.id);
                          setEditText(seg.text);
                          setEditSpeaker(seg.speakerLabel || "");
                        }}
                        className="p-1.5 rounded-lg text-[#71717A] hover:text-white hover:bg-[#222227] transition-colors"
                        aria-label="Modifier le segment"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="space-y-3 pt-2 border-t border-[#E5E7EB] dark:border-[#1F1F23]">
                      <input
                        type="text"
                        placeholder="Nom de l'intervenant (ex : Mohamed Traoré)"
                        value={editSpeaker}
                        onChange={(e) => setEditSpeaker(e.target.value)}
                        className={inputCls}
                      />
                      <textarea
                        rows={3}
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        className={inputCls}
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingSegmentId(null)}
                          className="px-3.5 py-2 rounded-xl text-xs font-medium text-[#6B7280] dark:text-[#A1A1AA] hover:text-white hover:bg-[#18181B]"
                        >
                          Annuler
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveSegment(seg.id)}
                          className="px-4 py-2 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] text-xs font-bold flex items-center gap-1.5"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Sauvegarder</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-[#E4E4E7] leading-relaxed">
                      {seg.text}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Import SRT/VTT Modal */}
      {showImportModal && (
        <div
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) setShowImportModal(false);
          }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#111113] border border-[#27272A] rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                Importer des sous-titres (SRT / VTT)
              </h3>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="p-1.5 rounded-lg text-[#6B7280] dark:text-[#A1A1AA] hover:text-white hover:bg-[#18181B]"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={8}
              placeholder="Collez ici le contenu de votre fichier SRT ou WEBVTT..."
              value={srtContent}
              onChange={(e) => setSrtContent(e.target.value)}
              className={`${inputCls} font-mono text-xs`}
            />
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#6B7280] dark:text-[#A1A1AA] hover:text-white hover:bg-[#18181B]"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleImportSrt}
                disabled={!srtContent.trim()}
                className="px-5 py-2 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] text-xs font-bold disabled:opacity-50"
              >
                Importer & traiter
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
