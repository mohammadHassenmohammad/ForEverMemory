-- ════════════════════════════════════════════════════════════════
-- FOREVER — Multi-Tenant Wedding Memories Platform Schema
-- PostgreSQL / Supabase Migration 0001
-- ════════════════════════════════════════════════════════════════

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enums
CREATE TYPE privacy_mode AS ENUM ('public', 'unlisted', 'private');
CREATE TYPE studio_role AS ENUM ('owner', 'editor', 'viewer');
CREATE TYPE gallery_layout AS ENUM ('editorial', 'masonry', 'filmstrip', 'asymmetric');
CREATE TYPE moderation_status AS ENUM ('pending', 'approved', 'rejected');

-- 1. Studios (tenants)
CREATE TABLE studios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  tagline TEXT DEFAULT '',
  logo_text TEXT NOT NULL,
  city TEXT DEFAULT '',
  email TEXT NOT NULL,
  website TEXT DEFAULT '',
  instagram TEXT,
  accent_color TEXT DEFAULT '#C5A46D',
  plan TEXT NOT NULL DEFAULT 'atelier' CHECK (plan IN ('atelier', 'signature', 'enterprise')),
  show_branding BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Studio Members (links auth.users to studios with RBAC)
CREATE TABLE studio_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  studio_id UUID NOT NULL REFERENCES studios(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role studio_role NOT NULL DEFAULT 'editor',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(studio_id, user_id)
);

