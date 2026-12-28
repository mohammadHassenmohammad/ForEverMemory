"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  Check,
  CloudUpload,
  Download,
  ExternalLink,
  Eye,
  Film,
  Globe,
  Heart,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type { Studio, WeddingRecord } from "@/lib/types";
import type { StudioSession } from "@/lib/auth";
import { cn, getBaseUrl } from "@/lib/utils";
import QrCodeDisplay from "@/components/ui/QrCodeDisplay";
import StudioEventsPanel from "@/components/studio/StudioEventsPanel";
import StudioModerationPanel from "@/components/studio/StudioModerationPanel";
import AmbientEditorialBackground from "@/components/ui/AmbientEditorialBackground";
import SpotlightCard from "@/components/react-bits/SpotlightCard";
import { AnimatedCounter } from "@/components/ui/MotionCards";
import { modalDialog, panelSwap } from "@/lib/motion";

type TabId = "overview" | "weddings" | "events" | "uploads" | "moderation" | "settings";

export default function StudioDashboardClient({
  initialSession,
  initialStudios,
  initialWeddings,
  supabaseConfigured,
}: {
  initialSession: StudioSession | null;
  initialStudios: Studio[];
  initialWeddings: WeddingRecord[];
  supabaseConfigured: boolean;
}) {
  const [session, setSession] = useState<StudioSession | null>(initialSession);
  const [studios] = useState<Studio[]>(initialStudios);
  const [weddings, setWeddings] = useState<WeddingRecord[]>(initialWeddings);
  const [activeStudioId, setActiveStudioId] = useState<string>(
    initialSession?.studioId || initialStudios[0]?.id || "studio-lumiere"
  );
  const [selectedSlug, setSelectedSlug] = useState<string>(
    initialWeddings[0]?.slug || "arjun-weds-priya"
  );
  const [tab, setTab] = useState<TabId>("overview");
  const [toast, setToast] = useState<{ msg: string; tone: "success" | "error" } | null>(null);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);

  // Auth form
  const [email, setEmail] = useState("studio@lumiereatelier.in");
  const [password, setPassword] = useState("forever2027");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Create Wedding modal
  const [showNewWedding, setShowNewWedding] = useState(false);
  const [newBride, setNewBride] = useState("");
  const [newGroom, setNewGroom] = useState("");
  const [newDate, setNewDate] = useState("2026-11-18");
  const [newLocation, setNewLocation] = useState("Udaipur, Rajasthan");
  const [newVenue, setNewVenue] = useState("The Oberoi Udaivilas");
  const [newPrivacy, setNewPrivacy] = useState<"public" | "unlisted" | "private">("public");
  const [newPassword, setNewPassword] = useState("");
  const [creatingWedding, setCreatingWedding] = useState(false);

  // Edit Active Wedding Details
  const [editGroom, setEditGroom] = useState("");
  const [editBride, setEditBride] = useState("");
  const [editDisplayDate, setEditDisplayDate] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editVenue, setEditVenue] = useState("");
  const [editTagline, setEditTagline] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [weddingPassphrase, setWeddingPassphrase] = useState("");
  const [savingDetails, setSavingDetails] = useState(false);

  // Photo Upload state
  const [uploadEventId, setUploadEventId] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Film Add state
  const [filmTitle, setFilmTitle] = useState("");
  const [filmDuration, setFilmDuration] = useState("180");
  const [filmUrl, setFilmUrl] = useState("");

  const notify = (msg: string, tone: "success" | "error" = "success") => {
    setToast({ msg, tone });
    window.setTimeout(() => setToast(null), 3200);
  };

  const refreshData = async () => {
    try {
      const res = await fetch("/api/weddings?scope=studio");
      if (res.ok) {
        const data = (await res.json()) as { weddings: WeddingRecord[] };
        setWeddings(data.weddings);
        if (data.weddings.length && !data.weddings.some((w) => w.slug === selectedSlug)) {
          setSelectedSlug(data.weddings[0].slug);
        }
      } else {
        notify("Could not refresh studio records.", "error");
      }
    } catch {
      notify("Network error while refreshing data.", "error");
    }
  };

  // If authenticated SSR returned weddings, keep in sync; otherwise wait for sign-in
  useEffect(() => {
    if (session && weddings.length === 0) {
      setLoadingWorkspace(true);
      void refreshData().finally(() => setLoadingWorkspace(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  const handleSignIn = async (mode: "demo" | "credentials") => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          email,
          password,
          studioId: activeStudioId,
        }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        session?: StudioSession;
        error?: string;
      };
      if (!res.ok || !data.session) {
        setAuthError(data.error || "Sign-in failed.");
      } else {
        setSession(data.session);
        setLoadingWorkspace(true);
        await refreshData();
        setLoadingWorkspace(false);
      }
    } catch {
      setAuthError("Unable to reach authentication server.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/session", { method: "DELETE" });
    setSession(null);
    setWeddings([]);
  };

  const studioWeddings = weddings.filter((w) => w.studioId === activeStudioId);
  const activeWedding =
    weddings.find((w) => w.slug === selectedSlug) ?? studioWeddings[0] ?? weddings[0];

  useEffect(() => {
    if (!activeWedding) return;
    setEditGroom(activeWedding.groomName);
    setEditBride(activeWedding.brideName);
    setEditDisplayDate(activeWedding.displayDate);
    setEditLocation(activeWedding.location);
    setEditVenue(activeWedding.venue);
    setEditTagline(activeWedding.tagline || "");
    setEditDescription(activeWedding.description || "");
    setWeddingPassphrase("");
  }, [activeWedding?.slug, activeWedding?.updatedAt]);

  const patchWedding = async (payload: Record<string, unknown>, message: string) => {
    if (!activeWedding) return;
    try {
      const res = await fetch(`/api/weddings/${activeWedding.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        notify(data.error || "Could not save changes.", "error");
        return;
      }
      await refreshData();
      notify(message);
    } catch {
      notify("Connection error while saving changes.", "error");
    }
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWedding) return;
    setSavingDetails(true);
    try {
      await patchWedding(
        {
          groomName: editGroom.trim(),
          brideName: editBride.trim(),
          displayDate: editDisplayDate.trim(),
          location: editLocation.trim(),
          venue: editVenue.trim(),
          tagline: editTagline.trim(),
          description: editDescription.trim(),
        },
        "Wedding details saved"
      );
    } finally {
      setSavingDetails(false);
    }
  };

  const handleCreateWedding = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingWedding(true);
    try {
      const res = await fetch("/api/weddings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studioId: activeStudioId,
          brideName: newBride.trim(),
          groomName: newGroom.trim(),
          dateISO: newDate,
          location: newLocation.trim(),
          venue: newVenue.trim(),
          privacyMode: newPrivacy,
          password: newPrivacy === "private" ? newPassword.trim() || undefined : undefined,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        notify(data.error || "Could not create wedding.", "error");
        return;
      }
      const data = (await res.json()) as { wedding: WeddingRecord };
      await refreshData();
      setSelectedSlug(data.wedding.slug);
      setShowNewWedding(false);
      setNewBride("");
      setNewGroom("");
      setNewPassword("");
      notify(`Created /${data.wedding.slug}`);
    } catch {
      notify("Connection issue while creating wedding.", "error");
    } finally {
      setCreatingWedding(false);
    }
  };

  const uploadFiles = async (fileList: FileList | null) => {
    if (!activeWedding || !fileList || fileList.length === 0) return;
    const targetEventId = uploadEventId || activeWedding.events[0]?.id;
    if (!targetEventId) {
      notify("Create an event before uploading photographs.", "error");
      return;
    }

    setUploading(true);
    setUploadProgress(25);
    const fd = new FormData();
    fd.append("eventId", targetEventId);
    Array.from(fileList).forEach((f) => fd.append("files", f));

    try {
      setUploadProgress(65);
      const res = await fetch(`/api/weddings/${activeWedding.slug}/photos`, {
        method: "POST",
        body: fd,
      });
      const data = (await res.json().catch(() => ({}))) as {
        uploadedPhotos?: unknown[];
        errors?: string[];
        error?: string;
      };
      setUploadProgress(100);
      if (res.ok) {
        await refreshData();
        notify(
          `Uploaded ${data.uploadedPhotos?.length ?? 0} photograph(s)${
            data.errors?.length ? ` (${data.errors.length} skipped)` : ""
          }`
        );
      } else {
        notify(data.error || "Upload failed.", "error");
      }
    } catch {
      notify("Upload error occurred.", "error");
    } finally {
      window.setTimeout(() => {
        setUploading(false);
        setUploadProgress(0);
      }, 450);
    }
  };

  const deletePhoto = async (photoId: string) => {
    if (!activeWedding) return;
    try {
      const res = await fetch(
        `/api/weddings/${activeWedding.slug}/photos?photoId=${encodeURIComponent(photoId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        notify("Could not remove photograph.", "error");
        return;
      }
      await refreshData();
      notify("Photograph removed");
    } catch {
      notify("Connection error while deleting photo.", "error");
    }
  };

  const reorderPhoto = async (photoId: string, direction: "up" | "down") => {
    if (!activeWedding) return;
    const sorted = [...activeWedding.photos].sort((a, b) => a.order - b.order);
    const idx = sorted.findIndex((p) => p.id === photoId);
    const target = direction === "up" ? idx - 1 : idx + 1;
    if (idx < 0 || target < 0 || target >= sorted.length) return;
    const [moved] = sorted.splice(idx, 1);
    sorted.splice(target, 0, moved);

    try {
      const res = await fetch(`/api/weddings/${activeWedding.slug}/photos`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: sorted.map((p) => p.id) }),
      });
      if (!res.ok) {
        notify("Could not save gallery order.", "error");
        return;
      }
      await refreshData();
      notify("Gallery order saved");
    } catch {
      notify("Connection error while reordering gallery.", "error");
    }
  };

  const addVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWedding || !filmTitle.trim()) return;
    try {
      const res = await fetch(`/api/weddings/${activeWedding.slug}/videos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: filmTitle.trim(),
          subtitle: "Studio Cut",
          durationSec: Number(filmDuration) || 180,
          posterUrl: activeWedding.heroImage,
          videoUrl: filmUrl.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        notify(data.error || "Could not add film.", "error");
        return;
      }
      await refreshData();
      setFilmTitle("");
      setFilmUrl("");
      notify("Wedding film added to cinema suite");
    } catch {
      notify("Connection error while adding film.", "error");
    }
  };

  const engagementBars = useMemo(() => {
    if (!activeWedding) return [];
    const a = activeWedding.analytics;
    const items = [
      { label: "Visits", value: a.totalVisits },
      { label: "Gallery Views", value: a.galleryViews },
      { label: "Film Plays", value: a.filmPlays },
      { label: "Downloads", value: a.downloads },
      { label: "Shares", value: a.shares },
      { label: "Favorites", value: a.favorites },
    ];
    const max = Math.max(1, ...items.map((i) => i.value));
    return items.map((i) => ({ ...i, pct: Math.round((i.value / max) * 100) }));
  }, [activeWedding]);

  // Sign-In Screen
  if (!session) {
    return (
      <div className="min-h-screen bg-[#1E1916] text-[#FAF7F2] flex items-center justify-center p-5 relative overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/wedding/reception-1.jpg"
          alt="Wedding reception"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover opacity-16"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0F0D0C]/94 via-[#1E1916]/85 to-[#0F0D0C]/90" />
        <AmbientEditorialBackground variant="cinema" withMotes />

        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 w-full max-w-md rounded-[2px] border border-[#D6C2B2]/28 bg-[#181412]/96 p-8 sm:p-11 shadow-[0_32px_80px_-20px_rgba(0,0,0,0.65)]"
        >
          <Link
            href="/"
            className="text-[12px] tracking-[0.06em] text-[#DFC8A2] hover:underline"
          >
            ← ForEverMemory Home
          </Link>
          <h1 className="mt-5 font-serif text-4xl sm:text-5xl font-light text-[#FAF7F2]">
            Studio Workspace
          </h1>
          <p className="mt-2 text-sm text-[#FAF7F2]/68 leading-relaxed">
            Manage client wedding editions, curate galleries, moderate guest uploads, and share private links.
          </p>

          <div className="mt-7 space-y-4">
            <div>
              <label className="block text-[10px] uppercase tracking-[0.2em] text-[#DFC8A2] mb-1.5">
                Studio Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="lux-input-dark"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-[0.2em] text-[#DFC8A2] mb-1.5">
                Passphrase
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="lux-input-dark"
              />
            </div>

            {authError && <p className="text-xs text-[#E8B4AE]">{authError}</p>}

            <button
              type="button"
              disabled={authLoading}
              onClick={() => void handleSignIn("credentials")}
              className="btn-sheen w-full cursor-pointer rounded-full bg-[#FAF7F2] py-3.5 text-[11px] font-medium uppercase tracking-[0.22em] text-[#1E1916] hover:bg-[#DFC8A2] transition-colors disabled:opacity-60"
            >
              {authLoading ? "Signing In..." : "Sign In to Studio"}
            </button>

            <button
              type="button"
              disabled={authLoading}
              onClick={() => void handleSignIn("demo")}
              className="w-full cursor-pointer rounded-full border border-[#D6C2B2]/38 py-3 text-[11px] font-medium uppercase tracking-[0.2em] text-[#FAF7F2] hover:border-[#B8935A] hover:text-[#DFC8A2] transition-colors"
            >
              Enter Demo Studio (One Click)
            </button>
          </div>

          <p className="mt-6 text-[11px] text-[#FAF7F2]/50 text-center">
            {supabaseConfigured
              ? "Supabase Auth & PostgreSQL connected."
              : "Running in persistent local Demo Mode. Credentials pre-filled."}
          </p>
        </motion.div>
      </div>
    );
  }

  const pendingUploads =
    activeWedding?.guestUploads.filter((u) => u.status === "pending") ?? [];
  const baseUrl = getBaseUrl();

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-ivory text-charcoal flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-72 shrink-0 bg-[#1E1916] text-[#FAF7F2] flex flex-col justify-between p-6 lg:min-h-screen border-b lg:border-b-0 lg:border-r border-[#D6C2B2]/16">
        <div>
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="font-serif text-2xl font-normal tracking-[0.04em] text-[#FAF7F2]"
            >
              ForEver<span className="italic text-[#DFC8A2]">Memory</span>
            </Link>
            <span className="rounded-full border border-[#B8935A]/45 px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.2em] text-[#DFC8A2]">
              Studio
            </span>
          </div>

          {/* Multi-tenant Studio Switcher */}
          <div className="mt-6">
            <label className="text-[10px] uppercase tracking-[0.2em] text-[#FAF7F2]/50 block mb-1.5">
              Active Studio
            </label>
            <select
              value={activeStudioId}
              onChange={(e) => setActiveStudioId(e.target.value)}
              aria-label="Select studio tenant"
              className="lux-input-dark text-xs py-2.5"
            >
              {studios.map((s) => (
                <option key={s.id} value={s.id} className="bg-[#1E1916] text-[#FAF7F2]">
                  {s.name} ({s.plan})
                </option>
              ))}
            </select>
          </div>

          {/* Active Wedding Picker */}
          <div className="mt-4">
            <label className="text-[10px] uppercase tracking-[0.2em] text-[#FAF7F2]/50 block mb-1.5">
              Editing Wedding
            </label>
            <select
              value={activeWedding?.slug || ""}
              onChange={(e) => setSelectedSlug(e.target.value)}
              aria-label="Select wedding website"
              className="lux-input-dark text-xs py-2.5 text-[#DFC8A2]"
            >
              {weddings.map((w) => (
                <option key={w.id} value={w.slug} className="bg-[#1E1916] text-[#FAF7F2]">
                  {w.coupleDisplay} (/{w.slug})
                </option>
              ))}
            </select>
          </div>

          {/* Navigation */}
          <nav aria-label="Studio sections" className="mt-8 flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar">
            {(
              [
                { id: "overview", label: "Overview", icon: LayoutDashboard },
                { id: "weddings", label: "Editions", icon: Heart },
                { id: "events", label: "Events", icon: Sparkles },
                { id: "uploads", label: "Media & Films", icon: CloudUpload },
                {
                  id: "moderation",
                  label: `Moderation${pendingUploads.length ? ` (${pendingUploads.length})` : ""}`,
                  icon: ShieldCheck,
                },
                { id: "settings", label: "Details & Privacy", icon: Globe },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 whitespace-nowrap rounded-full px-4 py-2.5 text-[11px] uppercase tracking-[0.16em] transition-all text-left",
                    active
                      ? "bg-[#FAF7F2] text-[#1E1916] font-medium"
                      : "text-[#FAF7F2]/72 hover:bg-white/8 hover:text-[#FAF7F2]"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-8 pt-6 border-t border-[#D6C2B2]/16 hidden lg:block">
          <p className="text-xs text-[#FAF7F2]/90 truncate">{session.name}</p>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#DFC8A2] mt-0.5">
            {session.role} · {session.mode}
          </p>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="mt-4 inline-flex cursor-pointer items-center gap-2 text-xs text-[#FAF7F2]/60 hover:text-[#FAF7F2] transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      </aside>

      {/* Main Content with Subtle Animated Ambient Canvas */}
      <main className="relative flex-1 p-5 sm:p-8 lg:p-12 overflow-x-hidden">
        <AmbientEditorialBackground variant="light" withMotes={false} className="opacity-70" />
        <div className="relative z-10">
        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-rose-clay/75">
          <div>
            <p className="text-[12px] tracking-[0.06em] text-champagne-dark">
              {studios.find((s) => s.id === activeStudioId)?.name || "ForEverMemory Studio"}
            </p>
            <h1 className="mt-1 font-serif text-4xl sm:text-5xl font-light text-charcoal">
              {activeWedding?.coupleDisplay || "Studio Workspace"}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {activeWedding && (
              <Link
                href={`/${activeWedding.slug}`}
                target="_blank"
                className="lux-btn-outline px-5 py-2.5 text-[10px]"
              >
                <Eye className="h-3.5 w-3.5" /> Preview Site <ExternalLink className="h-3 w-3" />
              </Link>
            )}
            <button
              type="button"
              onClick={() => setShowNewWedding(true)}
              className="lux-btn-primary btn-sheen px-5 py-2.5 text-[10px]"
            >
              <Plus className="h-3.5 w-3.5" /> New Wedding
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="lg:hidden lux-btn-outline px-4 py-2.5 text-[10px]"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Loading State */}
        {loadingWorkspace && (
          <div className="mt-12 border border-rose-clay/65 bg-pure p-12 text-center text-sm text-ink-muted">
            Loading studio editions...
          </div>
        )}

        {/* Empty State */}
        {!loadingWorkspace && !activeWedding && (
          <div className="mt-12 border border-dashed border-rose-clay bg-pure p-14 text-center">
            <h2 className="font-serif text-3xl font-light text-charcoal">
              No wedding editions yet
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Create your first client wedding website to begin curating photographs and films.
            </p>
            <button
              type="button"
              onClick={() => setShowNewWedding(true)}
              className="lux-btn-primary btn-sheen mt-6"
            >
              <Plus className="h-3.5 w-3.5" /> Create First Wedding
            </button>
          </div>
        )}

        {/* OVERVIEW */}
        <AnimatePresence mode="wait">
        {!loadingWorkspace && tab === "overview" && activeWedding && (
          <motion.div
            key="tab-overview"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="mt-8 space-y-8"
          >
            {/* Interactive Spotlight KPI Summary Strip */}
            <SpotlightCard
              theme="light"
              spotlightColor="#B8935A"
              intensity={0.28}
              borderGlow={0.6}
              spotlightSize={340}
              className="!rounded-[2px] border border-rose-clay/75 !bg-pure !p-0 !shadow-none"
            >
              <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-rose-clay/65">
                {[
                  { label: "Total Visits", value: activeWedding.analytics.totalVisits.toLocaleString() },
                  { label: "Gallery Views", value: activeWedding.analytics.galleryViews.toLocaleString() },
                  { label: "Photo Downloads", value: activeWedding.analytics.downloads.toLocaleString() },
                  { label: "Film Plays", value: activeWedding.analytics.filmPlays.toLocaleString() },
                ].map((stat, i) => (
                  <motion.div
                    key={stat.label}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: i * 0.06 }}
                    className="p-6 sm:p-7"
                  >
                    <p className="text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                      {stat.label}
                    </p>
                    <p className="mt-2 font-serif text-4xl sm:text-5xl font-light text-charcoal">
                      <AnimatedCounter
                        value={
                          stat.label === "Total Visits"
                            ? activeWedding.analytics.totalVisits
                            : stat.label === "Gallery Views"
                            ? activeWedding.analytics.galleryViews
                            : stat.label === "Photo Downloads"
                            ? activeWedding.analytics.downloads
                            : activeWedding.analytics.filmPlays
                        }
                      />
                    </p>
                  </motion.div>
                ))}
              </div>
            </SpotlightCard>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Real Data Animated Bar Breakdown + Activity */}
              <div className="lg:col-span-7 space-y-6">
                <div className="border border-rose-clay/75 bg-pure/95 p-6 sm:p-8">
                  <div className="flex items-center justify-between border-b border-rose-clay/60 pb-4">
                    <h2 className="font-serif text-2xl font-light">Engagement Breakdown</h2>
                    <BarChart3 className="h-4 w-4 text-champagne-dark" />
                  </div>
                  <div className="mt-6 space-y-4">
                    {engagementBars.map((row, idx) => (
                      <div key={row.label} className="space-y-1.5">
                        <div className="flex items-baseline justify-between text-xs">
                          <span className="text-charcoal">{row.label}</span>
                          <span className="font-mono text-ink-muted tabular-nums">
                            {row.value.toLocaleString()}
                          </span>
                        </div>
                        <div className="h-2 w-full bg-linen overflow-hidden rounded-[1px]">
                          <motion.div
                            initial={{ width: "0%" }}
                            animate={{ width: `${Math.max(row.value > 0 ? 5 : 0, row.pct)}%` }}
                            transition={{
                              duration: 0.85,
                              delay: 0.1 + idx * 0.07,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className="h-full bg-gradient-to-r from-[#B8935A] to-[#DFC8A2]"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border border-rose-clay/75 bg-pure p-6 sm:p-8">
                  <h2 className="font-serif text-2xl font-light border-b border-rose-clay/60 pb-4">
                    Recent Activity
                  </h2>
                  <div className="mt-2 divide-y divide-rose-clay/45">
                    {activeWedding.analytics.recentEvents.slice(0, 6).map((evt, i) => (
                      <div key={i} className="flex items-center justify-between gap-4 py-3 text-sm">
                        <span className="text-charcoal truncate">{evt.label}</span>
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-champagne-dark shrink-0">
                          {evt.type.replace(/_/g, " ")}
                        </span>
                      </div>
                    ))}
                    {activeWedding.analytics.recentEvents.length === 0 && (
                      <p className="py-6 text-sm text-ink-muted">No recent activity yet.</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Website Status + Direct QR & ZIP Download */}
              <div className="lg:col-span-5 border border-rose-clay/75 bg-pure p-6 sm:p-8 flex flex-col justify-between gap-8">
                <div>
                  <h2 className="font-serif text-2xl font-light border-b border-rose-clay/60 pb-4">
                    Edition Status &amp; Sharing
                  </h2>
                  <div className="mt-5 space-y-3 text-sm">
                    <div className="flex justify-between gap-2">
                      <span className="text-ink-muted">Route</span>
                      <span className="font-mono text-xs text-charcoal">/{activeWedding.slug}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-ink-muted">Access</span>
                      <span className="uppercase font-mono text-[11px] tracking-[0.14em] text-champagne-dark">
                        {activeWedding.privacyMode}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-ink-muted">Status</span>
                      <span className="text-xs font-medium">
                        {activeWedding.published ? "Published Live" : "Draft"}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-ink-muted">Events / Photos / Films</span>
                      <span className="font-mono text-xs tabular-nums">
                        {activeWedding.events.length} / {activeWedding.photos.length} /{" "}
                        {activeWedding.videos.length}
                      </span>
                    </div>
                  </div>

                  <div className="mt-7 pt-6 border-t border-rose-clay/55 flex flex-col items-center">
                    <QrCodeDisplay
                      url={`${baseUrl}/${activeWedding.slug}`}
                      filename={`${activeWedding.slug}-qr.png`}
                      size={140}
                      label={`QR code for ${activeWedding.coupleDisplay}`}
                      onDownload={() => notify("Saved wedding QR PNG")}
                    />
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        void patchWedding(
                          { published: !activeWedding.published },
                          activeWedding.published ? "Website unpublished" : "Website published live!"
                        )
                      }
                      className="flex-1 lux-btn-primary btn-sheen py-3 text-[10px]"
                    >
                      {activeWedding.published ? "Unpublish" : "Publish Live"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("uploads")}
                      className="flex-1 lux-btn-outline py-3 text-[10px]"
                    >
                      Upload Media
                    </button>
                  </div>
                  <a
                    href={`/api/weddings/${activeWedding.slug}/download-zip`}
                    className="lux-btn-outline w-full py-2.5 text-[10px]"
                  >
                    <Download className="h-3.5 w-3.5" /> Download Full Archive (.zip)
                  </a>
                </div>
              </div>
            </div>
          </motion.div>
        )}
        </AnimatePresence>

        {/* WEDDINGS — Editorial Table Layout */}
        <AnimatePresence mode="wait">
        {!loadingWorkspace && tab === "weddings" && (
          <motion.div
            key="tab-weddings"
            {...panelSwap}
            className="mt-8 border border-rose-clay/75 bg-pure"
          >
            <div className="px-6 py-4 border-b border-rose-clay/65 flex items-center justify-between">
              <h2 className="font-serif text-2xl font-light text-charcoal">
                Client Wedding Editions ({weddings.length})
              </h2>
              <button
                type="button"
                onClick={() => setShowNewWedding(true)}
                className="text-[11px] font-medium uppercase tracking-[0.16em] text-champagne-dark hover:text-charcoal cursor-pointer"
              >
                + New Edition
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-rose-clay/65 bg-linen/45 text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted">
                    <th className="py-3.5 pl-6 pr-4">Couple</th>
                    <th className="py-3.5 px-3 hidden md:table-cell">Date &amp; City</th>
                    <th className="py-3.5 px-3">Privacy</th>
                    <th className="py-3.5 px-3">Status</th>
                    <th className="py-3.5 px-3 hidden sm:table-cell">Media</th>
                    <th className="py-3.5 pl-3 pr-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rose-clay/50 text-sm">
                  {weddings.map((w) => {
                    const selected = w.slug === activeWedding?.slug;
                    return (
                      <tr
                        key={w.id}
                        className={cn(
                          "transition-colors hover:bg-ivory/65",
                          selected && "bg-linen/35"
                        )}
                      >
                        <td className="py-4 pl-6 pr-4">
                          <div className="flex items-center gap-3.5">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={w.heroImage}
                              alt={w.coupleDisplay}
                              className="h-12 w-16 shrink-0 rounded-[2px] object-cover bg-linen"
                            />
                            <div className="min-w-0">
                              <p className="font-serif text-xl text-charcoal truncate">
                                {w.coupleDisplay}
                              </p>
                              <p className="font-mono text-[10px] text-champagne-dark truncate">
                                /{w.slug}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-3 text-xs text-ink-muted hidden md:table-cell">
                          <p className="text-charcoal">{w.displayDate}</p>
                          <p>{w.location}</p>
                        </td>
                        <td className="py-4 px-3">
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                            {w.privacyMode === "private" && (
                              <Lock className="h-3 w-3 text-champagne-dark" />
                            )}
                            {w.privacyMode}
                          </span>
                        </td>
                        <td className="py-4 px-3">
                          <span
                            className={cn(
                              "inline-block rounded-full border px-2.5 py-0.5 text-[10px] uppercase tracking-[0.14em]",
                              w.published
                                ? "border-[#5D7A68]/45 bg-[#EDF3EE] text-[#2F523D]"
                                : "border-rose-clay text-ink-muted"
                            )}
                          >
                            {w.published ? "Live" : "Draft"}
                          </span>
                        </td>
                        <td className="py-4 px-3 font-mono text-xs text-ink-muted hidden sm:table-cell tabular-nums whitespace-nowrap">
                          {w.events.length}e · {w.photos.length}p · {w.videos.length}v
                        </td>
                        <td className="py-4 pl-3 pr-6 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedSlug(w.slug);
                                setTab("overview");
                              }}
                              className="lux-btn-primary px-4 py-1.5 text-[10px]"
                            >
                              Manage
                            </button>
                            <Link
                              href={`/${w.slug}`}
                              target="_blank"
                              className="lux-btn-outline px-3.5 py-1.5 text-[10px]"
                            >
                              Open
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
        </AnimatePresence>

        {/* EVENTS (Modular Panel) */}
        <AnimatePresence mode="wait">
        {!loadingWorkspace && tab === "events" && activeWedding && (
          <motion.div key="tab-events" {...panelSwap}>
            <StudioEventsPanel
              wedding={activeWedding}
              onRefresh={refreshData}
              onNotify={notify}
            />
          </motion.div>
        )}
        </AnimatePresence>

        {/* MEDIA & FILMS */}
        <AnimatePresence mode="wait">
        {!loadingWorkspace && tab === "uploads" && activeWedding && (
          <motion.div key="tab-uploads" {...panelSwap} className="mt-8 space-y-8">
            <div className="border border-rose-clay/75 bg-pure p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                <div>
                  <h2 className="font-serif text-2xl font-light">Upload Photographs</h2>
                  <p className="text-xs text-ink-muted">
                    JPG, PNG, or WebP up to 12MB each. Persists to local Demo Mode storage (R2 ready).
                  </p>
                </div>
                <select
                  value={uploadEventId || activeWedding.events[0]?.id || ""}
                  onChange={(e) => setUploadEventId(e.target.value)}
                  aria-label="Target event"
                  className="lux-input sm:w-56 text-xs"
                >
                  {activeWedding.events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      Event: {ev.name}
                    </option>
                  ))}
                </select>
              </div>

              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  void uploadFiles(e.dataTransfer.files);
                }}
                className={cn(
                  "flex cursor-pointer flex-col items-center justify-center border border-dashed py-12 px-4 text-center transition-colors",
                  dragActive
                    ? "border-champagne bg-champagne/8"
                    : "border-rose-clay bg-ivory/60 hover:border-champagne"
                )}
              >
                <CloudUpload className="h-7 w-7 text-champagne-dark" />
                <p className="mt-3 font-serif text-2xl font-light text-charcoal">
                  {uploading ? "Uploading photographs..." : "Drop photographs here or click to browse"}
                </p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
                  Multi-file upload supported
                </p>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => void uploadFiles(e.target.files)}
                />
              </label>

              {uploadProgress > 0 && (
                <div className="mt-4 h-1 w-full bg-linen overflow-hidden">
                  <div
                    className="h-full bg-champagne transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              )}
            </div>

            <div className="border border-rose-clay/75 bg-pure p-6 sm:p-8">
              <h2 className="font-serif text-2xl font-light mb-5 flex items-center gap-2">
                <ImageIcon className="h-5 w-5 text-champagne-dark" /> Gallery Manager (
                {activeWedding.photos.length})
              </h2>
              {activeWedding.photos.length === 0 ? (
                <p className="py-10 text-center text-sm text-ink-muted">
                  No photographs uploaded yet for this edition.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[...activeWedding.photos]
                    .sort((a, b) => a.order - b.order)
                    .map((p) => (
                      <div
                        key={p.id}
                        className="border border-rose-clay/70 overflow-hidden bg-ivory"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.url}
                          alt={p.title}
                          className="h-36 w-full object-cover"
                        />
                        <div className="p-3.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-serif text-base text-charcoal">
                              {p.title}
                            </p>
                            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-champagne-dark">
                              {p.eventSlug}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void reorderPhoto(p.id, "up")}
                              aria-label="Move photo up"
                              className="cursor-pointer rounded-full p-1.5 border border-rose-clay bg-pure hover:border-champagne"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void reorderPhoto(p.id, "down")}
                              aria-label="Move photo down"
                              className="cursor-pointer rounded-full p-1.5 border border-rose-clay bg-pure hover:border-champagne"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void deletePhoto(p.id)}
                              aria-label="Delete photo"
                              className="cursor-pointer rounded-full p-1.5 border border-[#B87B75]/50 bg-pure text-[#7A352E] hover:bg-[#FAF1F0]"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>

            <form
              onSubmit={addVideo}
              className="border border-rose-clay/75 bg-pure p-6 sm:p-8 space-y-4"
            >
              <h2 className="font-serif text-2xl font-light flex items-center gap-2">
                <Film className="h-5 w-5 text-champagne-dark" /> Add Wedding Film
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={filmTitle}
                  onChange={(e) => setFilmTitle(e.target.value)}
                  placeholder="Film Title (e.g. Reception Highlight)"
                  required
                  className="lux-input"
                />
                <input
                  type="number"
                  value={filmDuration}
                  onChange={(e) => setFilmDuration(e.target.value)}
                  placeholder="Duration (seconds)"
                  className="lux-input"
                />
                <input
                  type="url"
                  value={filmUrl}
                  onChange={(e) => setFilmUrl(e.target.value)}
                  placeholder="Optional MP4 / R2 URL"
                  className="lux-input"
                />
              </div>
              <button
                type="submit"
                className="lux-btn-primary btn-sheen px-6 py-2.5 text-[10px]"
              >
                Add to Cinema Suite
              </button>
            </form>
          </motion.div>
        )}
        </AnimatePresence>

        {/* MODERATION (Modular Panel) */}
        <AnimatePresence mode="wait">
        {!loadingWorkspace && tab === "moderation" && activeWedding && (
          <motion.div key="tab-moderation" {...panelSwap}>
            <StudioModerationPanel
              wedding={activeWedding}
              onRefresh={refreshData}
              onNotify={notify}
            />
          </motion.div>
        )}
        </AnimatePresence>

        {/* DETAILS, PRIVACY & ARCHITECTURE */}
        <AnimatePresence mode="wait">
        {!loadingWorkspace && tab === "settings" && activeWedding && (
          <motion.div key="tab-settings" {...panelSwap} className="mt-8 space-y-6">
            <form
              onSubmit={handleSaveDetails}
              className="border border-rose-clay/75 bg-pure p-6 sm:p-8 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-rose-clay/60 pb-4">
                <div>
                  <h2 className="font-serif text-2xl font-light">Edit Wedding Details</h2>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Update couple names, ceremony date, venue, and introduction live.
                  </p>
                </div>
                <span className="font-mono text-[11px] text-champagne-dark">
                  /{activeWedding.slug}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.2em] text-ink-muted mb-1.5">
                    Groom Name
                  </label>
                  <input
                    type="text"
                    value={editGroom}
                    onChange={(e) => setEditGroom(e.target.value)}
                    required
                    className="lux-input"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.2em] text-ink-muted mb-1.5">
                    Bride Name
                  </label>
                  <input
                    type="text"
                    value={editBride}
                    onChange={(e) => setEditBride(e.target.value)}
                    required
                    className="lux-input"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.2em] text-ink-muted mb-1.5">
                    Display Date
                  </label>
                  <input
                    type="text"
                    value={editDisplayDate}
                    onChange={(e) => setEditDisplayDate(e.target.value)}
                    required
                    className="lux-input"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.2em] text-ink-muted mb-1.5">
                    Location
                  </label>
                  <input
                    type="text"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    required
                    className="lux-input"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-[0.2em] text-ink-muted mb-1.5">
                  Venue
                </label>
                <input
                  type="text"
                  value={editVenue}
                  onChange={(e) => setEditVenue(e.target.value)}
                  required
                  className="lux-input"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-[0.2em] text-ink-muted mb-1.5">
                  Editorial Tagline
                </label>
                <input
                  type="text"
                  value={editTagline}
                  onChange={(e) => setEditTagline(e.target.value)}
                  className="lux-input"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-[0.2em] text-ink-muted mb-1.5">
                  Wedding Description
                </label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="lux-input resize-none"
                />
              </div>
              <button
                type="submit"
                disabled={savingDetails}
                className="lux-btn-primary btn-sheen px-6 py-2.5 text-[10px] disabled:opacity-60"
              >
                {savingDetails ? "Saving..." : "Save Wedding Details"}
              </button>
            </form>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="border border-rose-clay/75 bg-pure p-6 sm:p-8 space-y-5">
                <h2 className="font-serif text-2xl font-light border-b border-rose-clay/60 pb-3">
                  Privacy &amp; Access Passphrase
                </h2>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.2em] text-ink-muted mb-1.5">
                    Wedding Access Mode
                  </label>
                  <select
                    value={activeWedding.privacyMode}
                    onChange={(e) =>
                      void patchWedding(
                        { privacyMode: e.target.value },
                        `Access changed to ${e.target.value}`
                      )
                    }
                    className="lux-input"
                  >
                    <option value="public">Public (SEO indexed)</option>
                    <option value="unlisted">Unlisted (link only)</option>
                    <option value="private">Private (passphrase locked)</option>
                  </select>
                </div>
                {activeWedding.privacyMode === "private" && (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={weddingPassphrase}
                      onChange={(e) => setWeddingPassphrase(e.target.value)}
                      placeholder="New wedding passphrase"
                      className="lux-input flex-1 min-w-[180px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!weddingPassphrase.trim()) return;
                        void patchWedding(
                          { password: weddingPassphrase.trim() },
                          "Wedding passphrase updated"
                        );
                        setWeddingPassphrase("");
                      }}
                      className="lux-btn-primary px-5 py-2.5 text-[10px]"
                    >
                      Save Passphrase
                    </button>
                  </div>
                )}
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.2em] text-ink-muted mb-2">
                    Accent Color
                  </label>
                  <div className="flex items-center gap-3">
                    {["#B8935A", "#1E1916", "#6E3B46", "#1F4539", "#6E635A"].map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Set accent color ${hex}`}
                        onClick={() =>
                          void patchWedding(
                            { settings: { accentColor: hex } },
                            "Accent color updated"
                          )
                        }
                        className={cn(
                          "h-8 w-8 cursor-pointer rounded-full border-2 transition-transform",
                          activeWedding.settings.accentColor === hex
                            ? "border-charcoal scale-110"
                            : "border-transparent hover:scale-105"
                        )}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      void patchWedding(
                        { settings: { allowDownloads: !activeWedding.settings.allowDownloads } },
                        "Download permission updated"
                      )
                    }
                    className="cursor-pointer rounded-full border border-rose-clay bg-ivory/60 px-5 py-2.5 text-left text-[11px] uppercase tracking-[0.16em] flex justify-between hover:border-champagne transition-colors"
                  >
                    <span>Allow Individual Downloads</span>
                    <span className="text-champagne-dark font-medium">
                      {activeWedding.settings.allowDownloads ? "ON" : "OFF"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void patchWedding(
                        {
                          settings: {
                            showStudioBranding: !activeWedding.settings.showStudioBranding,
                          },
                        },
                        "Branding setting updated"
                      )
                    }
                    className="cursor-pointer rounded-full border border-rose-clay bg-ivory/60 px-5 py-2.5 text-left text-[11px] uppercase tracking-[0.16em] flex justify-between hover:border-champagne transition-colors"
                  >
                    <span>Show Studio Credit Footer</span>
                    <span className="text-champagne-dark font-medium">
                      {activeWedding.settings.showStudioBranding ? "ON" : "OFF"}
                    </span>
                  </button>
                </div>
              </div>

              <div className="border border-rose-clay/75 bg-pure p-6 sm:p-8 space-y-4">
                <h2 className="font-serif text-2xl font-light border-b border-rose-clay/60 pb-3">
                  Production Architecture
                </h2>
                <p className="text-xs leading-relaxed text-ink-muted">
                  Connect managed cloud credentials in{" "}
                  <code className="rounded bg-linen px-1.5 py-0.5">.env.local</code> to switch from persistent local Demo Mode to production.
                </p>
                <div className="divide-y divide-rose-clay/45 text-xs">
                  {[
                    {
                      name: "Database (Supabase PostgreSQL + RLS)",
                      status: supabaseConfigured ? "Connected" : "Demo Mode",
                    },
                    { name: "Auth (Signed HttpOnly / Supabase)", status: "Active" },
                    { name: "Photo Storage (R2 / Cloudinary / Local)", status: "Local Adapter" },
                    { name: "Video Streaming (Mux / R2)", status: "Cinema Reel + MP4" },
                    {
                      name: "Custom Domain",
                      status: activeWedding.settings.customDomain || "Pending DNS",
                    },
                  ].map((row) => (
                    <div key={row.name} className="flex items-center justify-between py-3 gap-3">
                      <span className="text-charcoal">{row.name}</span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-champagne-dark shrink-0">
                        {row.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
        </AnimatePresence>
        </div>
      </main>

      {/* New Wedding Modal */}
      <AnimatePresence>
      {showNewWedding && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Create wedding experience"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F0D0C]/75 p-4"
        >
          <motion.div
            {...modalDialog}
            className="relative w-full max-w-lg border border-rose-clay bg-ivory p-7 sm:p-9 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setShowNewWedding(false)}
              aria-label="Close modal"
              className="absolute top-5 right-5 cursor-pointer p-2 border border-rose-clay bg-pure rounded-full hover:border-champagne"
            >
              <X className="h-4 w-4" />
            </button>
            <p className="text-[12px] tracking-[0.06em] text-champagne-dark">
              New Client Edition
            </p>
            <h2 className="mt-1 font-serif text-3xl font-light text-charcoal">
              Create Wedding Experience
            </h2>
            <form onSubmit={handleCreateWedding} className="mt-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={newGroom}
                  onChange={(e) => setNewGroom(e.target.value)}
                  placeholder="Groom Name"
                  required
                  className="lux-input"
                />
                <input
                  type="text"
                  value={newBride}
                  onChange={(e) => setNewBride(e.target.value)}
                  placeholder="Bride Name"
                  required
                  className="lux-input"
                />
              </div>
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                required
                className="lux-input"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={newVenue}
                  onChange={(e) => setNewVenue(e.target.value)}
                  placeholder="Venue"
                  required
                  className="lux-input"
                />
                <input
                  type="text"
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  placeholder="City, India"
                  required
                  className="lux-input"
                />
              </div>
              <select
                value={newPrivacy}
                onChange={(e) =>
                  setNewPrivacy(e.target.value as "public" | "unlisted" | "private")
                }
                aria-label="Privacy mode"
                className="lux-input"
              >
                <option value="public">Public</option>
                <option value="unlisted">Unlisted (Shareable Link Only)</option>
                <option value="private">Private (Passphrase Protected)</option>
              </select>
              {newPrivacy === "private" && (
                <input
                  type="text"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Set invitation passphrase"
                  className="lux-input"
                />
              )}
              <button
                type="submit"
                disabled={creatingWedding}
                className="lux-btn-primary btn-sheen w-full disabled:opacity-60"
              >
                {creatingWedding ? "Creating..." : "Launch Wedding Website"}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* Toast Notice */}
      {toast && (
        <div
          role="status"
          className={cn(
            "fixed bottom-6 right-6 z-50 flex items-center gap-2 border px-5 py-3 text-xs tracking-[0.06em] shadow-xl",
            toast.tone === "error"
              ? "border-[#B87B75] bg-[#3A1E1B] text-[#FAF7F2]"
              : "border-[#B8935A]/60 bg-[#1E1916] text-[#DFC8A2]"
          )}
        >
          {toast.tone === "error" ? (
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <Check className="h-3.5 w-3.5 shrink-0" />
          )}
          <span>{toast.msg}</span>
        </div>
      )}
    </div>
    </MotionConfig>
  );
}
