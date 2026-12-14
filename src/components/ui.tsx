import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type RefreshControlProps, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useSettings } from '@/lib/settings';
import { AdSlot } from './AdSlot';

/** Scrollable tab page with the leaderboard on top and an MREC at the bottom. */
export function Page({ children, mrec = true, refreshControl }: { children: ReactNode; mrec?: boolean; refreshControl?: React.ReactElement<RefreshControlProps> }) {
  const { colors } = useSettings();
  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={styles.page} refreshControl={refreshControl}>
      <AdSlot kind="leaderboard" />
      {children}
      {mrec && <AdSlot kind="mrec" />}
    </ScrollView>
  );
}

export function T({ children, style, size = 15, muted, bold, numberOfLines }: {
  children: ReactNode; style?: StyleProp<TextStyle>; size?: number; muted?: boolean; bold?: boolean; numberOfLines?: number;
}) {
  const { colors, settings } = useSettings();
  return (
    <Text numberOfLines={numberOfLines} style={[{ color: muted ? colors.muted : colors.text, fontSize: size * settings.textScale, fontWeight: bold ? '700' : '400' }, style]}>
      {children}
    </Text>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = useSettings();
  return <View style={[styles.card, { backgroundColor: colors.panel, borderColor: colors.line }, style]}>{children}</View>;
}

export function Button({ label, onPress, kind = 'primary', accessibilityLabel, style }: {
  label: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'danger'; accessibilityLabel?: string; style?: StyleProp<ViewStyle>;
}) {
  const { colors, settings } = useSettings();
  const bg = kind === 'primary' ? colors.greenDark : kind === 'danger' ? colors.red : colors.panel2;
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: bg, opacity: pressed ? 0.8 : 1 }, style]}>
      <Text style={{ color: kind === 'secondary' ? colors.text : '#fff', fontWeight: '700', fontSize: 15 * settings.textScale }}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) {
  const { colors, settings } = useSettings();
  return (
    <Pressable
      accessibilityRole="button" accessibilityState={{ selected: !!active }} onPress={onPress}
      style={[styles.chip, { backgroundColor: active ? colors.greenDark : colors.panel2, borderColor: colors.line }]}>
      <Text style={{ color: active ? '#fff' : colors.text, fontSize: 14 * settings.textScale, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  page: { padding: 16, gap: 14, paddingBottom: 96 },
  card: { borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, padding: 14, gap: 6 },
  button: { borderRadius: 999, paddingVertical: 12, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  chip: { borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14, borderWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
