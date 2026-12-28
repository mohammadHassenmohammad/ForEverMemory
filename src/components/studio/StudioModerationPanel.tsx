"use client";

import { useMemo, useState } from "react";
import { Check, Clock, ShieldCheck, X } from "lucide-react";
import type { ModerationStatus, WeddingRecord } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  AnimatedCard,
  AnimatedCardMedia,
  AnimatedCardPart,
} from "@/components/ui/MotionCards";

const FILTERS: Array<{ id: "all" | ModerationStatus; label: string }> = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
];

const STATUS_BADGE: Record<ModerationStatus, string> = {
  pending: "border-champagne/60 bg-champagne/12 text-champagne-dark",
  approved: "border-[#5D7A68]/45 bg-[#EDF3EE] text-[#2F523D]",
  rejected: "border-[#B87B75]/45 bg-[#FAF1F0] text-[#7A352E]",
};

export default function StudioModerationPanel({
  wedding,
  onRefresh,
  onNotify,
}: {
  wedding: WeddingRecord;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, tone?: "success" | "error") => void;
}) {
  const [filter, setFilter] = useState<"all" | ModerationStatus>("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const c = { all: wedding.guestUploads.length, pending: 0, approved: 0, rejected: 0 };
    for (const u of wedding.guestUploads) {
      c[u.status] += 1;
    }
    return c;
  }, [wedding.guestUploads]);

  const filtered = useMemo(
    () =>
      filter === "all"
        ? wedding.guestUploads
        : wedding.guestUploads.filter((u) => u.status === filter),
    [wedding.guestUploads, filter]
  );

  const moderate = async (uploadId: string, status: ModerationStatus) => {
    setBusyId(uploadId);
    try {
      const res = await fetch(`/api/weddings/${wedding.slug}/guest-uploads`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uploadId, status }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        onNotify(data.error || "Could not update photo status.", "error");
        return;
      }
      await onRefresh();
      onNotify(`Guest photo marked ${status}`);
    } catch {
      onNotify("Connection issue while updating status.", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mt-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-rose-clay/70 pb-5">
        <div>
          <p className="text-[12px] tracking-[0.06em] text-champagne-dark">
            Guest Submissions
          </p>
          <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-light text-charcoal">
            Moderation Queue
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {FILTERS.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "cursor-pointer rounded-full border px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] transition-colors",
                  active
                    ? "border-espresso bg-espresso text-[#FAF7F2]"
                    : "border-rose-clay bg-pure text-ink-muted hover:border-champagne hover:text-charcoal"
                )}
              >
                {tab.label} ({counts[tab.id]})
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="border border-dashed border-rose-clay bg-pure px-6 py-16 text-center">
          <ShieldCheck className="mx-auto h-7 w-7 text-champagne-dark/70" />
          <p className="mt-3 font-serif text-2xl font-light text-charcoal">
            Nothing waiting in {filter === "all" ? "the queue" : filter}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Guest photographs submitted from /{wedding.slug} appear here for approval before going live.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filtered.map((u, idx) => {
            const busy = busyId === u.id;
            return (
              <AnimatedCard
                key={u.id}
                index={idx}
                interactive
                className="flex flex-col border border-rose-clay/80 bg-pure overflow-hidden"
              >
                <AnimatedCardMedia className="relative aspect-[4/3] bg-linen">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={u.imageUrl}
                    alt={u.caption || `Uploaded by ${u.guestName}`}
                    className="h-full w-full object-cover"
                  />
                  <span
                    className={cn(
                      "absolute top-3 right-3 rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em]",
                      STATUS_BADGE[u.status]
                    )}
                  >
                    {u.status}
                  </span>
                </AnimatedCardMedia>

                <div className="flex-1 flex flex-col justify-between p-5">
                  <div>
                    <AnimatedCardPart className="flex items-baseline justify-between gap-2">
                      <h3 className="font-serif text-2xl font-light text-charcoal truncate">
                        {u.guestName}
                      </h3>
                      <span className="font-mono text-[10px] text-ink-muted shrink-0">
                        {u.eventSlug}
                      </span>
                    </AnimatedCardPart>
                    <AnimatedCardPart>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                        {u.caption || "No caption added."}
                      </p>
                    </AnimatedCardPart>
                    <AnimatedCardPart>
                      <p className="mt-2 inline-flex items-center gap-1.5 font-mono text-[10px] text-ink-muted/80">
                        <Clock className="h-3 w-3" />
                        {new Date(u.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    </AnimatedCardPart>
                  </div>

                  <AnimatedCardPart className="mt-5 pt-4 border-t border-rose-clay/50 flex gap-2.5">
                    <button
                      type="button"
                      disabled={busy || u.status === "approved"}
                      onClick={() => void moderate(u.id, "approved")}
                      className="flex-1 lux-btn-primary py-2.5 text-[10px] disabled:opacity-45"
                    >
                      <Check className="h-3.5 w-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      disabled={busy || u.status === "rejected"}
                      onClick={() => void moderate(u.id, "rejected")}
                      className="flex-1 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#B87B75]/60 py-2.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#7A352E] hover:bg-[#FAF1F0] transition-colors disabled:opacity-45"
                    >
                      <X className="h-3.5 w-3.5" /> Reject
                    </button>
                  </AnimatedCardPart>
                </div>
              </AnimatedCard>
            );
          })}
        </div>
      )}
    </div>
  );
}

