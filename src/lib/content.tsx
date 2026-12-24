import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { CMS_URL, DEFAULT_CONFIG, NOW_PLAYING_SECONDS, feedUrl } from './config';
import { findCover, isJingle } from './cover';
import { DEMO_NOTICES, DEMO_NOWPLAYING, DEMO_PODCASTS, DEMO_SCHEDULE } from './demo';
import { load, save } from './storage';
import type { AppConfig, CatchupItem, Notice, NowPlaying, Podcast, Schedule, SocialPost } from './types';

const REFRESH_MS = 10 * 60 * 1000;

export const catchupKey = (date: string, from: string, title: string) => `${date}|${from}|${title}`;

async function getJson<T>(url: string, timeoutMs = 10000): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

/** Fetch a feed, keep the last good copy on the device, and fall back to it (or demo content) when offline. */
async function feed<T>(name: Parameters<typeof feedUrl>[0], demo: T): Promise<{ data: T; live: boolean }> {
  const url = feedUrl(name);
  if (!url) return { data: demo, live: false };
  try {
    const data = await getJson<T>(url);
    save(`feed:${name}`, data);
    return { data, live: true };
  } catch {
    return { data: await load<T>(`feed:${name}`, demo), live: false };
  }
}

/** Accepts the CMS shape, or a raw Icecast status-json.xsl. */
function normaliseNowPlaying(raw: any): NowPlaying {
  if (raw?.icestats) {
    const src = [].concat(raw.icestats.source ?? [])[0] as any;
    const [artist, ...rest] = String(src?.title ?? '').split(' - ');
    return { current: src?.title ? { artist: rest.length ? artist : '', title: rest.length ? rest.join(' - ') : artist } : null, recent: [], listeners: src?.listeners };
  }
  return { current: raw?.current ?? null, recent: Array.isArray(raw?.recent) ? raw.recent : [], listeners: raw?.listeners, override: raw?.override ?? null };
}

