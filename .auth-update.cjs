const fs = require('fs');
function edit(file, fn) { const before = fs.readFileSync(file, 'utf8'); fs.writeFileSync(file, fn(before)); }
function imports(s) { return s.replace('"use client";', '"use client";\n\nimport { useAuthActions } from "@/hooks/useAuthActions";'); }
edit('src/app/layout.tsx', s => s.replace('import React from "react";', 'import React, { Suspense } from "react";\nimport { AuthPromptModal } from "@/components/modals/AuthPromptModal";').replace('<AuthInitializer />', '<AuthInitializer />\n          <Suspense fallback={null}><AuthPromptModal /></Suspense>'));
edit('src/components/AppShell.tsx', s => s.replace('<Header onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)} />', '<Suspense fallback={null}><Header onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)} /></Suspense>').replace('<div ref={scrollRef}', '<div data-app-scroll ref={scrollRef}'));
edit('src/components/modals/AuthPromptModal.tsx', s => s.replaceAll('<Link href=', '<Link onClick={() => useAuthPromptStore.setState({ open: false })} href='));
edit('src/app/page.tsx', s => imports(s).replace('import { useAuthActions }', 'import { normalizeLanguage, matchesLanguage, matchesCategory } from "@/lib/catalog-filters";\nimport { useAuthActions }')
 .replace('searchParams.get("lang") || "ALL"', 'normalizeLanguage(searchParams.get("lang"))')
 .replace('  const handleToggleLike =', '  const promptAuth = useAuthActions("home", { like: (id: string) => handleToggleLike(id) }, !useAuthStore(s => s.isLoading) && (!isAuthenticated || likesLoaded));\n\n  const handleToggleLike =')
 .replace('showToast("Veuillez vous connecter pour aimer cet épisode");', 'promptAuth("like", [episodeId], "aimer cet épisode");')
 .replace('const visibleEpisode = (ep: any) => !isLocallyHidden(ep, "EPISODE", preferences);', 'const visibleEpisode = (ep: any) => !isLocallyHidden(ep, "EPISODE", preferences) && matchesLanguage(ep, langFilter) && matchesCategory(ep, selectedCategory);')
 .replace('const visiblePodcast = (pod: any) => !isLocallyHidden(pod, "PODCAST", preferences);', 'const visiblePodcast = (pod: any) => !isLocallyHidden(pod, "PODCAST", preferences) && matchesLanguage(pod, langFilter) && matchesCategory(pod, selectedCategory);')
 .replace('return langFilter === "ALL" || episode.language?.code === langFilter || episode.podcast?.primaryLanguage?.code === langFilter;', 'return matchesLanguage(episode, langFilter);')
 .replace(/langFilter === "ALL" \|\|\s*ep.language\?\.code === langFilter \|\|\s*ep.podcast\?\.primaryLanguage\?\.code === langFilter,/, 'matchesLanguage(ep, langFilter),')
 .replaceAll(/langFilter === "ALL" \|\|\s*p.primaryLanguage\?\.code === langFilter \|\|\s*p.language\?\.code === langFilter,/g, 'matchesLanguage(p, langFilter),'));
edit('src/app/explore/page.tsx', s => imports(s).replace('import { useAuthActions }', 'import { normalizeLanguage } from "@/lib/catalog-filters";\nimport { useAuthActions }')
 .replaceAll('searchParams.get("lang") || ""', '(normalizeLanguage(searchParams.get("lang")) === "ALL" ? "" : normalizeLanguage(searchParams.get("lang")))')
 .replace('  // Handle Save / Unsave Episode', '  const promptAuth = useAuthActions("explore", {\n    like: (id: string) => handleToggleLike(id),\n    save: (ep: any) => handleToggleSave(ep),\n  }, !isAuthenticated || (likesLoaded && !!userSavedResponse));\n\n  // Handle Save / Unsave Episode')
 .replace('showToast("Veuillez vous connecter pour enregistrer cet épisode");', 'promptAuth("save", [ep], "enregistrer cet épisode");')
 .replace('showToast("Veuillez vous connecter pour aimer cet épisode");', 'promptAuth("like", [episodeId], "aimer cet épisode");'));
edit('src/app/podcasts/[slug]/page.tsx', s => imports(s).replace('  const needLogin = () => router.push(`/login?redirect=${encodeURIComponent(`/podcasts/${slug}`)}`);', '  const promptAuth = useAuthActions(`podcast:${slug}`, { follow: () => toggleFollow(), save: (ep: Episode) => toggleSave(ep) }, status === "ready" && !authLoading);')
 .replace('if (!isAuthenticated) return needLogin();', 'if (!isAuthenticated) return promptAuth("follow", [], "suivre cette émission");')
 .replace('const toggleSave = async (ep: Episode) => {\n    if (!isAuthenticated) return promptAuth("follow", [], "suivre cette émission");', 'const toggleSave = async (ep: Episode) => {\n    if (!isAuthenticated) return promptAuth("save", [ep], "enregistrer cet épisode");'));
