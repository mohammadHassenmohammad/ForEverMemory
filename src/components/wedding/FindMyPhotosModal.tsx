"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Download,
  Loader2,
  ScanFace,
  Sparkles,
  UploadCloud,
  X,
  Zap,
} from "lucide-react";
import type { PhotoItem } from "@/lib/types";
import { triggerDownload } from "@/lib/utils";

type FaceApiGlobal = {
  tf: {
    setBackend: (name: string) => Promise<boolean>;
    ready: () => Promise<void>;
    getBackend: () => string;
  };
  nets: {
    tinyFaceDetector: { loadFromUri: (uri: string) => Promise<void> };
    ssdMobilenetv1: { loadFromUri: (uri: string) => Promise<void> };
    faceLandmark68Net: { loadFromUri: (uri: string) => Promise<void> };
    faceRecognitionNet: { loadFromUri: (uri: string) => Promise<void> };
  };
  TinyFaceDetectorOptions: new (opts: {
    inputSize: number;
    scoreThreshold: number;
  }) => unknown;
  SsdMobilenetv1Options: new (opts: { minConfidence: number }) => unknown;
  detectAllFaces: (
    input: HTMLCanvasElement | HTMLImageElement,
    options?: unknown
  ) => {
    withFaceLandmarks: () => {
      withFaceDescriptors: () => Promise<
        Array<{
          detection: { box: { x: number; y: number; width: number; height: number } };
          descriptor: Float32Array;
        }>
      >;
    };
  };
};

declare global {
  interface Window {
    faceapi?: FaceApiGlobal;
  }
}

interface IndexedFace {
  box: { x: number; y: number; width: number; height: number };
  descriptor: number[];
}

interface MatchResult {
  photo: PhotoItem;
  distance: number;
  confidence: number;
  matchedBox: { x: number; y: number; width: number; height: number };
  totalFacesInPhoto: number;
}

type Sensitivity = "strict" | "balanced" | "broad";
type DetectorMode = "fast" | "deep";

const THRESHOLDS: Record<Sensitivity, number> = {
  strict: 0.45,
  balanced: 0.56,
  broad: 0.64,
};

// Module-level singletons (script, models, and indexed descriptors survive modal close/open)
let scriptLoadPromise: Promise<FaceApiGlobal> | null = null;
let coreModelPromise: Promise<{ faceapi: FaceApiGlobal; backend: string }> | null = null;
let ssdLoaded = false;
const memoryIndex = new Map<string, IndexedFace[]>();
const fetchedSlugs = new Set<string>();

function loadFaceApiScript(): Promise<FaceApiGlobal> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Browser environment required."));
  }
  if (window.faceapi) return Promise.resolve(window.faceapi);
  if (scriptLoadPromise) return scriptLoadPromise;

  scriptLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-forever-faceapi="true"]'
    );
    if (existing) {
      if (window.faceapi) {
        resolve(window.faceapi);
        return;
      }
      existing.addEventListener("load", () => {
        if (window.faceapi) resolve(window.faceapi);
        else reject(new Error("face-api missing on window."));
      });
      existing.addEventListener("error", () => {
        scriptLoadPromise = null;
        reject(new Error("Failed to load /vendor/face-api.js."));
      });
      return;
    }

    const script = document.createElement("script");
    script.src = "/vendor/face-api.js";
    script.async = true;
    script.dataset.foreverFaceapi = "true";
    script.onload = () => {
      if (window.faceapi) resolve(window.faceapi);
      else {
        scriptLoadPromise = null;
        reject(new Error("face-api loaded without exposing global."));
      }
    };
    script.onerror = () => {
      scriptLoadPromise = null;
      reject(new Error("Failed to download /vendor/face-api.js."));
    };
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

