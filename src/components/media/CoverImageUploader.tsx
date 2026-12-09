"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Image as ImageIcon,
  Link2,
  Loader2,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { fetchApi } from "@/lib/api";

const ALLOWED_IMAGE_MIMES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];
const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 Mo

function resolveImageMime(file: File): string {
  const raw = (file.type || "").toLowerCase();
  if (ALLOWED_IMAGE_MIMES.includes(raw)) return raw;
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  if (ext === "gif") return "image/gif";
  return raw;
}

export async function uploadImageFile(
  file: File,
  folder: "covers" | "banners" | "avatars" = "covers"
): Promise<string> {
  if (!file || file.size <= 0) {
    throw new Error("Le fichier sélectionné est vide.");
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error("L'image dépasse la taille maximale de 10 Mo.");
  }
  const mimeType = resolveImageMime(file);
  if (!ALLOWED_IMAGE_MIMES.includes(mimeType)) {
    throw new Error("Format non supporté. Utilisez JPG, PNG, WebP ou GIF.");
  }

  const initRes = await fetchApi<{ uploadUrl: string; publicUrl: string }>(
    "/media/images/upload-url",
    {
      method: "POST",
      body: JSON.stringify({
        mimeType,
        sizeBytes: file.size,
        folder,
      }),
    }
  );

  if (!initRes.success || !initRes.data?.uploadUrl || !initRes.data?.publicUrl) {
    throw new Error(
      initRes.message || "Impossible de préparer l'envoi de l'image."
    );
  }

  const putRes = await fetch(initRes.data.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": mimeType },
    body: file,
  });

  if (!putRes.ok) {
    throw new Error(`Échec de l'envoi vers le stockage (HTTP ${putRes.status}).`);
  }

  return initRes.data.publicUrl;
}

export interface CoverImageUploaderProps {
  value: string;
  onChange: (url: string) => void;
  folder?: "covers" | "banners" | "avatars";
  aspect?: "square" | "banner";
  label?: string;
  hint?: string;
  required?: boolean;
  disabled?: boolean;
  compact?: boolean;
  allowClear?: boolean;
  urlPlaceholder?: string;
  onUploadingChange?: (uploading: boolean) => void;
  onUploaded?: (publicUrl: string) => Promise<void> | void;
  className?: string;
}

