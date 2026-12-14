import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { BottomTabBar, Tabs } from 'expo-router/js-tabs';
import { Pressable, type ColorValue } from 'react-native';
import { MiniPlayer } from '@/components/MiniPlayer';
import { useSettings } from '@/lib/settings';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
function icon(name: IconName) {
  return function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} color={color as string} size={size} />;
  };
}

export default function TabsLayout() {
  const { colors, t } = useSettings();
  return (
    <Tabs
      tabBar={(props) => (
        <>
          <MiniPlayer />
          <BottomTabBar {...props} />
        </>
      )}
      screenOptions={{
        headerStyle: { backgroundColor: colors.panel },
        headerTintColor: colors.text,
        headerTitle: () => (
          <Image source={require('../../../assets/images/logo-wide.png')} style={{ width: 104, height: 48 }} contentFit="contain" accessibilityLabel="Rete Italia" />
        ),
        headerTitleAlign: 'center',
        headerRight: () => (
          <Link href="/settings" asChild>
            <Pressable accessibilityLabel={t('settings')} hitSlop={12} style={{ paddingHorizontal: 16 }}>
              <Ionicons name="settings-outline" size={22} color={colors.text} />
            </Pressable>
          </Link>
        ),
        tabBarStyle: { backgroundColor: colors.nav, borderTopColor: colors.line },
        tabBarActiveTintColor: colors.green,
        tabBarInactiveTintColor: colors.muted,
        sceneStyle: { backgroundColor: colors.bg },
      }}>
      <Tabs.Screen name="index" options={{ title: t('live'), tabBarIcon: icon('radio') }} />
      <Tabs.Screen name="podcasts" options={{ title: t('podcasts'), tabBarIcon: icon('mic') }} />
      <Tabs.Screen name="timetable" options={{ title: t('schedule'), tabBarIcon: icon('calendar') }} />
      <Tabs.Screen name="community" options={{ title: t('community'), tabBarIcon: icon('people') }} />
      <Tabs.Screen name="feedback" options={{ title: t('feedback'), tabBarIcon: icon('chatbubble-ellipses') }} />
    </Tabs>
  );
}
