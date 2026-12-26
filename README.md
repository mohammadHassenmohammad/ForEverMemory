# FOREVER — Premium Digital Wedding Memories Platform

An award-winning, multi-tenant digital wedding memories platform built for luxury wedding photography studios and their couples.

## Highlights

- **Flagship Wedding Experience (`/arjun-weds-priya`)** — Cinematic opening curtain with Three.js floating petals, optional Web Audio harmonic ambience toggle (never autoplays), smooth Lenis scrolling, responsive sticky & mobile drawer navigation, editorial story & GSAP parallax timeline.
- **Event Explorer & Advanced Gallery** — Default events (`Pre-Wedding`, `Haldi`, `Mehendi`, `Sangeet`, `Wedding Ceremony`, `Reception`, `After Party`) plus unlimited custom studio events. Supports URL query sync (`?event=sangeet`), editorial / masonry / horizontal filmstrip views, pagination/load-more virtualization, full-screen Lightbox (keyboard arrows, touch swipe, zoom, slideshow, favorites, download, share), and passphrase-protected private event galleries (After Party demo passphrase: `FOREVER`).
- **4K Cinema Films Suite** — Custom player supporting real uploaded MP4/WebM/HLS streams plus an interactive Cinema Reel Engine for seamless demo film playback with scrubbing, chapter jumps, mute, and fullscreen.
- **Sharing, QR & Keepsakes** — Native Web Share API + WhatsApp share link + clipboard fallback, print-ready downloadable QR code PNG, downloadable event/wedding ZIP archives (`/api/weddings/[slug]/download-zip`), digital wedding invitation card with print layout, live countdown, guestbook wishes, and guest photo upload with studio moderation queue.
- **Multi-Tenant Studio Dashboard (`/studio`)** — Create client wedding websites, edit couple details, toggle publish/privacy/accent colors, add custom events, drag-and-drop multi-image uploads with validation & progress, reorder/delete photographs, add wedding films, moderate guest uploads, and monitor engagement analytics.
  - **Demo Studio Credentials**: `studio@lumiereatelier.in` / `forever2027` (or one-click **Enter Demo Studio**).

## Quick Start

```bash
npm install
npm run dev
```

Visit:
- `http://localhost:3000` — FOREVER Platform Showcase
- `http://localhost:3000/arjun-weds-priya` — Flagship Wedding Experience
- `http://localhost:3000/studio` — Photography Studio Admin Dashboard

## Production Setup (Supabase + R2/Cloudinary + Mux)

1. Copy `.env.example` to `.env.local` and supply your Supabase, R2/Cloudinary, and Mux credentials.
2. Run the multi-tenant PostgreSQL schema & Row-Level Security migration:
   `supabase/migrations/0001_initial_schema.sql`
3. Deploy to Vercel with environment variables configured.

Without external credentials, **FOREVER runs out of the box in persistent local Demo Mode** (data persisted to `data/forever-db.json` and uploads stored in `public/uploads/`).

