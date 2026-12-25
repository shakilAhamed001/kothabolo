import { Pressable, StyleSheet } from 'react-native';

import { colors } from '@/constants/theme';
import { Body, Label } from './typography';

type Props = { title: string; question?: string; selected?: boolean; onPress: () => void };

export function TopicCard({ title, question, selected = false, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.card, selected && styles.selected, pressed && styles.pressed]}>
      <Label>{title}</Label>
      {question && <Body style={styles.question}>{question}</Body>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 18,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 22,
    backgroundColor: colors.card,
  },
  selected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  pressed: { opacity: 0.8 },
  question: { color: colors.inkSoft },
});
