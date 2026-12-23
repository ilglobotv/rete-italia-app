import type { Lang } from './types';

const en = {
  live: 'Live', podcasts: 'Podcasts', schedule: 'Timetable', community: 'Community', feedback: 'Feedback',
  livePill: 'LIVE', listen: 'Listen', watch: 'Watch', ad: 'Advertisement',
  onAirNow: 'On air now', upNext: 'Up next', tomorrow: 'tomorrow', recent: 'Recently played', liveRadio: 'Live radio',
  talkStudio: 'Talk to the studio', call: 'Call', text: 'Text', callStudio: 'Call the studio',
  sleep: 'Sleep timer', sleepOff: 'Off', sleepEnd: 'End of show', min: 'min',
  carMode: 'Car mode', exitCar: 'Exit car mode', settings: 'Settings', close: 'Close',
  language: 'Language', textSize: 'Text size', normal: 'Normal', large: 'Large', xlarge: 'Extra large',
  theme: 'Appearance', dark: 'Dark', light: 'Light', auto: 'Match device', playback: 'Playback',
  wifiVideo: 'Play video on Wi-Fi only', autoplayLive: 'Play the radio when the app opens', autoplay: 'Play the next episode automatically',
  notify: 'Notifications', notifyShows: 'Tell me when my shows start or have a new episode', notifyNews: 'Station news and alerts',
  follow: 'Follow', following: 'Following', newEp: 'New', resume: 'Resume', played: 'Played',
  episodes: 'episodes', podSub: 'Catch up on shows, in audio or video.', loading: 'Loading…',
  tz: 'Times shown in station time ({tz}).', today: 'Today', noProg: 'No programmes listed for this day.',
  days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  commSub: 'Notices, events and news from the community.', followUs: 'Follow Rete Italia', latestPosts: 'Latest posts', notices: 'Notices', openPost: 'Open', moreInfo: 'More information', noNotices: 'No notices right now.',
  fbSub: 'Rate the app or a programme, send a song request, or tell us about a problem.', fbThanks: 'Your message has been received.',
  sendAnother: 'Send another', fName: 'Name', fEmail: 'Email', fTopic: 'Topic', fRating: 'Your rating (optional)', fMsg: 'Message',
  send: 'Send feedback', sending: 'Sending…',
  topics: ['App review', 'Programme review', 'General feedback', 'Song request', 'App or stream problem', 'Advertising enquiry'],
  errReq: 'This field is required.', errEmail: 'Enter a valid email address.', errShort: 'Please write at least 10 characters.',
  fbFail: 'Sorry, your message could not be sent. Please check your connection and try again.',
  play: 'Play', pause: 'Pause', stop: 'Stop', back15: 'Back 15 seconds', fwd30: 'Forward 30 seconds', speed: 'Speed', share: 'Share',
  nConnecting: 'Connecting…', nBuffering: 'Buffering…', nReconnecting: 'Connection lost. Reconnecting…',
  nStopped: 'The stream stopped. Press play to try again.', nWifi: 'You are on mobile data, and video is set to Wi-Fi only. You can change this in Settings.',
  nSleepDone: 'Sleep timer: playback stopped.', demo: 'Demo content: the CMS is not connected yet.',
  shareText: 'Listening to {t} on Rete Italia', listenOnSpotify: 'Listen on Spotify', reviews: 'What listeners say',
  videoEpisode: 'Video', audioEpisode: 'Audio', catchUp: 'Catch up', watchReplay: 'Watch',
};
type Dict = typeof en;

