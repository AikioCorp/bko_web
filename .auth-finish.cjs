const fs = require('fs');
function edit(file, fn) { fs.writeFileSync(file, fn(fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'))); }
edit('src/app/podcasts/[slug]/page.tsx', s => s.replace('if (!isAuthenticated) return needLogin();', 'if (!isAuthenticated) return promptAuth("save", [ep], "enregistrer cet épisode");'));
edit('src/app/podcasts/[slug]/episodes/[episodeSlug]/page.tsx', s => s
 .replace('const toggleSave = async () => {\n    if (!isAuthenticated) return login();', 'const toggleSave = async () => {\n    if (!isAuthenticated) return promptAuth("save", [], "enregistrer cet épisode");')
 .replace('const toggleLike = async () => {\n    if (!isAuthenticated) return login();', 'const toggleLike = async () => {\n    if (!isAuthenticated) return promptAuth("like", [], "aimer cet épisode");')
 .replace('const handleRemoteDownload = async () => {\n    if (!isAuthenticated) return login();', 'const handleRemoteDownload = async () => {\n    if (!isAuthenticated) return promptAuth("download", [], "retrouver cet épisode sur votre téléphone");'));
edit('src/components/CommentsSection.tsx', s => s
 .replace('const handleReplyTo = (target: Comment, rootId?: string) => {\n    if (!isAuthenticated) return login();', 'const handleReplyTo = (target: Comment, rootId?: string) => {\n    if (!isAuthenticated) return promptAuth("reply", [target, rootId], "répondre à ce commentaire");')
 .replace('if (!isAuthenticated) return login();\n\n    const currentLiked', 'if (!isAuthenticated) return promptAuth("like", [comment], "aimer ce commentaire");\n\n    const currentLiked')
 .replace('if (!isAuthenticated) return login();\n\n    setBurstHeartCommentId', 'if (!isAuthenticated) return promptAuth("like", [comment], "aimer ce commentaire");\n\n    setBurstHeartCommentId')
 .replace('if (!isAuthenticated) return login();\n\n    const currentReaction', 'if (!isAuthenticated) return promptAuth("reaction", [comment, emoji], "réagir à ce commentaire");\n\n    const currentReaction'));
edit('src/components/Header.tsx', s => s
 .replace('usePathname, useRouter', 'usePathname, useRouter, useSearchParams')
 .replace('import { AppDownloadModal }', 'import { normalizeLanguage } from "@/lib/catalog-filters";\nimport { AppDownloadModal }')
 .replace('  const [activeLang, setActiveLang] = useState<string>("ALL");', '  const searchParams = useSearchParams();\n  const activeLang = normalizeLanguage(searchParams.get("lang"));')
 .replace(/  const \[languages, setLanguages\][\s\S]*?\n  \]\);/, '  const languages: LanguageItem[] = [\n    { code: "ALL", name: "Tout" }, { code: "fr", name: "Français" },\n    { code: "en", name: "English" }, { code: "bm", name: "Bamanakan" },\n  ];')
 .replace(/  \/\/ Sync active language[\s\S]*?\n  \/\/ Check user/, '  useEffect(() => { setSearchQuery(searchParams.get("q") || ""); }, [searchParams]);\n\n  // Check user')
 .replace(/  \/\/ Fetch languages dynamically[\s\S]*?\n  const isSuperAdmin/, '  const isSuperAdmin')
 .replace(/  const handleLanguageChange = \(code: string\) => \{[\s\S]*?\n  \};/, '  const handleLanguageChange = (code: string) => {\n    const params = new URLSearchParams(searchParams.toString());\n    if (code === "ALL") params.delete("lang"); else params.set("lang", code);\n    params.delete("offset"); params.delete("page");\n    const destination = ["/", "/explore", "/podcasts"].includes(pathname || "") ? pathname : "/explore";\n    router.push(`${destination}${params.size ? `?${params}` : ""}`, { scroll: false });\n  };')
 .replace('                type="button"\n                onClick={() => handleLanguageChange(lang.code)}', '                type="button"\n                aria-pressed={isSelected}\n                onClick={() => handleLanguageChange(lang.code)}'));
edit('src/app/podcasts/page.tsx', s => s
 .replace('useMemo, useState', 'Suspense, useMemo, useState')
 .replace('import SuggestBanner', 'import { useRouter, useSearchParams } from "next/navigation";\nimport { matchesLanguage, normalizeLanguage } from "@/lib/catalog-filters";\nimport SuggestBanner')
 .replace('export default function PodcastsCatalogPage()', 'function PodcastsCatalogContent()')
 .replace('  const [selectedLanguage, setSelectedLanguage] = useState("ALL");', '  const router = useRouter();\n  const searchParams = useSearchParams();\n  const selectedLanguage = normalizeLanguage(searchParams.get("lang"));\n  const setSelectedLanguage = (code: string) => {\n    const params = new URLSearchParams(searchParams.toString());\n    if (code === "ALL") params.delete("lang"); else params.set("lang", code);\n    router.replace(`/podcasts${params.size ? `?${params}` : ""}`, { scroll: false });\n  };')
 .replace('useSWR("/podcasts?limit=60", fetcher)', 'useSWR(`/podcasts?limit=60${selectedLanguage !== "ALL" ? `&language=${encodeURIComponent(selectedLanguage)}` : ""}`, fetcher)')
 .replace(/    const langCode[\s\S]*?    return matchesSearch && matchesLang;/, '    return matchesSearch && matchesLanguage(p, selectedLanguage);')
 .replace('          </div>\n        </div>\n      </div>\n\n      {/* Grid', '            <button onClick={() => setSelectedLanguage("en")} aria-pressed={selectedLanguage === "en"} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${selectedLanguage === "en" ? "bg-[#FFBF00] text-black" : "text-[#888888] hover:text-white"}`}>English</button>\n          </div>\n        </div>\n      </div>\n\n      {/* Grid')
 + '\n\nexport default function PodcastsCatalogPage() {\n  return <Suspense fallback={null}><PodcastsCatalogContent /></Suspense>;\n}\n');
edit('src/components/AppShell.tsx', s => s
 .replace('import { fetchApi }', 'import { readPendingAction } from "@/store/authPromptStore";\nimport { fetchApi }')
 .replace(/    const saved = sessionStorage.getItem\(`scroll-\$\{pathname\}`\);[\s\S]*?  \}, \[pathname\]\);/, '    const pending = readPendingAction();\n    const currentUrl = window.location.pathname + window.location.search + window.location.hash;\n    const top = pending?.returnUrl === currentUrl ? pending.scrollTop : 0;\n    container.scrollTop = top;\n    window.scrollTo(0, 0);\n  }, [pathname]);'));
