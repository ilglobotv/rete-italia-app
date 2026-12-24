// Shapes of the JSON feeds published by the Rete Italia CMS (/feed/*.json).
export type Lang = 'en' | 'it';
export type Bilingual = { en?: string; it?: string };

export interface AppConfig {
  liveAudioUrl: string;
  liveVideoUrl: string;
  /** Second audio source, tried when the main one fails. */
  liveAudioBackupUrl?: string;
  /** Rewind window of the HLS video in minutes (0 = none). */
  dvrMinutes?: number;
  timeZone: string;
  defaultLanguage: Lang;
  studio: { phone?: string; sms?: string; whatsapp?: string };
  ads: {
    networkCode: string;
    /** launch = full-screen ad when the app opens (Ad Manager "app open" unit). */
    units: { leaderboard?: string; mrec?: string; tower?: string; launch?: string };
    minRefreshSeconds?: number;
    /** Show the launch ad at most once every this many hours (default 4). */
    launchEveryHours?: number;
    /**
     * Video ad played full screen every time the app opens from scratch, before the app shows.
     * An Ad Manager video ad unit in networkCode, the same kind ilglobo.com plays in its video player (VAST).
     * Left out = 'video400' (ilglobo.com's video slot); '' = no launch video.
     */
    launchVideoUnit?: string;
    /** Full VAST tag URL instead of the unit above (e.g. from Ad Manager > Generate tags). */
    launchVideoTag?: string;
    /** Seconds before Skip appears. Capped at 15 (Google Play: full-screen ads must be closeable within 15 s). Default 15. */
    launchVideoSkipSeconds?: number;
  };
  banner: { title: Bilingual; sub?: Bilingual; color?: string; image?: string; link?: string } | null;
  reviews: { name: string; rating: number; text: string }[];
  social?: { facebook?: string; instagram?: string };
  catchupIndexUrl?: string;
  feedbackEndpoint?: string;
  devicesEndpoint?: string;
  publishedAt?: string;
}

/** [start "HH:MM", end "HH:MM", title, description, extra?] */
export type Slot = [string, string, string, string?, SlotExtra?];
export interface SlotExtra {
  id?: string;
  it?: { title?: string; desc?: string };
  presenters?: string[];
  color?: string;
  image?: string;
}
export type Schedule = Partial<Record<'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun', Slot[]>>;

export interface Notice {
  title: string;
  body: string;
  date?: string;
  link?: string;
  pinned?: boolean;
  it?: { title?: string; body?: string };
}

export interface Episode {
  id: string;
  title: string;
  titleIt?: string;
  description?: string;
  published?: string;
  duration?: number;
  audioUrl: string;
  mimeType?: string;
  type: 'audio' | 'video';
  image?: string;
  featured?: boolean;
}

export interface Podcast {
  id: string;
  title: string;
  titleIt?: string;
  author?: string;
  image?: string;
  color?: string;
  category?: string;
  spotify?: string;
  showId?: string;
  episodes: Episode[];
}

/** One replay from the catch-up job's index.json (last 7 days). */
export interface CatchupItem {
  date: string; // station date, YYYY-MM-DD
  from: string; // slot start, HH:MM
  title: string;
  titleIt?: string;
  video?: string;
  audio?: string;
  image?: string;
}

/** Latest Facebook / Instagram posts, fetched by the website backend from Meta (feed/social.json). */
export interface SocialPost {
  id: string;
  source: 'facebook' | 'instagram';
  text?: string;
  image?: string; // photo, or the video's thumbnail
  video?: boolean;
  link: string; // permalink on Facebook / Instagram
  date?: string; // ISO
}

export interface Song { artist: string; title: string; art?: string; at?: string }
export interface NowPlaying { current: Song | null; recent: Song[]; listeners?: number; override?: string | null }
