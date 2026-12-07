"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import styles from "./become-creator.module.css";

const studioModes = [
  {
    id: "rss",
    label: "Flux RSS",
    title: "Import & référencement RSS",
    detail: "Connectez votre flux RSS existant sans frais. Vos épisodes s’affichent sur le site et l’application.",
    badge: "Sans frais",
    icon: "rss",
  },
  {
    id: "youtube",
    label: "Chaîne YouTube",
    title: "Import vidéo & audio YouTube",
    detail: "Reliez votre chaîne YouTube gratuitement pour retrouver vos émissions dans le lecteur audio/vidéo.",
    badge: "Sans frais",
    icon: "play",
  },
  {
    id: "studio",
    label: "Studio physique",
    title: "Enregistrement & hébergement direct",
    detail: "Enregistrez dans notre studio à Bamako ou demandez un hébergement direct sur validation ou formule studio.",
    badge: "Sur formule",
    icon: "mic",
  },
] as const;

const pillars = [
  {
    number: "01",
    icon: "devices",
    title: "Diffusion Web & Mobile",
    description:
      "Votre émission est accessible sur le site et l’application Bamako Podcast, avec sa page dédiée et son lecteur audio et vidéo.",
    metaLabel: "Disponibilité",
    metaValue: "Web & App mobile",
    soon: false,
  },
  {
    number: "02",
    icon: "rss",
    title: "Import & référencement gratuit",
    description:
      "Importez simplement votre flux RSS ou votre chaîne YouTube sans frais. L’accompagnement et l’hébergement direct sont accessibles sur validation ou via nos formules studio.",
    metaLabel: "Accès",
    metaValue: "RSS & YouTube gratuits",
    soon: false,
  },
  {
    number: "03",
    icon: "trend",
    title: "Accompagnement & monétisation (bientôt)",
    description:
      "Profitez d’une mise en avant éditoriale et de statistiques d’écoute. Les options de monétisation pour les créateurs sont actuellement en préparation.",
    metaLabel: "Statut",
    metaValue: "Stats actives · Monétisation à venir",
    soon: true,
  },
] as const;

const steps = [
  {
    step: "Étape 01",
    title: "Ouvrez votre espace créateur",
    detail: "Activez votre profil créateur en moins de 2 minutes depuis votre compte Bamako Podcast.",
  },
  {
    step: "Étape 02",
    title: "Importez ou préparez votre émission",
    detail: "Importez votre flux RSS ou votre chaîne YouTube sans frais, ou préparez votre première fiche émission.",
  },
  {
    step: "Étape 03",
    title: "Diffusez et suivez vos écoutes",
    detail: "Votre page dédiée s’ouvre sur le web et le mobile avec le suivi de vos écoutes dans le Studio.",
  },
] as const;

const studioSpecs = [
  "Équipement de pointe (micros broadcast, caméras, lumières)",
  "Ingénieurs du son et monteurs vidéo sur réservation",
  "Espace climatisé, insonorisé et prêt à filmer",
] as const;

// Outline symbols aligned with the Iconsax 24px / 1.5px stroke vocabulary used across bko_web.
function Icon({ name }: { name: string }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === "mic" ? (
        <>
          <rect x="8" y="2" width="8" height="14" rx="4" />
          <path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6M11 6h2M11 9h2" />
        </>
      ) : name === "rss" ? (
        <>
          <path d="M4 11a9 9 0 0 1 9 9" />
          <path d="M4 4a16 16 0 0 1 16 16" />
          <circle cx="5.5" cy="18.5" r="1.5" />
        </>
      ) : name === "devices" ? (
        <>
          <rect x="2.5" y="4" width="13.5" height="10" rx="2" />
          <path d="M6.5 18h5.5M9.25 14v4" />
          <rect x="16" y="8" width="5.5" height="11" rx="1.5" />
          <path d="M18.25 16.5h1" />
        </>
      ) : name === "trend" ? (
        <>
          <path d="m3 17 6-6 4 4 8-8" />
          <path d="M16 7h5v5" />
        </>
      ) : name === "play" ? (
        <>
          <rect x="3" y="4.5" width="18" height="15" rx="3" />
          <path d="m10 9 5.5 3-5.5 3V9Z" />
        </>
      ) : name === "sound" ? (
        <path d="M3 10v4M7.5 6v12M12 3v18M16.5 7v10M21 10v4" />
      ) : name === "check" ? (
        <path d="m5 12 4 4L19 6" />
      ) : (
        <path d="M4 12h16m-6-6 6 6-6 6" />
      )}
    </svg>
  );
}

