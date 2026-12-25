import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/constants/theme';
import { apiUrl, getHealth, type Health } from '@/lib/api';

type State = { step: 'loading' } | { step: 'offline' } | { step: 'ready'; health: Health };

async function load(): Promise<State> {
  try {
    return { step: 'ready', health: await getHealth() };
  } catch {
    return { step: 'offline' };
  }
}

export default function HomeScreen() {
  const [state, setState] = useState<State>({ step: 'loading' });

  useEffect(() => {
    let current = true;
    load().then((next) => {
      if (current) setState(next);
    });
    return () => {
      current = false;
    };
  }, []);

  const checkAgain = useCallback(async () => {
    setState({ step: 'loading' });
    setState(await load());
  }, []);

  const loading = state.step === 'loading';

  return (
    <SafeAreaView style={styles.page}>
      <ScrollView contentContainerStyle={styles.content}>
        <Image source={require('@/assets/images/icon.png')} style={styles.logo} />
        <Text accessibilityRole="header" style={styles.name}>
          KothaBolo
        </Text>
        <Text style={styles.bangla}>কথা বলো</Text>
        <Text style={styles.tagline}>Speak English. Build Confidence.</Text>

        <View style={styles.card} accessibilityLiveRegion="polite">
          <Text style={styles.cardTitle}>Backend</Text>
          {loading && <ActivityIndicator color={colors.primary} accessibilityLabel="Checking" />}
          {state.step === 'ready' && (
            <Text style={[styles.status, { color: colors.success }]}>
              Connected, version {state.health.version}
            </Text>
          )}
          {state.step === 'offline' && (
            <>
              <Text style={[styles.status, { color: colors.danger }]}>Not connected</Text>
              <Text style={styles.help}>
                Tried {apiUrl ?? 'no address'}. Check that your phone and PC use the same Wi-Fi, and
                that Windows Firewall allows Python on private networks.
              </Text>
            </>
          )}
          <Pressable
            accessibilityRole="button"
            disabled={loading}
            onPress={checkAgain}
            style={({ pressed }) => [styles.button, (pressed || loading) && styles.buttonDimmed]}>
            <Text style={styles.buttonText}>Check again</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  logo: { width: 64, height: 64, borderRadius: 16 },
  name: { marginTop: 12, fontSize: 22, fontWeight: '700', color: colors.ink },
  bangla: { marginTop: 20, fontSize: 56, lineHeight: 80, fontWeight: '700', color: colors.primary },
  tagline: { fontSize: 20, fontWeight: '600', color: colors.ink },
  card: {
    marginTop: 40,
    padding: 24,
    gap: 12,
    borderRadius: 24,
    backgroundColor: colors.card,
    boxShadow: '0 12px 32px rgba(37, 99, 235, 0.12)',
  },
  cardTitle: { fontSize: 18, fontWeight: '700', color: colors.ink },
  status: { fontSize: 16, fontWeight: '600' },
  help: { fontSize: 15, lineHeight: 22, color: colors.muted },
  button: {
    marginTop: 8,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: colors.primary,
  },
  buttonDimmed: { opacity: 0.6 },
  buttonText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
});
