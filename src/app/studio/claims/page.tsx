"use client";

import { FormEvent, useEffect, useState } from "react";
import { ShieldCheck, Loader2, CheckCircle2, AlertCircle, Send } from "lucide-react";
import { fetchApi } from "@/lib/api";
import { Field, inputCls } from "@/components/studio/bits";

const STATUS_META: Record<string, { label: string; cls: string }> = {
  PENDING: {
    label: "En attente",
    cls: "bg-[#FFBF00]/10 text-[#FFBF00] border-[#FFBF00]/25",
  },
  UNDER_REVIEW: {
    label: "En vérification",
    cls: "bg-sky-500/10 text-sky-300 border-sky-500/25",
  },
  APPROVED: {
    label: "Approuvée",
    cls: "bg-emerald-500/10 text-emerald-300 border-emerald-500/25",
  },
  REJECTED: {
    label: "Refusée",
    cls: "bg-red-500/10 text-red-300 border-red-500/25",
  },
};

export default function StudioClaimsPage() {
  const [slug, setSlug] = useState("");
  const [proof, setProof] = useState("");
  const [claims, setClaims] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState("");

  const load = async () => {
    const res = await fetchApi("/me/claims");
    setClaims(res.data || []);
  };

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const identifier = slug.trim().split("/").filter(Boolean).pop() || "";
      const podcast = await fetchApi(`/podcasts/${encodeURIComponent(identifier)}`);
      if (!podcast.data?.id) throw new Error("Émission introuvable.");
      await fetchApi(`/podcasts/${podcast.data.id}/claims`, {
        method: "POST",
        body: JSON.stringify({
          proofDescription: proof.trim(),
          verificationMethod: "MANUAL",
        }),
      });
      setSuccess(
        "Demande envoyée. Votre propriété sera vérifiée avant tout accès à l'émission."
      );
      setSlug("");
      setProof("");
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8 w-full pb-14">
      <div className="border-b border-[#E5E7EB] dark:border-[#1F1F23] pb-6 flex flex-col gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FFBF00]">
          Propriété & Accès
        </span>
        <h1 className="text-2xl sm:text-3xl font-headline font-bold tracking-tight text-white">
          Revendiquer une émission
        </h1>
        <p className="text-sm text-[#6B7280] dark:text-[#A1A1AA] max-w-2xl">
          Votre émission existe déjà dans le catalogue ? Demandez à en reprendre la gestion sans créer de doublon.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={submit}
          className="xl:col-span-7 bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] rounded-2xl p-6 space-y-5"
        >
          <div className="space-y-1">
            <h2 className="text-base font-headline font-bold text-white">
              Nouvelle demande
            </h2>
            <p className="text-xs text-[#71717A]">
              Indiquez l&apos;URL de l&apos;émission et les éléments permettant de confirmer que vous en êtes l&apos;éditeur.
            </p>
          </div>

          <Field
            label="Lien Bamako Podcast ou identifiant de l'émission"
            hint="Ex : https://bamakopodcast.studio/podcasts/mon-emission ou mon-emission"
            required
            htmlFor="claim-slug"
          >
            <input
              id="claim-slug"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="mon-emission"
              className={inputCls}
            />
          </Field>

          <Field
            label="Preuve de propriété"
            hint="Site officiel, adresse e-mail du flux RSS, lien vers un compte social vérifié ou toute autre preuve directe."
            required
            htmlFor="claim-proof"
          >
            <textarea
              id="claim-proof"
              required
              minLength={10}
              rows={5}
              value={proof}
              onChange={(e) => setProof(e.target.value)}
              placeholder="Expliquez comment notre équipe peut vérifier votre lien avec cette émission…"
              className={`${inputCls} resize-none leading-relaxed`}
            />
          </Field>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div
              role="status"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-300"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          <div className="pt-1">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FFBF00] hover:bg-[#E5AC00] text-[#09090B] font-bold text-xs transition-colors disabled:opacity-50 cursor-pointer"
            >
              {busy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>{busy ? "Envoi en cours…" : "Envoyer ma demande"}</span>
            </button>
          </div>
        </form>

        <div className="xl:col-span-5 bg-white dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#1F1F23] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-headline font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#FFBF00]" />
              <span>Mes demandes</span>
            </h2>
            <span className="text-xs font-mono text-[#71717A]">{claims.length}</span>
          </div>

          {claims.length === 0 ? (
            <div className="rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E5E7EB] dark:border-[#1F1F23] p-5 text-center space-y-1">
              <p className="text-xs font-semibold text-[#374151] dark:text-[#D4D4D8]">
                Aucune demande enregistrée
              </p>
              <p className="text-[11px] text-[#71717A]">
                Vos revendications apparaîtront ici avec leur statut de suivi.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#1F1F23]">
              {claims.map((claim) => {
                const st = STATUS_META[claim.status] || {
                  label: claim.status,
                  cls: "bg-[#18181B] text-[#A1A1AA] border-[#27272A]",
                };
                return (
                  <div key={claim.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-semibold text-white truncate">
                        {claim.podcast?.name || "Émission"}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full border text-[10px] font-semibold shrink-0 ${st.cls}`}
                      >
                        {st.label}
                      </span>
                    </div>
                    {claim.reviewNotes && (
                      <p className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA] leading-relaxed">
                        {claim.reviewNotes}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
