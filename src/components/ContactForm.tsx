"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Send } from "lucide-react";
import { fetchApi } from "@/lib/api";

const fieldClass = "mt-2 min-h-12 w-full rounded-xl border border-bamako-border-light bg-background px-4 py-3 text-sm text-white placeholder:text-bamako-gray focus:border-bamako-gold focus:outline-none focus:ring-1 focus:ring-bamako-gold";

export function ContactForm() {
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const [error, setError] = useState("");
  const [ticketLink, setTicketLink] = useState("");
  const [whatsappLink, setWhatsappLink] = useState("");
  const isPhone = contact.trim().length > 0 && !contact.includes("@");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const name = String(fields.get("name") || "").trim();
    const replyTo = contact.trim();
    const subject = String(fields.get("subject") || "").trim();
    const message = String(fields.get("message") || "").trim();
    setError("");
    setWhatsappLink("");
    if (name.length < 2 || subject.length < 3 || message.length < 10) {
      setError("Indiquez votre nom (2 caractères), un sujet (3 caractères) et un message d’au moins 10 caractères.");
      return;
    }
    const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phone = /^\+?[\d\s().-]+$/;
    if (!email.test(replyTo) && !(phone.test(replyTo) && replyTo.replace(/\D/g, "").length >= 8 && replyTo.replace(/\D/g, "").length <= 15)) {
      setError("Indiquez un email valide ou un numéro de téléphone de 8 à 15 chiffres.");
      return;
    }
    if (!email.test(replyTo)) {
      const text = `Bonjour Bamako Podcast,\n\nNom : ${name}\nTéléphone : ${replyTo}\nSujet : ${subject}\n\n${message}`;
      setWhatsappLink(`https://wa.me/22390759090?text=${encodeURIComponent(text)}`);
      return;
    }
    sending.current = true;
    setBusy(true);
    try {
      const response = await fetchApi<{ id: string; accessToken: string }>("/support/tickets", {
        method: "POST",
        body: JSON.stringify({ email: replyTo, subject, category: "Général", origin: "WEB", description: `Nom : ${name}\nContact : ${replyTo}\n\n${message}` }),
      });
      if (!response.success || !response.data?.id || !response.data.accessToken) {
        throw new Error("L’envoi n’a pas été confirmé. Réessayez ou contactez-nous sur WhatsApp.");
      }
      const { id, accessToken } = response.data;
      try {
        localStorage.setItem(`bko-support-${id}`, accessToken);
      } catch { /* The private link also allows following up without browser storage. */ }
      setTicketLink(`/support?ticket=${encodeURIComponent(id)}#key=${encodeURIComponent(accessToken)}`);
      form.reset();
      setContact("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible d’envoyer le message. Réessayez ou utilisez WhatsApp.");
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  if (ticketLink) {
    return (
      <div role="status" className="space-y-4 text-sm leading-6">
        <CheckCircle2 className="h-8 w-8 text-bamako-gold" aria-hidden="true" />
        <p className="font-semibold text-white">Votre message a bien été envoyé.</p>
        <p className="text-bamako-gray">L’équipe peut maintenant vous répondre. Conservez le lien de votre demande pour suivre les échanges sans compte.</p>
        <Link href={ticketLink} className="inline-flex min-h-12 items-center font-semibold text-bamako-gold underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-bamako-gold">Suivre ma demande</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5" aria-busy={busy}>
      <fieldset disabled={busy} className="space-y-5 disabled:opacity-60">
        <div>
          <label htmlFor="contact-name" className="text-sm font-medium text-white">Nom</label>
          <input id="contact-name" name="name" autoComplete="name" required minLength={2} maxLength={100} className={fieldClass} onChange={() => setWhatsappLink("")} />
        </div>
        <div>
          <label htmlFor="contact-reply" className="text-sm font-medium text-white">Email ou téléphone</label>
          <input id="contact-reply" name="contact" type="text" autoComplete="off" autoCapitalize="none" spellCheck={false} required maxLength={254} value={contact} onChange={(event) => { setContact(event.target.value); setWhatsappLink(""); }} aria-describedby="contact-reply-help" className={fieldClass} />
          <p id="contact-reply-help" className="mt-2 text-xs leading-5 text-bamako-gray">Avec un email, envoyez votre demande ici. Avec un téléphone, poursuivez sur WhatsApp.</p>
        </div>
        <div>
          <label htmlFor="contact-subject" className="text-sm font-medium text-white">Sujet</label>
          <input id="contact-subject" name="subject" required minLength={3} maxLength={180} className={fieldClass} onChange={() => setWhatsappLink("")} />
        </div>
        <div>
          <label htmlFor="contact-message" className="text-sm font-medium text-white">Message</label>
          <textarea id="contact-message" name="message" required minLength={10} maxLength={9700} rows={5} aria-describedby="contact-message-help" className={`${fieldClass} resize-y`} onChange={() => setWhatsappLink("")} />
          <p id="contact-message-help" className="mt-2 text-xs text-bamako-gray">10 caractères minimum.</p>
        </div>
      </fieldset>
      {error && <p role="alert" className="rounded-xl border border-red-400/40 bg-red-400/10 p-3 text-sm text-red-300">{error}</p>}
      {whatsappLink && (
        <div role="status" className="space-y-2 text-sm leading-6">
          <p className="text-bamako-gray">Votre message est prêt. Ouvrez WhatsApp puis appuyez sur Envoyer pour nous le transmettre.</p>
          <a href={whatsappLink} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center font-semibold text-bamako-gold underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-bamako-gold">Ouvrir le message dans WhatsApp</a>
        </div>
      )}
      <button type="submit" disabled={busy} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-bamako-gold px-5 py-3 text-sm font-semibold text-bamako-black transition-colors hover:bg-bamako-gold-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bamako-gold disabled:cursor-wait disabled:opacity-60">
        <Send className="h-4 w-4" aria-hidden="true" />
        {busy ? "Envoi en cours…" : isPhone ? "Préparer mon message WhatsApp" : "Envoyer mon message"}
      </button>
    </form>
  );
}
