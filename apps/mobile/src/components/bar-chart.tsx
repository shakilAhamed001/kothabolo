import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';
import { tidy, type Bar } from '@/lib/practice';
import { Body, Heading } from './typography';

type Props = { title: string; bars: Bar[]; goal?: number; unit: string };
const HEIGHT = 140;

/** One series of bars. Tap a bar to read it. */
export function BarChart({ title, bars, goal = 0, unit }: Props) {
  const [active, setActive] = useState<number | null>(null);
  const top = tidy(Math.max(goal, ...bars.map(({ value }) => value), 1));
  const shown = active === null ? null : bars[active];
  return (
    <View style={{ gap: 8 }}>
      <Heading>{title}</Heading>
      <Body accessibilityLiveRegion="polite">
        {shown ? `${shown.label}: ${shown.detail}` : `Tap a bar. The top line is ${top} ${unit}.`}
      </Body>
      <View style={styles.plot}>
        {goal > 0 && <View style={[styles.goal, { bottom: (goal / top) * HEIGHT }]} />}
        {bars.map(({ label, value, detail }, index) => (
          <Pressable
            key={label}
            accessibilityRole="button"
            accessibilityLabel={`${label}: ${detail}`}
            onPress={() => setActive(index)}
            style={[styles.slot, active === index && styles.active]}>
            <View style={[styles.bar, { height: value > 0 ? Math.max(3, (value / top) * HEIGHT) : 0 }]} />
          </Pressable>
        ))}
      </View>
      <View style={styles.dates}>
        <Body style={styles.date}>{bars[0]?.label}</Body>
        <Body style={styles.date}>{bars.at(-1)?.label}</Body>
      </View>
      {goal > 0 && <Body style={styles.date}>The dashed line is your goal.</Body>}
    </View>
  );
}

const styles = StyleSheet.create({
  plot: { height: HEIGHT, flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.line },
  slot: { flex: 1, height: '100%', justifyContent: 'flex-end', paddingHorizontal: 2 },
  active: { backgroundColor: colors.primarySoft },
  bar: { borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: colors.primary },
  goal: { position: 'absolute', left: 0, right: 0, borderTopWidth: 2, borderStyle: 'dashed', borderColor: colors.secondary },
  dates: { flexDirection: 'row', justifyContent: 'space-between' },
  date: { fontSize: 14, lineHeight: 20 },
});
