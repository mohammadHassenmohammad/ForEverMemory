export type PrivacyMode = "public" | "unlisted" | "private";
export type StudioRole = "owner" | "editor" | "viewer";
export type GalleryLayout = "editorial" | "masonry" | "filmstrip" | "asymmetric" | "index";
export type ModerationStatus = "pending" | "approved" | "rejected";

export interface Studio {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  logoText: string;
  city: string;
  email: string;
  website: string;
  instagram?: string;
  accentColor: string;
  plan: "atelier" | "signature" | "enterprise";
  showBranding: boolean;
  createdAt: string;
}

export interface WeddingSettings {
  allowDownloads: boolean;
  allowCollectionDownload: boolean;
  allowGuestUploads: boolean;
  allowGuestbook: boolean;
  enableMusic: boolean;
  enable3DEffects: boolean;
  showCountdown: boolean;
  showStudioBranding: boolean;
  template: "palace-editorial" | "atelier-minimal" | "royal-cinema";
  accentColor: string;
  secondaryColor: string;
  customDomain?: string;
}

export interface WeddingStoryChapter {
  id: string;
  eyebrow: string;
  title: string;
  date: string;
  location: string;
  body: string;
  imageUrl: string;
  imageAlt: string;
}

export interface WeddingTimelineItem {
  id: string;
  time: string;
  dateLabel: string;
  title: string;
  venue: string;
  attire: string;
  description: string;
  eventSlug?: string;
}

export interface WeddingEvent {
  id: string;
  weddingId: string;
  slug: string;
  name: string;
  subtitle: string;
  date: string;
  displayDate: string;
  time: string;
  venue: string;
  description: string;
  coverImage: string;
  accentColor: string;
  layout: GalleryLayout;
  enabled: boolean;
  order: number;
  privacyMode: PrivacyMode;
  password?: string;
  allowDownloads: boolean;
  photoCountLabel?: number;
  videoCountLabel?: number;
}

export interface PhotoItem {
  id: string;
  weddingId: string;
  eventId: string;
  eventSlug: string;
  url: string;
  thumbnailUrl?: string;
  title: string;
  caption?: string;
  photographer?: string;
  camera?: string;
  takenAt?: string;
  width: number;
  height: number;
  aspect: "landscape" | "portrait" | "square" | "wide";
  featured?: boolean;
  order: number;
  tags?: string[];
  /** People appearing in frame for Find Your Photos matching & quick filters */
  people?: string[];
  blurDataUrl?: string;
}

export interface VideoChapter {
  label: string;
  timeSec: number;
}

export interface VideoItem {
  id: string;
  weddingId: string;
  eventId?: string;
  eventSlug?: string;
  title: string;
  subtitle: string;
  description: string;
  durationSec: number;
  durationLabel: string;
  posterUrl: string;
  /** Optional real video file URL (MP4/WebM/HLS). When absent, the Cinema Reel Engine plays curated frames. */
  videoUrl?: string;
  /** Optional reel frames for the cinematic Ken Burns film preview engine */
  reelFrames: string[];
  chapters: VideoChapter[];
  quality: string;
  featured?: boolean;
  order: number;
}

export interface GuestbookEntry {
  id: string;
  weddingId: string;
  name: string;
  relation: string;
  message: string;
  createdAt: string;
  approved: boolean;
}

export interface GuestUploadItem {
  id: string;
  weddingId: string;
  eventSlug: string;
  guestName: string;
  caption: string;
  imageUrl: string;
  status: ModerationStatus;
  createdAt: string;
}

export interface RsvpEntry {
  id: string;
  name: string;
  email?: string;
  attending: "yes" | "no";
  guestsCount: number;
  dietary: string;
  events: string[];
  note?: string;
  createdAt: string;
}

export interface SongRequestItem {
  id: string;
  title: string;
  artist: string;
  requestedBy: string;
  votes: number;
}

export interface ConciergeItem {
  label: string;
  title: string;
  detail: string;
  imageUrl?: string;
  mapUrl?: string;
}

export interface AnalyticsSnapshot {
  totalVisits: number;
  uniqueGuests: number;
  galleryViews: number;
  downloads: number;
  shares: number;
  favorites: number;
  filmPlays: number;
  recentEvents: Array<{
    type: "visit" | "gallery_view" | "download" | "share" | "film_play" | "favorite";
    label: string;
    timestamp: string;
  }>;
}

export interface WeddingRecord {
  id: string;
  studioId: string;
  slug: string;
  brideName: string;
  groomName: string;
  coupleDisplay: string;
  monogram: string;
  tagline: string;
  description: string;
  invitationVerse: string;
  invitationMessage: string;
  hostsLine: string;
  dateISO: string;
  displayDate: string;
  location: string;
  venue: string;
  heroImage: string;
  heroPortraitImage: string;
  published: boolean;
  privacyMode: PrivacyMode;
  password?: string;
  settings: WeddingSettings;
  events: WeddingEvent[];
  photos: PhotoItem[];
  videos: VideoItem[];
  story: WeddingStoryChapter[];
  timeline: WeddingTimelineItem[];
  guestbook: GuestbookEntry[];
  guestUploads: GuestUploadItem[];
  rsvps?: RsvpEntry[];
  songRequests?: SongRequestItem[];
  concierge?: ConciergeItem[];
  analytics: AnalyticsSnapshot;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformDatabase {
  studios: Studio[];
  weddings: WeddingRecord[];
}

