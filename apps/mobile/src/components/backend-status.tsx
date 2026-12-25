import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { colors, shadow } from '@/constants/theme';
import type { Health } from '@/lib/client';
import { api, serverAddress } from '@/lib/session';
import { Button } from './button';
import { Body, Heading, Label } from './typography';

type State = { step: 'loading' } | { step: 'offline' } | { step: 'ready'; health: Health };

async function load(): Promise<State> {
  try {
    return { step: 'ready', health: await api.health() };
  } catch {
    return { step: 'offline' };
  }
}

/** Shows the developer whether the phone can reach the backend on the PC. */
export function BackendStatus() {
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

  return (
    <View style={styles.card} accessibilityLiveRegion="polite">
      <Heading>Backend</Heading>
      {state.step === 'loading' && (
        <ActivityIndicator color={colors.primary} accessibilityLabel="Checking" />
      )}
      {state.step === 'ready' && (
        <Label style={{ color: colors.success }}>Connected, version {state.health.version}</Label>
      )}
      {state.step === 'offline' && (
        <>
          <Label style={{ color: colors.danger }}>Not connected</Label>
          <Body>
            Tried {serverAddress()}. Check that your phone and PC use the same Wi-Fi, and that
            Windows Firewall allows Python on private networks.
          </Body>
        </>
      )}
      <Button look="soft" label="Check again" onPress={checkAgain} disabled={state.step === 'loading'} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12, padding: 22, borderRadius: 24, backgroundColor: colors.card, ...shadow },
});