edit('src/app/podcasts/[slug]/episodes/[episodeSlug]/page.tsx', s => imports(s)
 .replace('  if (status === "loading") return', '  const promptAuth = useAuthActions(`episode:${slug}:${episodeSlug}`, {\n    save: () => toggleSave(), like: () => toggleLike(), download: () => handleRemoteDownload(),\n  }, status === "ready" && !authLoading && (!isAuthenticated || likesLoaded));\n\n  if (status === "loading") return')
 .replace('  const login = () => router.push(`/login?redirect=${encodeURIComponent(`/podcasts/${slug}/episodes/${episodeSlug}`)}`);', '')
 .replace('const toggleSave = async () => {\n    if (!isAuthenticated) return login();', 'const toggleSave = async () => {\n    if (!isAuthenticated) return promptAuth("save", [], "enregistrer cet épisode");')
 .replace('const toggleLike = async () => {\n    if (!isAuthenticated) return login();', 'const toggleLike = async () => {\n    if (!isAuthenticated) return promptAuth("like", [], "aimer cet épisode");')
 .replace('const handleRemoteDownload = async () => {\n    if (!isAuthenticated) return login();', 'const handleRemoteDownload = async () => {\n    if (!isAuthenticated) return promptAuth("download", [], "retrouver cet épisode sur votre téléphone");'));
edit('src/components/player/PersistentPlayer.tsx', s => imports(s)
 .replace('  const handleToggleLike = async (e: React.MouseEvent) => {', '  const promptAuth = useAuthActions("player", { like: async (id: string) => { await toggleLike(id); } }, !isAuthenticated || likesLoaded);\n  const handleToggleLike = async (e: React.MouseEvent) => {')
 .replace('router.push(`/login?redirect=${encodeURIComponent(typeof window !== "undefined" ? window.location.pathname : "/")}`);', 'promptAuth("like", [currentEpisode.id], "aimer cet épisode");'));
edit('src/components/PodcastRating.tsx', s => imports(s)
 .replace('  const handleRate =', '  const promptAuth = useAuthActions(`rating:${podcastId}`, { rate: (score: number) => handleRate(score) }, !!data);\n  const handleRate =')
 .replace('if (!isAuthenticated) return router.push(`/login?redirect=${encodeURIComponent(pathname)}`);', 'if (!isAuthenticated) return promptAuth("rate", [score], "noter cette émission");'));
edit('src/components/public/ReportButton.tsx', s => imports(s)
 .replace('  const submit =', '  const promptAuth = useAuthActions(`report:${targetType}:${targetId}`, { open: () => setOpen(true) });\n  const submit =')
 .replace('router.push(`/login?redirect=${encodeURIComponent(pathname || "/")}`)', 'promptAuth("open", [], "signaler ce contenu")'));
edit('src/components/modals/AddToPlaylistModal.tsx', s => imports(s)
 .replace('  if (!isOpen || !episodeId) return null;', '  const promptAuth = useAuthActions("playlist-source", {});\n  React.useEffect(() => {\n    if (isOpen && episodeId && !isAuthenticated) {\n      useAuthPromptStore.getState().request("playlist", "open", [episodeId], "ajouter cet épisode à une playlist");\n      onClose();\n    }\n  }, [isOpen, episodeId, isAuthenticated, onClose]);\n\n  if (!isOpen || !episodeId || !isAuthenticated) return null;')
 .replace('import { useAuthActions } from "@/hooks/useAuthActions";', 'import { useAuthPromptStore } from "@/store/authPromptStore";')
 .replace('  const promptAuth = useAuthActions("playlist-source", {});\n', ''));
edit('src/components/CommentsSection.tsx', s => imports(s)
 .replace('  const login = () => router.push(`/login?redirect=${encodeURIComponent(pathname)}`);', '')
 .replace('  const getCommentAuthor =', '  const promptAuth = useAuthActions(`comments:${episodeId}`, {\n    compose: () => textareaRef.current?.focus(),\n    reply: (target: Comment, rootId?: string) => handleReplyTo(target, rootId),\n    like: (comment: Comment) => handleToggleLike(comment),\n    reaction: (comment: Comment, emoji: string) => handleToggleReaction(comment, emoji),\n  }, !!data);\n  const login = () => promptAuth("compose", [], "commenter cet épisode");\n\n  const getCommentAuthor =')
 .replace('const handleReplyTo = (target: Comment, rootId?: string) => {\n    if (!isAuthenticated) return login();', 'const handleReplyTo = (target: Comment, rootId?: string) => {\n    if (!isAuthenticated) return promptAuth("reply", [target, rootId], "répondre à ce commentaire");')
 .replaceAll('if (!isAuthenticated) return login();\n\n    const currentLiked', 'if (!isAuthenticated) return promptAuth("like", [comment], "aimer ce commentaire");\n\n    const currentLiked')
 .replace('if (!isAuthenticated) return login();\n\n    setBurstHeartCommentId', 'if (!isAuthenticated) return promptAuth("like", [comment], "aimer ce commentaire");\n\n    setBurstHeartCommentId')
 .replace('if (!isAuthenticated) return login();\n\n    const currentReaction', 'if (!isAuthenticated) return promptAuth("reaction", [comment, emoji], "réagir à ce commentaire");\n\n    const currentReaction'));
for (const file of ['src/components/home/VisitorSuggestions.tsx','src/components/home/TrendingEpisodes.tsx']) edit(file, s => s.replace('"use client";', '"use client";\nimport { matchesLanguage } from "@/lib/catalog-filters";').replace('(language === "ALL" || episode.language?.code === language || episode.podcast?.primaryLanguage?.code === language)', 'matchesLanguage(episode, language)'));
