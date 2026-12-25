import { Tabs } from 'expo-router';
import { ChartNoAxesColumn, House, MessagesSquare, Mic, UserRound, type LucideIcon } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts } from '@/constants/theme';

// The same five places, in the same order, as the website's student navigation.
const tabs: { name: string; title: string; Icon: LucideIcon }[] = [
  { name: 'index', title: 'Home', Icon: House },
  { name: 'practice', title: 'Practice', Icon: Mic },
  { name: 'topics', title: 'Topics', Icon: MessagesSquare },
  { name: 'progress', title: 'Progress', Icon: ChartNoAxesColumn },
  { name: 'profile', title: 'Profile', Icon: UserRound },
];

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 17 },
        // Taller than the default, because this font needs more room under its letters.
        tabBarStyle: { height: 60 + bottom, backgroundColor: colors.card, borderTopColor: colors.line },
      }}>
      {tabs.map(({ name, title, Icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{ title, tabBarIcon: ({ color, size }) => <Icon color={color} size={size} /> }}
        />
      ))}
    </Tabs>
  );
}
