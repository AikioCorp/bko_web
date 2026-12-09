"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Headphones, LogIn, UserPlus } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useAuthPromptStore } from "@/store/authPromptStore";
import { AddToPlaylistModal } from "./AddToPlaylistModal";
import { useAuthActions } from "@/hooks/useAuthActions";

export function AuthPromptModal() {
  const router = useRouter();
  const { pending, open, error, dismiss, hydrate } = useAuthPromptStore();
  const [episodeId, setEpisodeId] = useState<string | null>(null);
  useAuthActions("playlist", { open: (id: string) => setEpisodeId(id) });
  useEffect(() => { hydrate(); }, [hydrate]);
  const target = encodeURIComponent(pending?.returnUrl || "/");
  const navigate = (event: React.MouseEvent<HTMLAnchorElement>, signup: boolean) => {
    event.preventDefault();
    router.push(`/login?${signup ? "tab=register&" : ""}redirect=${target}`);
    useAuthPromptStore.setState({ open: false });
  };
  return <>
    <Dialog open={open} onOpenChange={value => { if (!value) dismiss(); }}>
      <DialogContent overlayClassName="z-[150]" className="z-[160] w-[calc(100%-2rem)] max-w-md rounded-2xl border-[#FFBF00]/20 p-7 text-white">
        <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFBF00]/10 text-[#FFBF00]"><Headphones size={24} /></div>
        <DialogTitle className="pr-4 text-2xl font-bold leading-tight">Gardez le fil de vos écoutes</DialogTitle>
        <DialogDescription className="text-sm leading-relaxed text-[#6B7280] dark:text-[#B8B8B8]">Connectez-vous pour {pending?.message || "continuer"}. Après la connexion, vous retrouverez cette page et votre action reprendra automatiquement.</DialogDescription>
        <div className="mt-3 grid gap-3">
          <Link onClick={event => navigate(event, false)} href={`/login?redirect=${target}`} className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#FFBF00] px-5 py-3 font-semibold text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFBF00]"><LogIn size={18} />Se connecter</Link>
          <Link onClick={event => navigate(event, true)} href={`/login?tab=register&redirect=${target}`} className="flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#454545] px-5 py-3 font-semibold hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFBF00]"><UserPlus size={18} />Créer un compte</Link>
        </div>
      </DialogContent>
    </Dialog>
    {error && <div role="alert" className="fixed bottom-28 left-1/2 z-[170] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-xl border border-[#454545] bg-white dark:bg-[#141414] p-4 text-sm text-white">{error}<button onClick={dismiss} className="ml-3 text-[#FFBF00]">Fermer</button></div>}
    <AddToPlaylistModal episodeId={episodeId} isOpen={!!episodeId} onClose={() => setEpisodeId(null)} />
  </>;
}