const it: Dict = {
  live: 'Diretta', podcasts: 'Podcast', schedule: 'Palinsesto', community: 'Comunità', feedback: 'Scrivici',
  livePill: 'DIRETTA', listen: 'Ascolta', watch: 'Guarda', ad: 'Pubblicità',
  onAirNow: 'In onda ora', upNext: 'A seguire', tomorrow: 'domani', recent: 'Ascoltati di recente', liveRadio: 'Radio in diretta',
  talkStudio: 'Parla con lo studio', call: 'Chiama', text: 'SMS', callStudio: 'Chiama lo studio',
  sleep: 'Spegnimento', sleepOff: 'No', sleepEnd: 'Fine programma', min: 'min',
  carMode: 'Modalità auto', exitCar: 'Esci dalla modalità auto', settings: 'Impostazioni', close: 'Chiudi',
  language: 'Lingua', textSize: 'Dimensione testo', normal: 'Normale', large: 'Grande', xlarge: 'Molto grande',
  theme: 'Aspetto', dark: 'Scuro', light: 'Chiaro', auto: 'Come il dispositivo', playback: 'Riproduzione',
  wifiVideo: 'Video solo con Wi-Fi', autoplayLive: "Avvia la radio all'apertura dell'app", autoplay: "Riproduci automaticamente l'episodio successivo",
  notify: 'Notifiche', notifyShows: 'Avvisami quando iniziano i miei programmi o esce un nuovo episodio', notifyNews: "Notizie e avvisi dell'emittente",
  follow: 'Segui', following: 'Segui già', newEp: 'Nuovo', resume: 'Riprendi', played: 'Ascoltato',
  episodes: 'episodi', podSub: 'Riascolta i programmi, in audio o video.', loading: 'Caricamento…',
  tz: "Orari dell'emittente ({tz}).", today: 'Oggi', noProg: 'Nessun programma per questo giorno.',
  days: ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'],
  commSub: 'Avvisi, eventi e notizie dalla comunità.', followUs: 'Segui Rete Italia', latestPosts: 'Ultimi post', notices: 'Avvisi', openPost: 'Apri', moreInfo: 'Maggiori informazioni', noNotices: 'Nessun avviso al momento.',
  fbSub: "Valuta l'app o un programma, chiedi una canzone o segnala un problema.", fbThanks: 'Abbiamo ricevuto il tuo messaggio.',
  sendAnother: 'Invia un altro messaggio', fName: 'Nome', fEmail: 'Email', fTopic: 'Argomento', fRating: 'Il tuo voto (facoltativo)', fMsg: 'Messaggio',
  send: 'Invia', sending: 'Invio…',
  topics: ["Recensione dell'app", 'Recensione di un programma', 'Commento generale', 'Richiesta di una canzone', "Problema con l'app o lo streaming", 'Richiesta pubblicitaria'],
  errReq: 'Campo obbligatorio.', errEmail: 'Inserisci un indirizzo email valido.', errShort: 'Scrivi almeno 10 caratteri.',
  fbFail: 'Non è stato possibile inviare il messaggio. Controlla la connessione e riprova.',
  play: 'Riproduci', pause: 'Pausa', stop: 'Stop', back15: 'Indietro di 15 secondi', fwd30: 'Avanti di 30 secondi', speed: 'Velocità', share: 'Condividi',
  nConnecting: 'Connessione…', nBuffering: 'Caricamento…', nReconnecting: 'Connessione persa. Riconnessione…',
  nStopped: 'Lo streaming si è interrotto. Premi play per riprovare.', nWifi: 'Sei su rete mobile e il video è impostato solo con Wi-Fi. Puoi cambiarlo nelle Impostazioni.',
  nSleepDone: 'Spegnimento: riproduzione interrotta.', demo: 'Contenuti di esempio: il CMS non è ancora collegato.',
  shareText: 'Sto ascoltando {t} su Rete Italia', listenOnSpotify: 'Ascolta su Spotify', reviews: 'Dicono di noi',
  videoEpisode: 'Video', audioEpisode: 'Audio', catchUp: 'Riascolta', watchReplay: 'Guarda',
};

export const TEXT: Record<Lang, Dict> = { en, it };
export type TextKey = { [K in keyof Dict]: Dict[K] extends string ? K : never }[keyof Dict];

export function fmt(s: string, vars: Record<string, string>) {
  return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}

/** Pick the Italian version when the app is in Italian, falling back to English (bilingual rule from the CMS). */
export function pick(lang: Lang, en?: string, it?: string) {
  return (lang === 'it' ? it || en : en || it) ?? '';
}
