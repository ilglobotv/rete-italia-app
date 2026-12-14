import { Linking } from 'react-native';
import { Button, Card, Page, T } from '@/components/ui';
import { useContent } from '@/lib/content';
import { pick } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';

export default function CommunityScreen() {
  const { notices } = useContent();
  const { t, settings } = useSettings();
  const sorted = [...notices].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned));
  return (
    <Page>
      <T muted>{t('commSub')}</T>
      {sorted.length === 0 && <T muted>{t('noNotices')}</T>}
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
    </Page>
  );
}
