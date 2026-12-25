import {
  AnekBangla_400Regular,
  AnekBangla_600SemiBold,
  AnekBangla_700Bold,
  useFonts,
} from '@expo-google-fonts/anek-bangla';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { BackendStatus } from '@/components/backend-status';
import { Button } from '@/components/button';
import { ChooseServer } from '@/components/choose-server';
import { Screen } from '@/components/screen';
import { Loading, Problem } from '@/components/state';
import { TutorAvatar } from '@/components/tutor-avatar';
import { colors, fonts } from '@/constants/theme';
import { addressCanChange, SessionProvider, useSession } from '@/lib/session';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    AnekBangla_400Regular,
    AnekBangla_600SemiBold,
    AnekBangla_700Bold,
  });
  // If the font cannot load, the app still opens, with the phone's own font.
  const ready = loaded || error !== null;

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return null;

  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <Screens />
    </SessionProvider>
  );
}

function Screens() {
  const { session, retry, chooseServer, isNew, setIsNew } = useSession();
  const loggedIn = session.status === 'in';

  // A new student answers four questions first.
  useEffect(() => {
    if (!loggedIn || !isNew) return;
    setIsNew(false);
    router.push('/welcome');
  }, [loggedIn, isNew, setIsNew]);

  if (session.status === 'choose_server') return <ChooseServer />;

  if (session.status === 'loading' || session.status === 'problem') {
    return (
      <Screen edges={['top', 'bottom']}>
        <TutorAvatar size={110} />
        {session.status === 'loading' ? (
          <Loading>Opening KothaBolo…</Loading>
        ) : (
          <Problem retry={retry}>{session.message}</Problem>
        )}
        {session.status === 'problem' && addressCanChange && (
          <Button look="soft" label="Change the server address" onPress={chooseServer} />
        )}
        {session.status === 'problem' && __DEV__ && <BackendStatus />}
      </Screen>
    );
  }

  return (
    <Stack
      screenOptions={{
        title: '',
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.page },
        headerTintColor: colors.ink,
        headerTitleStyle: { fontFamily: fonts.semibold },
        headerBackButtonDisplayMode: 'minimal',
      }}>
      <Stack.Protected guard={loggedIn}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="welcome" options={{ headerShown: false }} />
        <Stack.Screen name="tutor/[id]" />
        <Stack.Screen name="report/[id]" />
        <Stack.Screen name="kind/[kind]" />
        <Stack.Screen name="challenge" />
        <Stack.Screen name="grammar" />
        <Stack.Screen name="vocabulary" />
        <Stack.Screen name="pronunciation" />
        <Stack.Screen name="history" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="subscription" />
      </Stack.Protected>
      <Stack.Protected guard={!loggedIn}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="register" />
        <Stack.Screen name="forgot-password" />
      </Stack.Protected>
    </Stack>
  );
}
