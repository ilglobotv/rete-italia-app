import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Button, Card, Chip, Page, T, styles as ui } from '@/components/ui';
import { postJson, useContent } from '@/lib/content';
import { useSettings } from '@/lib/settings';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function FeedbackScreen() {
  const { config } = useContent();
  const { t, topics, colors, settings } = useSettings();
  const [form, setForm] = useState({ name: '', email: '', topic: 0, rating: 0, message: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');

  const input = [styles.input, { color: colors.text, borderColor: colors.line, backgroundColor: colors.panel2, fontSize: 15 * settings.textScale }];

  async function submit() {
    if (status === 'sending') return; // double-submit protection
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = t('errReq');
    if (!EMAIL.test(form.email.trim())) e.email = form.email.trim() ? t('errEmail') : t('errReq');
    if (form.message.trim().length < 10) e.message = form.message.trim() ? t('errShort') : t('errReq');
    setErrors(e);
    if (Object.keys(e).length) return;
    setStatus('sending');
    try {
      if (!config.feedbackEndpoint) throw new Error('No feedback endpoint');
      await postJson(config.feedbackEndpoint, {
        name: form.name.trim(), email: form.email.trim(), topic: topics[form.topic], rating: form.rating || null,
        message: form.message.trim(), website: '', lang: settings.lang,
      });
      setStatus('sent');
    } catch {
      setStatus('failed');
    }
  }

  if (status === 'sent') {
    return (
      <Page>
        <Card>
          <T bold size={18}>✓ {t('fbThanks')}</T>
          <Button label={t('sendAnother')} onPress={() => { setForm({ name: '', email: '', topic: 0, rating: 0, message: '' }); setStatus('idle'); }} />
        </Card>
      </Page>
    );
  }

  const err = (k: string) => errors[k] ? <T size={13} style={{ color: colors.red }}>{errors[k]}</T> : null;

  return (
    <Page mrec={false}>
      <T muted>{t('fbSub')}</T>
      <Card style={{ gap: 10 }}>
        <T bold>{t('fName')}</T>
        <TextInput style={input} value={form.name} onChangeText={(name) => setForm({ ...form, name })} autoComplete="name" accessibilityLabel={t('fName')} />
        {err('name')}
        <T bold>{t('fEmail')}</T>
        <TextInput style={input} value={form.email} onChangeText={(email) => setForm({ ...form, email })} keyboardType="email-address" autoCapitalize="none" autoComplete="email" accessibilityLabel={t('fEmail')} />
        {err('email')}
        <T bold>{t('fTopic')}</T>
        <View style={[ui.row, { flexWrap: 'wrap' }]}>
          {topics.map((tp, i) => <Chip key={tp} label={tp} active={form.topic === i} onPress={() => setForm({ ...form, topic: i })} />)}
        </View>
        <T bold>{t('fRating')}</T>
        <View style={ui.row}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable key={n} onPress={() => setForm({ ...form, rating: form.rating === n ? 0 : n })} accessibilityRole="button" accessibilityLabel={`${n}/5`} hitSlop={6}>
              <T size={30} style={{ color: n <= form.rating ? '#f5b301' : colors.muted }}>★</T>
            </Pressable>
          ))}
        </View>
        <T bold>{t('fMsg')}</T>
        <TextInput style={[input, { minHeight: 120, textAlignVertical: 'top' }]} multiline value={form.message} onChangeText={(message) => setForm({ ...form, message })} accessibilityLabel={t('fMsg')} />
        {err('message')}
        {status === 'failed' && <T size={13} style={{ color: colors.red }}>{t('fbFail')}</T>}
        <Button label={status === 'sending' ? t('sending') : t('send')} onPress={submit} />
      </Card>
    </Page>
  );
}

const styles = StyleSheet.create({ input: { borderWidth: 1, borderRadius: 10, padding: 12 } });
