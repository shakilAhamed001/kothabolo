import { router, type Href } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';
import { Body, Label } from './typography';

/** One line of a list that opens another screen. */
export function LinkRow({ href, title, about }: { href: Href; title: string; about: string }) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push(href)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.text}>
        <Label>{title}</Label>
        <Body>{about}</Body>
      </View>
      <ChevronRight color={colors.muted} size={20} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  text: { flex: 1 },
  pressed: { opacity: 0.6 },
});
