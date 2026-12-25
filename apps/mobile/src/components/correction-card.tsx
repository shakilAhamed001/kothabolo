import { StyleSheet, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import type { Correction } from '@/lib/client';
import { mistakes } from '@/lib/practice';
import { Details } from './details';
import { Body, Label } from './typography';

/** One mistake, why it is a mistake, and how to say it better. */
export function CorrectionCard({ correction }: { correction: Correction }) {
  const { original, corrected, explanation, rule, natural_version, examples, category } = correction;
  return (
    <View style={styles.card}>
      <Body accessibilityLabel={`Mistake: ${original}. Correction: ${corrected}`}>
        <Body style={styles.wrong}>{original}</Body>
        {'  '}
        <Body style={styles.right}>{corrected}</Body>
      </Body>
      <Body style={styles.ink}>{explanation}</Body>
      <Details title="Rule and examples">
        <Label>{mistakes[category]}</Label>
        <Body style={styles.ink}>{rule}</Body>
        {natural_version !== '' && natural_version !== corrected && (
          <Body style={styles.ink}>More natural: {natural_version}</Body>
        )}
        {examples.map((example) => (
          <Body key={example}>• {example}</Body>
        ))}
      </Details>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 4, padding: 16, borderWidth: 1, borderColor: colors.line, borderRadius: 18, backgroundColor: colors.card },
  wrong: { color: colors.danger, textDecorationLine: 'line-through' },
  right: { color: colors.secondary, fontFamily: fonts.bold },
  ink: { color: colors.ink },
});
