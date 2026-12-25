import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';
import { Button } from './button';
import { Body } from './typography';

export function Loading({ children = 'Loading…' }: { children?: string }) {
  return (
    <View style={styles.loading} accessibilityLiveRegion="polite">
      <ActivityIndicator color={colors.primary} />
      <Body>{children}</Body>
    </View>
  );
}

/** Says what went wrong and offers a way forward. */
export function Problem({ children, retry }: { children: string; retry?: () => void }) {
  return (
    <View style={styles.problem} accessibilityRole="alert" accessibilityLiveRegion="assertive">
      <Body style={{ color: colors.ink }}>{children}</Body>
      {retry && <Button look="soft" label="Try again" onPress={retry} />}
    </View>
  );
}

type Result<T> = { data: T | null; error: string; reload: () => void };

/** Shows "loading", a problem, or the loaded data. */
export function Loaded<T>({ result, children }: { result: Result<T>; children: (data: T) => React.ReactNode }) {
  if (result.data !== null) return children(result.data);
  return result.error ? <Problem retry={result.reload}>{result.error}</Problem> : <Loading />;
}

const styles = StyleSheet.create({
  loading: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 20 },
  problem: { gap: 12, padding: 16, borderWidth: 1, borderColor: colors.danger, borderRadius: 16, backgroundColor: colors.card },
});
