"use client";
import { AdminPageAccess, AdminAction, useAdminAccess } from "@/components/admin/AdminAccess";
import { hasPermission } from "@/lib/admin-permissions";
import { CoverImageUploader, uploadImageFile } from "@/components/media/CoverImageUploader";
import { CategoryIcon } from "@/components/ui/CategoryIcon";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ChevronLeft,
  ExternalLink,
  MoreHorizontal,
  CheckCircle,
  AlertCircle,
  PauseCircle,
  Play,
  Save,
  Link as LinkIcon,
  RefreshCw,
  Search,
  Plus,
  Clock,
  ShieldAlert,
  Users,
  Copy,
  Archive,
  Ban,
  Trash2,
  FolderPlus,
  GitMerge,
  Loader2,
  Rss as RssIcon,
  Power,
  Headphones,
  Edit3,
  Info,
  Shield,
  UserCheck,
  X,
  ArrowRightLeft,
  Crown,
  Camera,
  UploadCloud,
  Youtube
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LanguageBadges, LanguageMultiSelect } from "@/components/ui/LanguageMultiSelect";
import { buildLanguagePayload, extractLanguageCodes, getLanguageLabel } from "@/lib/languages";
import useSWR from "swr";
import { adminApi } from "@/lib/api";

const TABS = ["Épisodes", "Sources RSS", "YouTube", "Équipe", "Historique", "Informations", "Paramètres"];

