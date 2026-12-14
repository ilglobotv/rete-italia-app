// Sample content shown until the CMS is connected (same samples as the web prototype).
import type { Notice, NowPlaying, Podcast, Schedule, Slot } from './types';

const WEEKDAY: Slot[] = [
  ['00:00', '06:00', 'Overnight Music', 'Non-stop Italian hits'],
  ['06:00', '09:00', 'Sample Morning Show', 'News, weather and music', { id: 'mattino' }],
  ['09:00', '12:00', 'Sample Talk Show', 'Interviews and listener calls'],
  ['12:00', '13:00', 'Sample News Bulletin', 'Local and Italian news', { id: 'news' }],
  ['13:00', '16:00', 'Afternoon Music', 'Requests and dedications'],
  ['16:00', '19:00', 'Sample Drive Show', 'Music and community updates'],
  ['19:00', '24:00', 'Evening Music', 'Classics through the night'],
];
const WEEKEND: Slot[] = [
  ['00:00', '08:00', 'Overnight Music', 'Non-stop Italian hits'],
  ['08:00', '11:00', 'Sample Weekend Breakfast', 'Music and community notices'],
  ['11:00', '14:00', 'Sample Music Hour', 'Classics of the 60s, 70s and 80s', { id: 'musica' }],
  ['14:00', '18:00', 'Sample Sport Show', 'Live coverage and results', { id: 'sport' }],
  ['18:00', '24:00', 'Evening Music', 'Classics through the night'],
];
export const DEMO_SCHEDULE: Schedule = {
  Mon: WEEKDAY, Tue: WEEKDAY, Wed: WEEKDAY, Thu: WEEKDAY, Fri: WEEKDAY, Sat: WEEKEND, Sun: WEEKEND,
};

export const DEMO_NOTICES: Notice[] = [
  { title: 'Sample notice: community lunch this Sunday', body: 'Example of a noticeboard post. Real notices come from the CMS.', it: { title: 'Esempio: pranzo della comunità domenica', body: 'Esempio di avviso. Gli avvisi veri arrivano dal CMS.' } },
  { title: 'Sample notice: Italian conversation group', body: 'Every Wednesday at 7 pm. All levels welcome.' },
  { title: 'Sample notice: volunteers wanted for the radio', body: 'Help with events, music programming or the website.' },
];

// Public-domain test audio so the podcast player can be tried without the CMS.
const TEST_MP3 = 'https://www.learningcontainer.com/wp-content/uploads/2020/02/Kalimba.mp3';
export const DEMO_PODCASTS: Podcast[] = [
  { id: 'mattino', title: 'Sample Morning Show', author: 'Weekdays', color: '#ed1c24', showId: 'mattino', episodes: [
    { id: 'm12', title: 'Episode 12: Community news round-up', published: '2026-12-05', duration: 2520, audioUrl: TEST_MP3, type: 'audio' },
    { id: 'm10', title: 'Episode 10: Listener calls', published: '2026-12-03', duration: 2220, audioUrl: TEST_MP3, type: 'audio' },
  ] },
  { id: 'sport', title: 'Sample Sport Show', author: 'Mondays', color: '#00a651', showId: 'sport', episodes: [
    { id: 's1', title: 'Weekend football wrap', published: '2026-12-07', duration: 3300, audioUrl: TEST_MP3, type: 'audio' },
  ] },
];

const SONGS = [
  { artist: 'Lucio Battisti', title: 'Emozioni' }, { artist: 'Mina', title: 'Grande, grande, grande' },
  { artist: 'Adriano Celentano', title: 'Azzurro' }, { artist: 'Domenico Modugno', title: 'Nel blu, dipinto di blu' },
];
export const DEMO_NOWPLAYING: NowPlaying = { current: SONGS[0], recent: SONGS.slice(1) };
