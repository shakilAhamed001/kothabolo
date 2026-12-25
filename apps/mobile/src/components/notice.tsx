import { Info } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';
import { Body } from './typography';

export function Notice({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.notice}>
      <Info color={colors.secondary} size={20} style={styles.icon} />
      <Body style={styles.text}>{children}</Body>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.secondarySoft,
  },
  icon: { marginTop: 2 },
  text: { flex: 1, color: colors.ink },
});
