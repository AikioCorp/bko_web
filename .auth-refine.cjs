const fs = require('fs');
function edit(file, fn) { fs.writeFileSync(file, fn(fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'))); }
edit('src/components/Header.tsx', s => s.replace(/    const targetUrl = query[\s\S]*?    router.push\(targetUrl\);/, '    const params = new URLSearchParams(pathname === "/explore" ? searchParams.toString() : "");\n    if (query) params.set("q", query); else params.delete("q");\n    if (activeLang !== "ALL") params.set("lang", activeLang); else params.delete("lang");\n    router.push(`/explore${params.size ? `?${params}` : ""}`);')
 .replace('        {/* Functional Language Filter Pills */}', '        <select aria-label="Langue du catalogue" value={activeLang} onChange={e => handleLanguageChange(e.target.value)} className="md:hidden max-w-24 bg-[#141414] text-xs text-white outline-none focus:ring-1 focus:ring-[#FFBF00]">{languages.map(lang => <option key={lang.code} value={lang.code}>{lang.name}</option>)}</select>\n\n        {/* Functional Language Filter Pills */}'));
edit('src/app/page.tsx', s => s.replace('  const [selectedCategory, setSelectedCategory] = useState("all");', '  const selectedCategory = searchParams.get("category") || "all";\n  const setSelectedCategory = (category: string) => {\n    const params = new URLSearchParams(searchParams.toString());\n    if (category === "all") params.delete("category"); else params.set("category", category);\n    router.replace(`/${params.size ? `?${params}` : ""}`, { scroll: false });\n  };'));
edit('src/app/explore/page.tsx', s => {
 s = s.replace('  // Pagination state for Episodes', '  const filterKey = [qParam, activeView, formatFilter, sortOrder, selectedLang, selectedCat, selectedCountry, selectedDuration].join("|");\n\n  // Pagination state for Episodes');
 for (const type of ['episode','podcast']) {
   const upper = type[0].toUpperCase() + type.slice(1);
   s = s.replace(`  const [${type}Offset, set${upper}Offset] = useState(0);`, `  const [${type}Page, set${upper}Page] = useState({ key: filterKey, offset: 0 });\n  const ${type}Offset = ${type}Page.key === filterKey ? ${type}Page.offset : 0;\n  const set${upper}Offset = (value: number | ((previous: number) => number)) => set${upper}Page(previous => ({ key: filterKey, offset: typeof value === "function" ? value(previous.key === filterKey ? previous.offset : 0) : value }));`);
 }
 return s.replace('save: (ep: any) => savedEpisodeIds.has(ep.id) ? undefined : handleToggleSave(ep)', 'save: (ep: any) => (userSavedResponse?.data || []).some((saved: any) => saved.id === ep.id) ? undefined : handleToggleSave(ep)');
});
edit('src/components/ui/dialog.tsx', s => s.replace('>Close</span>', '>Fermer</span>'));
