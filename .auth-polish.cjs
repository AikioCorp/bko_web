const fs = require('fs');
function edit(file, fn) { fs.writeFileSync(file, fn(fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'))); }
edit('src/components/modals/AuthPromptModal.tsx', s => s.replace('<DialogContent className=', '<DialogContent overlayClassName="z-[150]" className=').replace(' [&+*]:z-[160]', ''));
for (const [file, scope, message] of [
  ['src/components/modals/ClaimPodcastModal.tsx', '`claim:${podcastId}`', 'revendiquer cette émission'],
  ['src/components/modals/SubscriptionCheckoutModal.tsx', '"checkout"', 'continuer vers le paiement'],
]) edit(file, s => s
 .replace('"use client";', '"use client";\nimport { useAuthModal } from "@/hooks/useAuthModal";')
 .replace('  onClose,\n', '  onClose: closeParent,\n')
 .replace('  if (!isOpen) return null;', `  const { visible, close: onClose } = useAuthModal(${scope}, isOpen, closeParent, "${message}");\n  if (!visible) return null;`)
 .replace(/    if \(!isAuthenticated\) \{[\s\S]*?\n    \}\n/, ''));
edit('src/app/register/page.tsx', s => s.replace('router.replace("/login?tab=register");', 'const params = new URLSearchParams(window.location.search);\n    params.set("tab", "register");\n    router.replace(`/login?${params}`);'));
// Filter values live in the URL: a single source avoids two competing effects overwriting clicks.
edit('src/app/explore/page.tsx', s => {
 s = s.replace('  // Local state', `  const updateFilter = (key: string, value: string, empty = "") => {\n    const params = new URLSearchParams(window.location.search);\n    if (!value || value === empty) params.delete(key); else params.set(key, value);\n    router.replace(\x60\x24{pathname}\x24{params.size ? \x60?\x24{params}\x60 : ""}\x60, { scroll: false });\n  };\n\n  // Local state`);
 for (const [state, setter, param, defaultValue] of [
  ['activeView','setActiveView','view','episodes'], ['formatFilter','setFormatFilter','format','ALL'],
  ['sortOrder','setSortOrder','sort','recent'], ['selectedLang','setSelectedLang','lang',''],
  ['selectedCat','setSelectedCat','category',''], ['selectedCountry','setSelectedCountry','country',''],
  ['selectedDuration','setSelectedDuration','duration','ALL'],
 ]) {
   const re = new RegExp('  const \\[' + state + ', ' + setter + '\\] = useState[^\\n]+;');
   const paramVar = {activeView:'viewParam',formatFilter:'formatParam',sortOrder:'sortParam',selectedLang:'langParam',selectedCat:'catParam',selectedCountry:'countryParam',selectedDuration:'durationParam'}[state];
   s = s.replace(re, `  const ${state} = ${paramVar};\n  const ${setter} = (value: string) => updateFilter("${param}", value, "${defaultValue}");`);
 }
 s = s.replace(/  \/\/ Synchronize state when URL[\s\S]*?  \/\/ Reset pagination/, `  useEffect(() => {\n    setSearchInput(qParam); setDebouncedQ(qParam);\n  }, [qParam]);\n  useEffect(() => {\n    if (debouncedQ !== qParam) updateFilter("q", debouncedQ);\n  }, [debouncedQ]);\n\n  // Reset pagination`);
 s = s.replace('    setPodcastOffset(0);\n  }, [', '    setPodcastOffset(0);\n    setLoadedEpisodes([]); setLoadedPodcasts([]); setIsLoadingMore(false);\n  }, [');
 s = s.replace(/  const resetAllFilters = \(\) => \{[\s\S]*?\n  \};/, `  const resetAllFilters = () => {\n    setSearchInput(""); setDebouncedQ("");\n    router.replace(pathname || "/explore", { scroll: false });\n  };`);
 return s;
});
