"use client";

import { useState } from "react";
import { Lock, QrCode, Trash2, X } from "lucide-react";
import type { PrivacyMode, WeddingEvent, WeddingRecord } from "@/lib/types";
import { cn, getBaseUrl } from "@/lib/utils";
import QrCodeDisplay from "@/components/ui/QrCodeDisplay";

export default function StudioEventsPanel({
  wedding,
  onRefresh,
  onNotify,
}: {
  wedding: WeddingRecord;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, tone?: "success" | "error") => void;
}) {
  const [newName, setNewName] = useState("");
  const [newSubtitle, setNewSubtitle] = useState("");
  const [newDate, setNewDate] = useState("2026-02-19");
  const [newVenue, setNewVenue] = useState("");
  const [creating, setCreating] = useState(false);

  const [qrEvent, setQrEvent] = useState<WeddingEvent | null>(null);
  const [passphraseEventId, setPassphraseEventId] = useState<string | null>(null);
  const [passphraseDraft, setPassphraseDraft] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const res = await fetch(`/api/weddings/${wedding.slug}/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          subtitle: newSubtitle.trim(),
          date: newDate,
          venue: newVenue.trim() || wedding.venue,
          coverImage: "/images/wedding/ceremony-1.jpg",
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        onNotify(data.error || "Could not create event.", "error");
        return;
      }
      await onRefresh();
      setNewName("");
      setNewSubtitle("");
      setNewVenue("");
      onNotify("Custom wedding event added");
    } catch {
      onNotify("Connection issue while creating event.", "error");
    } finally {
      setCreating(false);
    }
  };

  const patchEvent = async (
    eventId: string,
    payload: Record<string, unknown>,
    successMsg: string
  ) => {
    try {
      const res = await fetch(`/api/weddings/${wedding.slug}/events`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId, ...payload }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        onNotify(data.error || "Could not update event.", "error");
        return;
      }
      await onRefresh();
      onNotify(successMsg);
    } catch {
      onNotify("Connection issue while updating event.", "error");
    }
  };

  const deleteEvent = async (eventId: string, eventName: string) => {
    try {
      const res = await fetch(
        `/api/weddings/${wedding.slug}/events?eventId=${encodeURIComponent(eventId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        onNotify(data.error || "Could not delete event.", "error");
        return;
      }
      setConfirmDeleteId(null);
      await onRefresh();
      onNotify(`Removed ${eventName}`);
    } catch {
      onNotify("Connection issue while removing event.", "error");
    }
  };

  const baseUrl = getBaseUrl();

  return (
    <div className="mt-8 space-y-8">
      {/* Add Event Form */}
      <form
        onSubmit={handleCreate}
        className="border border-rose-clay/80 bg-pure p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-2xl font-light text-charcoal">Add Wedding Event</h2>
            <p className="text-xs text-ink-muted">
              Create chapters such as Haldi, Sangeet, Sufi Night, or Reception.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Event name"
            required
            className="lux-input"
          />
          <input
            type="text"
            value={newSubtitle}
            onChange={(e) => setNewSubtitle(e.target.value)}
            placeholder="Subtitle (optional)"
            className="lux-input"
          />
          <input
            type="date"
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            className="lux-input"
          />
          <input
            type="text"
            value={newVenue}
            onChange={(e) => setNewVenue(e.target.value)}
            placeholder="Venue"
            className="lux-input"
          />
          <button
            type="submit"
            disabled={creating}
            className="lux-btn-primary btn-sheen px-4 py-2.5 text-[10px] disabled:opacity-60"
          >
            {creating ? "Adding..." : "+ Add Event"}
          </button>
        </div>
      </form>

      {/* Events Editorial Table */}
      <div className="border border-rose-clay/80 bg-pure">
        <div className="px-6 py-4 border-b border-rose-clay/65 flex items-center justify-between">
          <h2 className="font-serif text-2xl font-light text-charcoal">
            Event Chapters ({wedding.events.length})
          </h2>
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
            /{wedding.slug}
          </span>
        </div>

        {wedding.events.length === 0 ? (
          <p className="p-10 text-center text-sm text-ink-muted">
            No events configured yet. Add your first wedding event above.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-rose-clay/65 bg-linen/45 text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted">
                  <th className="py-3.5 pl-6 pr-4">Event</th>
                  <th className="py-3.5 px-3 hidden md:table-cell">Date</th>
                  <th className="py-3.5 px-3">Photos</th>
                  <th className="py-3.5 px-3">Privacy</th>
                  <th className="py-3.5 px-3">Visibility</th>
                  <th className="py-3.5 px-3 hidden sm:table-cell">Downloads</th>
                  <th className="py-3.5 pl-3 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rose-clay/50 text-sm">
                {wedding.events
                  .slice()
                  .sort((a, b) => a.order - b.order)
                  .map((ev) => {
                    const photoCount = wedding.photos.filter(
                      (p) => p.eventId === ev.id || p.eventSlug === ev.slug
                    ).length;
                    const isEditingPw = passphraseEventId === ev.id;
                    const isConfirmingDelete = confirmDeleteId === ev.id;

                    return (
                      <tr key={ev.id} className="align-top hover:bg-ivory/60 transition-colors">
                        <td className="py-4 pl-6 pr-4">
                          <div className="flex items-center gap-3.5">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={ev.coverImage}
                              alt={ev.name}
                              className="h-12 w-16 shrink-0 rounded-[2px] object-cover bg-linen"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-serif text-xl text-charcoal truncate">
                                  {ev.name}
                                </span>
                                {ev.privacyMode === "private" && (
                                  <Lock className="h-3.5 w-3.5 text-champagne-dark shrink-0" />
                                )}
                              </div>
                              <p className="font-mono text-[10px] text-ink-muted truncate">
                                {ev.venue}
                              </p>
                            </div>
                          </div>

                          {isEditingPw && (
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <input
                                type="text"
                                value={passphraseDraft}
                                onChange={(e) => setPassphraseDraft(e.target.value)}
                                placeholder="Set event passphrase"
                                className="lux-input py-1.5 text-xs w-48"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  void patchEvent(
                                    ev.id,
                                    {
                                      privacyMode: "private",
                                      password: passphraseDraft.trim(),
                                    },
                                    `Updated passphrase for ${ev.name}`
                                  );
                                  setPassphraseEventId(null);
                                  setPassphraseDraft("");
                                }}
                                className="lux-btn-primary px-3.5 py-1.5 text-[10px]"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setPassphraseEventId(null);
                                  setPassphraseDraft("");
                                }}
                                className="text-[11px] text-ink-muted hover:text-charcoal cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                        </td>

                        <td className="py-4 px-3 text-xs text-ink-muted hidden md:table-cell whitespace-nowrap">
                          {ev.displayDate}
                        </td>

                        <td className="py-4 px-3 font-mono text-xs text-charcoal tabular-nums">
                          {photoCount}
                        </td>

                        <td className="py-4 px-3">
                          <select
                            aria-label={`Privacy mode for ${ev.name}`}
                            value={ev.privacyMode}
                            onChange={(e) => {
                              const next = e.target.value as PrivacyMode;
                              if (next === "private") {
                                setPassphraseEventId(ev.id);
                                setPassphraseDraft(ev.password === "__PROTECTED__" ? "" : ev.password || "");
                              } else {
                                void patchEvent(
                                  ev.id,
                                  { privacyMode: next, password: "" },
                                  `${ev.name} set to ${next}`
                                );
                              }
                            }}
                            className="lux-input py-1.5 px-2.5 text-[11px] min-w-[100px]"
                          >
                            <option value="public">Public</option>
                            <option value="unlisted">Unlisted</option>
                            <option value="private">Private</option>
                          </select>
                        </td>

                        <td className="py-4 px-3">
                          <button
                            type="button"
                            onClick={() =>
                              void patchEvent(
                                ev.id,
                                { enabled: !ev.enabled },
                                `${ev.name} ${ev.enabled ? "hidden" : "visible"}`
                              )
                            }
                            className={cn(
                              "cursor-pointer rounded-full border px-3 py-1 text-[10px] uppercase tracking-[0.14em] transition-colors whitespace-nowrap",
                              ev.enabled
                                ? "border-champagne bg-champagne/12 text-charcoal"
                                : "border-rose-clay text-ink-muted"
                            )}
                          >
                            {ev.enabled ? "Visible" : "Hidden"}
                          </button>
                        </td>

                        <td className="py-4 px-3 hidden sm:table-cell">
                          <button
                            type="button"
                            onClick={() =>
                              void patchEvent(
                                ev.id,
                                { allowDownloads: !ev.allowDownloads },
                                `Downloads ${ev.allowDownloads ? "disabled" : "enabled"} for ${ev.name}`
                              )
                            }
                            className={cn(
                              "cursor-pointer rounded-full border px-3 py-1 text-[10px] uppercase tracking-[0.14em] transition-colors whitespace-nowrap",
                              ev.allowDownloads
                                ? "border-rose-clay text-charcoal hover:border-champagne"
                                : "border-[#B87B75]/50 bg-[#FAF1F0] text-[#7A352E]"
                            )}
                          >
                            {ev.allowDownloads ? "On" : "Off"}
                          </button>
                        </td>

                        <td className="py-4 pl-3 pr-6 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {ev.privacyMode === "private" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPassphraseEventId(ev.id);
                                  setPassphraseDraft("");
                                }}
                                title="Change passphrase"
                                aria-label={`Change passphrase for ${ev.name}`}
                                className="cursor-pointer rounded-full border border-rose-clay p-2 text-charcoal hover:border-champagne"
                              >
                                <Lock className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setQrEvent(ev)}
                              title="Event QR Code"
                              aria-label={`Generate QR code for ${ev.name}`}
                              className="cursor-pointer rounded-full border border-rose-clay p-2 text-charcoal hover:border-champagne"
                            >
                              <QrCode className="h-3.5 w-3.5" />
                            </button>
                            {isConfirmingDelete ? (
                              <button
                                type="button"
                                onClick={() => void deleteEvent(ev.id, ev.name)}
                                className="cursor-pointer rounded-full bg-[#7A352E] px-3 py-1.5 text-[10px] uppercase tracking-[0.12em] text-[#FAF7F2]"
                              >
                                Confirm
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(ev.id)}
                                title="Delete event"
                                aria-label={`Delete ${ev.name}`}
                                className="cursor-pointer rounded-full border border-rose-clay p-2 text-ink-muted hover:border-[#7A352E] hover:text-[#7A352E]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Per-Event QR Modal */}
      {qrEvent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`QR code for ${qrEvent.name}`}
          onClick={() => setQrEvent(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F0D0C]/70 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm border border-rose-clay bg-ivory p-8 text-center shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setQrEvent(null)}
              aria-label="Close QR dialog"
              className="absolute top-4 right-4 cursor-pointer rounded-full border border-rose-clay bg-pure p-1.5 text-charcoal"
            >
              <X className="h-4 w-4" />
            </button>
            <p className="text-[11px] uppercase tracking-[0.2em] text-champagne-dark">
              Event QR Code
            </p>
            <h3 className="mt-1.5 font-serif text-3xl font-light text-charcoal">
              {qrEvent.name}
            </h3>
            <p className="mt-1 font-mono text-[10px] text-ink-muted break-all">
              /{wedding.slug}?event={qrEvent.slug}
            </p>
            <div className="mt-6 flex justify-center">
              <QrCodeDisplay
                url={`${baseUrl}/${wedding.slug}?event=${qrEvent.slug}`}
                filename={`${wedding.slug}-${qrEvent.slug}-qr.png`}
                size={176}
                label={`QR code for ${qrEvent.name}`}
                onDownload={() => onNotify(`Saved QR for ${qrEvent.name}`)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