/** Loads TinyFaceDetector (193 KB!) + 68-landmark + ResNet-34 128-D recognizer once */
async function loadFastEngine(): Promise<{ faceapi: FaceApiGlobal; backend: string }> {
  if (coreModelPromise) return coreModelPromise;

  coreModelPromise = (async () => {
    const faceapi = await loadFaceApiScript();
    let backend = "cpu";
    try {
      await faceapi.tf.setBackend("webgl");
      await faceapi.tf.ready();
      backend = faceapi.tf.getBackend() || "webgl";
    } catch {
      await faceapi.tf.setBackend("cpu");
      await faceapi.tf.ready();
      backend = faceapi.tf.getBackend() || "cpu";
    }

    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri("/models"),
      faceapi.nets.faceLandmark68Net.loadFromUri("/models"),
      faceapi.nets.faceRecognitionNet.loadFromUri("/models"),
    ]);

    return { faceapi, backend };
  })().catch((err) => {
    coreModelPromise = null;
    throw err;
  });

  return coreModelPromise;
}

async function ensureSsdLoaded(faceapi: FaceApiGlobal) {
  if (ssdLoaded) return;
  await faceapi.nets.ssdMobilenetv1.loadFromUri("/models");
  ssdLoaded = true;
}

function euclideanDistance(a: number[] | Float32Array, b: number[] | Float32Array): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

function distanceToConfidence(distance: number): number {
  return Math.max(0, Math.min(99, Math.round((1 - distance * 0.72) * 100)));
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Image decode failed."));
    img.src = src;
  });
}

function prepareCanvas(img: HTMLImageElement, maxSide: number): HTMLCanvasElement {
  const longest = Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height);
  const scale = longest > maxSide ? maxSide / longest : 1;
  const w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) ctx.drawImage(img, 0, 0, w, h);
  return canvas;
}

function extractSlugFromPath(): string {
  if (typeof window === "undefined") return "arjun-weds-priya";
  const seg = window.location.pathname.split("/").filter(Boolean)[0];
  return seg || "arjun-weds-priya";
}

