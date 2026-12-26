"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Check,
  CloudUpload,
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
import type { Studio, WeddingEvent, WeddingRecord } from "@/lib/types";
import type { StudioSession } from "@/lib/auth";
import { cn } from "@/lib/utils";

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
  const [toast, setToast] = useState<string | null>(null);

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

  // Edit Active Wedding Details
  const [editGroom, setEditGroom] = useState("");
  const [editBride, setEditBride] = useState("");
  const [editDisplayDate, setEditDisplayDate] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editVenue, setEditVenue] = useState("");
  const [editTagline, setEditTagline] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [savingDetails, setSavingDetails] = useState(false);

  // Create Event state
  const [newEventName, setNewEventName] = useState("");
  const [newEventSubtitle, setNewEventSubtitle] = useState("");
  const [newEventDate, setNewEventDate] = useState("2026-02-19");
  const [newEventVenue, setNewEventVenue] = useState("");

  // Photo Upload state
  const [uploadEventId, setUploadEventId] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Film Add state
  const [filmTitle, setFilmTitle] = useState("");
  const [filmDuration, setFilmDuration] = useState("180");
  const [filmUrl, setFilmUrl] = useState("");

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const refreshData = async () => {
    const res = await fetch("/api/weddings?scope=studio");
    if (res.ok) {
      const data = (await res.json()) as { weddings: WeddingRecord[] };
      setWeddings(data.weddings);
    }
  };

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
        await refreshData();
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
  }, [activeWedding?.slug, activeWedding?.updatedAt]);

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
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { wedding: WeddingRecord };
      await refreshData();
      setSelectedSlug(data.wedding.slug);
      setShowNewWedding(false);
      setNewBride("");
      setNewGroom("");
      notify(`Created /${data.wedding.slug}`);
    } else {
      notify("Could not create wedding.");
    }
  };

  const patchWedding = async (payload: Record<string, unknown>, message: string) => {
    if (!activeWedding) return;
    const res = await fetch(`/api/weddings/${activeWedding.slug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await refreshData();
      notify(message);
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWedding || !newEventName.trim()) return;
    const res = await fetch(`/api/weddings/${activeWedding.slug}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newEventName.trim(),
        subtitle: newEventSubtitle.trim(),
        date: newEventDate,
        venue: newEventVenue.trim() || activeWedding.venue,
        coverImage: "/images/wedding/ceremony-1.jpg",
      }),
    });
    if (res.ok) {
      await refreshData();
      setNewEventName("");
      setNewEventSubtitle("");
      setNewEventVenue("");
      notify("Custom wedding event added");
    }
  };

  const toggleEvent = async (ev: WeddingEvent, field: "enabled" | "allowDownloads") => {
    if (!activeWedding) return;
    const res = await fetch(`/api/weddings/${activeWedding.slug}/events`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId: ev.id, [field]: !ev[field] }),
    });
    if (res.ok) {
      await refreshData();
      notify(`Updated ${ev.name}`);
    }
  };

  const uploadFiles = async (fileList: FileList | null) => {
    if (!activeWedding || !fileList || fileList.length === 0) return;
    const targetEventId = uploadEventId || activeWedding.events[0]?.id;
    if (!targetEventId) return;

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
      const data = (await res.json()) as {
        uploadedPhotos?: unknown[];
        errors?: string[];
        error?: string;
      };
      setUploadProgress(100);
      if (res.ok) {
        await refreshData();
        notify(
          `Uploaded ${data.uploadedPhotos?.length ?? 0} photograph(s)${data.errors?.length ? ` (${data.errors.length} skipped)` : ""
          }`
        );
      } else {
        notify(data.error || "Upload failed");
      }
    } catch {
      notify("Upload error occurred.");
    } finally {
      setTimeout(() => {
        setUploading(false);
        setUploadProgress(0);
      }, 450);
    }
  };

  const deletePhoto = async (photoId: string) => {
    if (!activeWedding) return;
    const res = await fetch(
      `/api/weddings/${activeWedding.slug}/photos?photoId=${photoId}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      await refreshData();
      notify("Photograph removed");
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

    const res = await fetch(`/api/weddings/${activeWedding.slug}/photos`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: sorted.map((p) => p.id) }),
    });
    if (res.ok) {
      await refreshData();
      notify("Gallery order saved");
    }
  };

  const addVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWedding || !filmTitle.trim()) return;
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
    if (res.ok) {
      await refreshData();
      setFilmTitle("");
      setFilmUrl("");
      notify("Wedding film added to cinema suite");
    }
  };

  const moderateGuestUpload = async (
    uploadId: string,
    status: "approved" | "rejected"
  ) => {
    if (!activeWedding) return;
    const res = await fetch(`/api/weddings/${activeWedding.slug}/guest-uploads`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ uploadId, status }),
    });
    if (res.ok) {
      await refreshData();
      notify(`Guest photo ${status}`);
    }
  };

  // Sign-In Screen
  if (!session) {
    return (
      <div className="min-h-screen gradient-burgundy-noir text-[#FAF7F0] flex items-center justify-center p-5 relative overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/wedding/reception-1.jpg"
          alt="Luxury wedding hall"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover opacity-18"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#161012]/94 via-[#2B151D]/82 to-[#161012]/88" />

        <div className="relative z-10 w-full max-w-md rounded-[2px] border border-[#D6BC91]/35 bg-[#1B1215]/95 p-8 sm:p-11 shadow-[0_32px_80px_-20px_rgba(0,0,0,0.65)]">
          <Link
            href="/"
            className="editorial-kicker text-[#D6BC91] hover:underline"
          >
            ← FOREVER Platform
          </Link>
          <h1 className="mt-5 font-serif text-4xl sm:text-5xl font-light text-[#FAF7F0]">
            Studio Atelier
          </h1>
          <p className="mt-2 text-sm text-[#FAF7F0]/72 leading-relaxed">
            Manage client wedding websites, upload curated galleries, moderate guest memories, and publish private links.
          </p>

          <div className="mt-7 space-y-4">
            <div>
              <label className="block text-[10px] uppercase tracking-[0.22em] text-[#D6BC91] mb-1.5">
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
              <label className="block text-[10px] uppercase tracking-[0.22em] text-[#D6BC91] mb-1.5">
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
              className="btn-sheen w-full cursor-pointer rounded-full bg-[#FAF7F0] py-3.5 text-[11px] font-medium uppercase tracking-[0.24em] text-[#211D1A] hover:bg-[#D6BC91] transition-colors disabled:opacity-60"
            >
              {authLoading ? "Signing In..." : "Sign In to Studio"}
            </button>

            <button
              type="button"
              disabled={authLoading}
              onClick={() => void handleSignIn("demo")}
              className="w-full cursor-pointer rounded-full border border-[#D6BC91]/40 py-3 text-[11px] font-medium uppercase tracking-[0.22em] text-[#FAF7F0] hover:border-[#D6BC91] hover:text-[#D6BC91] transition-colors"
            >
              Enter Demo Studio (One Click)
            </button>
          </div>

          <p className="mt-6 text-[11px] text-[#FAF7F0]/52 text-center">
            {supabaseConfigured
              ? "Supabase Auth & PostgreSQL connected."
              : "Running in persistent local Demo Mode. Credentials pre-filled."}
          </p>
        </div>
      </div>
    );
  }

  const pendingUploads = activeWedding?.guestUploads.filter((u) => u.status === "pending") ?? [];

  return (
    <div className="min-h-screen bg-ivory text-charcoal flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-72 shrink-0 gradient-burgundy-noir text-[#FAF7F0] flex flex-col justify-between p-6 lg:min-h-screen border-b lg:border-b-0 lg:border-r border-[#D6BC91]/18">
        <div>
          <div className="flex items-center justify-between">
            <Link href="/" className="font-serif text-3xl font-normal tracking-[0.16em] text-[#FAF7F0]">
              FOREVER
            </Link>
            <span className="rounded-full border border-[#D6BC91]/45 bg-[#D6BC91]/10 px-2.5 py-0.5 text-[9px] uppercase tracking-[0.24em] text-[#D6BC91]">
              Studio
            </span>
          </div>

          {/* Multi-tenant Studio Switcher */}
          <div className="mt-6">
            <label className="text-[10px] uppercase tracking-[0.22em] text-[#FAF7F0]/55 block mb-1.5">
              Active Tenant Studio
            </label>
            <select
              value={activeStudioId}
              onChange={(e) => setActiveStudioId(e.target.value)}
              aria-label="Select studio tenant"
              className="lux-input-dark text-xs py-2.5"
            >
              {studios.map((s) => (
                <option key={s.id} value={s.id} className="bg-[#211D1A] text-[#FAF7F0]">
                  {s.name} ({s.plan})
                </option>
              ))}
            </select>
          </div>

          {/* Active Wedding Picker */}
          <div className="mt-4">
            <label className="text-[10px] uppercase tracking-[0.22em] text-[#FAF7F0]/55 block mb-1.5">
              Editing Wedding
            </label>
            <select
              value={activeWedding?.slug || ""}
              onChange={(e) => setSelectedSlug(e.target.value)}
              aria-label="Select wedding website"
              className="lux-input-dark text-xs py-2.5 text-[#D6BC91]"
            >
              {weddings.map((w) => (
                <option key={w.id} value={w.slug} className="bg-[#211D1A] text-[#FAF7F0]">
                  {w.coupleDisplay} (/{w.slug})
                </option>
              ))}
            </select>
          </div>

          {/* Navigation */}
          <nav className="mt-8 flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar">
            {(
              [
                { id: "overview", label: "Overview", icon: LayoutDashboard },
                { id: "weddings", label: "Weddings", icon: Heart },
                { id: "events", label: "Events", icon: Sparkles },
                { id: "uploads", label: "Media & Films", icon: CloudUpload },
                {
                  id: "moderation",
                  label: `Moderation${pendingUploads.length ? ` (${pendingUploads.length})` : ""}`,
                  icon: ShieldCheck,
                },
                { id: "settings", label: "Details & Branding", icon: Globe },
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
                    "flex cursor-pointer items-center gap-3 whitespace-nowrap rounded-full px-4 py-2.5 text-[11px] uppercase tracking-[0.18em] transition-all text-left",
                    active
                      ? "bg-[#FAF7F0] text-[#211D1A] font-medium shadow-sm"
                      : "text-[#FAF7F0]/75 hover:bg-white/8 hover:text-[#FAF7F0]"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-8 pt-6 border-t border-[#D6BC91]/18 hidden lg:block">
          <p className="text-xs text-[#FAF7F0]/90 truncate">{session.name}</p>
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#D6BC91] mt-0.5">
            {session.role} · {session.mode}
          </p>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="mt-4 inline-flex cursor-pointer items-center gap-2 text-xs text-[#FAF7F0]/65 hover:text-[#FAF7F0] transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 lg:p-12 overflow-x-hidden">
        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-hairline">
          <div>
            <p className="editorial-kicker text-champagne-dark">
              {studios.find((s) => s.id === activeStudioId)?.name || "FOREVER Studio"}
            </p>
            <h1 className="mt-1 font-serif text-4xl font-normal text-charcoal">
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
          </div>
        </div>

        {/* OVERVIEW */}
        {tab === "overview" && activeWedding && (
          <div className="mt-8 space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Total Visits", value: activeWedding.analytics.totalVisits.toLocaleString() },
                { label: "Gallery Views", value: activeWedding.analytics.galleryViews.toLocaleString() },
                { label: "Photo Downloads", value: activeWedding.analytics.downloads.toLocaleString() },
                { label: "Film Plays", value: activeWedding.analytics.filmPlays.toLocaleString() },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="lux-card p-6"
                >
                  <p className="text-[10px] uppercase tracking-[0.22em] text-ink-muted">
                    {stat.label}
                  </p>
                  <p className="mt-2 font-serif text-4xl font-normal text-charcoal tabular-nums">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 lux-card p-6 sm:p-8">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl font-normal">Recent Engagement</h2>
                  <BarChart3 className="h-4 w-4 text-champagne-dark" />
                </div>
                <div className="mt-5 divide-y divide-charcoal/8">
                  {activeWedding.analytics.recentEvents.slice(0, 6).map((evt, i) => (
                    <div key={i} className="flex items-center justify-between py-3 text-sm">
                      <span className="text-charcoal">{evt.label}</span>
                      <span className="text-[10px] uppercase tracking-[0.2em] text-champagne-dark">
                        {evt.type.replace(/_/g, " ")}
                      </span>
                    </div>
                  ))}
                  {activeWedding.analytics.recentEvents.length === 0 && (
                    <p className="py-6 text-sm text-ink-muted">No recent activity yet.</p>
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 lux-card p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <h2 className="font-serif text-2xl font-normal">Website Status</h2>
                  <div className="mt-5 space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-ink-muted">Shareable URL</span>
                      <span className="font-mono text-xs text-charcoal">/{activeWedding.slug}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink-muted">Privacy Mode</span>
                      <span className="uppercase text-xs tracking-[0.18em] text-champagne-dark">
                        {activeWedding.privacyMode}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink-muted">Published</span>
                      <span className="text-xs font-medium">
                        {activeWedding.published ? "Live" : "Draft"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink-muted">Albums / Photos / Films</span>
                      <span className="text-xs">
                        {activeWedding.events.length} / {activeWedding.photos.length} /{" "}
                        {activeWedding.videos.length}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex gap-2.5">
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
              </div>
            </div>
          </div>
        )}

        {/* WEDDINGS */}
        {tab === "weddings" && (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {weddings.map((w) => (
              <div
                key={w.id}
                className={cn(
                  "lux-card overflow-hidden transition-all",
                  w.slug === activeWedding?.slug
                    ? "border-champagne ring-1 ring-champagne/30"
                    : ""
                )}
              >
                <div className="relative h-44 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={w.heroImage}
                    alt={w.coupleDisplay}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-3 right-3 rounded-full bg-[#211D1A]/85 px-3 py-1 text-[9px] uppercase tracking-[0.22em] text-[#D6BC91]">
                    {w.privacyMode} · {w.published ? "Live" : "Draft"}
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="font-serif text-2xl font-normal text-charcoal">
                    {w.coupleDisplay}
                  </h3>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-ink-muted mt-0.5">
                    {w.displayDate} · {w.location}
                  </p>
                  <p className="mt-2 font-mono text-[11px] text-champagne-dark">
                    /{w.slug}
                  </p>
                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSlug(w.slug);
                        setTab("overview");
                      }}
                      className="flex-1 lux-btn-primary py-2.5 text-[10px]"
                    >
                      Manage
                    </button>
                    <Link
                      href={`/${w.slug}`}
                      target="_blank"
                      className="lux-btn-outline px-4 py-2.5 text-[10px]"
                    >
                      Open
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* EVENTS */}
        {tab === "events" && activeWedding && (
          <div className="mt-8 space-y-8">
            <form
              onSubmit={handleCreateEvent}
              className="lux-card p-6 grid grid-cols-1 md:grid-cols-5 gap-3"
            >
              <input
                type="text"
                value={newEventName}
                onChange={(e) => setNewEventName(e.target.value)}
                placeholder="New event name (e.g. Sufi Night)"
                required
                className="lux-input"
              />
              <input
                type="text"
                value={newEventSubtitle}
                onChange={(e) => setNewEventSubtitle(e.target.value)}
                placeholder="Subtitle"
                className="lux-input"
              />
              <input
                type="date"
                value={newEventDate}
                onChange={(e) => setNewEventDate(e.target.value)}
                className="lux-input"
              />
              <input
                type="text"
                value={newEventVenue}
                onChange={(e) => setNewEventVenue(e.target.value)}
                placeholder="Venue"
                className="lux-input"
              />
              <button
                type="submit"
                className="lux-btn-primary btn-sheen px-4 py-2.5 text-[10px]"
              >
                + Add Event
              </button>
            </form>

            <div className="space-y-3">
              {activeWedding.events.map((ev) => (
                <div
                  key={ev.id}
                  className="lux-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4"
                >
                  <div className="flex items-center gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={ev.coverImage}
                      alt={ev.name}
                      className="h-14 w-20 rounded-[6px] object-cover"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-serif text-xl font-normal text-charcoal">{ev.name}</h3>
                        {ev.privacyMode === "private" && (
                          <Lock className="h-3.5 w-3.5 text-champagne-dark" />
                        )}
                      </div>
                      <p className="text-xs text-ink-muted">
                        {ev.displayDate} ·{" "}
                        {activeWedding.photos.filter((p) => p.eventId === ev.id).length} photos
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void toggleEvent(ev, "enabled")}
                      className={cn(
                        "cursor-pointer rounded-full border px-4 py-1.5 text-[10px] uppercase tracking-[0.18em] transition-colors",
                        ev.enabled
                          ? "border-champagne bg-champagne/15 text-charcoal"
                          : "border-hairline text-ink-muted"
                      )}
                    >
                      {ev.enabled ? "Visible" : "Hidden"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleEvent(ev, "allowDownloads")}
                      className={cn(
                        "cursor-pointer rounded-full border px-4 py-1.5 text-[10px] uppercase tracking-[0.18em] transition-colors",
                        ev.allowDownloads
                          ? "border-hairline text-charcoal hover:border-champagne"
                          : "border-red-200 bg-red-50/60 text-red-700"
                      )}
                    >
                      {ev.allowDownloads ? "Downloads On" : "Downloads Off"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MEDIA & FILMS */}
        {tab === "uploads" && activeWedding && (
          <div className="mt-8 space-y-8">
            {/* Multi-Image Drag & Drop Uploader */}
            <div className="lux-card p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                <div>
                  <h2 className="font-serif text-2xl font-normal">Upload Photographs</h2>
                  <p className="text-xs text-ink-muted">
                    JPG, PNG, or WebP up to 12MB each. Files validate and persist locally (R2/Cloudinary ready).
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
                  "flex cursor-pointer flex-col items-center justify-center rounded-[8px] border-2 border-dashed py-12 px-4 text-center transition-colors",
                  dragActive
                    ? "border-champagne bg-champagne/10"
                    : "border-hairline bg-ivory/60 hover:border-champagne"
                )}
              >
                <CloudUpload className="h-8 w-8 text-champagne-dark" />
                <p className="mt-3 font-serif text-2xl text-charcoal">
                  {uploading ? "Uploading photographs..." : "Drop photographs here or click to browse"}
                </p>
                <p className="mt-1 text-xs uppercase tracking-[0.2em] text-ink-muted">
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
                <div className="mt-4 h-1.5 w-full rounded-full bg-beige overflow-hidden">
                  <div
                    className="h-full rounded-full bg-champagne transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              )}
            </div>

            {/* Existing Gallery Manager (Reorder & Delete) */}
            <div className="lux-card p-6 sm:p-8">
              <h2 className="font-serif text-2xl font-normal mb-4 flex items-center gap-2">
                <ImageIcon className="h-5 w-5 text-champagne-dark" /> Gallery Manager (
                {activeWedding.photos.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[...activeWedding.photos]
                  .sort((a, b) => a.order - b.order)
                  .map((p) => (
                    <div key={p.id} className="rounded-[8px] border border-hairline overflow-hidden bg-ivory">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.url} alt={p.title} className="h-36 w-full object-cover" />
                      <div className="p-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-serif text-base text-charcoal">{p.title}</p>
                          <p className="text-[10px] uppercase tracking-[0.18em] text-champagne-dark">
                            {p.eventSlug}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void reorderPhoto(p.id, "up")}
                            aria-label="Move photo up"
                            className="cursor-pointer rounded-full p-1.5 border border-hairline bg-pure hover:border-champagne"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void reorderPhoto(p.id, "down")}
                            aria-label="Move photo down"
                            className="cursor-pointer rounded-full p-1.5 border border-hairline bg-pure hover:border-champagne"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void deletePhoto(p.id)}
                            aria-label="Delete photo"
                            className="cursor-pointer rounded-full p-1.5 border border-red-200 bg-pure text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Add Wedding Film */}
            <form
              onSubmit={addVideo}
              className="lux-card p-6 sm:p-8 space-y-4"
            >
              <h2 className="font-serif text-2xl font-normal flex items-center gap-2">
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
                Add to Films Suite
              </button>
            </form>
          </div>
        )}

        {/* MODERATION */}
        {tab === "moderation" && activeWedding && (
          <div className="mt-8 space-y-6">
            <h2 className="font-serif text-3xl font-normal">
              Guest Photo Moderation Queue
            </h2>
            {activeWedding.guestUploads.length === 0 ? (
              <p className="rounded-[8px] border border-dashed border-hairline bg-pure p-10 text-center text-sm text-ink-muted">
                No guest-uploaded photographs waiting for review.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {activeWedding.guestUploads.map((u) => (
                  <div key={u.id} className="lux-card overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={u.imageUrl} alt={u.caption} className="h-44 w-full object-cover" />
                    <div className="p-4">
                      <p className="font-serif text-xl font-normal">{u.guestName}</p>
                      <p className="text-xs text-ink-muted mt-0.5">{u.caption || "No caption"}</p>
                      <p className="mt-2 text-[10px] uppercase tracking-[0.2em] text-champagne-dark">
                        Status: {u.status}
                      </p>
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => void moderateGuestUpload(u.id, "approved")}
                          className="flex-1 lux-btn-primary py-2 text-[10px]"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => void moderateGuestUpload(u.id, "rejected")}
                          className="flex-1 cursor-pointer rounded-full border border-red-200 py-2 text-[10px] uppercase tracking-[0.2em] text-red-700 hover:bg-red-50 transition-colors"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* BRANDING, DETAILS, PRIVACY & INFRASTRUCTURE */}
        {tab === "settings" && activeWedding && (
          <div className="mt-8 space-y-6">
            {/* Edit Wedding Details Form */}
            <form
              onSubmit={handleSaveDetails}
              className="lux-card p-6 sm:p-8 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-serif text-2xl font-normal">
                    Edit Wedding Details
                  </h2>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Update couple names, ceremony date, venue, and editorial story introduction live.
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
              <div className="lux-card p-6 sm:p-8 space-y-5">
                <h2 className="font-serif text-2xl font-normal">
                  Privacy, Downloads &amp; Theme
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
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.2em] text-ink-muted mb-1.5">
                    Accent Color
                  </label>
                  <div className="flex items-center gap-3">
                    {["#B89A67", "#451E2C", "#C89E9B", "#1B4236", "#1A3A57"].map((hex) => (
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
                    className="cursor-pointer rounded-full border border-hairline bg-ivory/60 px-5 py-2.5 text-left text-[11px] uppercase tracking-[0.18em] flex justify-between hover:border-champagne transition-colors"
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
                    className="cursor-pointer rounded-full border border-hairline bg-ivory/60 px-5 py-2.5 text-left text-[11px] uppercase tracking-[0.18em] flex justify-between hover:border-champagne transition-colors"
                  >
                    <span>Show Studio Credit Footer</span>
                    <span className="text-champagne-dark font-medium">
                      {activeWedding.settings.showStudioBranding ? "ON" : "OFF"}
                    </span>
                  </button>
                </div>
              </div>

              <div className="lux-card p-6 sm:p-8 space-y-4">
                <h2 className="font-serif text-2xl font-normal">
                  Production Architecture
                </h2>
                <p className="text-xs leading-relaxed text-ink-muted">
                  Connect your managed cloud credentials in <code className="rounded bg-beige px-1.5 py-0.5">.env.local</code> to switch seamlessly from persistent local Demo Mode to multi-region production.
                </p>
                <div className="space-y-2.5 text-xs">
                  {[
                    { name: "Database (Supabase PostgreSQL + RLS)", status: supabaseConfigured ? "Connected" : "Demo Mode" },
                    { name: "Auth (Supabase Auth / Signed Session)", status: "Active" },
                    { name: "Photo Storage (Cloudflare R2 / Cloudinary)", status: "Local Adapter" },
                    { name: "Video Streaming (Mux / R2)", status: "Cinema Reel + MP4" },
                    {
                      name: "Custom Domain",
                      status: activeWedding.settings.customDomain || "Pending DNS",
                    },
                  ].map((row) => (
                    <div
                      key={row.name}
                      className="flex items-center justify-between border-b border-charcoal/8 py-2"
                    >
                      <span className="text-charcoal">{row.name}</span>
                      <span className="text-[10px] uppercase tracking-[0.18em] text-champagne-dark">
                        {row.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* New Wedding Modal */}
      {showNewWedding && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create wedding experience"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#181214]/75 p-4"
        >
          <div className="relative w-full max-w-lg lux-card-elevated bg-ivory p-7 sm:p-9">
            <button
              type="button"
              onClick={() => setShowNewWedding(false)}
              aria-label="Close modal"
              className="absolute top-5 right-5 cursor-pointer p-2 border border-hairline bg-pure rounded-full hover:border-champagne"
            >
              <X className="h-4 w-4" />
            </button>
            <p className="editorial-kicker text-champagne-dark">New Client Website</p>
            <h2 className="mt-1 font-serif text-3xl font-normal text-charcoal">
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
              <button
                type="submit"
                className="lux-btn-primary btn-sheen w-full"
              >
                Launch Wedding Website
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notice */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 border border-champagne/50 bg-charcoal px-5 py-3 text-xs uppercase tracking-[0.18em] text-champagne-light shadow-xl">
          <Check className="h-3.5 w-3.5" /> {toast}
        </div>
      )}
    </div>
  );
}

