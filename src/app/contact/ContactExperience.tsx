"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { fetchApi } from "@/lib/api";
import styles from "./contact.module.css";

const reasons = [
  { title: "Réserver le studio", detail: "Le bon espace pour votre voix.", prompt: "Quelle date avez-vous en tête ? Précisez le format, le nombre de personnes et la durée souhaitée.", icon: "mic" },
  { title: "Lancer un podcast", detail: "D’une idée au premier épisode.", prompt: "Quel sujet vous anime ? Racontez-nous votre idée et où vous en êtes dans votre projet.", icon: "sound" },
  { title: "Partenariat / Pub", detail: "Faisons résonner votre marque.", prompt: "Présentez votre marque, votre public et le partenariat que vous imaginez.", icon: "message" },
  { title: "Support technique", detail: "Retrouvons le fil de votre écoute.", prompt: "Que se passe-t-il ? Précisez votre appareil et les étapes qui provoquent le problème.", icon: "support" },
] as const;

// Local outline symbols follow the Iconsax 24px / 1.5 stroke vocabulary.
function Icon({ name }: { name: string }) {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {name === "mic" ? <><rect x="8" y="2" width="8" height="14" rx="4" /><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6M11 6h2M11 9h2" /></> :
    name === "sound" ? <path d="M3 10v4M7.5 6v12M12 3v18M16.5 7v10M21 10v4" /> :
    name === "message" ? <><path d="M8 18H6c-3 0-4-1-4-4V7c0-3 1-4 4-4h12c3 0 4 1 4 4v7c0 3-1 4-4 4h-5l-5 4v-4Z" /><path d="M7 8h10M7 12h6" /></> :
    name === "support" ? <><path d="M3 14v-3a9 9 0 0 1 18 0v3M21 16v1c0 3-2 4-5 4h-2" /><rect x="2" y="11" width="4" height="7" rx="2" /><rect x="18" y="11" width="4" height="7" rx="2" /></> :
    name === "pin" ? <><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></> :
    name === "phone" ? <path d="m8 3 2 4-2 3c1 3 3 5 6 6l3-2 4 2c1 1 0 4-2 5C11 23 1 13 3 5c1-2 4-3 5-2Z" /> :
    name === "check" ? <path d="m5 12 4 4L19 6" /> : <path d="M4 12h16m-6-6 6 6-6 6" />}
  </svg>;
}

