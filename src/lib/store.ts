import fs from "node:fs/promises";
import path from "node:path";
import type { PlatformDatabase, Studio, WeddingRecord } from "@/lib/types";
import { createSeedDatabase } from "@/lib/seed-data";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "forever-db.json");

// In-memory fallback for read-only serverless runtimes (e.g. Cloudflare Workers demo mode)
let memoryDb: PlatformDatabase | null = null;
let fsAvailable = true;

// Simple in-process write queue to avoid concurrent JSON corruption
let writeLock: Promise<void> = Promise.resolve();

function getMemoryDb(): PlatformDatabase {
  if (!memoryDb) memoryDb = createSeedDatabase();
  return memoryDb;
}

async function ensureDbFile(): Promise<boolean> {
  if (!fsAvailable) return false;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    try {
      await fs.access(DB_FILE);
    } catch {
      const seed = createSeedDatabase();
      await fs.writeFile(DB_FILE, JSON.stringify(seed, null, 2), "utf8");
    }
    return true;
  } catch {
    fsAvailable = false;
    return false;
  }
}

export async function readDatabase(): Promise<PlatformDatabase> {
  if (!(await ensureDbFile())) return getMemoryDb();
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as PlatformDatabase;
    if (!parsed.studios?.length || !parsed.weddings?.length) {
      const seed = createSeedDatabase();
      memoryDb = seed;
      await fs.writeFile(DB_FILE, JSON.stringify(seed, null, 2), "utf8").catch(() => {
        fsAvailable = false;
      });
      return seed;
    }
    memoryDb = parsed;
    return parsed;
  } catch {
    return getMemoryDb();
  }
}

export async function mutateDatabase<T>(
  mutator: (db: PlatformDatabase) => T | Promise<T>
): Promise<T> {
  let result!: T;
  const run = async () => {
    const db = await readDatabase();
    result = await mutator(db);
    memoryDb = db;
    if (!fsAvailable) return;
    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
      await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), "utf8");
    } catch {
      fsAvailable = false;
    }
  };
  writeLock = writeLock.then(run, run);
  await writeLock;
  return result;
}

export async function getAllStudios(): Promise<Studio[]> {
  const db = await readDatabase();
  return db.studios;
}

export async function getAllWeddings(includeUnpublished = false): Promise<WeddingRecord[]> {
  const db = await readDatabase();
  return includeUnpublished ? db.weddings : db.weddings.filter((w) => w.published);
}

export async function getWeddingBySlug(slug: string): Promise<WeddingRecord | null> {
  const db = await readDatabase();
  return db.weddings.find((w) => w.slug === slug) ?? null;
}

export function sanitizeWeddingForPublic(wedding: WeddingRecord): WeddingRecord {
  // Never leak wedding/event passwords or unapproved guest uploads to public clients
  return {
    ...wedding,
    password: wedding.password ? "__PROTECTED__" : undefined,
    events: wedding.events.map((e) => ({
      ...e,
      password: e.password ? "__PROTECTED__" : undefined,
    })),
    guestbook: wedding.guestbook.filter((g) => g.approved),
    guestUploads: wedding.guestUploads.filter((u) => u.status === "approved"),
  };
}

