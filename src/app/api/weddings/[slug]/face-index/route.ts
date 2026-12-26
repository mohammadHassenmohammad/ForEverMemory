import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

const DATA_DIR = path.join(process.cwd(), "data");
const memoryFaceIndex = new Map<string, FaceIndexFile>();

export interface CachedFace {
  box: { x: number; y: number; width: number; height: number };
  descriptor: number[];
}

export interface FaceIndexFile {
  version: number;
  engine: string;
  updatedAt: string;
  photos: Record<string, CachedFace[]>;
}

function getIndexPath(slug: string): string {
  const safe = slug.replace(/[^a-z0-9-_]/gi, "");
  return path.join(DATA_DIR, `face-index-${safe}.json`);
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  if (memoryFaceIndex.has(slug)) {
    return NextResponse.json(memoryFaceIndex.get(slug), {
      headers: { "Cache-Control": "no-store" },
    });
  }
  try {
    const raw = await fs.readFile(getIndexPath(slug), "utf8");
    const parsed = JSON.parse(raw) as FaceIndexFile;
    memoryFaceIndex.set(slug, parsed);
    return NextResponse.json(parsed, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({
      version: 2,
      engine: "tiny+resnet34-128d",
      updatedAt: null,
      photos: {},
    });
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  try {
    const body = (await request.json()) as {
      engine?: string;
      photos?: Record<string, CachedFace[]>;
    };

    if (!body.photos || typeof body.photos !== "object") {
      return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
    }

    const filePath = getIndexPath(slug);
    let existing: FaceIndexFile = {
      version: 2,
      engine: body.engine || "tiny+resnet34-128d",
      updatedAt: new Date().toISOString(),
      photos: {},
    };

    try {
      existing = JSON.parse(await fs.readFile(filePath, "utf8")) as FaceIndexFile;
    } catch {
      // new index file
    }

    // Validate & merge only safe 128-D numeric vectors
    let savedCount = 0;
    for (const [url, faces] of Object.entries(body.photos)) {
      if (!url.startsWith("/") || !Array.isArray(faces)) continue;
      const cleanFaces = faces
        .filter(
          (f) =>
            f &&
            f.box &&
            Array.isArray(f.descriptor) &&
            f.descriptor.length === 128 &&
            f.descriptor.every((n) => typeof n === "number" && Number.isFinite(n))
        )
        .map((f) => ({
          box: {
            x: Number(f.box.x.toFixed(4)),
            y: Number(f.box.y.toFixed(4)),
            width: Number(f.box.width.toFixed(4)),
            height: Number(f.box.height.toFixed(4)),
          },
          descriptor: f.descriptor.map((n) => Number(n.toFixed(5))),
        }));
      existing.photos[url] = cleanFaces;
      savedCount += 1;
    }

    existing.version = 2;
    existing.engine = body.engine || existing.engine;
    existing.updatedAt = new Date().toISOString();
    memoryFaceIndex.set(slug, existing);

    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
      await fs.writeFile(filePath, JSON.stringify(existing), "utf8");
    } catch {
      // Read-only serverless host (e.g. Cloudflare Workers demo): kept in memory cache
    }

    return NextResponse.json({
      saved: savedCount,
      totalIndexedPhotos: Object.keys(existing.photos).length,
    });
  } catch {
    return NextResponse.json({ error: "Could not persist face index." }, { status: 500 });
  }
}

