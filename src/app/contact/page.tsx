import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { MessageCircle, Phone } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact | Bamako Podcast",
  description: "Contactez Bamako Podcast par WhatsApp, téléphone ou formulaire, sans créer de compte.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
      <header className="max-w-xl">
        <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Parlons ensemble.</h1>
        <p className="mt-4 text-sm leading-7 text-bamako-gray sm:text-base">
          Une question, un projet au studio ou besoin d’aide ? Contactez directement l’équipe Bamako Podcast.
        </p>
      </header>

      <div className="mt-10 grid gap-10 md:grid-cols-[0.8fr_1.2fr] md:gap-12">
        <section aria-labelledby="direct-contact-title">
          <h2 id="direct-contact-title" className="text-lg font-semibold text-white">En direct</h2>
          <p className="mt-2 text-sm leading-6 text-bamako-gray">Choisissez le moyen le plus simple pour vous.</p>
          <div className="mt-6 flex flex-col gap-3">
            <a href="https://wa.me/22390759090" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center justify-center gap-3 rounded-xl bg-bamako-gold px-5 py-3 text-sm font-semibold text-bamako-black transition-colors hover:bg-bamako-gold-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bamako-gold">
              <MessageCircle className="h-5 w-5" aria-hidden="true" /> Écrire sur WhatsApp
            </a>
            <a href="tel:+22390759090" className="inline-flex min-h-12 items-center justify-center gap-3 rounded-xl border border-bamako-border-light px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-bamako-card focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bamako-gold">
              <Phone className="h-5 w-5" aria-hidden="true" /> Appeler l’équipe
            </a>
          </div>
          <p className="mt-4 text-center text-sm text-bamako-gray">+223 90 75 90 90</p>
        </section>

        <section aria-labelledby="contact-form-title" className="rounded-2xl bg-surface p-5 sm:p-7">
          <h2 id="contact-form-title" className="text-lg font-semibold text-white">Laissez-nous un message</h2>
          <p className="mb-6 mt-2 text-sm leading-6 text-bamako-gray">Aucun compte nécessaire.</p>
          <ContactForm />
        </section>
      </div>
    </div>
  );
}