-- 3. Weddings
CREATE TABLE weddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  studio_id UUID NOT NULL REFERENCES studios(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  bride_name TEXT NOT NULL,
  groom_name TEXT NOT NULL,
  couple_display TEXT NOT NULL,
  monogram TEXT NOT NULL,
  tagline TEXT DEFAULT '',
  description TEXT DEFAULT '',
  invitation_verse TEXT DEFAULT '',
  invitation_message TEXT DEFAULT '',
  hosts_line TEXT DEFAULT '',
  date_iso TIMESTAMPTZ NOT NULL,
  display_date TEXT NOT NULL,
  location TEXT NOT NULL,
  venue TEXT NOT NULL,
  hero_image TEXT NOT NULL,
  hero_portrait_image TEXT,
  published BOOLEAN NOT NULL DEFAULT FALSE,
  privacy_mode privacy_mode NOT NULL DEFAULT 'public',
  password_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Wedding Settings (1:1)
CREATE TABLE wedding_settings (
  wedding_id UUID PRIMARY KEY REFERENCES weddings(id) ON DELETE CASCADE,
  allow_downloads BOOLEAN NOT NULL DEFAULT TRUE,
  allow_collection_download BOOLEAN NOT NULL DEFAULT TRUE,
  allow_guest_uploads BOOLEAN NOT NULL DEFAULT TRUE,
  allow_guestbook BOOLEAN NOT NULL DEFAULT TRUE,
  enable_music BOOLEAN NOT NULL DEFAULT TRUE,
  enable_3d_effects BOOLEAN NOT NULL DEFAULT TRUE,
  show_countdown BOOLEAN NOT NULL DEFAULT TRUE,
  show_studio_branding BOOLEAN NOT NULL DEFAULT TRUE,
  template TEXT NOT NULL DEFAULT 'palace-editorial',
  accent_color TEXT NOT NULL DEFAULT '#C5A46D',
  secondary_color TEXT NOT NULL DEFAULT '#C89D99',
  custom_domain TEXT UNIQUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Wedding Events
CREATE TABLE wedding_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  subtitle TEXT DEFAULT '',
  event_date TIMESTAMPTZ NOT NULL,
  display_date TEXT NOT NULL,
  event_time TEXT DEFAULT '',
  venue TEXT DEFAULT '',
  description TEXT DEFAULT '',
  cover_image TEXT NOT NULL,
  accent_color TEXT DEFAULT '#C5A46D',
  layout gallery_layout NOT NULL DEFAULT 'editorial',
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  privacy_mode privacy_mode NOT NULL DEFAULT 'public',
  password_hash TEXT,
  allow_downloads BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(wedding_id, slug)
);

-- 6. Photos
CREATE TABLE photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES wedding_events(id) ON DELETE CASCADE,
  storage_key TEXT,
  url TEXT NOT NULL,
  thumbnail_url TEXT,
  title TEXT NOT NULL,
  caption TEXT,
  photographer TEXT,
  camera_meta TEXT,
  taken_at TIMESTAMPTZ,
  width INTEGER NOT NULL DEFAULT 1600,
  height INTEGER NOT NULL DEFAULT 1067,
  aspect TEXT NOT NULL DEFAULT 'landscape',
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  tags TEXT[] DEFAULT '{}',
  blur_data_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Videos
CREATE TABLE videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
  event_id UUID REFERENCES wedding_events(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  subtitle TEXT DEFAULT '',
  description TEXT DEFAULT '',
  duration_sec INTEGER NOT NULL DEFAULT 0,
  poster_url TEXT NOT NULL,
  video_url TEXT,
  mux_playback_id TEXT,
  chapters JSONB NOT NULL DEFAULT '[]'::jsonb,
  quality TEXT DEFAULT '4K Dolby',
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Wedding Stories
CREATE TABLE wedding_stories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
  eyebrow TEXT DEFAULT '',
  title TEXT NOT NULL,
  date_label TEXT DEFAULT '',
  location TEXT DEFAULT '',
  body TEXT NOT NULL,
  image_url TEXT NOT NULL,
  image_alt TEXT DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- 9. Wedding Timeline
CREATE TABLE wedding_timeline (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
  time_label TEXT NOT NULL,
  date_label TEXT NOT NULL,
  title TEXT NOT NULL,
  venue TEXT DEFAULT '',
  attire TEXT DEFAULT '',
  description TEXT DEFAULT '',
  event_slug TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- 10. Guestbook
CREATE TABLE guestbook_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  relation TEXT DEFAULT 'Guest',
  message TEXT NOT NULL,
  approved BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Guest Photo Uploads (moderation queue)
CREATE TABLE guest_uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
  event_slug TEXT NOT NULL,
  guest_name TEXT NOT NULL,
  caption TEXT DEFAULT '',
  storage_key TEXT,
  image_url TEXT NOT NULL,
  status moderation_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Access Permissions & Custom Domains
CREATE TABLE access_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
  event_id UUID REFERENCES wedding_events(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE custom_domains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
  domain TEXT NOT NULL UNIQUE,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  dns_challenge TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Analytics Events
CREATE TABLE analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('visit', 'gallery_view', 'download', 'share', 'film_play', 'favorite')),
  label TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for high performance on large albums (10,000+ photos)
CREATE INDEX idx_weddings_studio ON weddings(studio_id);
CREATE INDEX idx_weddings_slug ON weddings(slug);
CREATE INDEX idx_events_wedding_order ON wedding_events(wedding_id, sort_order);
CREATE INDEX idx_photos_wedding_event_order ON photos(wedding_id, event_id, sort_order);
CREATE INDEX idx_videos_wedding_order ON videos(wedding_id, sort_order);
CREATE INDEX idx_guest_uploads_wedding_status ON guest_uploads(wedding_id, status);
CREATE INDEX idx_analytics_wedding_type ON analytics_events(wedding_id, event_type, created_at DESC);

-- Helper function: is current user a member of a studio?
CREATE OR REPLACE FUNCTION is_studio_member(target_studio_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM studio_members
    WHERE studio_id = target_studio_id
      AND user_id = auth.uid()
  );
$$;

-- Enable Row Level Security across every tenant table
ALTER TABLE studios ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE weddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE wedding_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE wedding_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE wedding_stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE wedding_timeline ENABLE ROW LEVEL SECURITY;
ALTER TABLE guestbook_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE guest_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE access_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;

-- Public read policies (strictly scoped to published public/unlisted content)
CREATE POLICY "Public studios readable" ON studios FOR SELECT USING (TRUE);
CREATE POLICY "Studio members manage studio" ON studios FOR ALL USING (is_studio_member(id));

CREATE POLICY "Members read membership" ON studio_members FOR SELECT USING (user_id = auth.uid() OR is_studio_member(studio_id));

CREATE POLICY "Published public weddings readable" ON weddings
  FOR SELECT USING (published = TRUE AND privacy_mode IN ('public', 'unlisted'));
CREATE POLICY "Studio manages own weddings" ON weddings
  FOR ALL USING (is_studio_member(studio_id));

CREATE POLICY "Public events readable" ON wedding_events
  FOR SELECT USING (
    enabled = TRUE
    AND privacy_mode IN ('public', 'unlisted')
    AND EXISTS (SELECT 1 FROM weddings w WHERE w.id = wedding_id AND w.published = TRUE AND w.privacy_mode IN ('public', 'unlisted'))
  );
CREATE POLICY "Studio manages wedding events" ON wedding_events
  FOR ALL USING (
    EXISTS (SELECT 1 FROM weddings w WHERE w.id = wedding_id AND is_studio_member(w.studio_id))
  );

CREATE POLICY "Public photos readable" ON photos
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM wedding_events e
      JOIN weddings w ON w.id = e.wedding_id
      WHERE e.id = event_id AND e.enabled = TRUE AND e.privacy_mode IN ('public', 'unlisted')
        AND w.published = TRUE AND w.privacy_mode IN ('public', 'unlisted')
    )
  );
CREATE POLICY "Studio manages photos" ON photos
  FOR ALL USING (
    EXISTS (SELECT 1 FROM weddings w WHERE w.id = wedding_id AND is_studio_member(w.studio_id))
  );

CREATE POLICY "Public videos readable" ON videos
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM weddings w WHERE w.id = wedding_id AND w.published = TRUE AND w.privacy_mode IN ('public', 'unlisted'))
  );
