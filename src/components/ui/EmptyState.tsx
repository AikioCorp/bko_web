"use client";

import React from "react";
import { SearchX, Compass, TrendingUp, RefreshCw } from "lucide-react";

interface EmptyStateProps {
  title?: string;
  query?: string;
  onResetQuery?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title = "Aucun résultat trouvé",
  query,
  onResetQuery,
}) => {
  return (
    <div className="bg-white dark:bg-[#121722] border border-[#E5E7EB] dark:border-[#1E2638] rounded-2xl p-8 md:p-12 text-center max-w-2xl mx-auto space-y-6 shadow-sm dark:shadow-xl">
      <div className="w-16 h-16 bg-[#FFBF00]/15 dark:bg-[#E5A93C]/10 border border-[#FFBF00]/40 dark:border-[#E5A93C]/30 text-[#E5A800] dark:text-[#E5A93C] rounded-full flex items-center justify-center mx-auto">
        <SearchX className="w-8 h-8" />
      </div>

      <div className="space-y-2">
        <h3 className="text-xl font-extrabold text-[#0B0B0B] dark:text-white">{title}</h3>
        {query && (
          <p className="text-sm text-[#4B5563] dark:text-gray-400">
            Aucun contenu ne correspond à la recherche <span className="text-[#E5A800] dark:text-[#FFBF00] font-semibold">"{query}"</span>.
          </p>
        )}
      </div>

      {/* Suggérer des alternatives */}
      <div className="bg-[#F9FAFB] dark:bg-[#0A0D14] border border-[#E5E7EB] dark:border-[#1E2638] rounded-xl p-4 text-left space-y-2 text-xs text-[#374151] dark:text-gray-300">
        <p className="font-bold text-[#0B0B0B] dark:text-white mb-1">💡 Suggestions pour trouver du contenu :</p>
        <ul className="list-disc list-inside space-y-1 text-[#4B5563] dark:text-gray-400">
          <li>Vérifiez l'orthographe des termes recherchés.</li>
          <li>Essayez un nom d'hôte, un sujet ou une ville (ex: *Bamako*, *Bambara*, *Sahel*).</li>
          <li>Explorez directement nos thématiques phares ci-dessous.</li>
        </ul>
      </div>

      <div className="flex flex-wrap justify-center gap-4 pt-2">
        {onResetQuery && (
          <button
            onClick={onResetQuery}
            className="bg-[#F3F4F6] dark:bg-[#1E2638] text-[#0B0B0B] dark:text-white border border-[#E5E7EB] dark:border-transparent px-5 py-2.5 rounded-full text-xs font-bold hover:bg-[#E5E7EB] dark:hover:bg-[#2A344A] transition flex items-center space-x-2"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Réinitialiser la recherche</span>
          </button>
        )}

        <a
          href="/explore"
          className="bg-[#FFBF00] text-[#0B0B0B] px-5 py-2.5 rounded-full text-xs font-bold hover:bg-[#E5AB00] transition flex items-center space-x-2 shadow-sm"
        >
          <Compass className="w-3.5 h-3.5" />
          <span>Explorer les catégories</span>
        </a>
      </div>
    </div>
  );
};
