/**
 * Album cover for a song, when the song feed doesn't send one: looked up in Apple's public iTunes Search API
 * (no key needed) and cached for the session. Jingles, station IDs and unknown titles simply get no cover.
 */
const cache = new Map<string, string>();
const SKIP = /^(rete ?italia|sconosciuto|unknown|buon_natale)$/i;

/** Station IDs, jingles and untitled entries in the song feed. */
export const isJingle = (artist: string) => !artist.trim() || SKIP.test(artist.trim());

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
