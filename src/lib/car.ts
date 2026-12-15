/**
 * Android Auto and Apple CarPlay screens. Both are audio-only by platform rule (no video while driving).
 * Layout: Live radio first, then Catch up (last 7 days), then one entry per podcast show.
 */
import { AndroidAutoMediaLibraryHelper, CarPlayHelper, type CarPlayListItem, type MediaItem } from 'react-native-nitro-player';
import { artworkUri, getCatchupWeekId, getLivePlaylistId, getPodcastPlaylistId, LIVE_TRACK_ID } from './player';
import type { Lang, Podcast } from './types';

const label = {
  en: { live: 'Live radio', liveSub: 'Listen to Rete Italia now', podcasts: 'Podcasts', episodes: 'episodes', catchup: 'Catch up', catchupSub: 'Shows from the last 7 days' },
  it: { live: 'Radio in diretta', liveSub: 'Ascolta Rete Italia ora', podcasts: 'Podcast', episodes: 'episodi', catchup: 'Riascolta', catchupSub: 'I programmi degli ultimi 7 giorni' },
};

export function updateCarScreens(podcasts: Podcast[], lang: Lang, onAirTitle?: string) {
  const L = label[lang];
  const livePlaylistId = getLivePlaylistId();
  if (!livePlaylistId) return;
  const shows = podcasts
    .map((p) => ({ p, playlistId: getPodcastPlaylistId(p.id) }))
    .filter((x): x is { p: Podcast; playlistId: string } => !!x.playlistId);
  const catchupId = getCatchupWeekId();
  const showTitle = (p: Podcast) => (lang === 'it' && p.titleIt) || p.title;

  if (AndroidAutoMediaLibraryHelper.isAvailable()) {
    const live: MediaItem = {
      id: `${livePlaylistId}:${LIVE_TRACK_ID}`, title: L.live, subtitle: onAirTitle || L.liveSub,
      iconUrl: artworkUri, isPlayable: true, mediaType: 'audio',
    };
    AndroidAutoMediaLibraryHelper.set({
      layoutType: 'list',
      appName: 'Rete Italia',
      appIconUrl: artworkUri,
      rootItems: [
        live,
        ...(catchupId
          ? [{ id: 'catchup', title: L.catchup, subtitle: L.catchupSub, iconUrl: artworkUri, mediaType: 'playlist' as const, playlistId: catchupId, isPlayable: false }]
          : []),
        {
          id: 'podcasts', title: L.podcasts, mediaType: 'folder', isPlayable: false, layoutType: 'grid',
          children: shows.map(({ p, playlistId }) => ({
            id: `show-${p.id}`, title: showTitle(p), subtitle: `${p.episodes.length} ${L.episodes}`,
            iconUrl: p.image || artworkUri, mediaType: 'playlist', playlistId, isPlayable: false,
          })),
        },
      ],
    });
  }

  if (CarPlayHelper.isAvailable()) {
    const liveItem: CarPlayListItem = {
      id: 'live', title: L.live, subtitle: onAirTitle || L.liveSub, image: artworkUri,
      playlistId: livePlaylistId, trackId: LIVE_TRACK_ID,
    };
    CarPlayHelper.set({
      templates: [
        { type: 'list', id: 'live', title: L.live, tab: { title: L.live, image: 'dot.radiowaves.left.and.right' }, sections: [{ items: [liveItem] }] },
        ...(catchupId
          ? [{ type: 'list' as const, id: 'catchup', title: L.catchup, tab: { title: L.catchup, image: 'clock.arrow.circlepath' }, source: 'playlist' as const, playlistId: catchupId }]
          : []),
        {
          type: 'list', id: 'podcasts', title: L.podcasts, tab: { title: L.podcasts, image: 'mic' },
          sections: [{
            items: shows.map(({ p, playlistId }) => ({
              id: `show-${p.id}`, title: showTitle(p), subtitle: `${p.episodes.length} ${L.episodes}`,
              image: p.image || artworkUri, accessory: 'disclosure' as const,
              template: { type: 'list' as const, id: `pl-${p.id}`, title: showTitle(p), source: 'playlist' as const, playlistId },
            })),
          }],
        },
      ],
      nowPlaying: { upNext: false },
    });
  }
}
