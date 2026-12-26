import { z } from "zod";

export const createWeddingSchema = z.object({
  studioId: z.string().min(1).default("studio-lumiere"),
  brideName: z.string().min(1).max(60),
  groomName: z.string().min(1).max(60),
  slug: z.string().min(2).max(90).optional(),
  dateISO: z.string().min(4),
  location: z.string().min(2).max(120),
  venue: z.string().min(2).max(160),
  tagline: z.string().max(180).optional(),
  description: z.string().max(1200).optional(),
  heroImage: z.string().optional(),
  privacyMode: z.enum(["public", "unlisted", "private"]).default("public"),
  password: z.string().max(100).optional(),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#B89A67"),
  template: z.enum(["palace-editorial", "atelier-minimal", "royal-cinema"]).default("palace-editorial"),
});

export const updateWeddingSchema = z.object({
  brideName: z.string().min(1).max(60).optional(),
  groomName: z.string().min(1).max(60).optional(),
  tagline: z.string().max(180).optional(),
  description: z.string().max(1200).optional(),
  dateISO: z.string().optional(),
  displayDate: z.string().optional(),
  location: z.string().max(120).optional(),
  venue: z.string().max(160).optional(),
  heroImage: z.string().optional(),
  published: z.boolean().optional(),
  privacyMode: z.enum(["public", "unlisted", "private"]).optional(),
  password: z.string().max(100).optional(),
  settings: z
    .object({
      allowDownloads: z.boolean().optional(),
      allowCollectionDownload: z.boolean().optional(),
      allowGuestUploads: z.boolean().optional(),
      allowGuestbook: z.boolean().optional(),
      enableMusic: z.boolean().optional(),
      enable3DEffects: z.boolean().optional(),
      showCountdown: z.boolean().optional(),
      showStudioBranding: z.boolean().optional(),
      template: z.enum(["palace-editorial", "atelier-minimal", "royal-cinema"]).optional(),
      accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
      secondaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
      customDomain: z.string().max(160).optional(),
    })
    .optional(),
});

export const createEventSchema = z.object({
  name: z.string().min(1).max(80),
  slug: z.string().min(1).max(80).optional(),
  subtitle: z.string().max(140).default(""),
  date: z.string().min(4),
  displayDate: z.string().max(60).optional(),
  time: z.string().max(60).default("6:00 PM onwards"),
  venue: z.string().max(140).default(""),
  description: z.string().max(800).default(""),
  coverImage: z.string().min(1),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#B89A67"),
  layout: z.enum(["editorial", "masonry", "filmstrip", "asymmetric"]).default("editorial"),
  enabled: z.boolean().default(true),
  privacyMode: z.enum(["public", "unlisted", "private"]).default("public"),
  password: z.string().max(100).optional(),
  allowDownloads: z.boolean().default(true),
});

export const guestbookSchema = z.object({
  name: z.string().trim().min(2).max(80),
  relation: z.string().trim().min(2).max(60).default("Dear Guest"),
  message: z.string().trim().min(5).max(800),
});

export const ALLOWED_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export const MAX_IMAGE_SIZE_BYTES = 12 * 1024 * 1024; // 12MB

export const ALLOWED_VIDEO_MIME = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

export const MAX_VIDEO_SIZE_BYTES = 100 * 1024 * 1024; // 100MB

