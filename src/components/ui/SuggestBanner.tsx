"use client";

import React, { useState } from "react";
import { Radio } from "lucide-react";
import { Button } from "@/components/ui/button";
import SuggestModal from "./SuggestModal";

export default function SuggestBanner() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <div className="w-full bg-white dark:bg-[#111111] border border-[#E5E7EB] dark:border-[#222222] rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-6 transition-all hover:border-[#D1D5DB] dark:hover:border-[#333333]">
        <div className="flex items-center gap-6">
          <div className="w-14 h-14 rounded-full border border-[#FFBF00]/30 bg-[#FFBF00]/10 flex items-center justify-center shrink-0">
            <Radio className="w-6 h-6 text-[#E5A800] dark:text-[#FFBF00]" />
          </div>
          <div className="space-y-1">
            <h3 className="text-xl font-bold text-[#0B0B0B] dark:text-white tracking-tight">
              Tu ne trouves pas ta voix favorite ?
            </h3>
            <p className="text-[#6B7280] dark:text-[#888888] text-sm">
              Suggère un griot, un animateur radio ou un studio indépendant de Bamako.
            </p>
          </div>
        </div>
        <Button 
          className="shrink-0 bg-[#F3F4F6] dark:bg-[#222222] hover:bg-[#E5E7EB] dark:hover:bg-[#333333] text-[#0B0B0B] dark:text-white border border-[#D1D5DB] dark:border-[#444444] rounded-full px-6 py-5 font-medium transition-all hover:scale-105"
          onClick={() => setIsModalOpen(true)}
        >
          Proposer une émission
        </Button>
      </div>

      <SuggestModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </>
  );
}
