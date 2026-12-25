import { Pressable, StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';
import { Body, Label } from './typography';

type Props<T> = {
  legend: string;
  options: { value: T; label: string; about?: string }[];
  value: T;
  onChange: (value: T) => void;
  /** Puts the options side by side. */
  row?: boolean;
};

/** A group of large options where exactly one is chosen. */
export function Choice<T extends string | number>(props: Props<T>) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={props.legend}>
      <Label style={styles.legend}>{props.legend}</Label>
      <View style={[styles.options, props.row && styles.row]}>
        {props.options.map(({ value, label, about }) => {
          const checked = value === props.value;
          return (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ checked }}
              onPress={() => props.onChange(value)}
              style={[styles.option, props.row && styles.rowOption, !about && styles.centered, checked && styles.checked]}>
              <Label>{label}</Label>
              {about && <Body style={styles.about}>{about}</Body>}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { marginBottom: 8 },
  options: { gap: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  option: {
    minHeight: 50,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    backgroundColor: colors.card,
  },
  rowOption: { flexGrow: 1, flexBasis: 0, minWidth: 64, paddingHorizontal: 12 },
  centered: { alignItems: 'center' },
  checked: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  about: { fontSize: 15, lineHeight: 21, color: colors.inkSoft },
});
