import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { colors } from '@/constants/theme';
import { Label } from './typography';

type Props = {
  label: string;
  onPress: () => void;
  look?: 'primary' | 'soft' | 'danger';
  icon?: LucideIcon;
  disabled?: boolean;
};

export function Button({ label, onPress, look = 'primary', icon: Icon, disabled = false }: Props) {
  const color = disabled ? colors.muted : { primary: '#FFFFFF', soft: colors.primaryDark, danger: colors.danger }[look];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles[look],
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}>
      {Icon && <Icon color={color} size={20} />}
      <Label style={{ color }}>{label}</Label>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
    borderRadius: 16,
  },
  primary: { backgroundColor: colors.primary },
  soft: { backgroundColor: colors.primarySoft },
  danger: { borderWidth: 1, borderColor: colors.danger },
  disabled: { backgroundColor: colors.line },
  pressed: { opacity: 0.8 },
});