export default function FindMyPhotosModal({
  open,
  onClose,
  photos,
  coupleDisplay,
  onOpenLightbox,
  allowDownloads,
  weddingSlug,
}: {
  open: boolean;
  onClose: () => void;
  photos: PhotoItem[];
  coupleDisplay: string;
  onOpenLightbox: (matchedPhotos: PhotoItem[], index: number) => void;
  allowDownloads: boolean;
  weddingSlug?: string;
}) {
  const slug = weddingSlug || extractSlugFromPath();
  const [engineStatus, setEngineStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [backendName, setBackendName] = useState<string>("");
  const [detectorMode, setDetectorMode] = useState<DetectorMode>("fast");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [indexedCount, setIndexedCount] = useState(0);
  const [preindexing, setPreindexing] = useState(false);

  const [selfieUrl, setSelfieUrl] = useState<string | null>(null);
  const [selfieFaces, setSelfieFaces] = useState<IndexedFace[]>([]);
  const [selectedSelfieIdx, setSelectedSelfieIdx] = useState(0);
  const [selfieDims, setSelfieDims] = useState<{ w: number; h: number }>({ w: 1, h: 1 });

  const [scanning, setScanning] = useState(false);
  const [scanLabel, setScanLabel] = useState("");
  const [scanProgress, setScanProgress] = useState(0);
  const [lastScanMs, setLastScanMs] = useState<number | null>(null);
  const [indexedFacesTotal, setIndexedFacesTotal] = useState(0);
  const [allScored, setAllScored] = useState<MatchResult[] | null>(null);
  const [sensitivity, setSensitivity] = useState<Sensitivity>("balanced");
  const [selectedPersonTag, setSelectedPersonTag] = useState<string | null>(null);

  const fileRef = useRef<HTMLInputElement>(null);
  const preindexAbortRef = useRef(false);

  const uniqueUrls = useMemo(
    () => Array.from(new Set(photos.map((p) => p.url))),
    [photos]
  );

  // Run fast detector OR deep SSD detector
  const detectFaces = async (
    faceapi: FaceApiGlobal,
    canvas: HTMLCanvasElement,
    mode: DetectorMode,
    isSelfie = false
  ): Promise<IndexedFace[]> => {
    let options: unknown;
    if (mode === "deep") {
      await ensureSsdLoaded(faceapi);
      options = new faceapi.SsdMobilenetv1Options({
        minConfidence: isSelfie ? 0.42 : 0.38,
      });
    } else {
      options = new faceapi.TinyFaceDetectorOptions({
        inputSize: isSelfie ? 416 : 512,
        scoreThreshold: isSelfie ? 0.42 : 0.38,
      });
    }

    const detections = await faceapi
      .detectAllFaces(canvas, options)
      .withFaceLandmarks()
      .withFaceDescriptors();

    return detections.map((d) => ({
      box: {
        x: d.detection.box.x / canvas.width,
        y: d.detection.box.y / canvas.height,
        width: d.detection.box.width / canvas.width,
        height: d.detection.box.height / canvas.height,
      },
      descriptor: Array.from(d.descriptor),
    }));
  };

  // Preload shared server face-index JSON & silently warm unindexed photos on modal open
  useEffect(() => {
    if (!open) {
      preindexAbortRef.current = true;
      return;
    }
    preindexAbortRef.current = false;
    let cancelled = false;

    const boot = async () => {
      try {
        setEngineStatus("loading");
        setErrorMessage(null);

        // Fetch server-cached face index AND load local neural weights in parallel!
        const [engineRes, serverIndexRes] = await Promise.all([
          loadFastEngine(),
          !fetchedSlugs.has(slug)
            ? fetch(`/api/weddings/${slug}/face-index`)
                .then((r) => (r.ok ? r.json() : null))
                .catch(() => null)
            : Promise.resolve(null),
        ]);

        if (cancelled) return;
        const { faceapi, backend } = engineRes;
        setBackendName(backend.toUpperCase());
        setEngineStatus("ready");

        if (serverIndexRes?.photos) {
          fetchedSlugs.add(slug);
          for (const [url, faces] of Object.entries(
            serverIndexRes.photos as Record<string, IndexedFace[]>
          )) {
            if (Array.isArray(faces)) memoryIndex.set(url, faces);
          }
        }

        const missingUrls = uniqueUrls.filter((u) => !memoryIndex.has(u));
        setIndexedCount(uniqueUrls.length - missingUrls.length);

        if (missingUrls.length === 0) return;

        // Pre-warm unindexed photos silently in the background (with parallel image decode)
        setPreindexing(true);
        const imgCache = new Map<string, Promise<HTMLImageElement>>();
        missingUrls.forEach((u) => imgCache.set(u, loadImageElement(u)));

        const newlyIndexed: Record<string, IndexedFace[]> = {};
        for (const url of missingUrls) {
          if (cancelled || preindexAbortRef.current) break;
          try {
            const img = await imgCache.get(url)!;
            const canvas = prepareCanvas(img, 640);
            const faces = await detectFaces(faceapi, canvas, "fast", false);
            memoryIndex.set(url, faces);
            newlyIndexed[url] = faces;
            if (!cancelled) {
              setIndexedCount((c) => Math.min(uniqueUrls.length, c + 1));
            }
          } catch {
            memoryIndex.set(url, []);
          }
          // Yield to UI thread so animations & clicks stay silky
          await new Promise((r) => setTimeout(r, 0));
        }

        if (Object.keys(newlyIndexed).length > 0) {
          void fetch(`/api/weddings/${slug}/face-index`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              engine: "tiny+resnet34-128d",
              photos: newlyIndexed,
            }),
          }).catch(() => {});
        }
      } catch (err) {
        if (!cancelled) {
          setEngineStatus("error");
          setErrorMessage(
            `Initialization error: ${err instanceof Error ? err.message : "Unknown"}`
          );
        }
      } finally {
        if (!cancelled) setPreindexing(false);
      }
    };

    void boot();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, slug, uniqueUrls]);

  const knownPeople = useMemo(() => {
    const counts = new Map<string, number>();
    photos.forEach((p) => {
      (p.people ?? []).forEach((person) => {
        counts.set(person, (counts.get(person) ?? 0) + 1);
      });
    });
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [photos]);

  const filteredMatches = useMemo(() => {
    if (!allScored) return null;
    if (selectedPersonTag) return allScored;
    const cutoff = THRESHOLDS[sensitivity];
    return allScored.filter((m) => m.distance <= cutoff);
  }, [allScored, sensitivity, selectedPersonTag]);

  const matchDescriptor = async (
    queryDescriptor: number[],
    faceapi: FaceApiGlobal,
    mode: DetectorMode,
    startedAt: number
  ) => {
    setScanning(true);
    setSelectedPersonTag(null);
    setScanProgress(0);

    const newlyIndexed: Record<string, IndexedFace[]> = {};
    const scored: MatchResult[] = [];
    let totalFaces = 0;

    for (let i = 0; i < photos.length; i++) {
      const photo = photos[i];
      let faces = memoryIndex.get(photo.url);

      if (!faces || (mode === "deep" && !ssdLoaded)) {
        setScanLabel(`Indexing ${i + 1}/${photos.length}: ${photo.title}`);
        try {
          const img = await loadImageElement(photo.url);
          const canvas = prepareCanvas(img, mode === "deep" ? 800 : 640);
          faces = await detectFaces(faceapi, canvas, mode, false);
          memoryIndex.set(photo.url, faces);
          newlyIndexed[photo.url] = faces;
        } catch {
          faces = [];
        }
      }

      totalFaces += faces.length;

      let bestDist = Number.POSITIVE_INFINITY;
      let bestBox: IndexedFace["box"] | null = null;
      for (const f of faces) {
        const dist = euclideanDistance(queryDescriptor, f.descriptor);
        if (dist < bestDist) {
          bestDist = dist;
          bestBox = f.box;
        }
      }

      if (bestBox && bestDist < 1.0) {
        scored.push({
          photo,
          distance: bestDist,
          confidence: distanceToConfidence(bestDist),
          matchedBox: bestBox,
          totalFacesInPhoto: faces.length,
        });
      }

      setScanProgress(Math.round(((i + 1) / photos.length) * 100));
    }

    if (Object.keys(newlyIndexed).length > 0) {
      setIndexedCount(uniqueUrls.filter((u) => memoryIndex.has(u)).length);
      void fetch(`/api/weddings/${slug}/face-index`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          engine: `${mode}+resnet34-128d`,
          photos: newlyIndexed,
        }),
      }).catch(() => {});
    }

    scored.sort((a, b) => a.distance - b.distance);
    setIndexedFacesTotal(totalFaces);
    setAllScored(scored);
    setLastScanMs(Math.round(performance.now() - startedAt));
    setScanning(false);
    setScanLabel("");
  };

  const handleSelfieUpload = async (file?: File | null) => {
    if (!file) return;
    const t0 = performance.now();
    setErrorMessage(null);
    setSelectedPersonTag(null);
    setAllScored(null);
    setSelfieFaces([]);
    setScanning(true);
    setLastScanMs(null);
    setScanLabel("Detecting face in your photo...");

    try {
      const { faceapi, backend } = await loadFastEngine();
      setBackendName(backend.toUpperCase());
      setEngineStatus("ready");

      const dataUrl = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result));
        r.onerror = () => reject(new Error("Could not read file."));
        r.readAsDataURL(file);
      });

      setSelfieUrl(dataUrl);
      const img = await loadImageElement(dataUrl);
      setSelfieDims({ w: img.naturalWidth || 1, h: img.naturalHeight || 1 });

      const canvas = prepareCanvas(img, detectorMode === "deep" ? 720 : 512);
      const detected = await detectFaces(faceapi, canvas, detectorMode, true);

      if (detected.length === 0) {
        setScanning(false);
        setScanLabel("");
        setErrorMessage(
          "No human face detected. Try a clearer, well-lit photo — or switch to Deep mode."
        );
        return;
      }

      setSelfieFaces(detected);
      setSelectedSelfieIdx(0);
      await matchDescriptor(detected[0].descriptor, faceapi, detectorMode, t0);
    } catch (err) {
      setScanning(false);
      setErrorMessage(
        `Face scan error: ${err instanceof Error ? err.message : "Unexpected error"}`
      );
    }
  };

  const switchQueryFace = async (idx: number) => {
    const face = selfieFaces[idx];
    if (!face) return;
    setSelectedSelfieIdx(idx);
    const { faceapi } = await loadFastEngine();
    await matchDescriptor(face.descriptor, faceapi, detectorMode, performance.now());
  };

  const handleSelectPersonTag = (person: string) => {
    setSelectedPersonTag(person);
    setSelfieUrl(null);
    setSelfieFaces([]);
    setErrorMessage(null);
    setScanning(false);
    setLastScanMs(null);
    const tagged: MatchResult[] = photos
      .filter((p) => p.people?.includes(person))
      .map((photo) => ({
        photo,
        distance: 0.25,
        confidence: 100,
        matchedBox: { x: 0, y: 0, width: 0, height: 0 },
        totalFacesInPhoto: memoryIndex.get(photo.url)?.length ?? 0,
      }));
    setAllScored(tagged);
  };

  const reset = () => {
    setSelfieUrl(null);
    setSelfieFaces([]);
    setSelectedSelfieIdx(0);
    setAllScored(null);
    setSelectedPersonTag(null);
    setErrorMessage(null);
    setScanning(false);
    setScanProgress(0);
    setScanLabel("");
    setLastScanMs(null);
  };

  const indexReadyPct =
    uniqueUrls.length > 0 ? Math.round((indexedCount / uniqueUrls.length) * 100) : 0;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-3 sm:p-6 overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-[8px] border border-hairline bg-ivory text-charcoal shadow-[0_32px_90px_-24px_rgba(0,0,0,0.45)]"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-charcoal/14 bg-ivory px-6 sm:px-8 py-5">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-champagne">
                  ResNet-34 · 128-D Instant Biometric Search
                </p>
                <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-normal text-charcoal">
                  Find Your Photos
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close photo finder"
                className="cursor-pointer border border-charcoal/20 p-2 hover:border-champagne"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              {/* Live Speed & Index Status Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 border border-charcoal/12 bg-pure px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em]">
                <span className="inline-flex items-center gap-2 text-charcoal">
                  {engineStatus === "loading" && (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-champagne" />
                      Loading fast engine (193 KB detector + ResNet-34)...
                    </>
                  )}
                  {engineStatus === "ready" && (
                    <>
                      <Zap className="h-3.5 w-3.5 text-champagne" />
                      Ready · {backendName || "WEBGL"} · Album Index {indexReadyPct}%
                      {preindexing ? " (warming...)" : " (cached)"}
                    </>
                  )}
                  {engineStatus === "error" && (
                    <>
                      <AlertCircle className="h-3.5 w-3.5 text-red-700" />
                      Engine error
                    </>
                  )}
                </span>
                <span className="text-ink-muted">Private · shared vector cache</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                {/* Upload Area */}
                <div className="md:col-span-7 border border-dashed border-charcoal/30 bg-pure p-6 flex flex-col items-center justify-center text-center">
                  {selfieUrl ? (
                    <div
                      className="relative inline-block max-h-64 overflow-hidden border border-charcoal/20"
                      style={{
                        aspectRatio: `${selfieDims.w} / ${selfieDims.h}`,
                        maxWidth: "100%",
                      }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={selfieUrl}
                        alt="Reference photo"
                        className="block max-h-64 w-auto object-contain"
                      />
                      {selfieFaces.map((f, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => void switchQueryFace(idx)}
                          title={`Search for Face ${idx + 1}`}
                          style={{
                            left: `${f.box.x * 100}%`,
                            top: `${f.box.y * 100}%`,
                            width: `${f.box.width * 100}%`,
                            height: `${f.box.height * 100}%`,
                          }}
                          className={`absolute cursor-pointer border-2 transition-colors ${
                            idx === selectedSelfieIdx
                              ? "border-champagne shadow-[0_0_0_2px_rgba(255,255,255,0.85)]"
                              : "border-white/75 hover:border-champagne"
                          }`}
                        />
                      ))}
                      {scanning && (
                        <div className="pointer-events-none absolute inset-0 bg-champagne/10">
                          <div className="scan-beam h-0.5 w-full bg-champagne" />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-beige text-champagne">
                      <ScanFace className="h-8 w-8" />
                    </div>
                  )}

                  {selfieFaces.length > 1 && !scanning && (
                    <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.16em] text-champagne">
                      {selfieFaces.length} faces found — click a box to switch person
                    </p>
                  )}

                  <p className="mt-4 font-serif text-xl sm:text-2xl text-charcoal">
                    {scanning
                      ? scanLabel || "Matching..."
                      : selfieUrl
                      ? `${filteredMatches?.length ?? 0} match${
                          (filteredMatches?.length ?? 0) === 1 ? "" : "es"
                        }${lastScanMs !== null ? ` in ${(lastScanMs / 1000).toFixed(2)}s` : ""}`
                      : "Upload any photo containing your face"}
                  </p>

                  {scanning && (
                    <div className="mt-3 h-1.5 w-full max-w-xs bg-beige overflow-hidden">
                      <div
                        className="h-full bg-champagne transition-all duration-150"
                        style={{ width: `${scanProgress}%` }}
                      />
                    </div>
                  )}

                  {errorMessage && (
                    <div className="mt-3 flex items-center gap-2 border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      disabled={scanning}
                      onClick={() => fileRef.current?.click()}
                      className="btn-sheen inline-flex cursor-pointer items-center gap-2 rounded-full bg-champagne px-5 py-2.5 text-[10px] font-medium uppercase tracking-[0.2em] text-ivory hover:bg-[#451E2C] disabled:opacity-50"
                    >
                      <UploadCloud className="h-3.5 w-3.5" />
                      {selfieUrl ? "Upload Different Photo" : "Upload Photo"}
                    </button>
                    <label className="inline-flex cursor-pointer items-center gap-2 border border-charcoal/25 bg-ivory px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.18em] text-charcoal hover:border-champagne">
                      <Camera className="h-3.5 w-3.5" /> Camera
                      <input
                        type="file"
                        accept="image/*"
                        capture="user"
                        className="sr-only"
                        onChange={(e) => void handleSelfieUpload(e.target.files?.[0])}
                      />
                    </label>
                    {(selfieUrl || allScored) && (
                      <button
                        type="button"
                        onClick={reset}
                        className="cursor-pointer font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted hover:text-champagne px-2"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) => void handleSelfieUpload(e.target.files?.[0])}
                  />
                </div>

                {/* Speed Mode + Precision + Tags */}
                <div className="md:col-span-5 border border-charcoal/14 bg-pure p-6 flex flex-col justify-between gap-4">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-champagne">
                      Detector Speed
                    </p>
                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDetectorMode("fast")}
                        className={`cursor-pointer border py-2 px-2 text-center ${
                          detectorMode === "fast"
                            ? "border-champagne bg-champagne text-ivory"
                            : "border-charcoal/20 bg-ivory text-charcoal"
                        }`}
                      >
                        <span className="block font-mono text-[10px] uppercase">Fast</span>
                        <span className="block font-mono text-[8px] opacity-75">Tiny · Instant</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDetectorMode("deep")}
                        className={`cursor-pointer border py-2 px-2 text-center ${
                          detectorMode === "deep"
                            ? "border-champagne bg-champagne text-ivory"
                            : "border-charcoal/20 bg-ivory text-charcoal"
                        }`}
                      >
                        <span className="block font-mono text-[10px] uppercase">Deep</span>
                        <span className="block font-mono text-[8px] opacity-75">SSD · Small faces</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-champagne">
                      Match Precision
                    </p>
                    <div className="mt-2 grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: "strict", label: "Strict", hint: "≤ 0.45" },
                          { id: "balanced", label: "Balanced", hint: "≤ 0.56" },
                          { id: "broad", label: "Broad", hint: "≤ 0.64" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSensitivity(opt.id)}
                          className={`cursor-pointer border py-1.5 px-1 text-center ${
                            sensitivity === opt.id
                              ? "border-champagne bg-champagne text-ivory"
                              : "border-charcoal/20 bg-ivory text-charcoal hover:border-champagne"
                          }`}
                        >
                          <span className="block font-mono text-[9px] uppercase">
                            {opt.label}
                          </span>
                          <span className="block font-mono text-[8px] opacity-75">
                            {opt.hint}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-charcoal/10 pt-3">
                    <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
                      <Sparkles className="h-3 w-3 text-champagne" /> Studio-Tagged People
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {knownPeople.map(([person, count]) => (
                        <button
                          key={person}
                          type="button"
                          onClick={() => handleSelectPersonTag(person)}
                          className={`cursor-pointer border px-2 py-1 font-mono text-[9px] uppercase tracking-[0.12em] ${
                            selectedPersonTag === person
                              ? "border-champagne bg-champagne text-ivory"
                              : "border-charcoal/18 bg-ivory text-charcoal hover:border-champagne"
                          }`}
                        >
                          {person} ({count})
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Match Results */}
              {filteredMatches && !scanning && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-charcoal/14">
                    <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-charcoal">
                      <CheckCircle2 className="h-3.5 w-3.5 text-champagne" />
                      {selectedPersonTag
                        ? `Tagged: ${selectedPersonTag} (${filteredMatches.length})`
                        : `${filteredMatches.length} match${
                            filteredMatches.length === 1 ? "" : "es"
                          } across ${indexedFacesTotal} faces${
                            lastScanMs !== null ? ` · ${(lastScanMs / 1000).toFixed(2)}s` : ""
                          }`}
                    </p>
                    {allowDownloads && filteredMatches.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          filteredMatches.slice(0, 6).forEach((r, idx) => {
                            setTimeout(() => {
                              void triggerDownload(
                                r.photo.url,
                                `face-match-${idx + 1}-${r.photo.eventSlug}.jpg`
                              );
                            }, idx * 240);
                          });
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 border border-charcoal/25 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] hover:border-champagne"
                      >
                        <Download className="h-3 w-3" /> Save Matches
                      </button>
                    )}
                  </div>

                  {filteredMatches.length === 0 ? (
                    <div className="py-10 text-center text-sm text-ink-muted">
                      No matches below{" "}
                      <code className="font-mono text-xs">{THRESHOLDS[sensitivity]}</code>. Try{" "}
                      <strong>Broad</strong> precision or switch detector to <strong>Deep</strong>.
                    </div>
                  ) : (
                    <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-4">
                      {filteredMatches.map((item, idx) => (
                        <div
                          key={item.photo.id}
                          onClick={() => {
                            onClose();
                            onOpenLightbox(
                              filteredMatches.map((r) => r.photo),
                              idx
                            );
                          }}
                          className="group cursor-pointer border border-charcoal/14 bg-pure overflow-hidden"
                        >
                          <div className="relative aspect-[16/10] overflow-hidden bg-beige">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.photo.url}
                              alt={item.photo.title}
                              decoding="async"
                              className="h-full w-full object-cover"
                            />
                            {!selectedPersonTag && item.matchedBox.width > 0 && (
                              <span
                                style={{
                                  left: `${item.matchedBox.x * 100}%`,
                                  top: `${item.matchedBox.y * 100}%`,
                                  width: `${item.matchedBox.width * 100}%`,
                                  height: `${item.matchedBox.height * 100}%`,
                                }}
                                className="pointer-events-none absolute border-2 border-white shadow-[0_0_0_1px_var(--accent-primary)]"
                              />
                            )}
                            <span className="absolute top-2 left-2 bg-black/80 px-2 py-0.5 font-mono text-[9px] text-white">
                              {selectedPersonTag
                                ? "Tagged"
                                : `${item.confidence}% · d=${item.distance.toFixed(2)}`}
                            </span>
                          </div>
                          <div className="p-3">
                            <p className="truncate font-serif text-base text-charcoal">
                              {item.photo.title}
                            </p>
                            <p className="truncate font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted">
                              {item.photo.eventSlug.replace(/-/g, " ")}
                              {item.totalFacesInPhoto > 0
                                ? ` · ${item.totalFacesInPhoto} face${
                                    item.totalFacesInPhoto === 1 ? "" : "s"
                                  }`
                                : ""}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <p className="font-mono text-[9px] leading-relaxed text-ink-muted border-t border-charcoal/10 pt-4">
                First scan warms the shared server 128-D vector index once (zero selfie stored). Every future guest search runs against the cached embeddings in milliseconds.
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
