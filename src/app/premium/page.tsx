"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { API_BASE_URL } from "@/lib/api";

const benefits = [
  { number: "01", title: "Écouter hors-ligne", description: "Emporter vos épisodes dans l’application mobile, même sans connexion." },
  { number: "02", title: "Découvrir des exclusivités", description: "Retrouver des épisodes bonus et les coulisses des podcasts." },
  { number: "03", title: "Soutenir les créateurs", description: "Contribuer directement aux voix et aux histoires que vous aimez." },
];

export default function PremiumPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const sending = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const address = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setError("Indiquez une adresse email valide.");
      return;
    }
    sending.current = true;
    setBusy(true);
    setError("");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      // Public submission: the entered email must not be replaced by a signed-in account.
      const response = await fetch(`${API_BASE_URL}/support/tickets`, {
        method: "POST",
        credentials: "omit",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          email: address,
          subject: "Premium — Me prévenir au lancement",
          category: "Premium — Accès anticipé",
          origin: "WEB",
          description: `Je souhaite être prévenu(e) par email au lancement de Premium. Adresse de contact : ${address}. Cette demande ne constitue ni un abonnement ni un achat.`,
        }),
      });
      const result = await response.json();
      if (!response.ok || result.success !== true || !result.data?.id) {
        throw new Error("Demande non confirmée");
      }
      setConfirmed(true);
      setEmail("");
    } catch {
      setError("Nous n’avons pas pu confirmer votre demande. Réessayez ou contactez-nous sur WhatsApp.");
    } finally {
      clearTimeout(timeout);
      sending.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="premium-page">
      <section className="premium-hero" aria-labelledby="premium-title">
        <div className="premium-intro">
          <span className="premium-badge">Bientôt disponible</span>
          <p className="premium-label">Bamako Podcast · Premium</p>
          <h1 id="premium-title">Plus proche<br />de vos <span>podcasts.</span></h1>
          <p className="premium-lead">Premium se prépare. En attendant, l’écoute reste <strong>100 % gratuite.</strong></p>
          <p className="premium-copy">L’abonnement arrive bientôt. Les paiements ne sont pas encore disponibles et aucune date de lancement n’est annoncée.</p>
          <Link className="premium-listen" href="/explore">Continuer à écouter gratuitement <span aria-hidden="true">↗</span></Link>
        </div>

        <div className="premium-panel" id="acces-anticipe">
          <p className="premium-label">Accès anticipé · Liste d’attente</p>
          <h2>Le début d’une<br />nouvelle écoute.</h2>
          <p>Laissez votre email pour demander à être prévenu au lancement.</p>
          <div className="premium-feedback" role="status" aria-live="polite">
            {confirmed && <div className="premium-success"><strong>Votre demande a bien été reçue.</strong><p>Elle a été transmise à notre équipe pour vous prévenir au lancement de Premium. Aucun abonnement n’a été créé.</p></div>}
          </div>
          {!confirmed && <form onSubmit={submit} aria-busy={busy}>
            <label htmlFor="premium-email">Votre adresse email</label>
            <input id="premium-email" name="email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required maxLength={254} placeholder="vous@exemple.com" value={email} onChange={event => { setEmail(event.target.value); setError(""); }} disabled={busy} aria-describedby="premium-privacy premium-help" aria-invalid={Boolean(error)} />
            <p id="premium-help" className="premium-help">Votre demande est transmise à l’équipe via notre support. Aucun paiement ni engagement.</p>
            {error && <p className="premium-error" role="alert">{error}</p>}
            <button type="submit" disabled={busy}>{busy ? "Envoi en cours…" : "Me prévenir au lancement"}</button>
            <p className="premium-privacy" id="premium-privacy">Votre email sert au suivi de cette demande et à l’annonce du lancement. <Link href="/privacy">Confidentialité</Link></p>
          </form>}
          <div className="premium-contact"><span>Une question ?</span><a href="https://wa.me/22390759090" target="_blank" rel="noopener noreferrer">Parlons sur WhatsApp <span aria-hidden="true">↗</span></a></div>
        </div>
      </section>

      <section className="premium-future" aria-labelledby="premium-future-title">
        <div className="premium-section-heading"><div><p className="premium-label">Ce que nous préparons</p><h2 id="premium-future-title">L’écoute, un peu plus loin.</h2></div><p>Avantages prévus, encore en préparation.<br />Les détails seront confirmés au lancement.</p></div>
        <div className="premium-benefits">{benefits.map(benefit => <article key={benefit.number}><span className="premium-number">{benefit.number}</span><h3>{benefit.title}</h3><p>{benefit.description}</p></article>)}</div>
      </section>
      <footer className="premium-note">Pour le moment, profitez de vos podcasts gratuitement. Les tarifs et les moyens de paiement seront communiqués lorsqu’ils seront prêts.</footer>

      <style jsx>{`
        .premium-page { max-width: 1200px; margin: 0 auto; padding: 56px 24px 140px; color: var(--text-primary); }
        .premium-hero { display: grid; grid-template-columns: 1.15fr 1fr; gap: 64px; align-items: center; }
        .premium-intro { padding: 24px 0; animation: premium-enter .6s ease-out both; }
        .premium-badge { display: inline-flex; padding: 8px 14px; border-radius: 100px; background: var(--accent-gold-subtle); color: var(--accent-gold); font-size: 12px; font-weight: 600; margin-bottom: 32px; }
        .premium-label { font-size: 11px; text-transform: uppercase; letter-spacing: .12em; font-weight: 600; color: var(--text-secondary); margin: 0 0 16px; }
        h1 { font-size: clamp(40px, 4.8vw, 66px); font-weight: 600; letter-spacing: -.055em; line-height: 1.1; margin: 0 0 28px; }
        h1 span { color: var(--accent-gold); }
        .premium-lead { font-size: 18px; line-height: 1.65; max-width: 430px; margin-bottom: 16px; color: var(--text-secondary); }
        .premium-lead strong { color: var(--text-primary); font-weight: 500; }
        .premium-copy { font-size: 14px; line-height: 1.8; color: var(--text-secondary); max-width: 420px; }
        .premium-intro :global(.premium-listen) { display: inline-flex; align-items: center; gap: 16px; margin-top: 20px; min-height: 48px; color: var(--accent-gold); font-size: 13px; font-weight: 600; text-decoration: underline; text-underline-offset: 5px; }
        .premium-panel { padding: 36px; background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: 24px; animation: premium-enter .7s ease-out both; }
        .premium-panel > .premium-label { color: var(--accent-gold); line-height: 1.8; }
        h2 { margin: 0; font-size: 28px; line-height: 1.2; letter-spacing: -.035em; font-weight: 600; }
        .premium-panel > p:not(.premium-label) { color: var(--text-secondary); line-height: 1.7; font-size: 14px; margin: 16px 0 28px; }
        label { display: block; font-size: 13px; margin-bottom: 10px; font-weight: 500; }
        input { width: 100%; min-width: 0; min-height: 52px; padding: 12px 16px; background: var(--bg-app); border: 1px solid var(--border-strong); border-radius: 12px; color: var(--text-primary); font-size: 16px; }
        input::placeholder { color: var(--text-secondary); }
        .premium-help, .premium-privacy { font-size: 12px; color: var(--text-secondary); line-height: 1.7; margin: 12px 0 16px; }
        .premium-privacy { margin-bottom: 0; }
        .premium-privacy :global(a) { text-decoration: underline; text-underline-offset: 3px; }
        button { min-height: 52px; width: 100%; padding: 12px 16px; border-radius: 12px; background: var(--accent-gold); color: var(--bg-app); font-size: 13px; font-weight: 600; transition: background .2s; }
        button:hover { background: var(--accent-gold-hover); }
        button:disabled, input:disabled { opacity: .65; cursor: wait; }
        input:focus-visible, button:focus-visible, a:focus-visible, .premium-page :global(a:focus-visible) { outline: 2px solid var(--accent-gold); outline-offset: 4px; }
        .premium-error { font-size: 13px; line-height: 1.7; padding-left: 12px; border-left: 2px solid var(--state-error); margin-bottom: 16px; }
        .premium-success { margin: 24px 0; padding-left: 16px; border-left: 2px solid var(--accent-gold); font-size: 14px; line-height: 1.8; }
        .premium-success strong { color: var(--accent-gold); }
        .premium-success p { color: var(--text-secondary); margin-top: 8px; }
        .premium-contact { display: flex; flex-wrap: wrap; gap: 8px 16px; justify-content: space-between; align-items: center; border-top: 1px solid var(--border-subtle); margin-top: 28px; padding-top: 20px; font-size: 12px; color: var(--text-secondary); }
        .premium-contact a { display: inline-flex; gap: 8px; align-items: center; min-height: 44px; color: var(--text-primary); text-decoration: underline; text-underline-offset: 4px; }
        .premium-future { margin-top: 80px; padding-top: 40px; border-top: 1px solid var(--border-subtle); }
        .premium-section-heading { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; }
        .premium-section-heading > p { color: var(--text-secondary); font-size: 12px; line-height: 1.8; }
        .premium-benefits { display: grid; grid-template-columns: repeat(3, 1fr); gap: 32px; margin-top: 40px; }
        .premium-number { color: var(--accent-gold); font-size: 12px; }
        h3 { font-size: 16px; font-weight: 600; margin: 16px 0 10px; }
        article p { color: var(--text-secondary); font-size: 13px; line-height: 1.8; max-width: 290px; }
        .premium-note { color: var(--text-secondary); font-size: 12px; line-height: 1.8; margin-top: 48px; max-width: 680px; }
        @keyframes premium-enter { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        @media (max-width: 900px) { .premium-hero { gap: 32px; } .premium-panel { padding: 28px; } }
        @media (max-width: 700px) { .premium-page { padding: 24px 20px 120px; } .premium-hero { grid-template-columns: 1fr; gap: 24px; } .premium-panel { padding: 24px; } .premium-future { margin-top: 48px; } .premium-section-heading { display: block; } .premium-section-heading > p { margin-top: 16px; } .premium-benefits { grid-template-columns: 1fr; gap: 28px; margin-top: 32px; } article p { max-width: none; } }
        @media (prefers-reduced-motion: reduce) { .premium-intro, .premium-panel { animation: none; } button { transition: none; } }
      `}</style>
    </div>
  );
}
