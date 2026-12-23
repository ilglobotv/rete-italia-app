import { ScrollView, Switch, View } from 'react-native';
import { Card, Chip, T, styles as ui } from '@/components/ui';
import { useSettings, type Settings } from '@/lib/settings';

export default function SettingsScreen() {
  const { t, settings, update, colors } = useSettings();
  const toggle = (key: keyof Settings, label: string) => (
    <View style={[ui.row, { justifyContent: 'space-between' }]}>
      <T style={{ flex: 1 }}>{label}</T>
      <Switch value={!!settings[key]} onValueChange={(v) => update({ [key]: v })} trackColor={{ true: colors.greenDark }} accessibilityLabel={label} />
    </View>
  );
  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 14 }}>
      <Card>
        <T bold>{t('language')}</T>
        <View style={ui.row}>
          <Chip label="English" active={settings.lang === 'en'} onPress={() => update({ lang: 'en' })} />
          <Chip label="Italiano" active={settings.lang === 'it'} onPress={() => update({ lang: 'it' })} />
        </View>
      </Card>
      <Card>
        <T bold>{t('textSize')}</T>
        <View style={ui.row}>
          <Chip label={t('normal')} active={settings.textScale === 1} onPress={() => update({ textScale: 1 })} />
          <Chip label={t('large')} active={settings.textScale === 1.15} onPress={() => update({ textScale: 1.15 })} />
          <Chip label={t('xlarge')} active={settings.textScale === 1.3} onPress={() => update({ textScale: 1.3 })} />
        </View>
      </Card>
      <Card>
        <T bold>{t('theme')}</T>
        <View style={[ui.row, { flexWrap: 'wrap' }]}>
          <Chip label={t('auto')} active={settings.theme === 'auto'} onPress={() => update({ theme: 'auto' })} />
          <Chip label={t('dark')} active={settings.theme === 'dark'} onPress={() => update({ theme: 'dark' })} />
          <Chip label={t('light')} active={settings.theme === 'light'} onPress={() => update({ theme: 'light' })} />
        </View>
      </Card>
      <Card style={{ gap: 12 }}>
        <T bold>{t('playback')}</T>
        {toggle('videoWifiOnly', t('wifiVideo'))}
        {toggle('autoplayLive', t('autoplayLive'))}
        {toggle('autoplayNext', t('autoplay'))}
      </Card>
      <Card style={{ gap: 12 }}>
        <T bold>{t('notify')}</T>
        {toggle('notifyShows', t('notifyShows'))}
        {toggle('notifyNews', t('notifyNews'))}
      </Card>
    </ScrollView>
  );
}