export function ContactExperience() {
  const [reason, setReason] = useState(0);
  const [contact, setContact] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const [error, setError] = useState("");
  const [ticketLink, setTicketLink] = useState("");
  const [whatsappReady, setWhatsappReady] = useState(false);
  const selected = reasons[reason];
  const isPhone = contact.trim().length > 0 && !contact.includes("@");
  const whatsapp = `https://wa.me/22390759090?text=${encodeURIComponent(`Bonjour Bamako Podcast, je souhaite vous contacter pour : ${selected.title}.${name.trim() ? `\nNom : ${name.trim()}` : ""}${contact.trim() ? `\nContact : ${contact.trim()}` : ""}${message.trim() ? `\n\n${message.trim()}` : ""}`)}`;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    setError("");
    setWhatsappReady(false);
    const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phone = /^\+?[\d\s().-]+$/;
    const replyTo = contact.trim();
    if (name.trim().length < 2 || message.trim().length < 10) {
      setError("Ajoutez votre nom (2 caractères minimum) et un message d’au moins 10 caractères.");
      return;
    }
    if (!email.test(replyTo) && !(phone.test(replyTo) && replyTo.replace(/\D/g, "").length >= 8 && replyTo.replace(/\D/g, "").length <= 15)) {
      setError("Indiquez un email valide ou un téléphone de 8 à 15 chiffres.");
      return;
    }
    if (!email.test(replyTo)) { setWhatsappReady(true); return; }
    sending.current = true;
    setBusy(true);
    try {
      const response = await fetchApi<{ id: string; accessToken: string }>("/support/tickets", {
        method: "POST",
        body: JSON.stringify({ email: replyTo, subject: selected.title, category: "Général", origin: "WEB", description: `Nom : ${name.trim()}\nContact : ${replyTo}\n\n${message.trim()}` }),
      });
      if (!response.success || !response.data?.id || !response.data.accessToken) throw new Error("L’envoi n’a pas été confirmé. Réessayez ou écrivez-nous sur WhatsApp.");
      const { id, accessToken } = response.data;
      try { localStorage.setItem(`bko-support-${id}`, accessToken); } catch { /* Private follow-up link works without storage. */ }
      setTicketLink(`/support?ticket=${encodeURIComponent(id)}#key=${encodeURIComponent(accessToken)}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible d’envoyer le message. Réessayez ou utilisez WhatsApp.");
    } finally { sending.current = false; setBusy(false); }
  }

  return <div className={styles.page}>
    <header className={styles.hero}>
      <div className={styles.intro}>
        <p className={styles.eyebrow}><span /> Le studio commence par une conversation</p>
        <h1>À vous<br />le micro.</h1>
        <p className={styles.lead}>Une idée qui mérite d’être entendue ?<br />Prenons le temps d’en parler.</p>
        <a className={styles.textLink} href="#votre-projet">Parlons de votre projet <Icon name="arrow" /></a>
      </div>
      <div className={styles.soundStage} aria-hidden="true">
        <div className={styles.orbit} /><div className={styles.orbitInner} />
        <div className={styles.wave}>{Array.from({ length: 47 }, (_, i) => <span key={i} style={{ height: `${14 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * .43)) * 76}%`, animationDelay: `${i * 19}ms` }} />)}</div>
        <div className={styles.mic}><Icon name="mic" /></div>
        <span className={styles.stageNote}>Votre prochaine histoire commence ici.</span>
        <span className={styles.stageBrand}>Bamako Podcast / Studio</span>
      </div>
    </header>

    <section id="votre-projet" className={styles.workspace} aria-labelledby="project-title">
      <div className={styles.projectMenu}>
        <p className={styles.sectionLabel}>Faisons connaissance</p>
        <h2 id="project-title">Qu’avez-vous<br /> en tête ?</h2>
        <fieldset className={styles.reasons} disabled={busy}>
          <legend className={styles.srOnly}>Votre motif de contact</legend>
          {reasons.map((item, index) => <label key={item.title} className={`${styles.reason} ${reason === index ? styles.active : ""}`}>
            <input type="radio" name="reason" value={item.title} checked={reason === index} onChange={() => { setReason(index); setWhatsappReady(false); setError(""); }} />
            <Icon name={item.icon} /><span><strong>{item.title}</strong><small>{item.detail}</small></span><span className={styles.radioDot}>{reason === index && <Icon name="check" />}</span>
          </label>)}
        </fieldset>
        <p className={styles.menuNote}>Pas besoin de compte.<br />Juste de votre idée et d’un moyen de vous répondre.</p>
      </div>

      <div className={styles.formPanel}>
        {ticketLink ? <div className={styles.success} role="status"><span className={styles.successIcon}><Icon name="check" /></span><p className={styles.sectionLabel}>Message reçu</p><h2>La conversation<br />est lancée.</h2><p>Votre message a bien été envoyé. Gardez votre lien privé pour retrouver la réponse de l’équipe, sans compte.</p><Link className={styles.primary} href={ticketLink}>Suivre ma demande <Icon name="arrow" /></Link></div> : <>
          <div className={styles.formHeading}><span className={styles.sectionLabel}>Votre message</span><span className={styles.selectedTag}>{selected.title}</span></div>
          <h2>Racontez-nous.</h2>
          <p className={styles.formHint} id="project-hint" aria-live="polite">{selected.prompt}</p>
          <form onSubmit={submit} aria-busy={busy} className={styles.form} onChange={() => setWhatsappReady(false)}>
            <fieldset disabled={busy}>
              <div className={styles.fieldRow}>
                <label>Votre nom<input name="name" autoComplete="name" placeholder="Comment vous appelez-vous ?" required minLength={2} maxLength={100} value={name} onChange={e => setName(e.target.value)} /></label>
                <label>Email ou téléphone<input name="contact" autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="Pour vous répondre" required maxLength={254} value={contact} onChange={e => setContact(e.target.value)} aria-describedby="reply-help" /></label>
              </div>
              <label>Votre idée, votre question<textarea name="message" rows={5} required minLength={10} maxLength={9700} placeholder={selected.prompt} value={message} onChange={e => setMessage(e.target.value)} aria-describedby="project-hint" /></label>
            </fieldset>
            <p id="reply-help" className={styles.help}>Avec un email, envoyez ici. Avec un téléphone, poursuivez sur WhatsApp.</p>
            {error && <p role="alert" className={styles.error}>{error}</p>}
            {whatsappReady && <div role="status" className={styles.ready}><p>Votre message est prêt. Il restera à appuyer sur Envoyer dans WhatsApp.</p><a href={whatsapp} target="_blank" rel="noopener noreferrer">Ouvrir mon message <Icon name="arrow" /></a></div>}
            <button className={styles.primary} type="submit" disabled={busy}>{busy ? "Envoi en cours…" : isPhone ? "Préparer mon message WhatsApp" : "Envoyer mon message"}<Icon name="arrow" /></button>
            <p className={styles.privacy}>Vos coordonnées servent à répondre à votre demande. <Link href="/privacy">Confidentialité</Link></p>
          </form>
        </>}
      </div>
    </section>

    <section className={styles.direct} aria-labelledby="direct-title">
      <div><p className={styles.sectionLabel}>Gardons le contact</p><h2 id="direct-title">On peut aussi<br /> faire plus simple.</h2><a className={styles.whatsapp} href={whatsapp} target="_blank" rel="noopener noreferrer"><Icon name="message" /> Discuter sur WhatsApp <Icon name="arrow" /></a></div>
      <div className={styles.coordinates}>
        <a href="tel:+22390759090" className={styles.phone}><Icon name="phone" /><span><small>Au bout du fil</small><strong>+223 90 75 90 90</strong></span><Icon name="arrow" /></a>
        <div className={styles.address}><Icon name="pin" /><div><small>Retrouvons-nous au studio</small><address>Faladié Sema, Rue 826, Porte 272<br />Bamako, Mali</address><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Faladié Sema Rue 826 Porte 272 Bamako Mali")}`} target="_blank" rel="noopener noreferrer">Voir l’itinéraire <Icon name="arrow" /></a></div></div>
        <a className={styles.email} href="mailto:studio@bamakopodcast.studio">studio@bamakopodcast.studio <Icon name="arrow" /></a>
      </div>
    </section>
    <div className={styles.bottomLine}><Icon name="sound" /><p>Les belles histoires commencent par un bon échange.</p><Link href="/support">Besoin d’aide ?</Link></div>
  </div>;
}
