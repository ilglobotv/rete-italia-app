import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { Button, Card, Page, T, styles as ui } from '@/components/ui';
import { useContent } from '@/lib/content';
import { pick } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import type { SocialPost } from '@/lib/types';

const FB_BLUE = '#1877f2';
const IG_PINK = '#d62976';

/** Opens the Facebook / Instagram app on the station's page when it's installed, otherwise the website. */
async function openSocial(kind: 'facebook' | 'instagram', url: string) {
  const handle = url.replace(/\/+$/, '').split('/').pop() ?? '';
  const app = kind === 'instagram' ? `instagram://user?username=${handle}` : `fb://facewebmodal/f?href=${encodeURIComponent(url)}`;
  try {
    await Linking.openURL(app);
  } catch {
    Linking.openURL(url).catch(() => {});
  }
}

function Post({ p, lang }: { p: SocialPost; lang: string }) {
  const { colors } = useSettings();
  const ig = p.source === 'instagram';
  return (
    <Pressable onPress={() => Linking.openURL(p.link).catch(() => {})} accessibilityRole="link">
      <Card>
        <View style={ui.row}>
          <Ionicons name={ig ? 'logo-instagram' : 'logo-facebook'} size={18} color={ig ? IG_PINK : FB_BLUE} />
          {!!p.date && <T muted size={12}>{new Date(p.date).toLocaleDateString(lang, { day: 'numeric', month: 'short' })}</T>}
        </View>
        {!!p.image && (
          <View>
            <Image source={{ uri: p.image }} style={[styles.media, { backgroundColor: colors.panel2 }]} contentFit="cover" />
            {p.video && <Ionicons name="play-circle" size={56} color="#fff" style={styles.playIcon} />}
          </View>
        )}
        {!!p.text && <T numberOfLines={4}>{p.text}</T>}
      </Card>
    </Pressable>
  );
}

export default function CommunityScreen() {
  const { notices, social, config } = useContent();
  const { t, settings } = useSettings();
  const sorted = [...notices].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned));
  const links = config.social ?? {};
  const posts = [...social].sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '')).slice(0, 10);

  return (
    <Page>
      {(!!links.facebook || !!links.instagram) && (
        <Card>
          <T bold>{t('followUs')}</T>
          <View style={[ui.row, { flexWrap: 'wrap' }]}>
            {!!links.facebook && (
              <Pressable onPress={() => openSocial('facebook', links.facebook!)} accessibilityRole="button" accessibilityLabel="Facebook"
                style={[styles.social, { backgroundColor: FB_BLUE }]}>
                <Ionicons name="logo-facebook" size={20} color="#fff" />
                <T bold style={{ color: '#fff' }}>Facebook</T>
              </Pressable>
            )}
            {!!links.instagram && (
              <Pressable onPress={() => openSocial('instagram', links.instagram!)} accessibilityRole="button" accessibilityLabel="Instagram"
                style={[styles.social, { backgroundColor: IG_PINK }]}>
                <Ionicons name="logo-instagram" size={20} color="#fff" />
                <T bold style={{ color: '#fff' }}>Instagram</T>
              </Pressable>
            )}
          </View>
        </Card>
      )}

      {posts.length > 0 && <T bold size={17}>{t('latestPosts')}</T>}
      {posts.map((p) => <Post key={`${p.source}-${p.id}`} p={p} lang={settings.lang} />)}

      {sorted.length > 0 && <T bold size={17}>{t('notices')}</T>}
      {sorted.map((n, i) => (
        <Card key={i}>
          {!!n.date && <T muted size={12}>{new Date(n.date).toLocaleDateString(settings.lang, { weekday: 'long', day: 'numeric', month: 'long' })}</T>}
          <T bold size={17}>{n.pinned ? '📌 ' : ''}{pick(settings.lang, n.title, n.it?.title)}</T>
          <T>{pick(settings.lang, n.body, n.it?.body)}</T>
          {!!n.link && /^https?:\/\//i.test(n.link) && (
            <Button kind="secondary" label={t('moreInfo')} onPress={() => Linking.openURL(n.link!)} style={{ alignSelf: 'flex-start' }} />
          )}
        </Card>
      ))}
      {posts.length === 0 && sorted.length === 0 && <T muted>{t('noNotices')}</T>}
    </Page>
  );
}

const styles = StyleSheet.create({
  social: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, paddingVertical: 12, paddingHorizontal: 18 },
  media: { width: '100%', aspectRatio: 1, borderRadius: 10 },
  playIcon: { position: 'absolute', top: '50%', left: '50%', marginLeft: -28, marginTop: -28 },
});
