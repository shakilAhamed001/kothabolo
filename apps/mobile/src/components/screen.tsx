import type { Ref } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, type ScrollViewInstance } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { colors } from '@/constants/theme';

type Props = { children: React.ReactNode; edges?: Edge[]; scrollRef?: Ref<ScrollViewInstance> };

/** The frame of every screen: safe edges, scrolling and room for the keyboard. */
export function Screen({ children, edges = ['top'], scrollRef }: Props) {
  return (
    <SafeAreaView edges={edges} style={styles.fill}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.fill}>
        <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.page },
  content: { flexGrow: 1, padding: 20, paddingBottom: 40, gap: 20 },
});
