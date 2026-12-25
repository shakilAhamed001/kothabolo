import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { Body, Label } from './typography';

type Props = TextInputProps & { label: string; hint?: string };

export function Field({ label, hint, style, editable = true, ...props }: Props) {
  return (
    <View>
      <Label style={styles.label}>{label}</Label>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={hint}
        editable={editable}
        placeholderTextColor={colors.muted}
        style={[styles.input, !editable && styles.locked, style]}
        {...props}
      />
      {hint && <Body style={styles.hint}>{hint}</Body>}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: 6 },
  input: {
    minHeight: 54,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.field,
    borderRadius: 16,
    backgroundColor: colors.card,
    fontFamily: fonts.regular,
    fontSize: 17,
    color: colors.ink,
  },
  locked: { backgroundColor: '#F1F5F9' },
  hint: { marginTop: 4, fontSize: 15 },
});
