/**
 * Album cover for a song, when the song feed doesn't send one: looked up in Apple's public iTunes Search API
 * (no key needed) and cached for the session. Jingles, station IDs and unknown titles simply get no cover.
 */
const cache = new Map<string, string>();
const SKIP = /^(rete ?italia|sconosciuto|unknown|buon_natale)$/i;
const STATION = /^\s*rete ?italia\b/i;

/** Station IDs, jingles and untitled entries in the song feed. */
export const isJingle = (artist: string, title = '') =>
  !artist.trim() || SKIP.test(artist.trim()) || (!!title && STATION.test(title));

/** "Artist – Title" for display, or '' for jingles, station IDs and half-empty entries. */
export function songLine(np: { current: { artist: string; title: string } | null; override?: string | null }) {
  if (np.override) return np.override;
  const c = np.current;
  if (!c || !c.title?.trim() || isJingle(c.artist ?? '', c.title)) return '';
  return `${c.artist.trim()} – ${c.title.trim()}`;
}

export async function findCover(artist: string, title: string): Promise<string> {
  if (!artist || !title || SKIP.test(artist.trim())) return '';
  const key = `${artist}|${title}`.toLowerCase();
  if (cache.has(key)) return cache.get(key)!;
  let art = '';
  try {
    const q = encodeURIComponent(`${artist} ${title}`.replace(/_/g, ' '));
    const res = await fetch(`https://itunes.apple.com/search?term=${q}&media=music&entity=song&limit=1&country=IT`);
    const json = await res.json();
    const url: string | undefined = json?.results?.[0]?.artworkUrl100;
    if (url) art = url.replace(/100x100bb/, '600x600bb');
  } catch {
    /* no cover */
  }
  cache.set(key, art);
  return art;
}
