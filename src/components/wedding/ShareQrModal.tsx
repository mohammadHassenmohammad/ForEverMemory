"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Share2,
  X,
} from "lucide-react";
import { getBaseUrl, shareContent } from "@/lib/utils";
import QrCodeDisplay from "@/components/ui/QrCodeDisplay";

export default function ShareQrModal({
  open,
  onClose,
  slug,
  coupleDisplay,
  displayDate,
  activeEventSlug,
  activeEventName,
  allowCollectionDownload,
  onTrack,
}: {
  open: boolean;
  onClose: () => void;
  slug: string;
  coupleDisplay: string;
  displayDate: string;
  activeEventSlug?: string;
  activeEventName?: string;
  allowCollectionDownload: boolean;
  onTrack?: (type: "share" | "download", label: string) => void;
}) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [shareScope, setShareScope] = useState<"wedding" | "event">("wedding");

  const base = getBaseUrl();
  const weddingUrl = `${base}/${slug}`;
  const eventUrl = activeEventSlug
    ? `${base}/${slug}?event=${activeEventSlug}`
    : weddingUrl;
  const activeUrl = shareScope === "event" ? eventUrl : weddingUrl;

  const copyLink = async (url: string, key: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedKey(key);
      onTrack?.("share", `Copied ${key} link`);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setCopiedKey(null);
    }
  };

  const nativeShare = async () => {
    const res = await shareContent({
      title: `${coupleDisplay} — Wedding Memories`,
      text: `Relive the wedding memories of ${coupleDisplay} (${displayDate}) on ForEverMemory.`,
      url: activeUrl,
    });
    if (res === "copied") {
      setCopiedKey("native");
      setTimeout(() => setCopiedKey(null), 2000);
    }
    onTrack?.("share", `Shared ${shareScope} via Web Share`);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`Share ${coupleDisplay}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0F0D0C]/75 p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg overflow-hidden lux-card-elevated bg-ivory p-6 sm:p-9"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close share dialog"
              className="absolute top-5 right-5 cursor-pointer rounded-full border border-rose-clay bg-pure p-2 text-charcoal hover:border-champagne transition-colors"
            >
              <X className="h-4 w-4" />
            </button>

            <p className="text-[12px] tracking-[0.06em] text-champagne-dark">Share Edition</p>
            <h3 className="mt-1.5 font-serif text-3xl sm:text-4xl font-light text-charcoal">
              {coupleDisplay}
            </h3>
            <p className="mt-1.5 text-sm text-ink-muted leading-relaxed">
              Send via WhatsApp, save the print-ready QR card, or download the ZIP archive.
            </p>

            {/* Scope Toggle */}
            {activeEventSlug && activeEventName && (
              <div className="mt-5 grid grid-cols-2 rounded-full border border-rose-clay bg-pure p-1">
                <button
                  type="button"
                  onClick={() => setShareScope("wedding")}
                  className={`cursor-pointer rounded-full py-2 text-[10px] font-medium uppercase tracking-[0.18em] transition-colors ${
                    shareScope === "wedding"
                      ? "bg-[#1E1916] text-[#FAF7F2]"
                      : "text-ink-muted hover:text-charcoal"
                  }`}
                >
                  Full Wedding
                </button>
                <button
                  type="button"
                  onClick={() => setShareScope("event")}
                  className={`cursor-pointer rounded-full py-2 text-[10px] font-medium uppercase tracking-[0.18em] transition-colors ${
                    shareScope === "event"
                      ? "bg-[#1E1916] text-[#FAF7F2]"
                      : "text-ink-muted hover:text-charcoal"
                  }`}
                >
                  {activeEventName}
                </button>
              </div>
            )}

            {/* Shared QR Component */}
            <div className="mt-6 flex flex-col sm:flex-row items-center gap-6 border border-rose-clay/80 bg-pure p-5">
              <QrCodeDisplay
                url={activeUrl}
                filename={`${slug}-${shareScope}-qr.png`}
                size={136}
                label={`QR code for ${coupleDisplay}`}
                onDownload={() => onTrack?.("download", "Downloaded QR code")}
              />
              <div className="flex-1 text-center sm:text-left">
                <p className="font-serif text-2xl font-light text-charcoal">
                  Scan to open memories
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                  Print on thank-you cards, wedding albums, or framed portraits so family can revisit anytime.
                </p>
              </div>
            </div>

            {/* URL Copy Field */}
            <div className="mt-5 flex items-center gap-2 rounded-[2px] border border-rose-clay/80 bg-pure px-3.5 py-2">
              <input
                type="text"
                readOnly
                value={activeUrl}
                aria-label="Shareable wedding link"
                className="flex-1 bg-transparent font-mono text-[11px] text-charcoal outline-none truncate"
              />
              <button
                type="button"
                onClick={() => copyLink(activeUrl, shareScope)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1E1916] px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-[#FAF7F2] hover:bg-[#302721] transition-colors"
              >
                {copiedKey === shareScope ? (
                  <>
                    <Check className="h-3 w-3" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" /> Copy
                  </>
                )}
              </button>
            </div>

            {/* Primary Actions */}
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={nativeShare}
                className="lux-btn-primary btn-sheen w-full"
              >
                <Share2 className="h-3.5 w-3.5" />
                {copiedKey === "native" ? "Link Copied!" : "Share Now"}
              </button>

              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `Relive the wedding memories of ${coupleDisplay} (${displayDate}): ${activeUrl}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onTrack?.("share", "Shared to WhatsApp")}
                className="lux-btn-outline w-full"
              >
                <ExternalLink className="h-3.5 w-3.5" /> WhatsApp
              </a>
            </div>

            {/* Full ZIP Download */}
            {allowCollectionDownload && (
              <div className="mt-5 border-t border-rose-clay/65 pt-4 text-center">
                <a
                  href={`/api/weddings/${slug}/download-zip${
                    shareScope === "event" && activeEventSlug
                      ? `?event=${activeEventSlug}`
                      : ""
                  }`}
                  onClick={() => onTrack?.("download", `Downloaded ${shareScope} ZIP`)}
                  className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-champagne-dark hover:text-charcoal transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download {shareScope === "event" && activeEventName ? activeEventName : "Full Wedding"} Archive (.zip)
                </a>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
