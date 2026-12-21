import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppBridge } from '@/components/AppBridge';
import { LaunchAd } from '@/components/LaunchAd';
import { ContentProvider } from '@/lib/content';
import { setupPlayer } from '@/lib/player';
import { SettingsProvider, useSettings } from '@/lib/settings';

// Start the audio engine at module scope: Android Auto and CarPlay can launch the app with no screen.
setupPlayer().catch((e) => console.warn('Player configure failed', e));

function RootStack() {
  const { colors, dark, t } = useSettings();
  const header = { headerStyle: { backgroundColor: colors.panel }, headerTintColor: colors.text, contentStyle: { backgroundColor: colors.bg } };
  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <AppBridge />
      <Stack screenOptions={header}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="podcast/[id]" options={{ title: t('podcasts') }} />
        <Stack.Screen name="video" options={{ presentation: 'fullScreenModal', headerShown: false }} />
        <Stack.Screen name="settings" options={{ presentation: 'modal', title: t('settings') }} />
        <Stack.Screen name="car" options={{ presentation: 'fullScreenModal', headerShown: false }} />
      </Stack>
      <LaunchAd />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <ContentProvider>
          <RootStack />
        </ContentProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
