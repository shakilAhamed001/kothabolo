import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { colors } from '@/constants/theme';
import { Label } from './typography';

type Props = {
  label: string;
  onPress: () => void;
  look?: 'primary' | 'soft';
  icon?: LucideIcon;
  disabled?: boolean;
};

export function Button({ label, onPress, look = 'primary', icon: Icon, disabled = false }: Props) {
  const color = disabled ? colors.muted : look === 'primary' ? '#FFFFFF' : colors.primaryDark;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: look === 'primary' ? colors.primary : colors.primarySoft },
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
  disabled: { backgroundColor: colors.line },
  pressed: { opacity: 0.8 },
});
