"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import QRCode from "qrcode";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  QrCode as QrIcon,
  Share2,
  X,
} from "lucide-react";
import { getBaseUrl, shareContent } from "@/lib/utils";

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
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [shareScope, setShareScope] = useState<"wedding" | "event">("wedding");

  const base = getBaseUrl();
  const weddingUrl = `${base}/${slug}`;
  const eventUrl = activeEventSlug
    ? `${base}/${slug}?event=${activeEventSlug}`
    : weddingUrl;
  const activeUrl = shareScope === "event" ? eventUrl : weddingUrl;

  useEffect(() => {
    if (!open) return;
    QRCode.toDataURL(activeUrl, {
      width: 480,
      margin: 2,
      color: { dark: "#211D1A", light: "#FAF7F0" },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [open, activeUrl]);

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
      text: `Relive the wedding memories of ${coupleDisplay} (${displayDate}) on FOREVER.`,
      url: activeUrl,
    });
    if (res === "copied") {
      setCopiedKey("native");
      setTimeout(() => setCopiedKey(null), 2000);
    }
    onTrack?.("share", `Shared ${shareScope} via Web Share`);
  };

  const downloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = `${slug}-${shareScope}-qr.png`;
    a.click();
    onTrack?.("download", "Downloaded QR code");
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
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#181214]/75 p-4"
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
              className="absolute top-5 right-5 cursor-pointer rounded-full border border-hairline bg-pure p-2 text-charcoal hover:border-champagne transition-colors"
            >
              <X className="h-4 w-4" />
            </button>

            <p className="editorial-kicker text-champagne-dark">Share Heirloom</p>
            <h3 className="mt-2 font-serif text-3xl sm:text-4xl font-normal text-charcoal">
              {coupleDisplay}
            </h3>
            <p className="mt-1.5 text-sm text-ink-muted leading-relaxed">
              Send via WhatsApp, print the QR card for keepsake albums, or download the full ZIP archive.
            </p>

            {/* Scope Toggle */}
            {activeEventSlug && activeEventName && (
              <div className="mt-5 grid grid-cols-2 rounded-full border border-hairline bg-pure p-1">
                <button
                  type="button"
                  onClick={() => setShareScope("wedding")}
                  className={`cursor-pointer rounded-full py-2 text-[10px] font-medium uppercase tracking-[0.18em] transition-colors ${
                    shareScope === "wedding"
                      ? "bg-[#451E2C] text-[#FAF7F0]"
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
                      ? "bg-[#451E2C] text-[#FAF7F0]"
                      : "text-ink-muted hover:text-charcoal"
                  }`}
                >
                  {activeEventName}
                </button>
              </div>
            )}

            {/* QR Display */}
            <div className="mt-6 flex flex-col sm:flex-row items-center gap-6 lux-card p-5">
              <div className="flex h-36 w-36 shrink-0 items-center justify-center rounded-[2px] border border-[#B89A67]/40 bg-[#FAF7F0] p-2">
                {qrDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrDataUrl}
                    alt={`QR code for ${coupleDisplay}`}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <QrIcon className="h-8 w-8 text-champagne" />
                )}
              </div>
              <div className="flex-1 text-center sm:text-left">
                <p className="font-serif text-xl text-charcoal">
                  Scan to Open Memories
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Print on thank-you cards or framed prints so family can revisit anytime.
                </p>
                <button
                  type="button"
                  onClick={downloadQr}
                  className="lux-btn-outline mt-3 px-4 py-2 text-[10px]"
                >
                  <Download className="h-3.5 w-3.5" /> Save QR PNG
                </button>
              </div>
            </div>

            {/* URL Copy Field */}
            <div className="mt-5 flex items-center gap-2 rounded-[2px] border border-hairline bg-pure px-3.5 py-2">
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
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#451E2C] px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-[#FAF7F0] hover:bg-[#2F131D] transition-colors"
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
              <div className="mt-5 border-t border-hairline pt-4 text-center">
                <a
                  href={`/api/weddings/${slug}/download-zip${
                    shareScope === "event" && activeEventSlug
                      ? `?event=${activeEventSlug}`
                      : ""
                  }`}
                  onClick={() => onTrack?.("download", `Downloaded ${shareScope} ZIP`)}
                  className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-champagne-dark hover:text-burgundy transition-colors"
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
