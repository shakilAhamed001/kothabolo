import { StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';

/** How much of a goal or a limit is reached. */
export function Meter({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max, now: Math.min(value, max) }}
      style={styles.track}>
      <View style={[styles.bar, { width: `${Math.min(1, value / max) * 100}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 10, borderRadius: 5, backgroundColor: colors.line, overflow: 'hidden' },
  bar: { height: 10, borderRadius: 5, backgroundColor: colors.primary },
});
