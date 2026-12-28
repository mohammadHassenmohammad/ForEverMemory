"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download, QrCode as QrIcon } from "lucide-react";

/**
 * Reusable print-ready QR code preview and PNG download button.
 * Shared across ShareQrModal and the Studio Dashboard.
 */
export default function QrCodeDisplay({
  url,
  filename,
  size = 144,
  darkColor = "#1E1916",
  lightColor = "#FAF7F2",
  label = "Scan to open",
  onDownload,
}: {
  url: string;
  filename: string;
  size?: number;
  darkColor?: string;
  lightColor?: string;
  label?: string;
  onDownload?: () => void;
}) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(url, {
      width: 480,
      margin: 2,
      color: { dark: darkColor, light: lightColor },
    })
      .then((res) => {
        if (active) setDataUrl(res);
      })
      .catch(() => {
        if (active) setDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [url, darkColor, lightColor]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = filename;
    a.click();
    onDownload?.();
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className="flex shrink-0 items-center justify-center rounded-[2px] border border-rose-clay bg-ivory p-2"
        style={{ width: size, height: size }}
      >
        {dataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={dataUrl}
            alt={label}
            className="h-full w-full object-contain"
          />
        ) : (
          <QrIcon className="h-7 w-7 text-champagne" />
        )}
      </div>
      <button
        type="button"
        onClick={handleDownload}
        disabled={!dataUrl}
        className="lux-btn-outline px-4 py-2 text-[10px] disabled:opacity-50"
      >
        <Download className="h-3.5 w-3.5" /> Save QR PNG
      </button>
    </div>
  );
}

