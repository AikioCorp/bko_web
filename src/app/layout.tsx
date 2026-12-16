import React, { Suspense } from "react";
import type { Metadata } from "next";
import { AuthPromptModal } from "@/components/modals/AuthPromptModal";
import { PostHogProvider } from "@/components/PostHogProvider";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  buildGlobalJsonLd,
  DEFAULT_OG_IMAGE,
  PUBLISHER_NAME,
  PUBLISHER_URL,
  SITE_DEFAULT_DESCRIPTION,
  SITE_DEFAULT_TITLE,
  SITE_NAME,
  SITE_URL,
} from "@/lib/seo";
import { APPLE_APP_ID } from "@/lib/appLinks";
import { AuthInitializer } from "../components/AuthInitializer";
import { AppShell } from "../components/AppShell";
import { GoogleAuthProvider } from "../components/GoogleAuthProvider";
import { ThemeProvider } from "../components/ThemeProvider";
import "./globals.css";

const THEME_INIT_SCRIPT = `(function(){try{var k="bko-theme";var t=localStorage.getItem(k);if(t!=="light"&&t!=="dark"&&t!=="system"){t="system";}var r=t==="system"?(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):t;var d=document.documentElement;d.classList.toggle("dark",r==="dark");d.classList.toggle("light",r==="light");d.dataset.theme=r;d.dataset.themePref=t;d.style.colorScheme=r;}catch(e){}})();`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_DEFAULT_TITLE,
  description: SITE_DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  itunes: {
    appId: APPLE_APP_ID,
  },
  keywords: [
    "Bamako Podcast",
    "podcast Mali",
    "podcast Bamako",
    "studio podcast Bamako",
    "podcasts Afrique",
    "podcast bambara",
    "podcast français Mali",
    "enregistrement podcast Mali",
  ],
  authors: [{ name: PUBLISHER_NAME, url: PUBLISHER_URL }],
  creator: PUBLISHER_NAME,
  publisher: PUBLISHER_NAME,
  icons: {
    icon: "/brand/favicon.png",
    shortcut: "/brand/favicon.png",
    apple: "/brand/app-icon.png",
  },
  openGraph: {
    title: SITE_DEFAULT_TITLE,
    description: SITE_DEFAULT_DESCRIPTION,
    url: SITE_URL,
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1024,
        height: 1024,
        alt: SITE_NAME,
      },
    ],
    siteName: SITE_NAME,
    locale: "fr_FR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_DEFAULT_TITLE,
    description: SITE_DEFAULT_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
        <JsonLd data={buildGlobalJsonLd()} />
      </head>
      <body className="bg-[#F8F9FA] text-[#0B0B0B] dark:bg-[#0B0B0B] dark:text-white h-screen overflow-hidden flex flex-col font-sans selection:bg-[#FFBF00] selection:text-[#0B0B0B]">
        <PostHogProvider>
          <ThemeProvider />
          <AuthInitializer />
          <Suspense fallback={null}><AuthPromptModal /></Suspense>
          <GoogleAuthProvider>
            <AppShell>
              {children}
            </AppShell>
          </GoogleAuthProvider>
        </PostHogProvider>
      </body>
    </html>
  );
}
