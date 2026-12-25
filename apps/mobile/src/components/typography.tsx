import { StyleSheet, Text, type TextProps } from 'react-native';

import { colors, fonts } from '@/constants/theme';

/** Main heading of a screen. */
export function Title({ style, ...props }: TextProps) {
  return <Text accessibilityRole="header" style={[styles.title, style]} {...props} />;
}

export function Heading({ style, ...props }: TextProps) {
  return <Text accessibilityRole="header" style={[styles.heading, style]} {...props} />;
}

export function Label({ style, ...props }: TextProps) {
  return <Text style={[styles.label, style]} {...props} />;
}

export function Body({ style, ...props }: TextProps) {
  return <Text style={[styles.body, style]} {...props} />;
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: 34, lineHeight: 42, color: colors.ink },
  heading: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 30, color: colors.ink },
  label: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 24, color: colors.ink },
  body: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 25, color: colors.muted },
});
