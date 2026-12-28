"use client";

import { useState } from "react";
import {
  CalendarPlus,
  Camera,
  Check,
  Music,
  Package,
  Printer,
  Send,
  Share2,
  ThumbsUp,
  UploadCloud,
} from "lucide-react";
import type {
  GuestbookEntry,
  GuestUploadItem,
  SongRequestItem,
  WeddingEvent,
  WeddingRecord,
} from "@/lib/types";
import WeddingCountdown from "@/components/wedding/WeddingCountdown";
import { FadeContent } from "@/components/ui/EditorialMotion";

function downloadAnniversaryIcs(wedding: WeddingRecord) {
  const original = new Date(wedding.dateISO);
  const now = new Date();
  const nextAnniv = new Date(
    now.getFullYear(),
    original.getMonth(),
    original.getDate(),
    9,
    0,
    0
  );
  if (nextAnniv.getTime() <= now.getTime()) {
    nextAnniv.setFullYear(nextAnniv.getFullYear() + 1);
  }
  const end = new Date(nextAnniv.getTime() + 1000 * 60 * 60);
  const fmt = (d: Date) =>
    d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//FOREVER//Anniversary Reminder//EN",
    "BEGIN:VEVENT",
    `DTSTART:${fmt(nextAnniv)}`,
    `DTEND:${fmt(end)}`,
    `RRULE:FREQ=YEARLY`,
    `SUMMARY:${wedding.coupleDisplay} — Wedding Anniversary`,
    `LOCATION:${wedding.venue}, ${wedding.location}`,
    `DESCRIPTION:Revisit the memories archive on FOREVER.`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${wedding.slug}-anniversary.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function GuestMemoriesSection({
  wedding,
  guestbook,
  guestUploads,
  onGuestbookAdded,
  onOpenShare,
}: {
  wedding: WeddingRecord;
  guestbook: GuestbookEntry[];
  guestUploads: GuestUploadItem[];
  onGuestbookAdded: (entry: GuestbookEntry) => void;
  onOpenShare: () => void;
}) {
  const [reqName, setReqName] = useState("");
  const [reqEmail, setReqEmail] = useState("");
  const [reqPackage, setReqPackage] = useState("Linen Hardcover Monograph (120pp)");
  const [reqCopies, setReqCopies] = useState(1);
  const [reqSent, setReqSent] = useState<string | null>(null);
  const [reqError, setReqError] = useState<string | null>(null);
  const [songError, setSongError] = useState<string | null>(null);

  const [songs, setSongs] = useState<SongRequestItem[]>(wedding.songRequests ?? []);
  const [songTitle, setSongTitle] = useState("");
  const [songArtist, setSongArtist] = useState("");
  const [songBy, setSongBy] = useState("");

  const [name, setName] = useState("");
  const [relation, setRelation] = useState("");
  const [message, setMessage] = useState("");
  const [submittingWish, setSubmittingWish] = useState(false);
  const [wishFeedback, setWishFeedback] = useState<string | null>(null);

  const [guestName, setGuestName] = useState("");
  const [caption, setCaption] = useState("");
  const [eventSlug, setEventSlug] = useState(
    wedding.events[0]?.slug || "wedding-ceremony"
  );
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState<string | null>(null);

  const submitPrintOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setReqSent(null);
    setReqError(null);
    try {
      const res = await fetch(`/api/weddings/${wedding.slug}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "rsvp",
          name: reqName,
          email: reqEmail,
          attending: "yes",
          guestsCount: reqCopies,
          dietary: reqPackage,
        }),
      });
      if (res.ok) {
        setReqSent(
          `Request logged for ${reqCopies}× ${reqPackage}. The studio will email a proof link shortly.`
        );
        setReqName("");
        setReqEmail("");
      } else {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setReqError(data.error || "Could not submit your print request. Please try again.");
      }
    } catch {
      setReqError("Connection issue. Please try again.");
    }
  };

  const addSoundtrackNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!songTitle.trim() || !songBy.trim()) return;
    setSongError(null);
    try {
      const res = await fetch(`/api/weddings/${wedding.slug}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "song",
          songTitle,
          artist: songArtist,
          name: songBy,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { song: SongRequestItem };
        setSongs((prev) => [data.song, ...prev]);
        setSongTitle("");
        setSongArtist("");
        setSongBy("");
      } else {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setSongError(data.error || "Could not add song right now.");
      }
    } catch {
      setSongError("Connection issue while saving song.");
    }
  };

  const voteSong = async (songId: string) => {
    try {
      const res = await fetch(`/api/weddings/${wedding.slug}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "vote", songId }),
      });
      if (res.ok) {
        const data = (await res.json()) as { songRequests: SongRequestItem[] };
        setSongs(data.songRequests);
      } else {
        setSongError("Could not record your vote.");
      }
    } catch {
      setSongError("Connection issue while recording vote.");
    }
  };

  const submitWish = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingWish(true);
    setWishFeedback(null);
    try {
      const res = await fetch(`/api/weddings/${wedding.slug}/guestbook`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          relation: relation || "Family & Friend",
          message,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { entry: GuestbookEntry };
        onGuestbookAdded(data.entry);
        setName("");
        setRelation("");
        setMessage("");
        setWishFeedback("Added to the keepsake guestbook.");
      } else {
        setWishFeedback("Could not save note.");
      }
    } finally {
      setSubmittingWish(false);
    }
  };

  const submitGuestPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !guestName.trim()) return;
    setUploading(true);
    setUploadFeedback(null);
    try {
      const fd = new FormData();
      fd.append("guestName", guestName.trim());
      fd.append("caption", caption.trim());
      fd.append("eventSlug", eventSlug);
      fd.append("file", file);

      const res = await fetch(`/api/weddings/${wedding.slug}/guest-uploads`, {
        method: "POST",
        body: fd,
      });
      if (res.ok) {
        setGuestName("");
        setCaption("");
        setFile(null);
        setUploadFeedback("Sent to the studio review desk — thank you.");
      } else {
        setUploadFeedback("Could not upload photo.");
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div id="share-memories" className="paper-surface scroll-mt-16">
      {/* LIVE TIME MARRIED + LETTERPRESS KEEPSAKE CARD + ORDER PRINTS */}
      <section className="py-16 sm:py-22 border-t border-hairline">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          {wedding.settings.showCountdown && (
            <div className="mb-12">
              <WeddingCountdown
                targetDateISO={wedding.dateISO}
                displayDate={wedding.displayDate}
                location={wedding.location}
              />
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Keepsake Card */}
            <FadeContent className="lg:col-span-7 border border-rose-clay/80 bg-pure relative p-9 sm:p-14 text-center flex flex-col justify-between">
              <div className="pointer-events-none absolute inset-4 rounded-[3px] border border-brass/35" />
              <div>
                <p className="editorial-kicker text-champagne">
                  {wedding.invitationVerse}
                </p>
                <p className="mt-5 text-[11px] uppercase tracking-[0.22em] text-ink-muted">
                  {wedding.hostsLine}
                </p>
                <h3 className="mt-6 font-serif text-5xl sm:text-6xl font-normal text-charcoal leading-none">
                  {wedding.groomName}
                  <span className="mx-3 italic text-champagne">&amp;</span>
                  {wedding.brideName}
                </h3>
                <div className="gold-rule my-7 w-36 mx-auto" />
                <p className="mx-auto max-w-md text-sm leading-relaxed text-ink-muted">
                  {wedding.invitationMessage}
                </p>
                <div className="mt-7 space-y-1">
                  <p className="font-serif text-2xl text-charcoal">
                    {wedding.displayDate}
                  </p>
                  <p className="editorial-kicker text-ink-muted">
                    {wedding.venue} · {wedding.location}
                  </p>
                </div>
              </div>

              <div className="no-print mt-10 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => downloadAnniversaryIcs(wedding)}
                  className="lux-btn-primary btn-sheen px-5 py-3 text-[10px]"
                >
                  <CalendarPlus className="h-3.5 w-3.5" /> Save Anniversary
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="lux-btn-outline px-5 py-3 text-[10px]"
                >
                  <Printer className="h-3.5 w-3.5" /> Print Card
                </button>
                <button
                  type="button"
                  onClick={onOpenShare}
                  className="lux-btn-outline px-5 py-3 text-[10px]"
                >
                  <Share2 className="h-3.5 w-3.5" /> Share &amp; QR
                </button>
              </div>
            </FadeContent>

            {/* Order Photo Albums & Prints */}
            <FadeContent delay={0.08} className="lg:col-span-5 h-full">
            <form
              onSubmit={submitPrintOrder}
              className="h-full rounded-[4px] bg-[#1E1916] border border-[#B8935A]/25 text-[#FAF7F2] p-8 sm:p-10 flex flex-col justify-between"
            >
              <div>
                <p className="inline-flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.24em] text-champagne-light">
                  <Package className="h-3.5 w-3.5" /> Photo Albums &amp; Prints
                </p>
                <h3 className="mt-3 font-serif text-3xl sm:text-4xl font-normal text-[#FAF8F4]">
                  Order Album Copies
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-white/75">
                  Want a printed wedding album, framed family photo, or full HD download link? Send a quick request below.
                </p>

                <div className="mt-7 space-y-3.5">
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.2em] text-white/60 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={reqName}
                      onChange={(e) => setReqName(e.target.value)}
                      placeholder="e.g. Kavya Rao"
                      required
                      className="lux-input-dark"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.2em] text-white/60 mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={reqEmail}
                      onChange={(e) => setReqEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                      className="lux-input-dark"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.2em] text-white/60 mb-1.5">
                      Edition Package
                    </label>
                    <select
                      value={reqPackage}
                      onChange={(e) => setReqPackage(e.target.value)}
                      aria-label="Select print package"
                      className="lux-input-dark [&>option]:bg-[#181411] [&>option]:text-white"
                    >
                      <option value="Linen Hardcover Monograph (120pp)">
                        Linen Hardcover Monograph (120pp)
                      </option>
                      <option value="Framed Archival Print (16×24 in)">
                        Framed Archival Print (16×24 in)
                      </option>
                      <option value="Uncompressed 4K Master Link">
                        Uncompressed 4K Master Link
                      </option>
                      <option value="Family Parent Album Copy">
                        Family Parent Album Copy
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.2em] text-white/60 mb-1.5">
                      Copies
                    </label>
                    <select
                      value={reqCopies}
                      onChange={(e) => setReqCopies(Number(e.target.value))}
                      aria-label="Quantity"
                      className="lux-input-dark [&>option]:bg-[#181411] [&>option]:text-white"
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? "Copy" : "Copies"}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="mt-7">
                <button
                  type="submit"
                  className="btn-sheen w-full cursor-pointer rounded-full bg-[#FAF8F4] py-3.5 text-[11px] font-medium uppercase tracking-[0.22em] text-[#181411] hover:bg-champagne-light transition-colors"
                >
                  Request Studio Quote
                </button>
                {reqSent && (
                  <p className="mt-3 text-xs text-champagne-light text-center">{reqSent}</p>
                )}
                {reqError && (
                  <p className="mt-3 text-xs text-[#E8B4AE] text-center">{reqError}</p>
                )}
              </div>
            </form>
            </FadeContent>
          </div>
        </div>
      </section>

      {/* THE WEDDING SOUNDTRACK — Coordinated Full-Section Entrance */}
      <section className="py-16 sm:py-20 bg-beige/65 border-t border-hairline scroll-mt-20">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <FadeContent className="lg:col-span-4">
              <p className="inline-flex items-center gap-2 editorial-kicker text-champagne">
                <Music className="h-3.5 w-3.5" /> Wedding Songs
              </p>
              <h2 className="mt-3 editorial-title text-4xl sm:text-5xl text-charcoal">
                Favourite Sangeet Songs
              </h2>
              <form
                onSubmit={addSoundtrackNote}
                className="mt-7 space-y-3 lux-card p-6"
              >
                <input
                  type="text"
                  value={songTitle}
                  onChange={(e) => setSongTitle(e.target.value)}
                  placeholder="Track title"
                  required
                  className="lux-input"
                />
                <input
                  type="text"
                  value={songArtist}
                  onChange={(e) => setSongArtist(e.target.value)}
                  placeholder="Artist (optional)"
                  className="lux-input"
                />
                <input
                  type="text"
                  value={songBy}
                  onChange={(e) => setSongBy(e.target.value)}
                  placeholder="Remembered by"
                  required
                  className="lux-input"
                />
                <button type="submit" className="lux-btn-primary btn-sheen w-full">
                  Add Memory Track
                </button>
                {songError && (
                  <p className="text-xs text-[#8C3B32] text-center">{songError}</p>
                )}
              </form>
            </FadeContent>

            <FadeContent delay={0.08} className="lg:col-span-8 border border-rose-clay/80 bg-pure overflow-hidden divide-y divide-hairline">
              {songs.map((s, idx) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-4 px-6 py-5 transition-colors hover:bg-ivory/70"
                >
                  <div className="flex items-center gap-5 min-w-0">
                    <span className="font-mono text-xs text-champagne">
                      {(idx + 1).toString().padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <p className="font-serif text-xl sm:text-2xl text-charcoal truncate">{s.title}</p>
                      <p className="text-xs text-ink-muted truncate mt-0.5">
                        {s.artist} · Added by {s.requestedBy}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void voteSong(s.id)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-hairline bg-ivory px-4 py-2 font-mono text-[11px] text-charcoal hover:border-champagne hover:text-champagne transition-colors shrink-0"
                  >
                    <ThumbsUp className="h-3 w-3" /> {s.votes}
                  </button>
                </div>
              ))}
            </FadeContent>
          </div>
        </div>
      </section>

      {/* GUESTBOOK & FILM ROLL CONTRIBUTIONS */}
      <section className="py-16 sm:py-22 paper-surface border-t border-hairline">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
            <FadeContent className="lg:col-span-7">
              <p className="editorial-kicker text-champagne">Family &amp; Friends</p>
              <h2 className="mt-3 editorial-title text-4xl sm:text-5xl text-charcoal">
                Wishes &amp; Blessings
              </h2>

              {wedding.settings.allowGuestbook && (
                <form
                  onSubmit={submitWish}
                  className="mt-8 space-y-4 border border-rose-clay/80 bg-pure p-7 sm:p-9"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.2em] text-ink-muted mb-1.5">
                        Your Name
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Meera & Dev"
                        required
                        className="lux-input"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.2em] text-ink-muted mb-1.5">
                        Relation
                      </label>
                      <input
                        type="text"
                        value={relation}
                        onChange={(e) => setRelation(e.target.value)}
                        placeholder="Bride's cousin, College friend"
                        className="lux-input"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.2em] text-ink-muted mb-1.5">
                      Your Note
                    </label>
                    <textarea
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={`Leave a favorite memory or anniversary note for ${wedding.coupleDisplay}...`}
                      rows={3}
                      required
                      className="lux-input resize-none"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={submittingWish}
                      className="lux-btn-primary btn-sheen disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {submittingWish ? "Saving..." : "Sign Guestbook"}
                    </button>
                    {wishFeedback && (
                      <p className="inline-flex items-center gap-1.5 text-xs text-champagne">
                        <Check className="h-3.5 w-3.5" /> {wishFeedback}
                      </p>
                    )}
                  </div>
                </form>
              )}

              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
                {guestbook.map((entry) => (
                  <article
                    key={entry.id}
                    className="border border-rose-clay/75 bg-pure p-6 sm:p-7 h-full flex flex-col justify-between"
                  >
                    <p className="font-serif italic text-xl leading-snug text-charcoal">
                      &ldquo;{entry.message}&rdquo;
                    </p>
                    <div className="mt-5 pt-4 border-t border-hairline">
                      <p className="text-xs font-medium uppercase tracking-[0.16em] text-charcoal">
                        {entry.name}
                      </p>
                      <p className="text-[11px] text-champagne mt-0.5">{entry.relation}</p>
                    </div>
                  </article>
                ))}
              </div>
            </FadeContent>

            <FadeContent delay={0.08} className="lg:col-span-5">
              <p className="editorial-kicker text-champagne">From Your Phone</p>
              <h2 className="mt-3 editorial-title text-4xl sm:text-5xl text-charcoal">
                Share Your Photos
              </h2>

              {wedding.settings.allowGuestUploads && (
                <form
                  onSubmit={submitGuestPhoto}
                  className="mt-8 space-y-4 border border-rose-clay/80 bg-pure p-7 sm:p-9"
                >
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.2em] text-ink-muted mb-1.5">
                      Your Name
                    </label>
                    <input
                      type="text"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="e.g. Rhea Sharma"
                      required
                      className="lux-input"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.2em] text-ink-muted mb-1.5">
                      Event
                    </label>
                    <select
                      value={eventSlug}
                      onChange={(e) => setEventSlug(e.target.value)}
                      aria-label="Select event"
                      className="lux-input"
                    >
                      {wedding.events.map((ev: WeddingEvent) => (
                        <option key={ev.id} value={ev.slug}>
                          {ev.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.2em] text-ink-muted mb-1.5">
                      Caption
                    </label>
                    <input
                      type="text"
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                      placeholder="Short note (optional)"
                      className="lux-input"
                    />
                  </div>

                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-[4px] border border-dashed border-champagne/45 bg-ivory px-4 py-8 text-center transition-colors hover:bg-beige/60">
                    <UploadCloud className="h-6 w-6 text-champagne" />
                    <span className="mt-2.5 text-xs font-medium text-charcoal">
                      {file ? file.name : "Choose JPG, PNG, or WebP"}
                    </span>
                    <span className="mt-1 text-[11px] text-ink-muted">
                      Reviewed by the studio before publishing
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={uploading || !file}
                    className="lux-btn-primary btn-sheen w-full disabled:opacity-50"
                  >
                    <Camera className="h-4 w-4" />
                    {uploading ? "Uploading..." : "Send to Studio Desk"}
                  </button>

                  {uploadFeedback && (
                    <p className="text-xs text-champagne text-center">{uploadFeedback}</p>
                  )}
                </form>
              )}

              {guestUploads.length > 0 && (
                <div className="mt-8 grid grid-cols-2 gap-3">
                  {guestUploads.slice(0, 4).map((u) => (
                    <figure key={u.id} className="lux-card overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={u.imageUrl}
                        alt={u.caption || `Shared by ${u.guestName}`}
                        loading="lazy"
                        decoding="async"
                        className="h-28 w-full object-cover"
                      />
                      <figcaption className="p-3">
                        <p className="text-xs font-medium text-charcoal truncate">
                          {u.guestName}
                        </p>
                        <p className="font-mono text-[9px] text-ink-muted truncate uppercase mt-0.5">
                          {u.eventSlug}
                        </p>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              )}
            </FadeContent>
          </div>
        </div>
      </section>
    </div>
  );
}