export default function AdminPodcastDetailsPage() {
  const { id } = useParams();
  const router = useRouter();
  const { access } = useAdminAccess();
  const canEdit = hasPermission(access, "catalog.edit");
  const headerCoverInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploadingHeaderCover, setIsUploadingHeaderCover] = useState(false);
  const [coverFeedback, setCoverFeedback] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState("Épisodes");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isBulkPublishing, setIsBulkPublishing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [showNewEpisodeModal, setShowNewEpisodeModal] = useState(false);
  const [newEpisodeTitle, setNewEpisodeTitle] = useState("");
  const [newEpisodeUrl, setNewEpisodeUrl] = useState("");
  const [newEpisodeDescription, setNewEpisodeDescription] = useState("");
  const [isCreatingEpisode, setIsCreatingEpisode] = useState(false);
  const [isFetchingPreview, setIsFetchingPreview] = useState(false);

  // Data fetching
  const { data: raw, isLoading, error, mutate } = useSWR(
    id ? `/admin/podcasts/${id}` : null,
    (url: string) => adminApi(url).then((res) => {
      if (!res.success) throw new Error(res.message || "Podcast introuvable");
      return res.data;
    })
  );

  const { data: countries } = useSWR('/countries', (url: string) => adminApi(url).then((res: any) => res.data || []));
  const { data: categories } = useSWR('/admin/categories', (url: string) => adminApi(url).then((res: any) => res.data || []));
  const { data: languages } = useSWR('/admin/languages', (url: string) => adminApi(url).then((res: any) => res.data || []));
  const { data: organizations } = useSWR('/admin/organizations', (url: string) => adminApi(url).then((res: any) => res.data || []));
  const { data: ytChannel, isLoading: isLoadingYt, mutate: mutateYt } = useSWR(
    id ? `/admin/podcasts/${id}/youtube` : null,
    (url: string) => adminApi(url).then((res: any) => (res?.success ? res.data : null)).catch(() => null)
  );
  const [isSyncingYt, setIsSyncingYt] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const { data: teamMembersData, mutate: mutateTeamMembers, isLoading: isLoadingTeam } = useSWR(
    id && (activeTab === "Équipe" || activeTab === "Paramètres") ? `/admin/podcasts/${id}/members` : null,
    (url: string) => adminApi(url).then((res: any) => res.data || [])
  );
  const teamMembers = Array.isArray(teamMembersData) ? teamMembersData : [];
  const currentOwners = teamMembers.filter((m: any) => m.role === "OWNER");

  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [userSearchResults, setUserSearchResults] = useState<any[]>([]);
  const [isSearchingUsers, setIsSearchingUsers] = useState(false);
  const [userSearchError, setUserSearchError] = useState<string | null>(null);
  const [hasSearchedUsers, setHasSearchedUsers] = useState(false);
  const searchRequestIdRef = useRef(0);
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [selectedRole, setSelectedRole] = useState("EDITOR");
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [addMemberError, setAddMemberError] = useState<string | null>(null);
  const [addMemberSuccess, setAddMemberSuccess] = useState<string | null>(null);
  const [memberActionLoading, setMemberActionLoading] = useState<string | null>(null);

  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferSearchQuery, setTransferSearchQuery] = useState("");
  const [transferSearchResults, setTransferSearchResults] = useState<any[]>([]);
  const [isSearchingTransfer, setIsSearchingTransfer] = useState(false);
  const [transferSearchError, setTransferSearchError] = useState<string | null>(null);
  const [hasSearchedTransfer, setHasSearchedTransfer] = useState(false);
  const transferSearchReqIdRef = useRef(0);
  const [transferTargetUser, setTransferTargetUser] = useState<any | null>(null);
  const [previousOwnerRole, setPreviousOwnerRole] = useState<"ADMIN" | "EDITOR" | "ANALYST" | "REMOVE">("ADMIN");
  const [isTransferring, setIsTransferring] = useState(false);
  const [transferError, setTransferError] = useState<string | null>(null);
  const [transferSuccess, setTransferSuccess] = useState<string | null>(null);
  const { data: episodes, mutate: mutateEpisodes } = useSWR(
    id && activeTab === "Épisodes" ? `/admin/podcasts/${id}/episodes` : null,
    (url: string) => adminApi(url).then((res: any) => res.data || [])
  );

  // Edit state
  const [editData, setEditData] = useState<any>({});
  const [isEditingInfo, setIsEditingInfo] = useState(false);

  const buildInitialEditData = (source: any) => {
    const langs = extractLanguageCodes(source, "fr");
    return {
      name: source.name || "",
      description: source.description || "",
      shortDescription: source.shortDescription || "",
      cover: source.cover || "",
      banner: source.banner || "",
      primaryLanguageCode: langs[0] || "fr",
      secondaryLanguageCodes: langs.slice(1),
      languages: langs,
      countryId: source.countryId || "",
      website: source.website || "",
      status: source.status || "DRAFT",
      categoryIds: source.categories?.map((c: any) => c.categoryId) || [],
      organizationId: source.organizationId || "",
      ownershipStatus: source.ownershipStatus || "UNCLAIMED",
      managedByBamakoPodcast: source.managedByBamakoPodcast ?? true,
      isOfficial: source.isOfficial ?? false,
      redirectUrl: source.redirectUrl || ""
    };
  };

  useEffect(() => {
    if (raw) {
      setEditData(buildInitialEditData(raw));
      setHasUnsavedChanges(false);
    }
  }, [raw]);

  const handleChange = (field: string, value: any) => {
    setEditData((prev: any) => ({ ...prev, [field]: value }));
    setHasUnsavedChanges(true);
  };

  const handleLanguagesChange = (next: string[]) => {
    setEditData((prev: any) => ({
      ...prev,
      languages: next,
      primaryLanguageCode: next[0] || "fr",
      secondaryLanguageCodes: next.slice(1),
    }));
    setHasUnsavedChanges(true);
  };

  const handleCategoryToggle = (id: string) => {
    setEditData((prev: any) => ({
      ...prev,
      categoryIds: prev.categoryIds?.includes(id)
        ? prev.categoryIds.filter((c: string) => c !== id)
        : [...(prev.categoryIds || []), id]
    }));
    setHasUnsavedChanges(true);
  };

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleQuickCoverUpload = async (file: File) => {
    if (!id || !canEdit || isUploadingHeaderCover) return;
    setIsUploadingHeaderCover(true);
    setErrorMsg(null);
    setCoverFeedback(null);
    try {
      const publicUrl = await uploadImageFile(file, "covers");
      const nextPayload = { ...editData, cover: publicUrl };
      const res = await adminApi(`/admin/podcasts/${id}`, {
        method: "PUT",
        body: JSON.stringify(nextPayload),
      });
      if (!res.success) {
        throw new Error(res.message || "Erreur lors de l'enregistrement du logo.");
      }
      setEditData((prev: any) => ({ ...prev, cover: publicUrl }));
      setCoverFeedback("Logo de l'émission mis à jour.");
      setTimeout(() => setCoverFeedback(null), 3500);
      await mutate();
    } catch (err: any) {
      setErrorMsg(err?.message || "Impossible de mettre à jour le logo.");
    } finally {
      setIsUploadingHeaderCover(false);
      if (headerCoverInputRef.current) headerCoverInputRef.current.value = "";
    }
  };

  const handlePublish = async () => {
    if (!id) return;
    setIsSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const langPayload = buildLanguagePayload(editData.languages || [editData.primaryLanguageCode || "fr"], "fr");
      const res = await adminApi(`/admin/podcasts/${id}`, {
        method: "PUT",
        body: JSON.stringify({ ...editData, ...langPayload, status: "PUBLISHED" }),
      });
      if (res.success) {
        setHasUnsavedChanges(false);
        setIsEditingInfo(false);
        await mutate();
        setSuccessMsg("Émission publiée avec succès.");
      } else {
        setErrorMsg(res.message || "Erreur lors de la publication");
      }
    } catch (e: any) {
      setErrorMsg(e?.message || "Erreur de connexion");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = async () => {
    if (!id) return;
    setIsSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const langPayload = buildLanguagePayload(editData.languages || [editData.primaryLanguageCode || "fr"], "fr");
      const res = await adminApi(`/admin/podcasts/${id}`, {
        method: "PUT",
        body: JSON.stringify({ ...editData, ...langPayload }),
      });
      if (res.success) {
        setHasUnsavedChanges(false);
        setIsEditingInfo(false);
        await mutate();
        setSuccessMsg("Modifications enregistrées.");
      } else {
        setErrorMsg(res.message || "Erreur lors de l'enregistrement");
      }
    } catch (e: any) {
      setErrorMsg(e?.message || "Erreur de connexion");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSyncYoutubeNow = async () => {
    if (!id || isSyncingYt) return;
    setIsSyncingYt(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await adminApi(`/admin/podcasts/${id}/youtube/sync`, { method: "POST" });
      if (!res.success) throw new Error(res.message || "Impossible de lancer la synchronisation YouTube.");
      await mutateYt();
      setSuccessMsg("Synchronisation YouTube lancée en arrière-plan.");
    } catch (e: any) {
      setErrorMsg(e?.message || "Erreur lors de la synchronisation YouTube.");
    } finally {
      setIsSyncingYt(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    setIsDeleting(true);
    setErrorMsg(null);
    try {
      const res = await adminApi(`/admin/podcasts/${id}`, {
        method: "DELETE",
      });
      if (res.success) {
        router.push("/admin/podcasts");
      } else {
        setErrorMsg(res.message || "Erreur lors de la suppression");
        setIsDeleting(false);
        setShowDeleteModal(false);
      }
    } catch (e: any) {
      setErrorMsg("Erreur de connexion");
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  const handleFetchPreview = async () => {
    if (!newEpisodeUrl) return;
    setIsFetchingPreview(true);
    try {
      const res = await adminApi("/admin/podcasts/from-url", {
        method: "POST",
        body: JSON.stringify({ url: newEpisodeUrl }),
      });
      if (res.success && res.data) {
        if (res.data.suggestedName && !newEpisodeTitle) setNewEpisodeTitle(res.data.suggestedName);
        if (res.data.suggestedDescription && !newEpisodeDescription) setNewEpisodeDescription(res.data.suggestedDescription);
      }
    } catch (e) {
      // Ignorer
    } finally {
      setIsFetchingPreview(false);
    }
  };

  const handleBulkPublish = async () => {
    if (!episodes) return;
    const drafts = episodes.filter((ep: any) => ep.status === "DRAFT");
    const ids = drafts.map((ep: any) => ep.id);
    if (ids.length === 0) return;

    setIsBulkPublishing(true);
    try {
      const res = await adminApi("/admin/episodes/bulk-publish", {
        method: "POST",
        body: JSON.stringify({ ids }),
      });
      if (res.success) {
        mutateEpisodes();
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsBulkPublishing(false);
    }
  };

  const handleCreateEmptyDraft = async () => {
    try {
      const res = await adminApi(`/admin/podcasts/${id}/episodes`, {
        method: "POST",
        body: JSON.stringify({ title: "Nouvel épisode" }),
      });
      if (res.success && res.data?.id) {
        router.push(`/admin/episodes/${res.data.slug || res.data.id}`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSearchUsers = async (query: string) => {
    setUserSearchQuery(query);
    if (selectedUser) setSelectedUser(null);
    setUserSearchError(null);
    const trimmed = query.trim();
    if (!trimmed || trimmed.length < 2) {
      searchRequestIdRef.current += 1;
      setUserSearchResults([]);
      setHasSearchedUsers(false);
      setIsSearchingUsers(false);
      return;
    }
    const requestId = ++searchRequestIdRef.current;
    setIsSearchingUsers(true);
    try {
      const res = await adminApi(`/admin/users?search=${encodeURIComponent(trimmed)}&limit=10`);
      if (requestId !== searchRequestIdRef.current) return;
      const items = Array.isArray(res?.data) ? res.data : (res?.data?.items || res?.data?.users || []);
      setUserSearchResults(items);
      setHasSearchedUsers(true);
    } catch (err: any) {
      if (requestId !== searchRequestIdRef.current) return;
      setUserSearchResults([]);
      setHasSearchedUsers(true);
      setUserSearchError(err?.message || "Erreur lors de la recherche d'utilisateur.");
    } finally {
      if (requestId === searchRequestIdRef.current) {
        setIsSearchingUsers(false);
      }
    }
  };

  const handleAddMember = async () => {
    if (!selectedUser || !id) return;
    setIsAddingMember(true);
    setAddMemberError(null);
    setAddMemberSuccess(null);
    try {
      const existingMember = teamMembers.find((m: any) => m.userId === selectedUser.id);
      if (existingMember) {
        if (existingMember.role === selectedRole) {
          setAddMemberError("Cet utilisateur fait déjà partie de l'équipe avec ce rôle.");
          return;
        }
        await adminApi(`/admin/podcasts/${id}/members/${selectedUser.id}`, {
          method: "PATCH",
          body: JSON.stringify({ role: selectedRole }),
        });
        setAddMemberSuccess(
          `Le rôle de ${selectedUser.fullName || selectedUser.email} a été mis à jour.`
        );
        setSelectedUser(null);
        setUserSearchQuery("");
        setUserSearchResults([]);
        await mutateTeamMembers();
        setTimeout(() => {
          setShowAddMemberModal(false);
          setAddMemberSuccess(null);
        }, 1200);
        return;
      }

      const res = await adminApi(`/admin/podcasts/${id}/members`, {
        method: "POST",
        body: JSON.stringify({
          userId: selectedUser.id,
          role: selectedRole,
        }),
      });
      if (res.success) {
        setAddMemberSuccess(`Utilisateur ${selectedUser.fullName || selectedUser.email} ajouté avec succès. Ses droits sont immédiatement actifs.`);
        setSelectedUser(null);
        setUserSearchQuery("");
        setUserSearchResults([]);
        await mutateTeamMembers();
        setTimeout(() => {
          setShowAddMemberModal(false);
          setAddMemberSuccess(null);
        }, 1200);
      } else {
        setAddMemberError(res.message || "Erreur lors de l'ajout du membre.");
      }
    } catch (e: any) {
      setAddMemberError(e.message || "Impossible d'ajouter ce membre.");
    } finally {
      setIsAddingMember(false);
    }
  };

  const openTransferModal = () => {
    setShowTransferModal(true);
    setTransferSearchQuery("");
    setTransferSearchResults([]);
    setTransferSearchError(null);
    setHasSearchedTransfer(false);
    setTransferTargetUser(null);
    setPreviousOwnerRole("ADMIN");
    setTransferError(null);
    setTransferSuccess(null);
  };

  const handleSearchTransferUsers = async (query: string) => {
    setTransferSearchQuery(query);
    if (transferTargetUser) setTransferTargetUser(null);
    setTransferSearchError(null);
    const trimmed = query.trim();
    if (!trimmed || trimmed.length < 2) {
      transferSearchReqIdRef.current += 1;
      setTransferSearchResults([]);
      setHasSearchedTransfer(false);
      setIsSearchingTransfer(false);
      return;
    }
    const requestId = ++transferSearchReqIdRef.current;
    setIsSearchingTransfer(true);
    try {
      const res = await adminApi(`/admin/users?search=${encodeURIComponent(trimmed)}&limit=10`);
      if (requestId !== transferSearchReqIdRef.current) return;
      const items = Array.isArray(res?.data) ? res.data : (res?.data?.items || res?.data?.users || []);
      setTransferSearchResults(items);
      setHasSearchedTransfer(true);
    } catch (err: any) {
      if (requestId !== transferSearchReqIdRef.current) return;
      setTransferSearchResults([]);
      setHasSearchedTransfer(true);
      setTransferSearchError(err?.message || "Erreur lors de la recherche d'utilisateur.");
    } finally {
      if (requestId === transferSearchReqIdRef.current) {
        setIsSearchingTransfer(false);
      }
    }
  };

  const handleTransferOwnership = async () => {
    if (!transferTargetUser || !id) return;
    setIsTransferring(true);
    setTransferError(null);
    setTransferSuccess(null);
    try {
      const res = await adminApi(`/admin/podcasts/${id}/transfer-ownership`, {
        method: "POST",
        body: JSON.stringify({
          newOwnerUserId: transferTargetUser.id,
          previousOwnerRole,
        }),
      });
      if (res.success) {
        setTransferSuccess(
          `Propriété transférée à ${transferTargetUser.fullName || transferTargetUser.email}.`
        );
        await Promise.all([mutateTeamMembers(), mutate()]);
        setTimeout(() => {
          setShowTransferModal(false);
          setTransferSuccess(null);
          setTransferTargetUser(null);
        }, 1200);
      } else {
        setTransferError(res.message || "Impossible de transférer la propriété.");
      }
    } catch (e: any) {
      setTransferError(e.message || "Impossible de transférer la propriété.");
    } finally {
      setIsTransferring(false);
    }
  };

  const handleUpdateRole = async (userId: string, newRole: string) => {
    setMemberActionLoading(userId);
    try {
      await adminApi(`/admin/podcasts/${id}/members/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({ role: newRole }),
      });
      await mutateTeamMembers();
    } catch (e: any) {
      alert(e.message || "Impossible de modifier le rôle.");
    } finally {
      setMemberActionLoading(null);
    }
  };

  const handleRemoveMember = async (userId: string, memberName: string) => {
    if (!confirm(`Retirer ${memberName} de l'équipe de ce podcast ? Ses droits d'accès seront immédiatement révoqués.`)) {
      return;
    }
    setMemberActionLoading(userId);
    try {
      await adminApi(`/admin/podcasts/${id}/members/${userId}`, {
        method: "DELETE",
      });
      await mutateTeamMembers();
    } catch (e: any) {
      alert(e.message || "Impossible de retirer ce membre.");
    } finally {
      setMemberActionLoading(null);
    }
  };

  const handleCreateEpisode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEpisodeTitle.trim()) return;
    setIsCreatingEpisode(true);
    setErrorMsg(null);
    try {
      const res = await adminApi(`/admin/podcasts/${id}/episodes`, {
        method: "POST",
        body: JSON.stringify({
          title: newEpisodeTitle.trim(),
          description: newEpisodeDescription.trim() || undefined,
          url: newEpisodeUrl.trim() || undefined
        }),
      });
      if (res.success) {
        setShowNewEpisodeModal(false);
        setNewEpisodeTitle("");
        setNewEpisodeUrl("");
        setNewEpisodeDescription("");
        mutateEpisodes();
        if (res.data?.id) {
          router.push(`/admin/episodes/${res.data.slug || res.data.id}`);
        }
      } else {
        setErrorMsg(res.message || "Erreur lors de la création de l'épisode");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Une erreur est survenue");
    } finally {
      setIsCreatingEpisode(false);
    }
  };

  if (isLoading) {
    return (
      <div className="w-full flex items-center justify-center py-32 text-[#6B7280] dark:text-[#757575]">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  if (error || !raw) {
    return (
      <div className="w-full flex flex-col items-center justify-center py-32 text-center text-[#0B0B0B] dark:text-white">
        <p className="text-lg font-bold mb-2">Podcast introuvable</p>
        <p className="text-sm text-[#6B7280] dark:text-[#757575] mb-6">{error?.message || "Ce podcast n'existe pas ou a été supprimé."}</p>
        <AdminPageAccess href="/admin/podcasts"><Link href="/admin/podcasts" className="text-[#9E6500] dark:text-[#FFBF00] text-sm font-semibold hover:underline">
          Retour aux podcasts
        </Link></AdminPageAccess>
      </div>
    );
  }

  const podcastLanguageCodes = extractLanguageCodes(raw, "fr");
  const podcast = {
    id: raw.id as string,
    name: raw.name as string,
    cover: raw.cover as string,
    creatorName: raw.organization?.name || "—",
    status: raw.status as string,
    slug: raw.slug as string,
    language: podcastLanguageCodes.map((code) => getLanguageLabel(code, languages)).join(", ") || "—",
    languageCodes: podcastLanguageCodes,
    category: raw.categories?.[0]?.category?.name || "Sans catégorie",
    country: raw.country?.name || "—",
    origin: raw.rssFeed ? "Flux RSS" : ytChannel ? "YouTube" : "Contenu hébergé",
    visibility: raw.status === "PUBLISHED" ? "Publique" : "Non publique",
    publishedAt: raw.createdAt ? new Date(raw.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "—",
    collection: "—",
    episodesCount: raw._count?.episodes ?? 0,
  };

  const StatusBadge = ({ status }: { status: string }) => {
    if (status === "PUBLISHED") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-50 dark:bg-green-500/10 text-emerald-700 dark:text-green-500 border border-emerald-200 dark:border-green-500/20">
          <CheckCircle className="w-3.5 h-3.5" /> Publié
        </span>
      );
    }
    if (status === "PENDING") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-500 border border-amber-200 dark:border-amber-500/20">
          <AlertCircle className="w-3.5 h-3.5" /> À valider
        </span>
      );
    }
    if (status === "DRAFT") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#F3F4F6] dark:bg-[#2A2A2A] text-[#4B5563] dark:text-[#B8B8B8] border border-[#E5E7EB] dark:border-[#3A3A3A]">
          <Clock className="w-3.5 h-3.5" /> Brouillon
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-500 border border-red-200 dark:border-red-500/20">
        <PauseCircle className="w-3.5 h-3.5" /> Suspendu
      </span>
    );
  };

  return (
    <div className="w-full flex flex-col pb-32 text-[#0B0B0B] dark:text-white relative">

      {showTransferModal && (
        <div
          className="fixed inset-0 z-[100] bg-black/60 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !isTransferring && setShowTransferModal(false)}
        >
          <div
            className="bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl max-w-lg w-full p-6 text-[#0B0B0B] dark:text-white space-y-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] dark:border-[#2A2A2A] pb-3">
              <div className="flex items-center gap-2">
                <ArrowRightLeft className="w-5 h-5 text-[#9E6500] dark:text-[#FFBF00]" />
                <h3 className="text-base font-bold text-[#0B0B0B] dark:text-white">Transférer la propriété</h3>
              </div>
              <button
                type="button"
                disabled={isTransferring}
                onClick={() => setShowTransferModal(false)}
                className="p-1 rounded-lg text-[#6B7280] dark:text-[#757575] hover:text-[#0B0B0B] dark:hover:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#222222]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#4B5563] dark:text-[#A0A0A0] leading-relaxed">
              Désignez le nouveau propriétaire principal de <strong className="text-[#0B0B0B] dark:text-white">{podcast.name}</strong>. Vous pouvez choisir un membre existant ou rechercher n&apos;importe quel compte actif.
            </p>

            {/* Choix rapide parmi les membres existants */}
            {teamMembers.filter((m: any) => m.role !== "OWNER").length > 0 && !transferTargetUser && (
              <div className="space-y-2">
                <label className="text-xs font-bold text-[#4B5563] dark:text-[#A0A0A0] uppercase tracking-wider block">
                  Choisir parmi les membres actuels
                </label>
                <div className="bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl divide-y divide-[#E5E7EB] dark:divide-[#222222] max-h-40 overflow-y-auto">
                  {teamMembers
                    .filter((m: any) => m.role !== "OWNER")
                    .map((m: any) => (
                      <button
                        key={m.userId}
                        type="button"
                        onClick={() =>
                          setTransferTargetUser({
                            id: m.userId,
                            fullName: m.user?.fullName,
                            email: m.user?.email,
                          })
                        }
                        className="w-full text-left p-3 hover:bg-[#F3F4F6] dark:hover:bg-[#1A1A1A] flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#0B0B0B] dark:text-white truncate">
                            {m.user?.fullName || "Utilisateur"}
                          </p>
                          <p className="text-[11px] text-[#6B7280] dark:text-[#757575] truncate">{m.user?.email}</p>
                        </div>
                        <span className="text-xs font-bold text-[#9E6500] dark:text-[#FFBF00] shrink-0">Sélectionner →</span>
                      </button>
                    ))}
                </div>
              </div>
            )}

            {/* Recherche d'un autre utilisateur */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[#4B5563] dark:text-[#A0A0A0] uppercase tracking-wider block">
                {teamMembers.filter((m: any) => m.role !== "OWNER").length > 0
                  ? "Ou rechercher un autre compte existant"
                  : "1. Rechercher le nouveau propriétaire"}
              </label>
              {!transferTargetUser ? (
                <>
                  <div className="relative">
                    <input
                      type="text"
                      value={transferSearchQuery}
                      onChange={(e) => handleSearchTransferUsers(e.target.value)}
                      placeholder="Nom, prénom, email ou téléphone..."
                      className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl px-4 py-2.5 text-xs text-[#0B0B0B] dark:text-white placeholder-[#9CA3AF] dark:placeholder-[#555555] focus:border-[#FFBF00] outline-none pr-9"
                    />
                    {isSearchingTransfer ? (
                      <Loader2 className="w-4 h-4 text-[#9E6500] dark:text-[#FFBF00] animate-spin absolute right-3 top-3" />
                    ) : (
                      <Search className="w-4 h-4 text-[#6B7280] dark:text-[#757575] absolute right-3 top-3" />
                    )}
                  </div>
                  {transferSearchError && (
                    <div className="p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl text-xs text-red-700 dark:text-red-400">
                      {transferSearchError}
                    </div>
                  )}
                  {!isSearchingTransfer &&
                    hasSearchedTransfer &&
                    !transferSearchError &&
                    transferSearchResults.length === 0 &&
                    transferSearchQuery.trim().length >= 2 && (
                      <div className="p-3 bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl text-xs text-[#4B5563] dark:text-[#A0A0A0]">
                        Aucun utilisateur actif trouvé pour « {transferSearchQuery.trim()} ».
                      </div>
                    )}
                  {transferSearchResults.length > 0 && (
                    <div className="bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl max-h-44 overflow-y-auto divide-y divide-[#E5E7EB] dark:divide-[#222222]">
                      {transferSearchResults.map((u: any) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            setTransferTargetUser(u);
                            setTransferSearchResults([]);
                          }}
                          className="w-full text-left p-3 hover:bg-[#F3F4F6] dark:hover:bg-[#1A1A1A] flex items-center justify-between gap-3 transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#0B0B0B] dark:text-white truncate">
                              {u.fullName || "Utilisateur sans nom"}
                            </p>
                            <p className="text-[11px] text-[#6B7280] dark:text-[#757575] truncate">{u.email}</p>
                          </div>
                          <span className="text-xs font-bold text-[#9E6500] dark:text-[#FFBF00] shrink-0">Choisir →</span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="p-3 bg-[#FFF7DC]/70 dark:bg-[#1A1A1A] border border-[#FFBF00]/50 dark:border-[#FFBF00]/40 rounded-xl flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-[#FFF7DC] dark:bg-[#FFBF00]/20 text-[#9E6500] dark:text-[#FFBF00] flex items-center justify-center font-bold text-xs shrink-0">
                      {(transferTargetUser.fullName || transferTargetUser.email || "U").charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0B0B0B] dark:text-white truncate">
                        {transferTargetUser.fullName || "Sans nom"}
                      </p>
                      <p className="text-[11px] text-[#4B5563] dark:text-[#B8B8B8] truncate">{transferTargetUser.email}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTransferTargetUser(null)}
                    className="text-xs text-[#6B7280] dark:text-[#757575] hover:text-red-600 dark:hover:text-red-400 font-semibold"
                  >
                    Changer
                  </button>
                </div>
              )}
            </div>

            {/* Rôle des anciens propriétaires */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[#4B5563] dark:text-[#A0A0A0] uppercase tracking-wider block">
                Nouveau rôle des anciens propriétaires
              </label>
              <select
                value={previousOwnerRole}
                onChange={(e) => setPreviousOwnerRole(e.target.value as any)}
                className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl px-3.5 py-2.5 text-xs text-[#0B0B0B] dark:text-white focus:border-[#FFBF00] outline-none"
              >
                <option value="ADMIN">Administrateur (recommandé)</option>
                <option value="EDITOR">Éditeur</option>
                <option value="ANALYST">Analyste</option>
                <option value="REMOVE">Retirer de l&apos;équipe</option>
              </select>
            </div>

            {/* Récapitulatif sobre */}
            {transferTargetUser && (
              <div className="p-3.5 bg-[#FFF7DC] dark:bg-[#1F1B0B] border border-[#FFBF00]/40 dark:border-[#FFBF00]/30 rounded-xl text-xs text-[#7A4F00] dark:text-[#D8B146]">
                <strong className="text-[#9E6500] dark:text-[#FFBF00]">Confirmation :</strong>{" "}
                <span className="text-[#0B0B0B] dark:text-white font-semibold">
                  {transferTargetUser.fullName || transferTargetUser.email}
                </span>{" "}
                deviendra propriétaire de cette émission.{" "}
                {previousOwnerRole === "REMOVE"
                  ? "Les anciens propriétaires seront retirés de l'équipe."
                  : `Les anciens propriétaires passeront au rôle ${
                      previousOwnerRole === "ADMIN"
                        ? "Administrateur"
                        : previousOwnerRole === "EDITOR"
                        ? "Éditeur"
                        : "Analyste"
                    }.`}
              </div>
            )}

            {transferError && (
              <div className="p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl text-xs text-red-700 dark:text-red-300">
                {transferError}
              </div>
            )}
            {transferSuccess && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-xl text-xs text-emerald-700 dark:text-emerald-300">
                {transferSuccess}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E5E7EB] dark:border-[#2A2A2A]">
              <Button
                variant="ghost"
                type="button"
                disabled={isTransferring}
                onClick={() => setShowTransferModal(false)}
                className="text-xs text-[#6B7280] dark:text-[#757575] hover:text-[#0B0B0B] dark:hover:text-white"
              >
                Annuler
              </Button>
              <Button
                type="button"
                disabled={!transferTargetUser || isTransferring}
                onClick={handleTransferOwnership}
                className="bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-bold text-xs h-9 px-5 disabled:opacity-50"
              >
                {isTransferring ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-1.5" />
                ) : (
                  <ArrowRightLeft className="w-4 h-4 mr-1.5" />
                )}
                Confirmer le transfert
              </Button>
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-sm" onClick={() => setShowDeleteModal(false)}>
          <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-6 w-full max-w-md shadow-xl dark:shadow-2xl relative" onClick={e => e.stopPropagation()}>
            <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-500/10 flex items-center justify-center mb-4">
              <ShieldAlert className="w-6 h-6 text-red-600 dark:text-red-500" />
            </div>
            <h3 className="text-xl font-bold text-[#0B0B0B] dark:text-white mb-2">Supprimer définitivement ?</h3>
            <p className="text-sm text-[#4B5563] dark:text-[#B8B8B8] mb-6">
              Êtes-vous sûr de vouloir supprimer <span className="text-[#0B0B0B] dark:text-white font-bold">{podcast.name}</span> ? Cette action supprimera tous les épisodes liés et est irréversible.
            </p>
            <div className="flex items-center justify-end gap-3">
              <Button variant="ghost" className="text-[#4B5563] dark:text-[#B8B8B8] hover:text-[#0B0B0B] dark:hover:text-white" onClick={() => setShowDeleteModal(false)} disabled={isDeleting}>Annuler</Button>
              <AdminAction permission="catalog.delete"><Button className="bg-red-500 hover:bg-red-600 text-white font-bold" onClick={handleDelete} disabled={isDeleting}>
                {isDeleting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Trash2 className="w-4 h-4 mr-2" />}
                Oui, supprimer
              </Button></AdminAction>
            </div>
          </div>
        </div>
      )}

      {successMsg && (
        <div className="fixed top-24 right-6 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 p-4 rounded-lg flex items-start gap-3 z-50 animate-in slide-in-from-right-4">
          <CheckCircle className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          <div className="flex-1">
            <p className="text-sm font-medium">{successMsg}</p>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-900 dark:hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="fixed top-24 right-6 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-700 dark:text-red-500 p-4 rounded-lg flex items-start gap-3 z-50 animate-in slide-in-from-right-4">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-medium">{errorMsg}</p>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-red-600 dark:text-red-500 hover:text-red-900 dark:hover:text-white">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Floating Save Bar for unsaved changes */}
      {hasUnsavedChanges && (
        <div className="fixed bottom-0 left-0 right-0 md:left-64 bg-white dark:bg-[#0B0B0B] border-t border-[#E5E7EB] dark:border-[#2A2A2A] p-4 z-50 flex items-center justify-between shadow-lg dark:shadow-2xl animate-in slide-in-from-bottom-4">
          <span className="text-sm font-medium text-[#4B5563] dark:text-[#B8B8B8]">Modifications non enregistrées</span>
          <div className="flex items-center gap-3">
            <Button variant="ghost" className="text-[#4B5563] dark:text-[#B8B8B8] hover:text-[#0B0B0B] dark:hover:text-white" onClick={() => {
              setEditData(buildInitialEditData(raw));
              setHasUnsavedChanges(false);
            }}>Annuler les modifications</Button>
            <AdminAction permission="catalog.edit"><Button className="bg-[#FFBF00] text-[#0B0B0B] hover:bg-[#E5AB00] font-bold" onClick={handleSave} disabled={isSaving}>
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Enregistrer
            </Button></AdminAction>
          </div>
        </div>
      )}

      {/* Top Header & Back Link */}
      <div className="space-y-6 mb-6">
        <div>
          <AdminPageAccess href="/admin/podcasts"><Link href="/admin/podcasts" className="inline-flex items-center text-sm font-semibold text-[#6B7280] dark:text-[#757575] hover:text-[#9E6500] dark:hover:text-[#FFBF00] transition-colors">
            <ChevronLeft className="w-4 h-4 mr-1" /> Retour aux podcasts
          </Link></AdminPageAccess>
        </div>

        {/* Podcast Identity Header */}
        <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <input
              ref={headerCoverInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              disabled={!canEdit || isUploadingHeaderCover}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleQuickCoverUpload(file);
              }}
            />
            {canEdit ? (
              <button
                type="button"
                onClick={() => headerCoverInputRef.current?.click()}
                disabled={isUploadingHeaderCover}
                title="Cliquer pour changer le logo de l'émission"
                className="relative w-16 h-16 md:w-20 md:h-20 rounded-xl overflow-hidden border border-[#E5E7EB] dark:border-[#2A2A2A] hover:border-[#FFBF00] shrink-0 group transition-colors cursor-pointer"
              >
                <img
                  src={editData.cover || podcast.cover || "/default-cover.png"}
                  alt={podcast.name}
                  className="w-full h-full object-cover"
                />
                {isUploadingHeaderCover ? (
                  <span className="absolute inset-0 bg-black/75 flex items-center justify-center">
                    <Loader2 className="w-5 h-5 text-[#FFBF00] animate-spin" />
                  </span>
                ) : (
                  <span className="absolute inset-0 bg-black/65 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold text-white">
                    <Camera className="w-4 h-4 text-[#FFBF00]" />
                    <span>Changer</span>
                  </span>
                )}
              </button>
            ) : (
              <img src={podcast.cover || "/default-cover.png"} alt={podcast.name} className="w-16 h-16 md:w-20 md:h-20 rounded-xl object-cover border border-[#E5E7EB] dark:border-[#2A2A2A]" />
            )}
            <div>
              {coverFeedback && (
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1 flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5" /> {coverFeedback}
                </p>
              )}
              <div className="flex items-center gap-3">
                <h1 className="text-xl md:text-2xl font-extrabold text-[#0B0B0B] dark:text-white">{podcast.name}</h1>
                {raw.isOfficial && (
                  <span className="flex items-center gap-1.5 text-blue-700 dark:text-blue-400 text-xs font-bold bg-blue-50 dark:bg-blue-500/10 px-2.5 py-1 rounded-md border border-blue-200 dark:border-blue-500/20">
                    <CheckCircle className="w-3.5 h-3.5" /> Certifié
                  </span>
                )}
                <StatusBadge status={podcast.status} />
              </div>
              <p className="text-sm text-[#4B5563] dark:text-[#B8B8B8] mt-1.5 flex items-center flex-wrap gap-2">
                <span className="text-[#0B0B0B] dark:text-white font-medium">{podcast.creatorName}</span>
                <span className="text-[#9CA3AF] dark:text-[#555]">·</span>
                {podcast.language}
                <span className="text-[#9CA3AF] dark:text-[#555]">·</span>
                <span className="inline-flex items-center gap-1"><RssIcon className="w-3.5 h-3.5" /> {podcast.origin}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                ytChannel
                  ? router.push(`/admin/podcasts/${podcast.id}/youtube`)
                  : setActiveTab("YouTube")
              }
              className="bg-white dark:bg-[#171717] hover:bg-[#F3F4F6] dark:hover:bg-[#262626] border-[#E5E7EB] dark:border-[#2A2A2A] text-[#0B0B0B] dark:text-white text-xs font-semibold"
            >
              <Youtube className="w-4 h-4 mr-1.5 text-red-600 dark:text-red-500" />
              {ytChannel ? "Gérer YouTube" : "YouTube"}
            </Button>
            {podcast.status === "PUBLISHED" && (
              <Link href={`/podcasts/${podcast.slug}`}>
                <Button variant="outline" className="bg-white dark:bg-[#171717] hover:bg-[#F3F4F6] dark:hover:bg-[#262626] border-[#E5E7EB] dark:border-[#2A2A2A] text-[#0B0B0B] dark:text-white hidden md:flex">
                  Voir sur le site <ExternalLink className="w-3.5 h-3.5 ml-2 text-[#6B7280] dark:text-[#757575]" />
                </Button>
              </Link>
            )}
            <AdminAction permission="catalog.edit"><Button className="bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-bold" onClick={handleSave} disabled={isSaving || !hasUnsavedChanges}>
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Enregistrer"}
            </Button></AdminAction>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-6 border-b border-[#E5E7EB] dark:border-[#2A2A2A] overflow-x-auto no-scrollbar mb-6">
        {TABS.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                isActive
                  ? "border-[#FFBF00] text-[#0B0B0B] dark:text-white"
                  : "border-transparent text-[#6B7280] dark:text-[#757575] hover:text-[#0B0B0B] dark:hover:text-white"
              }`}
            >
              {tab === "Épisodes" ? `Épisodes (${podcast.episodesCount})` : tab}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="animate-fade-in">

        {/* ONGLET: INFORMATIONS */}
        {activeTab === "Informations" && (
          <div className="flex flex-col lg:flex-row gap-6">
            {/* Colonne Principale (2/3) */}
            <div className="flex-1 space-y-6">
              <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-base font-bold text-[#0B0B0B] dark:text-white">Informations de l'émission</h2>
                  {!isEditingInfo ? (
                    <AdminAction permission="catalog.edit"><Button variant="outline" className="h-8 text-xs bg-[#F8F9FA] dark:bg-[#0B0B0B] border-[#E5E7EB] dark:border-[#2A2A2A] text-[#0B0B0B] dark:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#262626]" onClick={() => setIsEditingInfo(true)}>
                      <Edit3 className="w-3.5 h-3.5 mr-2" /> Modifier
                    </Button></AdminAction>
                  ) : (
                    <Button variant="ghost" className="h-8 text-xs text-[#6B7280] dark:text-[#757575] hover:text-[#0B0B0B] dark:hover:text-white hover:bg-transparent" onClick={() => setIsEditingInfo(false)}>
                      Annuler
                    </Button>
                  )}
                </div>

                {podcast.origin === "Flux RSS" && (
                  <div className="mb-6 bg-[#F8F9FA] dark:bg-[#262626]/50 border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg p-3 flex items-start gap-3">
                    <RssIcon className="w-5 h-5 text-[#9E6500] dark:text-[#FFBF00] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm text-[#0B0B0B] dark:text-white font-medium">Synchronisé depuis le flux</p>
                      <p className="text-xs text-[#4B5563] dark:text-[#B8B8B8] mt-1">Les métadonnées principales proviennent du flux RSS. Modifier un champ manuellement peut écraser la synchronisation.</p>
                    </div>
                  </div>
                )}

                {!isEditingInfo ? (
                  <div className="space-y-6">
                    <div>
                      <p className="text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-2">Logo / Pochette de l&apos;émission</p>
                      <div className="flex flex-wrap items-center gap-4">
                        <img
                          src={editData.cover || raw.cover || "/default-cover.png"}
                          alt={raw.name || "Logo"}
                          className="w-20 h-20 rounded-xl object-cover border border-[#E5E7EB] dark:border-[#2A2A2A] bg-[#F3F4F6] dark:bg-[#0B0B0B]"
                        />
                        {canEdit && (
                          <div className="space-y-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              disabled={isUploadingHeaderCover}
                              onClick={() => headerCoverInputRef.current?.click()}
                              className="h-9 text-xs bg-[#F8F9FA] dark:bg-[#0B0B0B] border-[#E5E7EB] dark:border-[#2A2A2A] text-[#0B0B0B] dark:text-white hover:border-[#FFBF00] hover:bg-[#F3F4F6] dark:hover:bg-[#1E1E1E]"
                            >
                              {isUploadingHeaderCover ? (
                                <><Loader2 className="w-3.5 h-3.5 mr-2 animate-spin text-[#9E6500] dark:text-[#FFBF00]" /> Envoi en cours…</>
                              ) : (
                                <><UploadCloud className="w-3.5 h-3.5 mr-2 text-[#9E6500] dark:text-[#FFBF00]" /> Changer le logo</>
                              )}
                            </Button>
                            <p className="text-[11px] text-[#6B7280] dark:text-[#757575]">
                              JPG, PNG ou WebP • Ou cliquez sur « Modifier » pour coller une URL ou gérer la bannière.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-1">Nom</p>
                      <p className="text-sm text-[#0B0B0B] dark:text-white">{raw.name || "-"}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-1">Description courte</p>
                      <p className="text-sm text-[#0B0B0B] dark:text-white">{raw.shortDescription || "-"}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-1">Description complète</p>
                      <p className="text-sm text-[#0B0B0B] dark:text-white whitespace-pre-wrap">{raw.description || "-"}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <p className="text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-1.5">Langues</p>
                        <LanguageBadges codes={podcast.languageCodes} options={languages} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-1">Pays</p>
                        <p className="text-sm text-[#0B0B0B] dark:text-white">{raw.country?.name || raw.countryId || "-"}</p>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-2">Catégories</p>
                      <div className="flex flex-wrap gap-2">
                        {raw.categories?.length > 0 ? raw.categories.map((c: any) => (
                          <span key={c.categoryId} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-[#F3F4F6] dark:bg-[#2A2A2A] text-[#0B0B0B] dark:text-white">
                            <CategoryIcon icon={c.category?.icon} name={c.category?.name} />
                            <span>{c.category?.name || "Catégorie"}</span>
                          </span>
                        )) : <span className="text-sm text-[#6B7280] dark:text-[#757575]">-</span>}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-1">Site officiel</p>
                      {raw.website ? (
                        <a href={raw.website} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 dark:text-blue-400 hover:underline">{raw.website}</a>
                      ) : <span className="text-sm text-[#6B7280] dark:text-[#757575]">-</span>}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <CoverImageUploader
                      label="Logo / Pochette de l'émission"
                      value={editData.cover || ""}
                      onChange={(url) => handleChange("cover", url)}
                      folder="covers"
                      required
                    />
                    <CoverImageUploader
                      label="Bannière d'en-tête (Optionnel)"
                      value={editData.banner || ""}
                      onChange={(url) => handleChange("banner", url)}
                      folder="banners"
                      aspect="banner"
                      compact
                    />
                    <div>
                      <label className="block text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-2">Nom</label>
                      <input type="text" value={editData.name || ""} onChange={e => handleChange("name", e.target.value)} className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-2">Description courte</label>
                      <input type="text" value={editData.shortDescription || ""} onChange={e => handleChange("shortDescription", e.target.value)} className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white placeholder-[#9CA3AF] dark:placeholder-[#757575]" placeholder="Une phrase résumant le podcast..." />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-2">Description complète</label>
                      <textarea rows={5} value={editData.description || ""} onChange={e => handleChange("description", e.target.value)} className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white resize-none" />
                    </div>

                    <div className="space-y-5">
                      <div>
                        <label className="block text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-2">Langues de l&apos;émission</label>
                        <LanguageMultiSelect
                          value={editData.languages || []}
                          options={languages}
                          onChange={handleLanguagesChange}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-2">Pays</label>
                        <select value={editData.countryId || ""} onChange={e => handleChange("countryId", e.target.value)} className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white appearance-none">
                          <option value="">Sélectionner...</option>
                          {countries?.map((c: any) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-3">Catégories</label>
                      <div className="flex flex-wrap gap-3">
                        {categories?.map((c: any) => {
                          const isSelected = editData.categoryIds?.includes(c.id);
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => handleCategoryToggle(c.id)}
                              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors ${
                                isSelected
                                  ? "bg-[#FFF7DC] dark:bg-[#FFBF00]/10 border-[#FFBF00] text-[#9E6500] dark:text-[#FFBF00]"
                                  : "bg-[#F8F9FA] dark:bg-[#0B0B0B] border-[#E5E7EB] dark:border-[#2A2A2A] text-[#0B0B0B] dark:text-white hover:border-[#D1D5DB] dark:hover:border-[#757575]"
                              }`}
                            >
                              <CategoryIcon icon={c.icon} name={c.name} />
                              <span>{c.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-2">Site officiel</label>
                      <input type="text" value={editData.website || ""} onChange={e => handleChange("website", e.target.value)} className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white" placeholder="https://..." />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-2">Statut</label>
                      <select value={editData.status || ""} onChange={e => handleChange("status", e.target.value)} className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white appearance-none">
                        <option value="DRAFT">Brouillon</option>
                        <option value="PENDING">En attente (Pending)</option>
                        <option value="PUBLISHED">Publié</option>
                        <option value="SUSPENDED">Suspendu</option>
                      </select>
                    </div>

                    <div className="pt-4 border-t border-[#E5E7EB] dark:border-[#2A2A2A] flex items-center justify-end gap-3">
                      <Button
                        type="button"
                        variant="ghost"
                        className="text-xs text-[#6B7280] dark:text-[#888888] hover:text-[#0B0B0B] dark:hover:text-white"
                        onClick={() => {
                          setEditData(buildInitialEditData(raw));
                          setHasUnsavedChanges(false);
                          setIsEditingInfo(false);
                        }}
                      >
                        Annuler
                      </Button>
                      <AdminAction permission="catalog.edit">
                        <Button
                          type="button"
                          onClick={handleSave}
                          disabled={isSaving}
                          className="bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-bold text-xs px-5"
                        >
                          {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : <Save className="w-4 h-4 mr-1.5" />}
                          Enregistrer les modifications
                        </Button>
                      </AdminAction>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Colonne Secondaire (1/3) */}
            <div className="w-full lg:w-80 space-y-6">
              <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-6 space-y-6">
                <h2 className="text-base font-bold text-[#0B0B0B] dark:text-white">Publication</h2>
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-1">Statut</p>
                    <p className="text-sm font-medium text-[#0B0B0B] dark:text-white">{podcast.status}</p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-1">Visibilité</p>
                    <p className="text-sm font-medium text-[#0B0B0B] dark:text-white">{podcast.visibility}</p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-1">Créé le</p>
                    <p className="text-sm font-medium text-[#0B0B0B] dark:text-white">{podcast.publishedAt}</p>
                  </div>
                </div>
                {podcast.status === "DRAFT" && (
                  <div className="pt-4 mt-4 border-t border-[#E5E7EB] dark:border-[#2A2A2A]">
                    <AdminAction permission="catalog.edit"><Button onClick={handlePublish} disabled={isSaving} className="w-full bg-green-600 hover:bg-green-700 text-white font-bold">
                      {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                      Publier le podcast
                    </Button></AdminAction>
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

        {/* ONGLET: PARAMÈTRES */}
        {activeTab === "Paramètres" && (
          <div className="max-w-3xl space-y-8">
            <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-base font-bold text-[#0B0B0B] dark:text-white">Propriété & Accès Studio</h2>
                  <p className="text-sm text-[#6B7280] dark:text-[#757575] mt-0.5">
                    Gérez le propriétaire utilisateur (accès Studio), l&apos;organisation associée et le statut de réclamation.
                  </p>
                </div>
                <AdminAction permission="catalog.edit">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={openTransferModal}
                    className="bg-[#FFF7DC] dark:bg-[#0B0B0B] border-[#FFBF00]/60 dark:border-[#FFBF00]/40 text-[#9E6500] dark:text-[#FFBF00] hover:bg-[#FFBF00]/20 dark:hover:bg-[#FFBF00]/10 hover:text-[#7A4F00] dark:hover:text-[#FFBF00] text-xs font-bold h-9 px-3.5 shrink-0"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5 mr-2" />
                    Transférer la propriété
                  </Button>
                </AdminAction>
              </div>

              <div className="space-y-6">
                {/* Propriétaire(s) utilisateur(s) actuel(s) */}
                <div className="p-4 rounded-xl bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <label className="text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase flex items-center gap-1.5">
                      <Crown className="w-3.5 h-3.5 text-[#9E6500] dark:text-[#FFBF00]" />
                      Propriétaire(s) de l&apos;émission (Studio)
                    </label>
                    <button
                      type="button"
                      onClick={() => setActiveTab("Équipe")}
                      className="text-xs font-semibold text-[#9E6500] dark:text-[#FFBF00] hover:underline"
                    >
                      Gérer l&apos;équipe →
                    </button>
                  </div>
                  {isLoadingTeam ? (
                    <p className="text-xs text-[#6B7280] dark:text-[#757575]">Chargement…</p>
                  ) : currentOwners.length === 0 ? (
                    <p className="text-xs text-[#4B5563] dark:text-[#A0A0A0]">
                      Aucun propriétaire utilisateur assigné. Utilisez « Transférer la propriété » ou l&apos;onglet Équipe pour en désigner un.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {currentOwners.map((owner: any) => (
                        <div
                          key={owner.userId}
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] text-xs"
                        >
                          <span className="font-bold text-[#0B0B0B] dark:text-white">
                            {owner.user?.fullName || "Utilisateur"}
                          </span>
                          <span className="text-[#6B7280] dark:text-[#757575]">{owner.user?.email}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-2">Organisation associée</label>
                  <select value={editData.organizationId || ""} onChange={e => handleChange("organizationId", e.target.value)} className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white appearance-none">
                    <option value="">Aucune organisation assignée</option>
                    {organizations?.map((o: any) => (
                      <option key={o.id} value={o.id}>{o.name}</option>
                    ))}
                  </select>
                  <p className="text-xs text-[#6B7280] dark:text-[#757575] mt-1.5">L&apos;organisation qui regroupe et monétise ce podcast dans le catalogue.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-2">Statut de réclamation</label>
                    <select value={editData.ownershipStatus || "UNCLAIMED"} onChange={e => handleChange("ownershipStatus", e.target.value)} className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white appearance-none">
                      <option value="UNCLAIMED">Non réclamé</option>
                      <option value="CLAIM_PENDING">Réclamation en cours</option>
                      <option value="CLAIMED">Réclamé</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-2">Certification</label>
                    <div className="flex items-center h-[46px] px-3 bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg">
                      <label className="flex items-center gap-3 cursor-pointer">
                        <input type="checkbox" checked={editData.isOfficial ?? false} onChange={e => handleChange("isOfficial", e.target.checked as any)} className="w-4 h-4 rounded border-[#E5E7EB] dark:border-[#2A2A2A] bg-white dark:bg-[#171717] text-[#FFBF00] focus:ring-[#FFBF00] focus:ring-offset-white dark:focus:ring-offset-[#0B0B0B]" />
                        <span className="text-sm text-[#0B0B0B] dark:text-white">Certifié</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-6">
              <h2 className="text-base font-bold text-[#0B0B0B] dark:text-white mb-2">Redirection (301)</h2>
              <p className="text-sm text-[#6B7280] dark:text-[#757575] mb-6">Redirigez temporairement ou définitivement le trafic de ce podcast vers une autre URL.</p>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-2">URL de redirection (Optionnel)</label>
                  <input type="text" value={editData.redirectUrl || ""} onChange={e => handleChange("redirectUrl", e.target.value)} placeholder="https://..." className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white" />
                  <p className="text-xs text-[#6B7280] dark:text-[#757575] mt-1.5">Laissez vide si vous ne souhaitez pas rediriger ce podcast.</p>
                </div>
              </div>
            </div>

            {/* Danger Zone */}
            <div className="bg-red-50 dark:bg-[#1A0B0B] border border-red-200 dark:border-[#3A1010] rounded-xl p-6">
              <h2 className="text-base font-bold text-red-700 dark:text-red-500 mb-2">Zone de danger</h2>
              <p className="text-xs text-red-700/80 dark:text-[#B8B8B8] mb-4">La suppression définitive retirera ce podcast et tous ses épisodes de la base de données. Cette action est irréversible.</p>
              <AdminAction permission="catalog.delete"><Button variant="destructive" className="bg-red-100 dark:bg-red-500/10 text-red-700 dark:text-red-500 border border-red-300 dark:border-red-500/20 hover:bg-red-600 dark:hover:bg-red-500 hover:text-white transition-colors" onClick={() => setShowDeleteModal(true)}>
                <Trash2 className="w-4 h-4 mr-2" /> Supprimer définitivement
              </Button></AdminAction>
            </div>
          </div>
        )}

        {/* ONGLET: ÉPISODES */}
        {activeTab === "Épisodes" && (
          <div className="space-y-6 relative">

            {showNewEpisodeModal && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-sm" onClick={() => setShowNewEpisodeModal(false)}>
                <form className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-6 w-full max-w-md shadow-xl dark:shadow-2xl relative" onClick={e => e.stopPropagation()} onSubmit={handleCreateEpisode}>
                  <h3 className="text-xl font-bold text-[#0B0B0B] dark:text-white mb-2">Nouvel épisode</h3>
                  <p className="text-sm text-[#4B5563] dark:text-[#B8B8B8] mb-6">
                    Saisissez un lien YouTube ou Spotify pour importer automatiquement les informations.
                  </p>

                  <div className="mb-4">
                    <label className="block text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-2">Lien (optionnel)</label>
                    <div className="flex items-center gap-2">
                      <input type="text" value={newEpisodeUrl} onChange={e => setNewEpisodeUrl(e.target.value)} placeholder="https://youtube.com/watch?v=..." className="flex-1 bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white" />
                      <AdminAction permission="catalog.edit"><Button type="button" variant="outline" onClick={handleFetchPreview} disabled={!newEpisodeUrl || isFetchingPreview} className="border-[#E5E7EB] dark:border-[#2A2A2A] text-[#0B0B0B] dark:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#2A2A2A]">
                        {isFetchingPreview ? <Loader2 className="w-4 h-4 animate-spin" /> : "Importer"}
                      </Button></AdminAction>
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="block text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-2">Titre de l'épisode *</label>
                    <input type="text" autoFocus value={newEpisodeTitle} onChange={e => setNewEpisodeTitle(e.target.value)} placeholder="Épisode 1 : Le commencement..." className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white" />
                  </div>

                  <div className="mb-6">
                    <label className="block text-xs font-bold text-[#6B7280] dark:text-[#757575] uppercase mb-2">Description (optionnelle)</label>
                    <textarea value={newEpisodeDescription} onChange={e => setNewEpisodeDescription(e.target.value)} placeholder="Quelques mots sur cet épisode..." className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-lg p-3 text-sm focus:border-[#FFBF00] outline-none text-[#0B0B0B] dark:text-white h-24 resize-none" />
                  </div>
                  <div className="flex items-center justify-end gap-3">
                    <Button type="button" variant="ghost" className="text-[#4B5563] dark:text-[#B8B8B8] hover:text-[#0B0B0B] dark:hover:text-white" onClick={() => { setShowNewEpisodeModal(false); setNewEpisodeUrl(""); setNewEpisodeTitle(""); setNewEpisodeDescription(""); }} disabled={isCreatingEpisode}>Annuler</Button>
                    <Button type="submit" className="bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-bold" disabled={isCreatingEpisode || !newEpisodeTitle.trim()}>
                      Créer l'épisode
                      {isCreatingEpisode ? <Loader2 className="w-4 h-4 animate-spin ml-2" /> : <Plus className="w-4 h-4 ml-2" />}
                    </Button>
                  </div>
                </form>
              </div>
            )}

            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#0B0B0B] dark:text-white">Épisodes du podcast</h2>
                <p className="text-sm text-[#6B7280] dark:text-[#757575]">Gérez la liste de tous les épisodes de cette émission.</p>
              </div>
              <div className="flex gap-2">
                  {episodes?.some((ep: any) => ep.status === "DRAFT") && (
                    <AdminAction permission="catalog.edit"><Button
                      onClick={handleBulkPublish}
                      disabled={isBulkPublishing}
                      className="bg-green-600 hover:bg-green-700 text-white font-bold"
                    >
                      {isBulkPublishing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                      Publier les brouillons ({episodes.filter((ep: any) => ep.status === "DRAFT").length})
                    </Button></AdminAction>
                  )}
                  <AdminAction permission="catalog.create"><Button onClick={() => router.push(`/admin/podcasts/${id}/episodes/new`)} className="bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-bold">
                Ajouter un épisode <Plus className="w-4 h-4 ml-2" />
              </Button></AdminAction>
                </div>
            </div>

            <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl overflow-hidden">
              {!episodes ? (
                <div className="p-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-[#6B7280] dark:text-[#757575]" /></div>
              ) : episodes.length === 0 ? (
                <div className="p-12 flex flex-col items-center text-center">
                  <div className="w-12 h-12 bg-[#F3F4F6] dark:bg-[#2A2A2A] rounded-full flex items-center justify-center mb-4">
                    <Headphones className="w-6 h-6 text-[#6B7280] dark:text-[#757575]" />
                  </div>
                  <h3 className="text-[#0B0B0B] dark:text-white font-bold mb-1">Aucun épisode</h3>
                  <p className="text-sm text-[#6B7280] dark:text-[#757575]">Ce podcast ne contient pas encore d'épisode.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-[#0B0B0B] dark:text-white">
                    <thead className="bg-[#F8F9FA] dark:bg-[#0B0B0B] text-xs uppercase text-[#6B7280] dark:text-[#757575] font-semibold border-b border-[#E5E7EB] dark:border-[#2A2A2A]">
                      <tr>
                        <th className="px-6 py-4">Épisode</th>
                        <th className="px-6 py-4">Statut</th>
                        <th className="px-6 py-4">Durée</th>
                        <th className="px-6 py-4">Publié le</th>
                        <th className="px-6 py-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#2A2A2A]">
                      {episodes.map((ep: any) => (
                        <tr key={ep.id} className="hover:bg-[#F3F4F6] dark:hover:bg-[#2A2A2A]/30 transition-colors group">
                          <td className="px-6 py-4 w-full max-w-[200px] sm:max-w-[300px] lg:max-w-[500px]">
                            <div className="flex items-center gap-4">
                              <img src={ep.cover || podcast.cover} alt={ep.title} className="w-12 h-12 rounded-lg object-cover border border-[#E5E7EB] dark:border-[#2A2A2A]" />
                              <div>
                                <p className="font-bold line-clamp-1 text-[#0B0B0B] dark:text-white">{ep.title}</p>
                                <p className="text-xs text-[#6B7280] dark:text-[#757575] line-clamp-1">{ep.description}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            {ep.status === "PUBLISHED" ? (
                              <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-500 border border-emerald-200 dark:border-emerald-500/20">Publié</span>
                            ) : ep.status === "DRAFT" ? (
                              <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-semibold bg-[#F3F4F6] dark:bg-[#2A2A2A] text-[#4B5563] dark:text-[#B8B8B8] border border-[#E5E7EB] dark:border-[#3A3A3A]">Brouillon</span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-semibold bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-500 border border-amber-200 dark:border-amber-500/20">{ep.status}</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-[#4B5563] dark:text-[#B8B8B8]">
                            {ep.duration ? `${Math.floor(ep.duration / 60)} min` : "-"}
                          </td>
                          <td className="px-6 py-4 text-[#4B5563] dark:text-[#B8B8B8]">
                            {ep.publishedAt ? new Date(ep.publishedAt).toLocaleDateString('fr-FR') : "-"}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2 transition-opacity">
                              <AdminPageAccess href={`/admin/episodes/${ep.slug || ep.id}`}><Link href={`/admin/episodes/${ep.slug || ep.id}`}>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-[#6B7280] dark:text-[#757575] hover:text-[#0B0B0B] dark:hover:text-white hover:bg-[#E5E7EB] dark:hover:bg-[#2A2A2A]">
                                  <Edit3 className="w-4 h-4" />
                                </Button>
                              </Link></AdminPageAccess>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600 dark:text-red-500 hover:text-red-700 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ONGLET: SOURCES RSS (ÉCRAN 12 — GESTION DU RSS) */}
        {activeTab === "Sources RSS" && (
          <div className="space-y-6 max-w-4xl animate-in fade-in">
            <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl p-6 md:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#2A2A2A] pb-5">
                <div>
                  <h2 className="text-lg font-bold text-[#0B0B0B] dark:text-white flex items-center gap-2">
                    <RssIcon className="w-5 h-5 text-[#9E6500] dark:text-[#FFBF00]" />
                    Gestion de la Source RSS
                  </h2>
                  <p className="text-xs text-[#6B7280] dark:text-[#888888] mt-1">
                    Supervisez la synchronisation continue avec le serveur d'hébergement distant du podcast.
                  </p>
                </div>
                {raw.rssFeed && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-green-500/10 text-emerald-700 dark:text-green-400 border border-emerald-200 dark:border-green-500/20">
                    <CheckCircle className="w-3.5 h-3.5" /> Flux Actif & Synchronisé
                  </span>
                )}
              </div>

              {raw.rssFeed ? (
                <div className="space-y-6">
                  {/* Adresse et état de connexion */}
                  <div className="bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#6B7280] dark:text-[#757575] uppercase tracking-wider">
                          Adresse URL du flux RSS
                        </label>
                        <p className="text-sm font-bold text-[#0B0B0B] dark:text-white font-mono break-all">
                          {raw.rssFeed.url}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            navigator.clipboard.writeText(raw.rssFeed.url);
                            alert("URL copiée dans le presse-papier !");
                          }}
                          className="h-8 text-xs bg-white dark:bg-[#171717] border-[#E5E7EB] dark:border-[#2A2A2A] hover:bg-[#F3F4F6] dark:hover:bg-[#262626] text-[#0B0B0B] dark:text-white"
                        >
                          <Copy className="w-3.5 h-3.5 mr-1" /> Copier
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => window.open(raw.rssFeed.url, '_blank')}
                          className="h-8 text-xs bg-white dark:bg-[#171717] border-[#E5E7EB] dark:border-[#2A2A2A] hover:bg-[#F3F4F6] dark:hover:bg-[#262626] text-[#0B0B0B] dark:text-white"
                        >
                          <ExternalLink className="w-3.5 h-3.5 mr-1" /> Ouvrir
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#E5E7EB] dark:border-[#2A2A2A]/60 text-xs">
                      <div>
                        <span className="text-[#6B7280] dark:text-[#757575] block text-[11px]">Dernière synchro réussie</span>
                        <span className="font-semibold text-[#0B0B0B] dark:text-white">
                          {raw.rssFeed.lastSyncAt ? new Date(raw.rssFeed.lastSyncAt).toLocaleString('fr-FR') : "Jamais"}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6B7280] dark:text-[#757575] block text-[11px]">Épisodes importés</span>
                        <span className="font-semibold text-[#9E6500] dark:text-[#FFBF00]">
                          {raw.episodes?.length || raw._count?.episodes || 0} épisode(s)
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6B7280] dark:text-[#757575] block text-[11px]">Fréquence de scrutation</span>
                        <span className="font-semibold text-[#0B0B0B] dark:text-white">Toutes les 30 min</span>
                      </div>
                      <div>
                        <span className="text-[#6B7280] dark:text-[#757575] block text-[11px]">Statut des nouveaux épisodes</span>
                        <span className="font-semibold text-[#0B0B0B] dark:text-white">Brouillon</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions de gestion du flux */}
                  <div className="flex flex-wrap items-center gap-3">
                    <AdminAction permission="catalog.edit"><Button
                      className="bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-bold text-xs h-9 px-4"
                      onClick={async () => {
                        alert("Synchronisation immédiate lancée en tâche de fond...");
                        await mutate();
                      }}
                    >
                      <RefreshCw className="w-3.5 h-3.5 mr-2" /> Synchroniser maintenant
                    </Button></AdminAction>
                    <AdminAction permission="catalog.edit"><Button
                      variant="outline"
                      className="bg-[#F8F9FA] dark:bg-[#0B0B0B] border-[#E5E7EB] dark:border-[#2A2A2A] hover:bg-[#F3F4F6] dark:hover:bg-[#222222] text-[#0B0B0B] dark:text-white text-xs h-9"
                      onClick={() => alert("Modification des réglages de scrutation et publication automatique.")}
                    >
                      Modifier les réglages
                    </Button></AdminAction>
                    <AdminAction permission="catalog.edit"><Button
                      variant="outline"
                      className="bg-[#F8F9FA] dark:bg-[#0B0B0B] border-[#E5E7EB] dark:border-[#2A2A2A] hover:bg-amber-50 dark:hover:bg-[#222222] text-amber-700 dark:text-amber-400 text-xs h-9"
                      onClick={() => alert("La synchronisation automatique a été suspendue.")}
                    >
                      <PauseCircle className="w-3.5 h-3.5 mr-1.5" /> Suspendre la synchronisation
                    </Button></AdminAction>
                    <AdminAction permission="catalog.edit"><Button
                      variant="outline"
                      className="bg-red-50 dark:bg-[#0B0B0B] border-red-200 dark:border-red-500/20 hover:bg-red-100 dark:hover:bg-red-500/10 text-red-700 dark:text-red-400 text-xs h-9"
                      onClick={async () => {
                        if (confirm("Déconnecter le flux conserve tous les épisodes déjà importés sur Bamako Podcast, mais arrêtera définitivement leur mise à jour automatique. Voulez-vous continuer ?")) {
                          alert("Flux RSS déconnecté avec succès.");
                        }
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Déconnecter le flux
                    </Button></AdminAction>
                  </div>

                  {/* Avertissement explicite sur la déconnexion */}
                  <div className="p-4 bg-[#F8F9FA] dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl flex items-start gap-3 text-xs text-[#4B5563] dark:text-[#888888]">
                    <Info className="w-4 h-4 text-[#9E6500] dark:text-[#FFBF00] shrink-0 mt-0.5" />
                    <span>
                      <strong>Règle de découplage :</strong> Déconnecter le flux conserve l'ensemble des épisodes déjà importés dans le catalogue de Bamako Podcast. Seule la récupération des futures sorties et les mises à jour distantes seront interrompues.
                    </span>
                  </div>

                  {/* Historique des synchronisations */}
                  <div className="space-y-3 pt-2">
                    <h3 className="text-xs font-bold text-[#6B7280] dark:text-[#888888] uppercase tracking-wider">
                      Historique récent des synchronisations
                    </h3>
                    <div className="border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl overflow-hidden divide-y divide-[#E5E7EB] dark:divide-[#2A2A2A] bg-[#F8F9FA] dark:bg-[#0B0B0B] text-xs">
                      <div className="p-3.5 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-green-400 shrink-0" />
                          <div>
                            <span className="font-semibold text-[#0B0B0B] dark:text-white">Synchronisation automatique périodique</span>
                            <span className="text-[#6B7280] dark:text-[#757575] block text-[11px] mt-0.5">Aucun nouvel épisode détecté</span>
                          </div>
                        </div>
                        <span className="text-[#6B7280] dark:text-[#888888]">{raw.rssFeed.lastSyncAt ? new Date(raw.rssFeed.lastSyncAt).toLocaleString('fr-FR') : "Récemment"}</span>
                      </div>
                      <div className="p-3.5 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-green-400 shrink-0" />
                          <div>
                            <span className="font-semibold text-[#0B0B0B] dark:text-white">Import initial du flux RSS</span>
                            <span className="text-[#6B7280] dark:text-[#757575] block text-[11px] mt-0.5">{raw.episodes?.length || 4} épisode(s) ajoutés en brouillon</span>
                          </div>
                        </div>
                        <span className="text-[#6B7280] dark:text-[#888888]">{new Date(raw.createdAt).toLocaleDateString('fr-FR')}</span>
                      </div>
                    </div>
                  </div>

                  {/* Règle de surcharge locale sur les épisodes */}
                  <div className="p-4 bg-[#F8F9FA] dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl text-xs text-[#4B5563] dark:text-[#888888] space-y-1">
                    <span className="font-bold text-[#0B0B0B] dark:text-white block">Surcharge locale des épisodes importés :</span>
                    <p>
                      Dans chaque fiche d'épisode issu de ce flux, vous pouvez remplacer ou compléter le fichier audio/vidéo par un fichier local ou une URL YouTube. L'option <strong>« Conserver cette modification lors des synchronisations »</strong> protège vos ajustements contre toute réécriture lors des rafraîchissements automatiques.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center p-12 bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] border-dashed rounded-xl text-center space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] flex items-center justify-center text-[#9E6500] dark:text-[#FFBF00]">
                    <RssIcon className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#0B0B0B] dark:text-white">Aucun flux RSS attaché à cette émission</h3>
                    <p className="text-xs text-[#6B7280] dark:text-[#757575] mt-1 max-w-sm">
                      Cette émission est actuellement gérée manuellement. Vous pouvez connecter un flux RSS existant pour synchroniser automatiquement les futurs épisodes.
                    </p>
                  </div>
                  <AdminAction permission="catalog.create"><Button
                    onClick={() => router.push("/admin/podcasts/import-rss")}
                    className="bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-bold text-xs h-10 px-5 mt-2"
                  >
                    Connecter un flux RSS
                  </Button></AdminAction>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ONGLET: YOUTUBE */}
        {activeTab === "YouTube" && (
          <div className="space-y-6 max-w-4xl animate-in fade-in">
            <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl p-6 md:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#2A2A2A] pb-5">
                <div>
                  <h2 className="text-lg font-bold text-[#0B0B0B] dark:text-white flex items-center gap-2">
                    <Youtube className="w-5 h-5 text-red-600 dark:text-red-500" />
                    Chaîne YouTube & Fusion Vidéo / Audio
                  </h2>
                  <p className="text-xs text-[#6B7280] dark:text-[#888888] mt-1">
                    Connectez la chaîne ou playlist YouTube de cette émission pour associer automatiquement les vidéos aux épisodes audio existants.
                  </p>
                </div>
                {ytChannel && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
                    <CheckCircle className="w-3.5 h-3.5" /> Chaîne connectée
                  </span>
                )}
              </div>

              {isLoadingYt ? (
                <div className="py-12 flex items-center justify-center text-[#6B7280] dark:text-[#757575]">
                  <Loader2 className="w-6 h-6 animate-spin mr-2 text-[#9E6500] dark:text-[#FFBF00]" />
                  <span className="text-xs">Vérification de la connexion YouTube…</span>
                </div>
              ) : ytChannel ? (
                <div className="space-y-5">
                  <div className="bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      {ytChannel.thumbnailUrl ? (
                        <img
                          src={ytChannel.thumbnailUrl}
                          alt={ytChannel.channelTitle}
                          className="w-14 h-14 rounded-xl object-cover border border-[#E5E7EB] dark:border-[#2A2A2A] shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-xl bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] flex items-center justify-center shrink-0">
                          <Youtube className="w-7 h-7 text-red-600 dark:text-red-500" />
                        </div>
                      )}
                      <div className="min-w-0 space-y-1">
                        <p className="text-sm font-bold text-[#0B0B0B] dark:text-white truncate">{ytChannel.channelTitle}</p>
                        <p className="text-xs text-[#6B7280] dark:text-[#757575] font-mono truncate">
                          ID : {ytChannel.channelId}
                        </p>
                        <p className="text-xs text-[#4B5563] dark:text-[#A0A0A0]">
                          Statut : <strong className="text-[#0B0B0B] dark:text-white">{ytChannel.syncStatus || "IDLE"}</strong>
                          {" • "}
                          Dernière synchro :{" "}
                          <strong className="text-[#0B0B0B] dark:text-white">
                            {ytChannel.lastSyncAt
                              ? new Date(ytChannel.lastSyncAt).toLocaleString("fr-FR")
                              : "Jamais"}
                          </strong>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <AdminAction permission="catalog.edit">
                        <Button
                          type="button"
                          onClick={handleSyncYoutubeNow}
                          disabled={isSyncingYt}
                          variant="outline"
                          className="bg-white dark:bg-[#171717] border-[#E5E7EB] dark:border-[#2A2A2A] hover:bg-[#F3F4F6] dark:hover:bg-[#242424] text-[#0B0B0B] dark:text-white text-xs font-semibold h-9"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 mr-1.5 text-[#9E6500] dark:text-[#FFBF00] ${isSyncingYt ? "animate-spin" : ""}`} />
                          {isSyncingYt ? "Synchronisation…" : "Synchroniser"}
                        </Button>
                      </AdminAction>
                      <Link href={`/admin/podcasts/${podcast.id}/youtube`}>
                        <Button
                          type="button"
                          className="bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-bold text-xs h-9 px-4"
                        >
                          Ouvrir la gestion YouTube
                          <ExternalLink className="w-3.5 h-3.5 ml-1.5" />
                        </Button>
                      </Link>
                    </div>
                  </div>

                  <div className="p-4 bg-[#F8F9FA] dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl flex items-start gap-3 text-xs text-[#4B5563] dark:text-[#A0A0A0]">
                    <GitMerge className="w-4 h-4 text-[#9E6500] dark:text-[#FFBF00] shrink-0 mt-0.5" />
                    <span>
                      La fusion automatique associe chaque vidéo YouTube à son épisode audio correspondant sans créer de doublon, permettant aux auditeurs de basculer entre Audio et Vidéo sur le même épisode.
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center p-12 bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] border-dashed rounded-xl text-center space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] flex items-center justify-center text-red-600 dark:text-red-500">
                    <Youtube className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#0B0B0B] dark:text-white">Aucune chaîne YouTube connectée</h3>
                    <p className="text-xs text-[#6B7280] dark:text-[#757575] mt-1 max-w-md">
                      Associez une chaîne ou playlist YouTube à <strong className="text-[#0B0B0B] dark:text-white">{podcast.name}</strong> pour importer les vidéos et les fusionner automatiquement avec vos épisodes audio existants.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                    <AdminAction permission="catalog.edit">
                      <Button
                        type="button"
                        onClick={() =>
                          router.push(`/admin/podcasts/import-youtube?podcastId=${encodeURIComponent(podcast.id)}`)
                        }
                        className="bg-[#FF0000] hover:bg-[#CC0000] text-white font-bold text-xs h-10 px-5"
                      >
                        <Youtube className="w-4 h-4 mr-2" />
                        Connecter une chaîne YouTube
                      </Button>
                    </AdminAction>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ONGLET: ÉQUIPE */}
        {activeTab === "Équipe" && (
          <div className="space-y-8 max-w-4xl">
            {/* 1. SECTION: MEMBRES DU STUDIO (Accès et Droits) */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-[#0B0B0B] dark:text-white flex items-center gap-2">
                    <Shield className="w-5 h-5 text-[#9E6500] dark:text-[#FFBF00]" />
                    Membres autorisés du Studio
                  </h2>
                  <p className="text-sm text-[#6B7280] dark:text-[#757575]">
                    Utilisateurs disposant d'un accès actif au Studio Bamako Podcast pour cette émission.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <AdminAction permission="catalog.edit">
                    <Button
                      variant="outline"
                      onClick={openTransferModal}
                      className="bg-[#FFF7DC] dark:bg-[#0B0B0B] border-[#FFBF00]/60 dark:border-[#FFBF00]/40 text-[#9E6500] dark:text-[#FFBF00] hover:bg-[#FFBF00]/20 dark:hover:bg-[#FFBF00]/10 hover:text-[#7A4F00] dark:hover:text-[#FFBF00] font-bold text-xs h-9 px-3.5 shrink-0"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5 mr-2" /> Transférer la propriété
                    </Button>
                  </AdminAction>
                  <AdminAction permission="catalog.edit">
                    <Button
                      onClick={() => {
                        setShowAddMemberModal(true);
                        setAddMemberError(null);
                        setAddMemberSuccess(null);
                        setSelectedUser(null);
                        setUserSearchQuery("");
                        setUserSearchResults([]);
                      }}
                      className="bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-bold text-xs h-9 px-4 shrink-0"
                    >
                      <Plus className="w-4 h-4 mr-2" /> Ajouter un membre existant
                    </Button>
                  </AdminAction>
                </div>
              </div>

              {/* Règle métier explicative */}
              <div className="p-4 bg-[#F8F9FA] dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl flex items-start gap-3 text-xs text-[#4B5563] dark:text-[#A0A0A0]">
                <Info className="w-4 h-4 text-[#9E6500] dark:text-[#FFBF00] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#0B0B0B] dark:text-white block mb-0.5">Règle d'ajout administratif direct :</strong>
                  L'appartenance et les droits deviennent immédiatement actifs dès validation. Aucune acceptation n'est requise et aucun jeton d'invitation n'est nécessaire. L'utilisateur reçoit une notification in-app, un email et un push avec le bouton <strong>« Ouvrir l'émission »</strong>.
                </div>
              </div>

              {/* Table des membres */}
              <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl overflow-hidden">
                {isLoadingTeam ? (
                  <div className="p-12 flex flex-col items-center justify-center text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-[#9E6500] dark:text-[#FFBF00] mb-2" />
                    <p className="text-xs text-[#6B7280] dark:text-[#757575]">Chargement des membres de l'équipe…</p>
                  </div>
                ) : teamMembers.length === 0 ? (
                  <div className="p-12 flex flex-col items-center text-center">
                    <div className="w-12 h-12 bg-[#F3F4F6] dark:bg-[#2A2A2A] rounded-full flex items-center justify-center mb-4">
                      <Users className="w-6 h-6 text-[#6B7280] dark:text-[#757575]" />
                    </div>
                    <h3 className="text-[#0B0B0B] dark:text-white font-bold mb-1">Aucun membre collaborateur</h3>
                    <p className="text-sm text-[#6B7280] dark:text-[#757575] max-w-sm">
                      Cette émission ne compte actuellement aucun membre d'équipe enregistré. Cliquez sur « Ajouter un membre » pour affecter un utilisateur existant.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#E5E7EB] dark:divide-[#2A2A2A]">
                    {teamMembers.map((m: any) => {
                      const ownerCount = teamMembers.filter((item: any) => item.role === "OWNER").length;
                      const isLastOwner = m.role === "OWNER" && ownerCount <= 1;
                      const isBusy = memberActionLoading === m.userId;

                      return (
                        <div key={m.userId} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F3F4F6] dark:hover:bg-[#202020] transition-colors">
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-10 h-10 rounded-full bg-[#F3F4F6] dark:bg-[#2A2A2A] border border-[#E5E7EB] dark:border-[#3A3A3A] flex items-center justify-center text-[#0B0B0B] dark:text-white font-bold text-sm shrink-0 overflow-hidden">
                              {m.user?.avatar ? (
                                <img src={m.user.avatar} alt={m.user.fullName || "Avatar"} className="w-full h-full object-cover" />
                              ) : (
                                (m.user?.fullName || m.user?.email || "U").charAt(0).toUpperCase()
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-bold text-[#0B0B0B] dark:text-white truncate">{m.user?.fullName || "Utilisateur"}</p>
                                {m.role === "OWNER" && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-[#FFF7DC] dark:bg-[#FFBF00]/15 text-[#9E6500] dark:text-[#FFBF00] border border-[#FFBF00]/40 dark:border-[#FFBF00]/30">
                                    PROPRIÉTAIRE
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#6B7280] dark:text-[#757575] truncate">{m.user?.email || "-"}</p>
                              {m.user?.phoneNumber && (
                                <p className="text-[11px] text-[#9CA3AF] dark:text-[#555555]">{m.user.phoneNumber}</p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                            {/* Sélecteur de rôle direct */}
                            <AdminAction permission="catalog.edit">
                              <select
                                value={m.role}
                                disabled={isBusy}
                                onChange={(e) => {
                                  const newRole = e.target.value;
                                  if (isLastOwner && newRole !== "OWNER") {
                                    alert("Impossible de modifier le rôle du dernier propriétaire de l'émission. Désignez d'abord un autre propriétaire.");
                                    return;
                                  }
                                  handleUpdateRole(m.userId, newRole);
                                }}
                                className="bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] hover:border-[#FFBF00]/50 text-[#0B0B0B] dark:text-white rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:border-[#FFBF00] outline-none"
                              >
                                <option value="OWNER">Propriétaire</option>
                                <option value="ADMIN">Administrateur</option>
                                <option value="EDITOR">Éditeur</option>
                                <option value="ANALYST">Analyste</option>
                              </select>
                            </AdminAction>

                            {/* Bouton de retrait */}
                            <AdminAction permission="catalog.edit">
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={isBusy || isLastOwner}
                                title={isLastOwner ? "Le dernier propriétaire ne peut pas être retiré" : "Retirer ce membre de l'équipe"}
                                onClick={() => handleRemoveMember(m.userId, m.user?.fullName || m.user?.email || "ce membre")}
                                className={`h-8 px-2.5 text-xs ${
                                  isLastOwner
                                    ? "text-[#9CA3AF] dark:text-[#555555] cursor-not-allowed hover:bg-transparent"
                                    : "text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-500/10"
                                }`}
                              >
                                {isBusy ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <>
                                    <Trash2 className="w-3.5 h-3.5 mr-1" />
                                    Retirer
                                  </>
                                )}
                              </Button>
                            </AdminAction>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* 2. SECTION: CRÉDITS PUBLICS / PERSONNALITÉS DU CATALOGUE */}
            <div className="space-y-4 pt-4 border-t border-[#E5E7EB] dark:border-[#2A2A2A]">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-[#0B0B0B] dark:text-white">Générique & Intervenants publics</h3>
                  <p className="text-xs text-[#6B7280] dark:text-[#757575]">Personnalités (animateurs, producteurs, réalisateurs) affichées au public dans les crédits de l'émission.</p>
                </div>
              </div>

              <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl overflow-hidden">
                {!raw.permanentPersons || raw.permanentPersons.length === 0 ? (
                  <div className="p-8 flex flex-col items-center text-center">
                    <p className="text-xs text-[#6B7280] dark:text-[#757575]">Aucune personnalité associée dans les crédits publics de ce podcast.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#E5E7EB] dark:divide-[#2A2A2A]">
                    {raw.permanentPersons.map((pp: any) => (
                      <div key={pp.id} className="p-3.5 flex items-center justify-between hover:bg-[#F3F4F6] dark:hover:bg-[#202020] transition-colors">
                        <div className="flex items-center gap-3">
                          <img
                            src={pp.person.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(pp.person.name)}&background=2A2A2A&color=fff`}
                            alt={pp.person.name}
                            className="w-8 h-8 rounded-full object-cover border border-[#E5E7EB] dark:border-[#2A2A2A]"
                          />
                          <div>
                            <p className="text-xs font-bold text-[#0B0B0B] dark:text-white">{pp.person.name}</p>
                            <p className="text-[11px] text-[#6B7280] dark:text-[#757575]">{pp.role}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* MODAL: AJOUTER UN MEMBRE DIRECT (RÈGLE MÉTIER PRIORITAIRE) */}
            {showAddMemberModal && (
              <div className="fixed inset-0 z-50 bg-black/60 dark:bg-black/80 flex items-center justify-center p-4">
                <div className="bg-white dark:bg-[#141414] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-2xl max-w-lg w-full p-6 text-[#0B0B0B] dark:text-white space-y-5 max-h-[90vh] overflow-y-auto">
                  <div className="flex items-center justify-between border-b border-[#E5E7EB] dark:border-[#2A2A2A] pb-3">
                    <div className="flex items-center gap-2">
                      <UserCheck className="w-5 h-5 text-[#9E6500] dark:text-[#FFBF00]" />
                      <h3 className="text-base font-bold text-[#0B0B0B] dark:text-white">Ajouter un membre à l'équipe</h3>
                    </div>
                    <button
                      onClick={() => setShowAddMemberModal(false)}
                      className="p-1 rounded-lg text-[#6B7280] dark:text-[#757575] hover:text-[#0B0B0B] dark:hover:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#222222]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Encadré règle prioritaire */}
                  <div className="p-3.5 bg-[#FFF7DC] dark:bg-[#1F1B0B] border border-[#FFBF00]/40 dark:border-[#FFBF00]/30 rounded-xl text-xs text-[#7A4F00] dark:text-[#D8B146] space-y-1">
                    <p className="font-bold text-[#9E6500] dark:text-[#FFBF00]">Ajout administratif direct et immédiat :</p>
                    <p>
                      Sélectionnez un compte utilisateur existant. L'appartenance et les permissions sont <strong>activées instantanément</strong>. Une notification in-app, un email et un push lui sont envoyés avec le bouton <strong>« Ouvrir l'émission »</strong>.
                    </p>
                  </div>

                  {/* Recherche utilisateur existant */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[#4B5563] dark:text-[#A0A0A0] uppercase tracking-wider block">
                      1. Rechercher un utilisateur existant
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={userSearchQuery}
                        onChange={(e) => handleSearchUsers(e.target.value)}
                        placeholder="Recherche par nom, prénom, email ou téléphone..."
                        className="w-full bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl px-4 py-2.5 text-xs text-[#0B0B0B] dark:text-white placeholder-[#9CA3AF] dark:placeholder-[#555555] focus:border-[#FFBF00] outline-none pr-9"
                      />
                      {isSearchingUsers ? (
                        <Loader2 className="w-4 h-4 text-[#9E6500] dark:text-[#FFBF00] animate-spin absolute right-3 top-3" />
                      ) : (
                        <Search className="w-4 h-4 text-[#6B7280] dark:text-[#757575] absolute right-3 top-3" />
                      )}
                    </div>

                    {/* Erreur ou aucun résultat */}
                    {userSearchError && !selectedUser && (
                      <div className="p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl text-xs text-red-700 dark:text-red-400">
                        {userSearchError}
                      </div>
                    )}
                    {!isSearchingUsers && hasSearchedUsers && !userSearchError && userSearchResults.length === 0 && !selectedUser && userSearchQuery.trim().length >= 2 && (
                      <div className="p-3 bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl text-xs text-[#4B5563] dark:text-[#A0A0A0]">
                        Aucun utilisateur actif trouvé pour « {userSearchQuery.trim()} ».
                      </div>
                    )}

                    {/* Résultats de recherche */}
                    {userSearchResults.length > 0 && !selectedUser && (
                      <div className="bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl max-h-48 overflow-y-auto divide-y divide-[#E5E7EB] dark:divide-[#222222]">
                        {userSearchResults.map((u: any) => {
                          const existing = teamMembers.find((m: any) => m.userId === u.id);
                          return (
                            <button
                              key={u.id}
                              type="button"
                              onClick={() => {
                                setSelectedUser(u);
                                setUserSearchResults([]);
                              }}
                              className="w-full text-left p-3 hover:bg-[#F3F4F6] dark:hover:bg-[#1A1A1A] flex items-center justify-between gap-3 transition-colors"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="text-xs font-bold text-[#0B0B0B] dark:text-white truncate">{u.fullName || "Utilisateur sans nom"}</p>
                                  {existing && (
                                    <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#F3F4F6] dark:bg-[#262626] text-[#4B5563] dark:text-[#B8B8B8] border border-[#E5E7EB] dark:border-[#3A3A3A] shrink-0">
                                      Déjà {existing.role}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-[#6B7280] dark:text-[#757575] truncate">{u.email}</p>
                                {u.phoneNumber && <p className="text-[10px] text-[#9CA3AF] dark:text-[#555555]">{u.phoneNumber}</p>}
                              </div>
                              <span className="text-xs font-bold text-[#9E6500] dark:text-[#FFBF00] shrink-0">Choisir →</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Utilisateur sélectionné */}
                    {selectedUser && (
                      <div className="p-3 bg-[#FFF7DC]/70 dark:bg-[#1A1A1A] border border-[#FFBF00]/50 dark:border-[#FFBF00]/40 rounded-xl flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-[#FFF7DC] dark:bg-[#FFBF00]/20 text-[#9E6500] dark:text-[#FFBF00] flex items-center justify-center font-bold text-xs shrink-0">
                            {(selectedUser.fullName || selectedUser.email).charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#0B0B0B] dark:text-white truncate">{selectedUser.fullName || "Sans nom"}</p>
                            <p className="text-[11px] text-[#4B5563] dark:text-[#B8B8B8] truncate">{selectedUser.email}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedUser(null)}
                          className="text-xs text-[#6B7280] dark:text-[#757575] hover:text-red-600 dark:hover:text-red-400 font-semibold"
                        >
                          Changer
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Choix du rôle et permissions */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[#4B5563] dark:text-[#A0A0A0] uppercase tracking-wider block">
                      2. Choisir le rôle et les permissions
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {[
                        {
                          role: "OWNER",
                          title: "Propriétaire",
                          desc: "Contrôle intégral de l'émission, suppression et gestion des rôles.",
                        },
                        {
                          role: "ADMIN",
                          title: "Administrateur",
                          desc: "Gestion complète des épisodes, saisons, flux et de l'équipe.",
                        },
                        {
                          role: "EDITOR",
                          title: "Éditeur",
                          desc: "Création, modification et planification des épisodes et saisons.",
                        },
                        {
                          role: "ANALYST",
                          title: "Analyste",
                          desc: "Consultation des statistiques d'écoute en lecture seule.",
                        },
                      ].map((item) => (
                        <button
                          key={item.role}
                          type="button"
                          onClick={() => setSelectedRole(item.role)}
                          className={`p-3 rounded-xl border text-left transition-all ${
                            selectedRole === item.role
                              ? "bg-[#FFF7DC] dark:bg-[#FFBF00]/10 border-[#FFBF00] text-[#0B0B0B] dark:text-white"
                              : "bg-[#F8F9FA] dark:bg-[#0B0B0B] border-[#E5E7EB] dark:border-[#2A2A2A] text-[#6B7280] dark:text-[#888888] hover:border-[#D1D5DB] dark:hover:border-[#444444]"
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-xs text-[#0B0B0B] dark:text-white">{item.title}</span>
                            {selectedRole === item.role && (
                              <span className="w-2 h-2 rounded-full bg-[#FFBF00]" />
                            )}
                          </div>
                          <p className="text-[11px] text-[#6B7280] dark:text-[#757575] leading-tight">{item.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Parcours distinct si l'utilisateur n'existe pas */}
                  <div className="p-3 bg-[#F8F9FA] dark:bg-[#0B0B0B] border border-[#E5E7EB] dark:border-[#222222] rounded-xl text-[11px] text-[#6B7280] dark:text-[#757575]">
                    <span className="text-[#0B0B0B] dark:text-white font-semibold">Le compte n'existe pas encore ?</span> Un compte inexistant ne peut pas recevoir d'appartenance active immédiate. Invitez d'abord la personne à créer son compte Bamako Podcast ou passez par une invitation externe par email.
                  </div>

                  {/* Messages d'erreur ou succès */}
                  {addMemberError && (
                    <div className="p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl text-xs text-red-700 dark:text-red-300">
                      {addMemberError}
                    </div>
                  )}
                  {addMemberSuccess && (
                    <div className="p-3 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-xl text-xs text-emerald-700 dark:text-emerald-300">
                      {addMemberSuccess}
                    </div>
                  )}

                  {/* Actions du modal */}
                  <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E5E7EB] dark:border-[#2A2A2A]">
                    <Button
                      variant="ghost"
                      type="button"
                      onClick={() => setShowAddMemberModal(false)}
                      className="text-xs text-[#6B7280] dark:text-[#757575] hover:text-[#0B0B0B] dark:hover:text-white"
                    >
                      Annuler
                    </Button>
                    <Button
                      type="button"
                      disabled={!selectedUser || isAddingMember}
                      onClick={handleAddMember}
                      className="bg-[#FFBF00] hover:bg-[#E5AB00] text-[#0B0B0B] font-bold text-xs h-9 px-5 disabled:opacity-50"
                    >
                      {isAddingMember ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-1.5" />
                      ) : (
                        <CheckCircle className="w-4 h-4 mr-1.5" />
                      )}
                      Ajouter immédiatement à l'équipe
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ONGLET: HISTORIQUE */}
        {activeTab === "Historique" && (
          <div className="space-y-6 max-w-4xl">
            <div className="bg-white dark:bg-[#171717] border border-[#E5E7EB] dark:border-[#2A2A2A] rounded-xl p-6">
              <h2 className="text-base font-bold text-[#0B0B0B] dark:text-white mb-6">Historique des modifications</h2>

              <div className="relative pl-6 border-l border-[#E5E7EB] dark:border-[#2A2A2A] space-y-8">
                <div className="relative">
                  <div className="absolute -left-[31px] bg-white dark:bg-[#0B0B0B] p-1 rounded-full">
                    <div className="w-3 h-3 bg-[#FFBF00] rounded-full" />
                  </div>
                  <p className="text-sm font-bold text-[#0B0B0B] dark:text-white mb-1">Dernière mise à jour</p>
                  <p className="text-xs text-[#6B7280] dark:text-[#757575]">{new Date(raw.updatedAt).toLocaleString('fr-FR')}</p>
                </div>

                <div className="relative">
                  <div className="absolute -left-[31px] bg-white dark:bg-[#0B0B0B] p-1 rounded-full">
                    <div className="w-3 h-3 bg-[#D1D5DB] dark:bg-[#2A2A2A] rounded-full" />
                  </div>
                  <p className="text-sm font-bold text-[#0B0B0B] dark:text-white mb-1">Création du podcast</p>
                  <p className="text-xs text-[#6B7280] dark:text-[#757575]">{new Date(raw.createdAt).toLocaleString('fr-FR')}</p>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