export function CoverImageUploader({
  value,
  onChange,
  folder = "covers",
  aspect = "square",
  label,
  hint,
  required = false,
  disabled = false,
  compact = false,
  allowClear,
  urlPlaceholder,
  onUploadingChange,
  onUploaded,
  className = "",
}: CoverImageUploaderProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [justUploaded, setJustUploaded] = useState(false);

  const canClear = allowClear ?? !required;

  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

  const setUploadingState = (next: boolean) => {
    setUploading(next);
    onUploadingChange?.(next);
  };

  const handleFile = async (file: File) => {
    if (disabled || uploading) return;
    setError(null);
    setJustUploaded(false);

    const previewUrl = URL.createObjectURL(file);
    setLocalPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return previewUrl;
    });

    setUploadingState(true);
    try {
      const publicUrl = await uploadImageFile(file, folder);
      onChange(publicUrl);
      if (onUploaded) {
        await onUploaded(publicUrl);
      }
      setJustUploaded(true);
      setTimeout(() => setJustUploaded(false), 3500);
    } catch (err: any) {
      setError(err?.message || "Erreur lors de l'envoi de l'image.");
    } finally {
      setUploadingState(false);
      setLocalPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const openFilePicker = () => {
    if (disabled || uploading) return;
    fileInputRef.current?.click();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (disabled || uploading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  const displaySrc = localPreview || value?.trim() || "";
  const isBanner = aspect === "banner";
  const thumbCls = isBanner
    ? compact
      ? "w-32 h-18 aspect-video"
      : "w-44 h-24 aspect-video"
    : compact
    ? "w-20 h-20"
    : "w-28 h-28";

  return (
    <div className={`space-y-2.5 ${className}`}>
      {label && (
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={`${inputId}-url`}
            className="block text-xs font-bold text-[#6B7280] dark:text-[#A0A0A0] uppercase tracking-wider"
          >
            {label}
            {required && <span className="text-[#FFBF00] ml-1">*</span>}
          </label>
          {justUploaded && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Image importée
            </span>
          )}
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled && !uploading) setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`flex flex-col sm:flex-row gap-4 items-start p-3.5 rounded-2xl border transition-colors ${
          dragOver
            ? "bg-[#FFBF00]/5 border-[#FFBF00]"
            : "bg-[#0B0B0B]/70 border-[#262626]"
        }`}
      >
        {/* Vignette cliquable */}
        <button
          type="button"
          onClick={openFilePicker}
          disabled={disabled || uploading}
          title={
            disabled
              ? undefined
              : displaySrc
              ? "Cliquer pour changer l'image"
              : "Cliquer pour importer une image"
          }
          className={`${thumbCls} shrink-0 rounded-xl bg-[#121214] border border-[#2A2A2A] overflow-hidden flex items-center justify-center relative group transition-all ${
            disabled || uploading
              ? "cursor-not-allowed opacity-70"
              : "cursor-pointer hover:border-[#FFBF00]"
          }`}
        >
          {displaySrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={displaySrc}
              alt="Aperçu de l'image"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-1 text-[#555555] p-2">
              <ImageIcon className="w-6 h-6" />
              <span className="text-[10px] font-medium">Aperçu</span>
            </div>
          )}

          {!disabled && !uploading && (
            <span className="absolute inset-0 bg-black/65 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1 text-white text-[11px] font-semibold px-2 text-center">
              <Camera className="w-4 h-4 text-[#FFBF00]" />
              <span>{displaySrc ? "Changer" : "Importer"}</span>
            </span>
          )}

          {uploading && (
            <span className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center gap-1 text-[10px] font-semibold text-[#FFBF00]">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Envoi…</span>
            </span>
          )}
        </button>

        {/* Actions + champ URL optionnel */}
        <div className="flex-1 w-full min-w-0 space-y-2.5">
          <input
            ref={fileInputRef}
            id={`${inputId}-file`}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            disabled={disabled || uploading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
            }}
            className="hidden"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openFilePicker}
              disabled={disabled || uploading}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] text-xs font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Envoi en cours…</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>
                    {displaySrc ? "Changer l'image" : "Importer depuis l'ordinateur"}
                  </span>
                </>
              )}
            </button>

            {canClear && displaySrc && !disabled && !uploading && (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setJustUploaded(false);
                  onChange("");
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F3F4F6] dark:bg-[#18181B] hover:bg-red-500/15 border border-[#27272A] hover:border-red-500/30 text-[#6B7280] dark:text-[#A1A1AA] hover:text-red-300 text-xs font-semibold transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Retirer</span>
              </button>
            )}

            {!label && justUploaded && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Image importée
              </span>
            )}
          </div>

          <div className="relative">
            <Link2 className="w-3.5 h-3.5 text-[#666666] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id={`${inputId}-url`}
              type="text"
              value={value}
              disabled={disabled || uploading}
              onChange={(e) => {
                setError(null);
                onChange(e.target.value);
              }}
              placeholder={
                urlPlaceholder ||
                "Ou coller un lien d'image direct (https://...)"
              }
              className="w-full rounded-xl border border-[#E5E7EB] dark:border-[#262626] bg-white dark:bg-[#111113] pl-9 pr-3 py-2 text-xs text-white placeholder-[#555555] outline-none focus:border-[#FFBF00] disabled:opacity-50 transition-colors"
            />
          </div>

          <p className="text-[11px] text-[#757575] leading-relaxed">
            {hint ||
              (isBanner
                ? "Format paysage conseillé (16:9) • JPG, PNG ou WebP • 10 Mo max"
                : "Format carré conseillé (1400 × 1400 px) • JPG, PNG ou WebP • 10 Mo max")}
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/25 rounded-xl px-3 py-2"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
