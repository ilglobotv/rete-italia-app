/**
 * A small VAST client for one linear video ad from Google Ad Manager: fetch the tag, follow wrappers,
 * pick a video file, and report impressions, progress, skips and clicks back to Ad Manager.
 * (The same tags ilglobo.com plays in its web video player.)
 */

export type VastAd = {
  mediaUrl: string;
  clickThrough?: string;
  /** Seconds before the ad may be skipped, if the ad says so. */
  skipOffset?: number;
  duration?: number;
  /** Beacons keyed by event: impression, start, firstQuartile, midpoint, thirdQuartile, complete, skip, click, error. */
  beacons: Record<string, string[]>;
};

const MAX_WRAPPERS = 5;

/** The tag for an Ad Manager video unit, as ilglobo.com requests it, with the app's own details. */
export function gamVideoTag(networkCode: string, unit: string, pageUrl: string) {
  const q = new URLSearchParams({
    iu: unit.startsWith('/') ? unit : `/${networkCode}/${unit}`,
    sz: '400x300|640x480',
    description_url: pageUrl,
    url: pageUrl,
    env: 'instream',
    gdfp_req: '1',
    output: 'vast',
    unviewed_position_start: '1',
    impl: 's',
    tfcd: '0',
    npa: '0',
  });
  return `https://pubads.g.doubleclick.net/gampad/ads?${q.toString()}&correlator=${Date.now()}`;
}

const text = (s: string) => s.replace(/^\s*<!\[CDATA\[/, '').replace(/\]\]>\s*$/, '').trim();
const tags = (xml: string, name: string) =>
  [...xml.matchAll(new RegExp(`<${name}\\b([^>]*)>([\\s\\S]*?)</${name}>`, 'gi'))].map((m) => ({ attrs: m[1], body: text(m[2]) }));
const attr = (attrs: string, name: string) => attrs.match(new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`, 'i'))?.[1];

function seconds(v?: string, duration?: number) {
  if (!v) return undefined;
  const pct = v.match(/^(\d+(?:\.\d+)?)%$/);
  if (pct) return duration ? (duration * Number(pct[1])) / 100 : undefined;
  const t = v.match(/^(\d+):(\d+):(\d+(?:\.\d+)?)$/);
  return t ? Number(t[1]) * 3600 + Number(t[2]) * 60 + Number(t[3]) : undefined;
}

function addBeacons(into: Record<string, string[]>, xml: string) {
  const add = (k: string, u: string) => u && (into[k] ??= []).push(u);
  for (const t of tags(xml, 'Impression')) add('impression', t.body);
  for (const t of tags(xml, 'Error')) add('error', t.body);
  for (const t of tags(xml, 'ClickTracking')) add('click', t.body);
  for (const t of tags(xml, 'Tracking')) {
    const ev = attr(t.attrs, 'event');
    if (ev) add(ev, t.body);
  }
}

/** Fetches the tag and resolves the first playable linear ad, or null when Ad Manager has nothing to show. */
export async function loadVast(tagUrl: string, signal?: AbortSignal): Promise<VastAd | null> {
  const beacons: Record<string, string[]> = {};
  let url = tagUrl;
  for (let depth = 0; depth <= MAX_WRAPPERS; depth++) {
    const res = await fetch(url, { signal });
    if (!res.ok) return null;
    const xml = await res.text();
    const ad = tags(xml, 'Ad')[0]?.body;
    if (!ad) return null;
    addBeacons(beacons, ad);
    const next = tags(ad, 'VASTAdTagURI')[0]?.body;
    if (next) {
      url = next;
      continue;
    }
    const linear = tags(ad, 'Linear')[0];
    if (!linear) return null;
    const duration = seconds(tags(linear.body, 'Duration')[0]?.body);
    const files = tags(linear.body, 'MediaFile')
      .map((f) => ({
        url: f.body,
        type: (attr(f.attrs, 'type') ?? '').toLowerCase(),
        width: Number(attr(f.attrs, 'width') ?? 0),
        api: attr(f.attrs, 'apiFramework'),
      }))
      .filter((f) => /^https:\/\//i.test(f.url) && !f.api && /mp4|mpegurl/.test(f.type));
    // A phone-sized mp4 first (around 720p), then HLS.
    files.sort((a, b) => {
      const score = (f: typeof a) => (f.type.includes('mp4') ? 0 : 10000) + Math.abs((f.width || 1280) - 1280);
      return score(a) - score(b);
    });
    if (!files[0]) {
      ping(beacons.error);
      return null;
    }
    return {
      mediaUrl: files[0].url,
      clickThrough: tags(linear.body, 'ClickThrough')[0]?.body || undefined,
      skipOffset: seconds(attr(linear.attrs, 'skipoffset'), duration),
      duration,
      beacons,
    };
  }
  return null;
}

/** Fires tracking beacons (fire and forget). */
export function ping(urls?: string[]) {
  for (const u of urls ?? []) {
    const url = u.replace(/\[CACHEBUSTING\]/g, String(Math.floor(Math.random() * 1e8))).replace(/\[ERRORCODE\]/g, '900');
    fetch(url).catch(() => {});
  }
}