CREATE POLICY "Studio manages videos" ON videos
  FOR ALL USING (
    EXISTS (SELECT 1 FROM weddings w WHERE w.id = wedding_id AND is_studio_member(w.studio_id))
  );

CREATE POLICY "Public guestbook readable" ON guestbook_entries FOR SELECT USING (approved = TRUE);
CREATE POLICY "Anyone can sign public guestbook" ON guestbook_entries FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "Studio moderates guestbook" ON guestbook_entries
  FOR ALL USING (EXISTS (SELECT 1 FROM weddings w WHERE w.id = wedding_id AND is_studio_member(w.studio_id)));

CREATE POLICY "Approved guest uploads readable" ON guest_uploads FOR SELECT USING (status = 'approved');
CREATE POLICY "Guests can submit uploads" ON guest_uploads FOR INSERT WITH CHECK (status = 'pending');
CREATE POLICY "Studio moderates guest uploads" ON guest_uploads
  FOR ALL USING (EXISTS (SELECT 1 FROM weddings w WHERE w.id = wedding_id AND is_studio_member(w.studio_id)));

CREATE POLICY "Studio manages settings" ON wedding_settings
  FOR ALL USING (EXISTS (SELECT 1 FROM weddings w WHERE w.id = wedding_id AND is_studio_member(w.studio_id)));
CREATE POLICY "Studio manages domains" ON custom_domains
  FOR ALL USING (EXISTS (SELECT 1 FROM weddings w WHERE w.id = wedding_id AND is_studio_member(w.studio_id)));
CREATE POLICY "Analytics insertable" ON analytics_events FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "Studio reads analytics" ON analytics_events
  FOR SELECT USING (EXISTS (SELECT 1 FROM weddings w WHERE w.id = wedding_id AND is_studio_member(w.studio_id)));

