"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Clapperboard, Play } from "lucide-react";
import { fetchApi } from "@/lib/api";
import { fetchClips, formatClipDuration, formatCompactCount, resolveClipThumbnail, unwrapClipPayload, type ClipDTO } from "@/lib/clips";
import { decodeHtmlEntities } from "@/lib/utils";

async function loadPodcastClips(podcastId: string): Promise<ClipDTO[]> {
  try {
    const res = await fetchApi<any>(`/podcasts/${encodeURIComponent(podcastId)}/clips?limit=20`);
    const payload = unwrapClipPayload<any>(res);
    const items = Array.isArray(payload) ? payload : payload?.items;
    if (Array.isArray(items)) return items as ClipDTO[];
  } catch {
    /* repli ci-dessous */
  }
  const res = await fetchClips({ limit: 20, podcastId });
  return res.items || [];
}

/** Carrousel vertical (9:16) des Clips d'une émission. Un clic ouvre le lecteur de Clips sur ce clip. */
export function PodcastClipsRail({ podcastId }: { podcastId: string }) {
  const [clips, setClips] = useState<ClipDTO[] | null>(null);
  const rail = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let alive = true;
    loadPodcastClips(podcastId).then((c) => alive && setClips(c));
    return () => {
      alive = false;
    };
  }, [podcastId]);

  if (!clips || clips.length === 0) return null;

  const scroll = (dir: 1 | -1) => rail.current?.scrollBy({ left: dir * 480, behavior: "smooth" });

  return (
    <section className="space-y-4" aria-label="Clips de l'émission">
      <div className="flex items-center justify-between border-b border-[#202020] pb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <Clapperboard className="w-5 h-5 text-[#FFBF00]" />
            Clips
          </h2>
          <p className="text-xs text-[#808080] mt-0.5">Les meilleurs moments en vidéo courte</p>
        </div>
        <div className="hidden sm:flex items-center gap-1.5">
          <button onClick={() => scroll(-1)} aria-label="Précédent" className="w-8 h-8 rounded-full bg-[#181818] border border-[#2A2A2A] hover:border-[#FFBF00]/50 text-white flex items-center justify-center">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button onClick={() => scroll(1)} aria-label="Suivant" className="w-8 h-8 rounded-full bg-[#181818] border border-[#2A2A2A] hover:border-[#FFBF00]/50 text-white flex items-center justify-center">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div ref={rail} className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 no-scrollbar">
        {clips.map((clip) => {
          const thumb = resolveClipThumbnail(clip);
          const dur = formatClipDuration(clip.durationSeconds);
          return (
            <Link
              key={clip.id}
              href={`/clips?start=${encodeURIComponent(clip.id)}`}
              className="group relative snap-start shrink-0 w-[132px] sm:w-[156px] aspect-[9/16] rounded-2xl overflow-hidden bg-[#141414] border border-[#222222] hover:border-[#FFBF00]/50 transition-colors"
            >
              {thumb && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={thumb} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
              <span className="absolute top-2 right-2 w-7 h-7 rounded-full bg-[#FFBF00] text-[#0B0B0B] flex items-center justify-center opacity-90">
                <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
              </span>
              <div className="absolute inset-x-0 bottom-0 p-2.5 space-y-1">
                <p className="text-[11px] font-bold text-white leading-snug line-clamp-3">{decodeHtmlEntities(clip.title)}</p>
                <p className="text-[10px] text-white/70">
                  {dur}
                  {dur && clip.viewsCount > 0 ? " · " : ""}
                  {clip.viewsCount > 0 ? `${formatCompactCount(clip.viewsCount)} vues` : ""}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
