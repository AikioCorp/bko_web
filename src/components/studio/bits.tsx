"use client";

import React from "react";
import { Badge } from "@/components/admin/ui";

export const EPISODE_STATUS: Record<
  string,
  { label: string; tone: "gray" | "amber" | "red" | "green" | "blue" }
> = {
  DRAFT: { label: "Brouillon", tone: "gray" },
  PENDING_REVIEW: { label: "En validation", tone: "amber" },
  SCHEDULED: { label: "Programmé", tone: "blue" },
  PUBLISHED: { label: "Publié", tone: "green" },
  UNLISTED: { label: "Non répertorié", tone: "gray" },
  ARCHIVED: { label: "Archivé", tone: "gray" },
  PROCESSING: { label: "Traitement", tone: "amber" },
  FAILED: { label: "Échec", tone: "red" },
};

export const PODCAST_STATUS: Record<
  string,
  { label: string; tone: "gray" | "amber" | "red" | "green" | "blue" }
> = {
  DRAFT: { label: "Brouillon", tone: "gray" },
  PENDING_REVIEW: { label: "En validation", tone: "amber" },
  PUBLISHED: { label: "Publié", tone: "green" },
  UNLISTED: { label: "Non répertorié", tone: "gray" },
  ARCHIVED: { label: "Archivé", tone: "gray" },
  SUSPENDED: { label: "Suspendu", tone: "red" },
};

export const ROLE_LABELS: Record<string, string> = {
  OWNER: "Propriétaire",
  ADMIN: "Administrateur",
  EDITOR: "Éditeur",
  ANALYST: "Analyste",
};

export const LANGUAGES = [
  { code: "fr", label: "Français" },
  { code: "bm", label: "Bamanankan" },
  { code: "ff", label: "Fulfulde (Peul)" },
  { code: "en", label: "Anglais" },
];

export function StatusBadge({
  status,
  kind = "episode",
}: {
  status: string;
  kind?: "episode" | "podcast";
}) {
  const map = kind === "episode" ? EPISODE_STATUS : PODCAST_STATUS;
  const s = map[status] ?? { label: status, tone: "gray" as const };
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

export function Field({
  label,
  hint,
  required,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="block space-y-1.5">
      <label
        htmlFor={htmlFor}
        className="block text-xs font-semibold text-[#D4D4D8]"
      >
        {label}
        {required && <span className="text-[#FFBF00] ml-1">*</span>}
      </label>
      {children}
      {hint && <p className="text-[11px] text-[#71717A] leading-relaxed">{hint}</p>}
    </div>
  );
}

export const inputCls =
  "w-full bg-[#09090B] border border-[#27272A] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-[#52525B] focus:outline-none focus:border-[#FFBF00] transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

export function Tabs({
  tabs,
  active,
  onChange,
}: {
  tabs: { key: string; label: string }[];
  active: string;
  onChange: (key: string) => void;
}) {
  return (
    <div
      className="inline-flex flex-wrap gap-1.5 p-1 rounded-2xl bg-[#111113] border border-[#1F1F23] max-w-full overflow-x-auto no-scrollbar"
      role="tablist"
    >
      {tabs.map((t) => {
        const isActive = active === t.key;
        return (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(t.key)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              isActive
                ? "bg-[#18181B] text-[#FFBF00] ring-1 ring-inset ring-[#FFBF00]/25"
                : "text-[#A1A1AA] hover:text-white hover:bg-[#18181B]/60"
            }`}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

/** Message d'état de la validation, affiché quand la modération préalable est active. */
export function ReviewNotice({ status }: { status: string }) {
  if (status !== "PENDING_REVIEW") return null;
  return (
    <div className="bg-[#FFBF00]/10 border border-[#FFBF00]/25 text-[#FFBF00] text-xs sm:text-sm rounded-2xl p-4 leading-relaxed">
      Ce contenu est en cours de validation par l&apos;équipe Bamako Podcast. Il sera publié dès son approbation ; vous serez informé ici s&apos;il doit être corrigé.
    </div>
  );
}

const ALLOWED_IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export async function uploadImage(
  file: File,
  folder: "covers" | "banners" | "avatars" = "covers"
): Promise<string> {
  if (!file || file.size <= 0) {
    throw new Error("Le fichier image sélectionné est vide.");
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error("L'image dépasse la taille maximale autorisée de 10 Mo.");
  }
  const mimeType = (file.type || "").toLowerCase();
  if (!ALLOWED_IMAGE_MIMES.includes(mimeType)) {
    throw new Error("Format d'image non supporté. Utilisez JPEG, PNG, WebP ou GIF.");
  }

  const { getAccessToken } = await import("@/lib/token");
  const { API_BASE_URL } = await import("@/lib/api");
  const token = getAccessToken();
  if (!token) {
    throw new Error("Veuillez vous connecter pour téléverser une image.");
  }

  const res = await fetch(`${API_BASE_URL}/media/images/upload-url`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      mimeType,
      sizeBytes: file.size,
      folder,
    }),
  });

  const json = await res.json();
  if (!res.ok || !json.success || !json.data?.uploadUrl) {
    throw new Error(
      json.error?.message || "Impossible d'obtenir l'URL de téléversement."
    );
  }

  const putRes = await fetch(json.data.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": mimeType },
    body: file,
  });

  if (!putRes.ok) {
    throw new Error(
      `Le serveur de stockage a refusé l'image (HTTP ${putRes.status}).`
    );
  }

  return json.data.publicUrl as string;
}
