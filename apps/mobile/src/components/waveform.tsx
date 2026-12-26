import { StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';

const bars = [0.5, 0.8, 1, 0.8, 0.5];

/** Moves with the student's voice, from 0 to 1. */
export function Waveform({ level }: { level: number }) {
  return (
    <View style={styles.wave} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {bars.map((size, index) => (
        <View key={index} style={[styles.bar, { height: 6 + 26 * Math.min(1, level * 1.5) * size }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wave: { height: 34, flexDirection: 'row', alignItems: 'center', gap: 5 },
  bar: { width: 6, borderRadius: 3, backgroundColor: colors.primary },
});
