import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Card, Page, T, styles as ui } from '@/components/ui';
import { useContent } from '@/lib/content';
import { pick } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';

const WEEK = 7 * 24 * 3600 * 1000;

export default function PodcastsScreen() {
  const { podcasts } = useContent();
  const { t, colors, settings } = useSettings();
  const [now] = useState(() => Date.now());
  const followed = (id?: string) => !!id && settings.follows.includes(id);
  // Followed shows first, the CMS order otherwise.
  const list = [...podcasts].sort((a, b) => Number(followed(b.showId ?? b.id)) - Number(followed(a.showId ?? a.id)));

  return (
    <Page>
      <T muted>{t('podSub')}</T>
      {list.map((p) => {
        const latest = p.episodes[0]?.published;
        const isNew = followed(p.showId ?? p.id) && latest && now - new Date(latest).getTime() < WEEK;
        return (
          <Link key={p.id} href={{ pathname: '/podcast/[id]', params: { id: p.id } }} asChild>
            <Pressable accessibilityRole="button">
              <Card style={ui.row}>
                {p.image ? <Image source={{ uri: p.image }} style={{ width: 64, height: 64, borderRadius: 8 }} />
                  : <View style={{ width: 64, height: 64, borderRadius: 8, backgroundColor: p.color || colors.green }} />}
                <View style={{ flex: 1, gap: 2 }}>
                  <T bold numberOfLines={2}>{pick(settings.lang, p.title, p.titleIt)}</T>
                  <T muted size={13}>{[p.author, `${p.episodes.length} ${t('episodes')}`].filter(Boolean).join(' · ')}</T>
                  {isNew && <T bold size={12} style={{ color: colors.red }}>{t('newEp')}</T>}
                </View>
                {followed(p.showId ?? p.id) && <Ionicons name="heart" size={18} color={colors.red} />}
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Card>
            </Pressable>
          </Link>
        );
      })}
    </Page>
  );
}
