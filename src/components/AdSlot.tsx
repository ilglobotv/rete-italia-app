import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { BannerAdSize, GAMBannerAd } from 'react-native-google-mobile-ads';
import { startAds } from '@/lib/ads';
import { useContent } from '@/lib/content';
import { useSettings } from '@/lib/settings';

type Kind = 'leaderboard' | 'mrec';
const SIZE = { leaderboard: { w: 320, h: 50 }, mrec: { w: 300, h: 250 } };

/**
 * Google Ad Manager slot. Leaderboard: 320×50 on phones, 728×90 on tablets. MREC: 300×250.
 * With no network code in the CMS it shows a sized placeholder, like the web prototype.
 * Empty slots collapse when Ad Manager has nothing to serve.
 */
export function AdSlot({ kind }: { kind: Kind }) {
  const { config, demo } = useContent();
  const { colors, t, settings } = useSettings();
  const { width } = useWindowDimensions();
  const [ready, setReady] = useState(false);
  const [empty, setEmpty] = useState(false);
  const { networkCode, units } = config.ads;
  const unit = units[kind];

  useEffect(() => {
    if (networkCode) startAds().then(setReady);
  }, [networkCode]);

  const wide = kind === 'leaderboard' && width >= 760;
  const size = wide ? { w: 728, h: 90 } : SIZE[kind];

  if (!networkCode || !unit) {
    if (!demo) return null;
    return (
      <View style={[styles.wrap, { marginVertical: 8 }]}>
        <View style={[styles.placeholder, { width: size.w, height: size.h, borderColor: colors.line }]}>
          <Text style={{ color: colors.muted, fontSize: 12 }}>{t('ad')} {size.w}×{size.h}</Text>
        </View>
      </View>
    );
  }
  if (!ready || empty) return null;

  return (
    <View style={[styles.wrap, { marginVertical: 8 }]}>
      <Text style={{ color: colors.muted, fontSize: 10, marginBottom: 2 }}>{t('ad')}</Text>
      <GAMBannerAd
        unitId={`/${networkCode}/${unit}`}
        sizes={[kind === 'mrec' ? BannerAdSize.MEDIUM_RECTANGLE : wide ? BannerAdSize.LEADERBOARD : BannerAdSize.BANNER]}
        requestOptions={{ customTargeting: { site: 'reteitalia-app', lang: settings.lang } }}
        onAdFailedToLoad={() => setEmpty(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  placeholder: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
});