export function BecomeCreatorExperience() {
  const { isAuthenticated } = useAuthStore();
  const router = useRouter();
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [activeMode, setActiveMode] = useState(0);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentMode = studioModes[activeMode];

  const handleUpgrade = () => {
    if (isUpgrading) return;
    setIsUpgrading(true);
    router.push("/studio/onboarding");
  };

  const renderPrimaryCta = (authenticatedLabel: string, guestLabel: string) => {
    if (!mounted) {
      return (
        <Link
          href="/login?tab=register&redirect=%2Fstudio%2Fonboarding"
          className={styles.primaryBtn}
        >
          <span>{guestLabel}</span>
          <Icon name="arrow" />
        </Link>
      );
    }

    if (isAuthenticated) {
      return (
        <button
          type="button"
          onClick={handleUpgrade}
          disabled={isUpgrading}
          className={styles.primaryBtn}
        >
          <span>{isUpgrading ? "Ouverture..." : authenticatedLabel}</span>
          <Icon name="arrow" />
        </button>
      );
    }

    return (
      <Link
        href="/login?tab=register&redirect=%2Fstudio%2Fonboarding"
        className={styles.primaryBtn}
      >
        <span>{guestLabel}</span>
        <Icon name="arrow" />
      </Link>
    );
  };

  return (
    <div className={styles.page}>
      {/* Hero */}
      <header className={styles.hero}>
        <div className={styles.intro}>
          <p className={styles.eyebrow}>
            <span className={styles.eyebrowDot} />
            Espace Créateurs · Bamako Podcast
          </p>
          <h1>
            Faites entendre
            <br />
            <span>votre voix.</span>
          </h1>
          <p className={styles.lead}>
            Importez gratuitement votre flux RSS ou votre chaîne YouTube, diffusez vos épisodes en audio et vidéo sur le web et le mobile, et suivez vos écoutes dans votre Studio.
          </p>
          <div className={styles.heroActions}>
            {renderPrimaryCta("Activer mon espace Studio", "Ouvrir mon espace créateur")}
            <Link href="#studios" className={styles.textLink}>
              Découvrir le studio physique <Icon name="arrow" />
            </Link>
          </div>
        </div>

        <aside className={styles.stage} aria-label="Modes de diffusion créateur">
          <div className={styles.stageTop}>
            <span className={styles.stageStatus}>
              <span className={styles.stagePulse} />
              Studio Créateur
            </span>
            <span className={styles.stageMeta}>Audio &amp; Vidéo · Web &amp; Mobile</span>
          </div>

          <div className={styles.stageVisual} aria-hidden="true">
            <div className={styles.orbit} />
            <div className={styles.orbitInner} />
            <div className={styles.wave}>
              {Array.from({ length: 39 }, (_, i) => (
                <span
                  key={i}
                  style={{
                    height: `${16 + Math.abs(Math.sin((i + activeMode * 3) * 1.45) * Math.cos(i * 0.42)) * 72}%`,
                    animationDelay: `${i * 22}ms`,
                  }}
                />
              ))}
            </div>
            <div className={styles.stageCore}>
              <Icon name={currentMode.icon} />
            </div>
          </div>

          <div className={styles.modeTabs} role="tablist" aria-label="Choisir une entrée créateur">
            {studioModes.map((mode, index) => (
              <button
                key={mode.id}
                type="button"
                role="tab"
                aria-selected={activeMode === index}
                onClick={() => setActiveMode(index)}
                className={`${styles.modeTab} ${activeMode === index ? styles.modeTabActive : ""}`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <div className={styles.modeReadout} role="tabpanel" aria-live="polite">
            <div>
              <strong>{currentMode.title}</strong>
              <p>{currentMode.detail}</p>
            </div>
            <span className={styles.modeBadge}>{currentMode.badge}</span>
          </div>
        </aside>
      </header>

      {/* 3 Engagements clairs */}
      <section className={styles.section} aria-labelledby="pillars-title">
        <div className={styles.sectionHeader}>
          <div>
            <p className={styles.sectionLabel}>Engagements transparents</p>
            <h2 id="pillars-title">
              Pourquoi choisir
              <br />
              Bamako Podcast ?
            </h2>
          </div>
          <p className={styles.sectionIntro}>
            Une plateforme claire dès le premier jour : ce qui est gratuit aujourd’hui, ce qui relève du studio, et ce qui arrive bientôt.
          </p>
        </div>

        <div className={styles.pillarsGrid}>
          {pillars.map((item) => (
            <article key={item.number} className={styles.pillar}>
              <div>
                <div className={styles.pillarHead}>
                  <div className={styles.pillarIcon}>
                    <Icon name={item.icon} />
                  </div>
                  {item.soon ? (
                    <span className={styles.soonTag}>Bientôt</span>
                  ) : (
                    <span className={styles.pillarIndex}>{item.number}</span>
                  )}
                </div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
              <div className={styles.pillarFoot}>
                <span>{item.metaLabel}</span>
                <span>{item.metaValue}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Comment démarrer */}
      <section className={styles.section} aria-labelledby="steps-title">
        <div className={styles.sectionHeader}>
          <div>
            <p className={styles.sectionLabel}>Mise en ligne simple</p>
            <h2 id="steps-title">En 3 étapes, votre page est prête.</h2>
          </div>
          <p className={styles.sectionIntro}>
            Pas de configuration lourde. Activez votre profil, reliez votre flux ou préparez votre émission, puis suivez vos auditeurs.
          </p>
        </div>

        <div className={styles.stepsGrid}>
          {steps.map((item) => (
            <div key={item.step} className={styles.stepItem}>
              <span className={styles.stepNum}>{item.step}</span>
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Le Studio Physique */}
      <section id="studios" className={styles.studioSection} aria-labelledby="studio-title">
        <div className={styles.studioCopy}>
          <p className={styles.sectionLabel}>Studio physique · Bamako</p>
          <h2 id="studio-title">
            Pas de matériel ?
            <br />
            <span>Notre studio vous ouvre ses portes.</span>
          </h2>
          <p className={styles.studioLead}>
            Nous disposons de notre propre studio d’enregistrement professionnel à Bamako. Réservez nos espaces équipés et bénéficiez de notre accompagnement technique pour vos enregistrements audio et vidéo, selon la formule choisie.
          </p>
          <ul className={styles.specList}>
            {studioSpecs.map((spec) => (
              <li key={spec}>
                <Icon name="check" />
                <span>{spec}</span>
              </li>
            ))}
          </ul>
          <div className={styles.studioActions}>
            <Link href="/tarifs" className={styles.secondaryBtn}>
              <span>Voir nos forfaits d’enregistrement</span>
              <Icon name="arrow" />
            </Link>
            <Link href="/contact" className={styles.textLink}>
              Poser une question <Icon name="arrow" />
            </Link>
          </div>
        </div>

        <div className={styles.gallery}>
          <div className={`${styles.galleryCol} ${styles.galleryColOffset}`}>
            <div className={`${styles.photoCard} ${styles.photoShort}`}>
              <Image
                src="/images/image1.jpg"
                alt="Studio d’enregistrement Bamako Podcast — cabine audio"
                fill
                sizes="(max-width: 767px) 50vw, 25vw"
              />
              <span className={styles.photoTag}>Cabine audio</span>
            </div>
            <div className={`${styles.photoCard} ${styles.photoTall}`}>
              <Image
                src="/images/image 2.jpg"
                alt="Studio d’enregistrement Bamako Podcast — plateau vidéo"
                fill
                sizes="(max-width: 767px) 50vw, 25vw"
              />
              <span className={styles.photoTag}>Plateau vidéo</span>
            </div>
          </div>

          <div className={styles.galleryCol}>
            <div className={`${styles.photoCard} ${styles.photoTall}`}>
              <Image
                src="/images/image 3.jpg"
                alt="Studio d’enregistrement Bamako Podcast — micros broadcast"
                fill
                sizes="(max-width: 767px) 50vw, 25vw"
              />
              <span className={styles.photoTag}>Prise de voix</span>
            </div>
            <div className={`${styles.photoCard} ${styles.photoShort}`}>
              <Image
                src="/images/image4.jpg"
                alt="Studio d’enregistrement Bamako Podcast — espace d’accueil"
                fill
                sizes="(max-width: 767px) 50vw, 25vw"
              />
              <span className={styles.photoTag}>Bamako Studio</span>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className={styles.ctaPanel} aria-labelledby="cta-title">
        <div>
          <p className={styles.sectionLabel}>À vous le micro</p>
          <h2 id="cta-title">
            Prêt à lancer
            <br />
            <span>votre émission ?</span>
          </h2>
          <p>
            Ouvrez votre espace créateur en moins de 2 minutes, importez votre flux RSS ou votre chaîne YouTube et présentez votre podcast sur le web et le mobile.
          </p>
        </div>
        <div className={styles.ctaRight}>
          {renderPrimaryCta("Activer mon Studio maintenant", "Créer mon compte créateur")}
          <span className={styles.ctaNote}>Import RSS &amp; YouTube sans frais</span>
        </div>
      </section>

      {/* Signature */}
      <div className={styles.bottomLine}>
        <Icon name="sound" />
        <p>Des outils clairs pour les voix qui méritent d’être écoutées.</p>
        <Link href="/tarifs">Découvrir les forfaits studio</Link>
      </div>
    </div>
  );
}