/** CMS config over the built-in defaults. Empty values keep the defaults (e.g. the stream URLs). */
function mergeConfig(data: Partial<AppConfig>): AppConfig {
  const merged = { ...DEFAULT_CONFIG };
  for (const [k, v] of Object.entries(data)) if (v !== '' && v != null) (merged as any)[k] = v;
  // Audio may be http (Shoutcast; the app allows plain http for media). A bare Shoutcast address gets its /stream path.
  if (!/^https?:\/\//i.test(merged.liveAudioUrl)) merged.liveAudioUrl = DEFAULT_CONFIG.liveAudioUrl;
  else if (/^https?:\/\/[^/]+\/?$/i.test(merged.liveAudioUrl)) merged.liveAudioUrl = merged.liveAudioUrl.replace(/\/?$/, '/stream');
  if (!/^https:\/\//i.test(merged.liveVideoUrl)) merged.liveVideoUrl = DEFAULT_CONFIG.liveVideoUrl;
  return merged;
}

const STALE_RECENT_MS = 3 * 3600 * 1000;

type Content = {
  config: AppConfig;
  schedule: Schedule;
  notices: Notice[];
  podcasts: Podcast[];
  nowPlaying: NowPlaying;
  /** Catch-up replays keyed by `date|from|title` (as the web prototype matches them to timetable slots). */
  catchup: Map<string, CatchupItem>;
  social: SocialPost[];
  demo: boolean;
  loading: boolean;
  configReady: boolean;
  refresh: () => Promise<void>;
};
const ContentContext = createContext<Content | null>(null);

export function ContentProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);
  // With a CMS, start empty (never sample text) and fill from the copy kept on the phone, then from the network.
  const [schedule, setSchedule] = useState<Schedule>(CMS_URL ? {} : DEMO_SCHEDULE);
  const [notices, setNotices] = useState<Notice[]>(CMS_URL ? [] : DEMO_NOTICES);
  const [podcasts, setPodcasts] = useState<Podcast[]>(CMS_URL ? [] : DEMO_PODCASTS);
  const [nowPlaying, setNowPlaying] = useState<NowPlaying>(CMS_URL ? { current: null, recent: [] } : DEMO_NOWPLAYING);
  const [social, setSocial] = useState<SocialPost[]>([]);
  const [catchup, setCatchup] = useState<Map<string, CatchupItem>>(new Map());
  const [demo, setDemo] = useState(!CMS_URL);
  const [loading, setLoading] = useState(true);
  /** True once a config is known (saved copy or network), so launch decisions can be made. */
  const [configCached, setConfigCached] = useState(false);
  const lastRefresh = useRef(0);
  const loaded = useRef(false);

  const refresh = useCallback(async () => {
    lastRefresh.current = Date.now();
    const [c, s, n, p, so] = await Promise.all([
      feed<Partial<AppConfig>>('config', {}),
      feed<Schedule>('schedule', CMS_URL ? {} : DEMO_SCHEDULE),
      feed<Notice[]>('notices', CMS_URL ? [] : DEMO_NOTICES),
      feed<Podcast[]>('podcasts', CMS_URL ? [] : DEMO_PODCASTS),
      feed<SocialPost[]>('social', []),
    ]);
    const merged = mergeConfig(c.data);
    loaded.current = true;
    setConfig(merged);
    setSchedule(s.data);
    setNotices(n.data);
    setPodcasts(p.data);
    setSocial(Array.isArray(so.data) ? so.data : []);
    setDemo(!c.live && !s.live);
    if (merged.catchupIndexUrl) {
      getJson<{ items?: CatchupItem[] }>(merged.catchupIndexUrl)
        .then((j) => setCatchup(new Map((j.items ?? []).map((x) => [catchupKey(x.date, x.from, x.title), x]))))
        .catch(() => {});
    }
    setLoading(false);
  }, []);

  const pollNowPlaying = useCallback(async () => {
    const url = feedUrl('nowplaying');
    if (!url) return;
    try {
      const np = normaliseNowPlaying(await getJson(url, 8000));
      if (np.current && !np.current.art) np.current = { ...np.current, art: await findCover(np.current.artist, np.current.title) };
      // Recently played: songs only (no jingles or station IDs), with covers.
      np.recent = await Promise.all(
        np.recent
          // Hide titles more than 3 hours old: when the studio stops sending song titles the list would freeze.
          .filter((s) => !s.at || Date.now() - Date.parse(s.at) < STALE_RECENT_MS || Number.isNaN(Date.parse(s.at)))
          .filter((s) => !isJingle(s.artist, s.title)).slice(0, 6)
          .map(async (s) => (s.art ? s : { ...s, art: await findCover(s.artist, s.title) })),
      );
      setNowPlaying(np);
    } catch {
      /* keep the last song */
    }
  }, []);

  useEffect(() => {
    // Loading the feeds on start is the external sync this effect exists for.
    // Show the last copy kept on the phone straight away, before the network answers.
    if (CMS_URL) {
      load<Schedule | null>('feed:schedule', null).then((s) => s && !loaded.current && setSchedule(s));
      load<Podcast[] | null>('feed:podcasts', null).then((p) => p && !loaded.current && setPodcasts(p));
      // Saved config too, so the launch video and streams are known before the network answers.
      load<Partial<AppConfig> | null>('feed:config', null).then((cfg) => {
        if (cfg && !loaded.current) {
          setConfig(mergeConfig(cfg));
          setConfigCached(true);
        }
      });
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
    pollNowPlaying();
    let timer = setInterval(pollNowPlaying, NOW_PLAYING_SECONDS * 1000);
    const sub = AppState.addEventListener('change', (state) => {
      clearInterval(timer);
      if (state === 'active') {
        if (Date.now() - lastRefresh.current > REFRESH_MS) refresh();
        pollNowPlaying();
        timer = setInterval(pollNowPlaying, NOW_PLAYING_SECONDS * 1000);
      }
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [refresh, pollNowPlaying]);

  const value = useMemo(
    () => ({ config, schedule, notices, podcasts, nowPlaying, catchup, social, demo, loading, configReady: configCached || !loading, refresh }),
    [config, schedule, notices, podcasts, nowPlaying, catchup, social, demo, loading, configCached, refresh],
  );
  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}

export function useContent() {
  const ctx = useContext(ContentContext);
  if (!ctx) throw new Error('useContent outside ContentProvider');
  return ctx;
}

export async function postJson(url: string, body: unknown) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(String(res.status));
}
