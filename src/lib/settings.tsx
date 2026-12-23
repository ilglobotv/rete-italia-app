import { getLocales } from 'expo-localization';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { TEXT, fmt, type TextKey } from './i18n';
import { load, save } from './storage';
import { makeTheme } from './theme';
import type { Lang } from './types';

export interface Settings {
  lang: Lang;
  textScale: 1 | 1.15 | 1.3;
  theme: 'auto' | 'dark' | 'light';
  videoWifiOnly: boolean;
  autoplayNext: boolean;
  /** Start live radio as soon as the app opens. */
  autoplayLive: boolean;
  notifyShows: boolean;
  notifyNews: boolean;
  /** Show ids (timetable slot id / podcast showId) the listener follows. */
  follows: string[];
}

const deviceLang: Lang = getLocales()[0]?.languageCode === 'it' ? 'it' : 'en';
const DEFAULTS: Settings = {
  lang: deviceLang, textScale: 1, theme: 'auto', videoWifiOnly: true, autoplayNext: true, autoplayLive: true,
  notifyShows: true, notifyNews: true, follows: [],
};

type Ctx = {
  settings: Settings;
  ready: boolean;
  update: (patch: Partial<Settings>) => void;
  toggleFollow: (id: string) => void;
  t: (key: TextKey, vars?: Record<string, string>) => string;
  days: string[];
  topics: string[];
  colors: ReturnType<typeof makeTheme>;
  dark: boolean;
};
const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [ready, setReady] = useState(false);
  const scheme = useColorScheme();

  useEffect(() => {
    load('settings', DEFAULTS).then((s) => {
      setSettings({ ...DEFAULTS, ...s });
      setReady(true);
    });
  }, []);

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((s) => {
      const next = { ...s, ...patch };
      save('settings', next);
      return next;
    });
  }, []);

  const toggleFollow = useCallback((id: string) => {
    setSettings((s) => {
      const follows = s.follows.includes(id) ? s.follows.filter((f) => f !== id) : [...s.follows, id];
      const next = { ...s, follows };
      save('settings', next);
      return next;
    });
  }, []);

  const value = useMemo<Ctx>(() => {
    const dict = TEXT[settings.lang];
    const dark = settings.theme === 'auto' ? scheme !== 'light' : settings.theme === 'dark';
    return {
      settings, ready, update, toggleFollow,
      t: (key, vars) => (vars ? fmt(dict[key], vars) : dict[key]),
      days: dict.days, topics: dict.topics,
      colors: makeTheme(dark ? 'dark' : 'light'), dark,
    };
  }, [settings, ready, update, toggleFollow, scheme]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings outside SettingsProvider');
  return ctx;
}
