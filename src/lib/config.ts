import type { AppConfig } from './types';

/**
 * Base address of the app backend, which is the Rete Italia website's API:
 * https://reteitalia.com.au/api/app (backend/routes/app_feed.py in ilglobotv/reteitalia20260109).
 * Set EXPO_PUBLIC_CMS_URL in .env (see .env.example).
 * Empty = demo mode: the app runs on the built-in sample content and the real streams below.
 */
export const CMS_URL = (process.env.EXPO_PUBLIC_CMS_URL ?? '').replace(/\/+$/, '');

export const feedUrl = (name: 'config' | 'schedule' | 'notices' | 'podcasts' | 'nowplaying' | 'social') =>
  CMS_URL ? `${CMS_URL}/feed/${name}.json` : '';

/** Used until the CMS answers, and whenever it can't be reached. */
export const DEFAULT_CONFIG: AppConfig = {
  // Shoutcast: the most reliable source (Julius, 21 Dec 2026). Plain http, allowed for media only (see app.config.ts).
  liveAudioUrl: 'http://46.4.40.246:8062/stream',
  // Used automatically when the Shoutcast stream fails: HTTPS AAC rendition of the CloudFront broadcast.
  liveAudioBackupUrl: 'https://d3k8wzt41aflvx.cloudfront.net/RETEITALIATV/Live_aac128.m3u8',
  liveVideoUrl: 'https://d3k8wzt41aflvx.cloudfront.net/RETEITALIATV/Live.m3u8',
  timeZone: 'Australia/Melbourne',
  defaultLanguage: 'en',
  studio: {},
  ads: { networkCode: '', units: { leaderboard: 'reteitalia/leaderboard', mrec: 'reteitalia/mrec', tower: 'reteitalia/tower' }, minRefreshSeconds: 30 },
  banner: null,
  // The station's pages (from reteitalia.com.au). The website's App admin can change them.
  social: { facebook: 'https://www.facebook.com/reteitalia', instagram: 'https://www.instagram.com/reteitaliaaustralia' },
  reviews: [],
  // Replays of finished shows (7 days), written by the catch-up job next to the recordings.
  catchupIndexUrl: 'https://d3k8wzt41aflvx.cloudfront.net/RETEITALIATV/catchup/index.json',
  feedbackEndpoint: CMS_URL ? `${CMS_URL}/feedback` : '',
  devicesEndpoint: CMS_URL ? `${CMS_URL}/devices` : '',
};

export const NOW_PLAYING_SECONDS = 20;
export const BRAND = { green: '#00a651', greenDark: '#00853f', red: '#ed1c24', grey: '#d1d3d4' };
